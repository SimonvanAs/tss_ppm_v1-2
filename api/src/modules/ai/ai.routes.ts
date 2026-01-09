import { FastifyInstance, FastifyPluginAsync, FastifyRequest, FastifyReply } from 'fastify';
import Anthropic from '@anthropic-ai/sdk';
import { config } from '../../config/index.js';
import { buildGoalImprovementPrompt, GoalImprovementContext } from '../../prompts/goal-improvement.js';
import { buildFeedbackEnhancementPrompt, FeedbackEnhancementContext } from '../../prompts/feedback-enhancement.js';

const MODEL = 'claude-sonnet-4-20250514';
const MAX_TOKENS = 500;

interface AIRequestBody {
  text: string;
  context?: Record<string, unknown>;
}

interface AIResponse {
  result: string;
  usage: {
    inputTokens: number;
    outputTokens: number;
    estimatedCost: number;
  };
}

interface AIErrorResponse {
  error: string;
  code: string;
  retryAfter?: number;
}

let client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!client) {
    if (!config.ai.apiKey) {
      throw new Error('ANTHROPIC_API_KEY is not configured');
    }
    client = new Anthropic({
      apiKey: config.ai.apiKey,
    });
  }
  return client;
}

function estimateCost(inputTokens: number, outputTokens: number): number {
  // Claude Sonnet pricing (approximate): $3/M input, $15/M output
  const inputCost = (inputTokens / 1_000_000) * 3;
  const outputCost = (outputTokens / 1_000_000) * 15;
  return inputCost + outputCost;
}

async function callAnthropic(prompt: string, fastify: FastifyInstance): Promise<AIResponse> {
  const anthropic = getClient();

  const startTime = Date.now();

  const response = await anthropic.messages.create({
    model: MODEL,
    max_tokens: MAX_TOKENS,
    messages: [
      {
        role: 'user',
        content: prompt,
      },
    ],
  });

  const duration = Date.now() - startTime;

  const inputTokens = response.usage.input_tokens;
  const outputTokens = response.usage.output_tokens;
  const estimatedCost = estimateCost(inputTokens, outputTokens);

  // Log usage for cost tracking
  fastify.log.info({
    msg: 'AI API call completed',
    model: MODEL,
    inputTokens,
    outputTokens,
    estimatedCost: estimatedCost.toFixed(6),
    durationMs: duration,
  });

  const textContent = response.content.find((c) => c.type === 'text');
  if (!textContent || textContent.type !== 'text') {
    throw new Error('No text content in AI response');
  }

  return {
    result: textContent.text,
    usage: {
      inputTokens,
      outputTokens,
      estimatedCost,
    },
  };
}

function handleAnthropicError(
  error: unknown,
  reply: FastifyReply,
  fastify: FastifyInstance
): void {
  fastify.log.error({ err: error }, 'AI API error');

  if (error instanceof Anthropic.RateLimitError) {
    const retryAfter = 60; // Default retry after 60 seconds
    reply.status(429).send({
      error: 'AI service rate limit exceeded. Please try again later.',
      code: 'RATE_LIMIT',
      retryAfter,
    } as AIErrorResponse);
    return;
  }

  if (error instanceof Anthropic.AuthenticationError) {
    reply.status(500).send({
      error: 'AI service configuration error',
      code: 'AUTH_ERROR',
    } as AIErrorResponse);
    return;
  }

  if (error instanceof Anthropic.APIConnectionError) {
    reply.status(503).send({
      error: 'AI service temporarily unavailable',
      code: 'CONNECTION_ERROR',
    } as AIErrorResponse);
    return;
  }

  if (error instanceof Anthropic.APIError) {
    reply.status(502).send({
      error: 'AI service error',
      code: 'API_ERROR',
    } as AIErrorResponse);
    return;
  }

  // Unknown error
  reply.status(500).send({
    error: 'An unexpected error occurred',
    code: 'UNKNOWN_ERROR',
  } as AIErrorResponse);
}

const requestBodySchema = {
  type: 'object',
  required: ['text'],
  additionalProperties: false,
  properties: {
    text: {
      type: 'string',
      minLength: 1,
      maxLength: 5000,
      description: 'The text to process',
    },
    context: {
      type: 'object',
      description: 'Optional context for the AI',
      additionalProperties: false,
      properties: {
        employeeName: { type: 'string', maxLength: 200 },
        role: { type: 'string', maxLength: 200 },
        department: { type: 'string', maxLength: 200 },
        reviewPeriod: { type: 'string', maxLength: 100 },
        feedbackType: { type: 'string', enum: ['positive', 'constructive', 'general'] },
        competency: { type: 'string', maxLength: 200 },
        score: { type: 'number', minimum: 1, maximum: 3 },
      },
    },
  },
};

