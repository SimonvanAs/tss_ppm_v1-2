export interface FeedbackEnhancementContext {
  feedbackType?: 'positive' | 'constructive' | 'general';
  employeeName?: string;
  competency?: string;
  score?: number;
}

export function buildFeedbackEnhancementPrompt(
  feedbackText: string,
  context: FeedbackEnhancementContext = {}
): string {
  const contextLines: string[] = [];

  if (context.feedbackType) {
    contextLines.push(`Feedback Type: ${context.feedbackType}`);
  }
  if (context.employeeName) {
    contextLines.push(`Employee: ${context.employeeName}`);
  }
  if (context.competency) {
    contextLines.push(`Competency: ${context.competency}`);
  }
  if (context.score !== undefined) {
    contextLines.push(`Score: ${context.score}/3`);
  }

  const contextSection = contextLines.length > 0
    ? `\n\nContext:\n${contextLines.join('\n')}`
    : '';

  return `You are an HR expert helping managers write effective performance feedback. Your task is to enhance the following feedback to be more constructive, specific, and actionable.

Original Feedback:
"${feedbackText}"${contextSection}

Please provide an improved version of this feedback that:
1. Is specific with concrete examples or behaviors
2. Is constructive and focuses on growth
3. Provides actionable suggestions where appropriate
4. Maintains a professional and supportive tone
5. Balances recognition of strengths with areas for improvement

Respond with ONLY the improved feedback text, without any preamble or explanation. Keep the tone professional, supportive, and encouraging.`;
}
