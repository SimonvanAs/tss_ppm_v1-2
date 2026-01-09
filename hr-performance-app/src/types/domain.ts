/**
 * Domain type definitions for TSS PPM application
 */

// ===========================================
// Enums
// ===========================================

export type UserRole = 'EMPLOYEE' | 'MANAGER' | 'HR' | 'ADMIN';

export type GoalType = 'STANDARD' | 'KAR' | 'SCF';

export type ScfValue = 'PASS' | 'FAIL';

export type TovLevelCode = 'A' | 'B' | 'C' | 'D';

export type Score = 1 | 2 | 3;

export type GridPosition = 1 | 2 | 3;

// ===========================================
// Goal Types
// ===========================================

export interface Goal {
  id?: string;
  title: string;
  description?: string;
  goalType: GoalType | string;
  weight: number;
  score?: Score | number | null;
  scfValue?: ScfValue | string | null;
}

export interface WhatScoreResult {
  score: number;
  hasScfVeto: boolean;
}

// ===========================================
// Competency Types
// ===========================================

export type CompetencyScores = Record<string, Score | number | null>;

export interface BehaviorScores {
  [index: number]: Score | number | null;
}

export interface CompetencyScoreResult {
  score: Score;
  hasVeto: boolean;
  average: number;
}

// ===========================================
// Form Data Types
// ===========================================

export interface FormData {
  employeeName?: string;
  functionTitle?: string;
  businessUnit?: string;
  tovLevel?: TovLevelCode;
  reviewDate?: string;
  goals?: Goal[];
  competencyScores?: CompetencyScores;
  summary?: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

// ===========================================
// User Types
// ===========================================

export interface UserSummary {
  id: string;
  displayName: string;
  email?: string;
}

export interface OpCo {
  id: string;
  name: string;
  displayName: string;
}

export interface FunctionTitle {
  id: string;
  name: string;
  description?: string;
}

export interface TovLevel {
  id: string;
  code: TovLevelCode;
  name: string;
  description?: string;
}

export interface User {
  id?: string;
  keycloakId: string;
  email: string;
  firstName: string;
  lastName: string;
  displayName: string;
  role: UserRole | string;
  roles: string[];
  opcoId?: string;
  opco?: OpCo;
  functionTitle?: FunctionTitle;
  tovLevel?: TovLevel;
  manager?: UserSummary;
  directReports: UserSummary[];
}

// ===========================================
// Review Types
// ===========================================

export type ReviewStatus =
  | 'GOAL_SETTING'
  | 'MID_YEAR_SELF'
  | 'MID_YEAR_MANAGER'
  | 'MID_YEAR_COMPLETE'
  | 'END_YEAR_SELF'
  | 'END_YEAR_REVIEW'
  | 'COMPLETED';

export interface Review {
  id: string;
  year: number;
  status: ReviewStatus;
  employeeId: string;
  employee: UserSummary;
  whatScoreMidYear?: number;
  howScoreMidYear?: number;
  whatScoreEndYear?: number;
  howScoreEndYear?: number;
  updatedAt: string;
}

// ===========================================
// Localization Types
// ===========================================

export interface LocalizedString {
  en: string;
  nl: string;
  es: string;
}

export type LocalizedStringArray = {
  en: string[];
  nl: string[];
  es: string[];
};

// ===========================================
// Competency Definition Types
// ===========================================

export interface CompetencyDefinition {
  id: string;
  category: string;
  subcategory: string;
  title: LocalizedString;
  indicators: LocalizedStringArray;
}

export type CompetencyFramework = Record<TovLevelCode, CompetencyDefinition[]>;