const responseSchema = {
  type: 'object',
  properties: {
    result: { type: 'string' },
    usage: {
      type: 'object',
      properties: {
        inputTokens: { type: 'number' },
        outputTokens: { type: 'number' },
        estimatedCost: { type: 'number' },
      },
    },
  },
};

const errorResponseSchema = {
  type: 'object',
  properties: {
    error: { type: 'string' },
    code: { type: 'string' },
    retryAfter: { type: 'number' },
  },
};

export const aiRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  // Check if AI is configured
  const aiEnabled = !!config.ai.apiKey;

  if (!aiEnabled) {
    fastify.log.warn('AI features disabled: ANTHROPIC_API_KEY not configured');
  }

  // Status endpoint (no auth required)
  fastify.get('/status', {
    schema: {
      description: 'Check AI feature availability',
      tags: ['AI'],
      response: {
        200: {
          type: 'object',
          properties: {
            enabled: { type: 'boolean' },
            model: { type: 'string' },
          },
        },
      },
    },
  }, async () => {
    return {
      enabled: aiEnabled,
      model: aiEnabled ? MODEL : null,
    };
  });

  // Improve goal endpoint
  fastify.post<{ Body: AIRequestBody }>('/improve-goal', {
    schema: {
      description: 'Improve a performance goal to be SMART',
      tags: ['AI'],
      security: [{ bearerAuth: [] }],
      body: requestBodySchema,
      response: {
        200: responseSchema,
        400: errorResponseSchema,
        429: errorResponseSchema,
        500: errorResponseSchema,
        503: errorResponseSchema,
      },
    },
    config: {
      rateLimit: {
        max: config.ai.rateLimitMax,
        timeWindow: config.ai.rateLimitWindow,
        keyGenerator: (request: FastifyRequest) => {
          // Rate limit per user
          return request.user?.keycloakId || request.ip;
        },
      },
    },
    preHandler: [fastify.authenticate],
  }, async (request, reply) => {
    if (!aiEnabled) {
      return reply.status(503).send({
        error: 'AI features are not enabled',
        code: 'AI_DISABLED',
      } as AIErrorResponse);
    }

    const { text, context } = request.body;

    if (!text.trim()) {
      return reply.status(400).send({
        error: 'Goal text is required',
        code: 'INVALID_INPUT',
      } as AIErrorResponse);
    }

    try {
      const prompt = buildGoalImprovementPrompt(text, context as GoalImprovementContext);
      const result = await callAnthropic(prompt, fastify);
      return result;
    } catch (error) {
      handleAnthropicError(error, reply, fastify);
      return;
    }
  });

  // Enhance feedback endpoint
  fastify.post<{ Body: AIRequestBody }>('/enhance-feedback', {
    schema: {
      description: 'Enhance performance feedback to be more constructive',
      tags: ['AI'],
      security: [{ bearerAuth: [] }],
      body: requestBodySchema,
      response: {
        200: responseSchema,
        400: errorResponseSchema,
        429: errorResponseSchema,
        500: errorResponseSchema,
        503: errorResponseSchema,
      },
    },
    config: {
      rateLimit: {
        max: config.ai.rateLimitMax,
        timeWindow: config.ai.rateLimitWindow,
        keyGenerator: (request: FastifyRequest) => {
          return request.user?.keycloakId || request.ip;
        },
      },
    },
    preHandler: [fastify.authenticate],
  }, async (request, reply) => {
    if (!aiEnabled) {
      return reply.status(503).send({
        error: 'AI features are not enabled',
        code: 'AI_DISABLED',
      } as AIErrorResponse);
    }

    const { text, context } = request.body;

    if (!text.trim()) {
      return reply.status(400).send({
        error: 'Feedback text is required',
        code: 'INVALID_INPUT',
      } as AIErrorResponse);
    }

    try {
      const prompt = buildFeedbackEnhancementPrompt(text, context as FeedbackEnhancementContext);
      const result = await callAnthropic(prompt, fastify);
      return result;
    } catch (error) {
      handleAnthropicError(error, reply, fastify);
      return;
    }
  });
};
