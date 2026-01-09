/**
 * Scoring utility functions - TypeScript version
 * Proof of concept for TypeScript migration
 */

import type {
  Goal,
  GoalType,
  ScfValue,
  TovLevelCode,
  GridPosition,
  CompetencyScores,
  BehaviorScores,
  WhatScoreResult,
  CompetencyScoreResult,
  FormData,
  ValidationResult,
  Score
} from '../types/domain';

// ===========================================
// Constants
// ===========================================

/**
 * Goal types for WHAT-axis
 */
export const GOAL_TYPES: Record<string, GoalType> = {
  STANDARD: 'STANDARD',
  KAR: 'KAR',
  SCF: 'SCF'
} as const;

/**
 * SCF (Security Control Framework) pass/fail values
 */
export const SCF_VALUES: Record<string, ScfValue> = {
  PASS: 'PASS',
  FAIL: 'FAIL'
} as const;

// ===========================================
// WHAT-Axis Scoring
// ===========================================

/**
 * Calculate WHAT-axis score (weighted average of goals)
 * Includes SCF VETO rule: if any SCF objective is FAIL, WHAT score = 1.00
 */
export function calculateWhatScore(goals: Goal[]): WhatScoreResult | null {
  // Check for SCF VETO first
  const scfGoals = goals.filter(
    (g) => g.goalType === GOAL_TYPES.SCF && g.title?.trim()
  );
  const hasScfVeto = scfGoals.some((g) => g.scfValue === SCF_VALUES.FAIL);

  // If SCF VETO triggered, return 1.00
  if (hasScfVeto) {
    return { score: 1.0, hasScfVeto: true };
  }

  // Filter out SCF goals from weighted calculation (they don't have weights)
  const validGoals = goals.filter(
    (g) =>
      g.goalType !== GOAL_TYPES.SCF && g.title?.trim() && g.score && g.weight
  );

  if (validGoals.length === 0) return null;

  const totalWeight = validGoals.reduce(
    (sum, g) => sum + Number(g.weight),
    0
  );

  if (totalWeight === 0) return null;

  const weightedSum = validGoals.reduce((sum, g) => {
    return sum + Number(g.score) * Number(g.weight);
  }, 0);

  return { score: weightedSum / totalWeight, hasScfVeto: false };
}

/**
 * Get just the WHAT score number (for backward compatibility)
 */
export function getWhatScoreValue(goals: Goal[]): number | null {
  const result = calculateWhatScore(goals);
  return result ? result.score : null;
}

// ===========================================
// HOW-Axis Scoring
// ===========================================

/**
 * Calculate HOW-axis score with VETO rule
 * If any competency score = 1, HOW Score = 1.00
 * Otherwise, average of all 6 competency scores
 */
export function calculateHowScore(
  competencyScores: CompetencyScores
): number | null {
  const scores = Object.values(competencyScores).filter(
    (s): s is number => s !== null && s !== undefined
  );

  if (scores.length !== 6) return null;

  // VETO RULE: If any score is 1, HOW Score = 1.00
  if (scores.some((s) => Number(s) === 1)) {
    return 1.0;
  }

  const sum = scores.reduce((acc, s) => acc + Number(s), 0);
  return sum / 6;
}

// ===========================================
// Grid Position Mapping
// ===========================================

/**
 * Map TOV-Level to grid position (for 3x3 grid)
 * A=1, B=2, C=3, D=3
 */
export function mapLevelToGrid(level: TovLevelCode | null | undefined): GridPosition | null {
  if (!level) return null;
  const mapping: Record<TovLevelCode, GridPosition> = {
    A: 1,
    B: 2,
    C: 3,
    D: 3
  };
  return mapping[level] ?? null;
}

/**
 * Round WHAT score to grid position
 */
export function roundToGridPosition(score: number | null | undefined): GridPosition | null {
  if (score === null || score === undefined) return null;
  const rounded = Math.round(score);
  // Clamp to valid grid position
  return Math.max(1, Math.min(3, rounded)) as GridPosition;
}

/**
 * Get grid cell color based on position
 */
export function getGridColor(
  whatPos: GridPosition | null,
  howPos: GridPosition | null
): string {
  if (!whatPos || !howPos) return '#E5E7EB'; // gray

  const colorMap: Record<string, string> = {
    '1-1': '#DC3545', // Red
    '1-2': '#FFA500', // Orange
    '1-3': '#FFA500', // Orange
    '2-1': '#FFA500', // Orange
    '2-2': '#28A745', // Green
    '2-3': '#28A745', // Green
    '3-1': '#FFA500', // Orange
    '3-2': '#28A745', // Green
    '3-3': '#1B5E20' // Dark Green
  };

  return colorMap[`${whatPos}-${howPos}`] || '#E5E7EB';
}

// ===========================================
// Weight Validation
// ===========================================

/**
 * Validate weights sum to 100%
 */
export function validateWeights(goals: Goal[]): boolean {
  const goalsWithContent = goals.filter((g) => g.title.trim());
  if (goalsWithContent.length === 0) return true;

  const totalWeight = goalsWithContent.reduce(
    (sum, g) => sum + (Number(g.weight) || 0),
    0
  );
  return Math.abs(totalWeight - 100) < 0.01;
}

/**
 * Calculate total weight of goals
 */
