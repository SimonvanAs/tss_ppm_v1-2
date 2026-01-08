export interface GoalImprovementContext {
  employeeName?: string;
  role?: string;
  department?: string;
  reviewPeriod?: string;
}

export function buildGoalImprovementPrompt(
  goalText: string,
  context: GoalImprovementContext = {}
): string {
  const contextLines: string[] = [];

  if (context.employeeName) {
    contextLines.push(`Employee: ${context.employeeName}`);
  }
  if (context.role) {
    contextLines.push(`Role: ${context.role}`);
  }
  if (context.department) {
    contextLines.push(`Department: ${context.department}`);
  }
  if (context.reviewPeriod) {
    contextLines.push(`Review Period: ${context.reviewPeriod}`);
  }

  const contextSection = contextLines.length > 0
    ? `\n\nContext:\n${contextLines.join('\n')}`
    : '';

  return `You are an HR expert helping improve performance goal descriptions. Your task is to enhance the following goal to make it SMART (Specific, Measurable, Achievable, Relevant, Time-bound).

Original Goal:
"${goalText}"${contextSection}

Please provide an improved version of this goal that:
1. Is specific and clearly defines what needs to be accomplished
2. Includes measurable criteria or metrics where appropriate
3. Is realistic and achievable
4. Aligns with professional development
5. Has clear timeframes or milestones if applicable

Respond with ONLY the improved goal text, without any preamble or explanation. Keep the tone professional but accessible.`;
}