export function calculateTotalWeight(goals: Goal[]): number {
  return goals
    .filter((g) => g.title.trim())
    .reduce((sum, g) => sum + (Number(g.weight) || 0), 0);
}

// ===========================================
// Form Validation
// ===========================================

/**
 * Check if form is complete and ready for download
 */
export function validateForm(formData: FormData): ValidationResult {
  const errors: string[] = [];

  // Employee info validation
  if (!formData.employeeName?.trim()) {
    errors.push('employeeName');
  }
  if (!formData.functionTitle) {
    errors.push('functionTitle');
  }
  if (!formData.businessUnit?.trim()) {
    errors.push('businessUnit');
  }
  if (!formData.tovLevel) {
    errors.push('tovLevel');
  }
  if (!formData.reviewDate) {
    errors.push('reviewDate');
  }

  // Goals validation
  const goalsWithContent = formData.goals?.filter((g) => g.title.trim()) || [];

  if (goalsWithContent.length === 0) {
    errors.push('goals');
  } else {
    // Check all goals with content have scores and weights
    const allScored = goalsWithContent.every((g) => g.score);
    const allWeighted = goalsWithContent.every((g) => g.weight > 0);

    if (!allScored) errors.push('goalScores');
    if (!allWeighted) errors.push('goalWeights');

    // Check weights sum to 100%
    if (formData.goals && !validateWeights(formData.goals)) {
      errors.push('weightSum');
    }
  }

  // Competencies validation
  if (formData.tovLevel) {
    const competencyScores = formData.competencyScores || {};
    const scores = Object.values(competencyScores).filter(
      (s) => s !== null && s !== undefined
    );
    if (scores.length !== 6) {
      errors.push('competencies');
    }
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

// ===========================================
// Progress Calculation
// ===========================================

/**
 * Calculate progress percentage
 */
export function calculateProgress(formData: FormData): number {
  let progress = 0;

  // Employee info (30%)
  const employeeFields: (keyof FormData)[] = [
    'employeeName',
    'functionTitle',
    'businessUnit',
    'tovLevel',
    'reviewDate'
  ];
  const filledEmployeeFields = employeeFields.filter((field) =>
    formData[field]?.toString().trim()
  );
  progress += (filledEmployeeFields.length / employeeFields.length) * 30;

  // Goals (30%)
  const goalsWithContent = formData.goals?.filter((g) => g.title.trim()) || [];
  if (goalsWithContent.length > 0) {
    const scoredGoals = goalsWithContent.filter((g) => g.score);
    const weightedGoals = goalsWithContent.filter((g) => g.weight > 0);
    const validWeights = formData.goals ? validateWeights(formData.goals) : false;

    const goalProgress =
      (scoredGoals.length / goalsWithContent.length) * 10 +
      (weightedGoals.length / goalsWithContent.length) * 10 +
      (validWeights ? 10 : 0);
    progress += goalProgress;
  }

  // Competencies (20%)
  if (formData.tovLevel) {
    const competencyScores = formData.competencyScores || {};
    const scores = Object.values(competencyScores).filter(
      (s) => s !== null && s !== undefined
    );
    progress += (scores.length / 6) * 20;
  }

  // Summary (20%)
  if (formData.summary?.trim()) {
    progress += 20;
  }

  return Math.round(progress);
}

// ===========================================
// KAR/Standard Weight Calculation
// ===========================================

/**
 * Calculate KAR objectives weight
 */
export function calculateKarWeight(goals: Goal[]): number {
  return goals
    .filter((g) => g.goalType === GOAL_TYPES.KAR && g.title?.trim())
    .reduce((sum, g) => sum + (Number(g.weight) || 0), 0);
}

/**
 * Calculate standard goals weight
 */
export function calculateStandardWeight(goals: Goal[]): number {
  return goals
    .filter((g) => g.goalType !== GOAL_TYPES.KAR && g.title?.trim())
    .reduce((sum, g) => sum + (Number(g.weight) || 0), 0);
}

// ===========================================
// Competency Behavior Scoring
// ===========================================

/**
 * Calculate competency score from individual behavior scores
 */
export function calculateCompetencyScoreFromBehaviors(
  behaviorScores: BehaviorScores | null | undefined,
  behaviorCount: number
): CompetencyScoreResult | null {
  if (!behaviorScores) return null;

  const scores = Object.values(behaviorScores).filter(
    (s): s is number => s !== null && s !== undefined
  );

  // All behaviors must be scored
  if (scores.length !== behaviorCount) return null;

  // Calculate average
  const average = scores.reduce((sum, s) => sum + Number(s), 0) / scores.length;

  // Round to nearest integer (1, 2, or 3)
  const roundedScore = Math.round(average);

  // Check for veto (any 1 makes competency = 1)
  const hasVeto = scores.some((s) => Number(s) === 1);

  const finalScore = hasVeto ? 1 : Math.max(1, Math.min(3, roundedScore));

  return {
    score: finalScore as Score,
    hasVeto,
    average: Number(average.toFixed(2))
  };
}

/**
 * Check if all behaviors are scored for a competency
 */
export function areBehaviorsComplete(
  behaviorScores: BehaviorScores | null | undefined,
  behaviorCount: number
): boolean {
  if (!behaviorScores) return false;
  const scores = Object.values(behaviorScores).filter(
    (s) => s !== null && s !== undefined
  );
  return scores.length === behaviorCount;
}
