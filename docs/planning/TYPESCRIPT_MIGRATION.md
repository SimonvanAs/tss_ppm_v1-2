# TypeScript Migration Analysis

## Executive Summary

**Recommendation: Proceed with gradual TypeScript migration for frontend**

The backend API is already in TypeScript (34 files, ~17.5K lines). The frontend remains JavaScript/JSX (165 files, ~40K lines). Migration is recommended due to:
- No PropTypes usage = no runtime type checking
- Complex state management in contexts
- Critical business logic in utilities
- Large codebase benefits from static analysis

**Estimated Effort: Medium-Large (phased approach recommended)**

---

## Current State Analysis

### Codebase Metrics

| Layer | Files | Lines | Language | Status |
|-------|-------|-------|----------|--------|
| Backend (api/) | 34 | 17,549 | TypeScript | Already migrated |
| Frontend (hr-performance-app/src/) | 165 | 40,300 | JavaScript/JSX | Migration candidate |

### Frontend Breakdown by Directory

| Directory | Files | Lines | Complexity | Priority |
|-----------|-------|-------|------------|----------|
| pages/ | 56 | 15,634 | High (UI + state) | P2 |
| components/ | 62 | 11,334 | Medium | P3 |
| utils/ | 19 | 5,316 | High (business logic) | P1 |
| contexts/ | 10 | 3,666 | High (state management) | P1 |
| hooks/ | 8 | 1,848 | Medium | P2 |
| services/ | 2 | 1,559 | High (API layer) | P1 |
| config/ | 2 | 261 | Low | P1 |

### Key Findings

1. **No PropTypes**: Zero runtime type checking in the entire frontend
2. **JSDoc Present**: Some files have JSDoc annotations (scoring.js) that can inform types
3. **Complex State**: AuthContext, FormContext manage complex nested objects
4. **Business Logic**: Scoring calculations, competency management are type-sensitive
5. **API Integration**: Untyped API responses flow throughout the application

---

## Migration Strategy

### Recommended Approach: Incremental Migration

**Phase 1: Foundation (Week 1-2)**
- Configure TypeScript in Vite
- Add tsconfig.json with permissive settings
- Convert config files to .ts
- Create shared type definitions

**Phase 2: Core Layer (Week 3-4)**
- Convert services/api.ts (API client + types)
- Convert utils/scoring.ts
- Convert utils/competencies.ts
- Create shared types for domain objects

**Phase 3: State Management (Week 5-6)**
- Convert contexts/AuthContext.tsx
- Convert contexts/FormContext.tsx
- Convert contexts/ReviewContext.tsx
- Convert hooks to .ts/.tsx

**Phase 4: Components (Week 7-10)**
- Convert page components (largest first)
- Convert shared components
- Add prop types as interfaces

**Phase 5: Strictness (Week 11-12)**
- Enable strict mode incrementally
- Fix remaining any types
- Add missing types for third-party libs

---

## Configuration Recommendations

### Initial tsconfig.json (Permissive)

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": false,
    "noImplicitAny": false,
    "allowJs": true,
    "checkJs": false,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "isolatedModules": true,
    "noEmit": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]
    }
  },
  "include": ["src"],
  "exclude": ["node_modules", "dist"]
}
```

### Final tsconfig.json (Strict)

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "allowJs": false,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "isolatedModules": true,
    "noEmit": true
  },
  "include": ["src"],
  "exclude": ["node_modules", "dist"]
}
```

---

## High-Value Migration Candidates

### Tier 1: Highest Impact (Start Here)

| File | Lines | Reason |
|------|-------|--------|
| services/api.js | 703 | API responses flow everywhere; typed responses prevent bugs |
| utils/scoring.js | 322 | Business-critical calculations; existing JSDoc |
| utils/competencies.js | 846 | Complex data structures; static data |
| contexts/AuthContext.jsx | 428 | User object used throughout app |
| config/auth.js | 191 | Role enums, config objects |

### Tier 2: High Impact

| File | Lines | Reason |
|------|-------|--------|
| contexts/FormContext.jsx | ~400 | Complex nested form state |
| utils/docxGenerator.js | 585 | Complex data transformation |
| hooks/useVoiceInput.js | ~200 | State machine-like logic |

### Tier 3: Large Components

| File | Lines | Reason |
|------|-------|--------|
| pages/admin/FunctionTitles.jsx | 906 | Large admin page |
| pages/TeamOverview.jsx | 703 | Complex team display |
| pages/admin/TeamsManagement.jsx | 643 | Admin CRUD |

---

## Type Definitions to Create

### Domain Types (src/types/domain.ts)

```typescript
// User & Auth
export enum UserRole {
  EMPLOYEE = 'EMPLOYEE',
  MANAGER = 'MANAGER',
  HR = 'HR',
  ADMIN = 'ADMIN'
}

export interface User {
  id: string;
  keycloakId: string;
  email: string;
  firstName: string;
  lastName: string;
  displayName: string;
  role: UserRole;
  roles: string[];
  opcoId?: string;
  opco?: OpCo;
  functionTitle?: FunctionTitle;
  tovLevel?: TovLevel;
  manager?: UserSummary;
  directReports: UserSummary[];
}

// Reviews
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
  goals: Goal[];
  competencyScores: CompetencyScore[];
}

// Goals
export enum GoalType {
  STANDARD = 'STANDARD',
  KAR = 'KAR',
  SCF = 'SCF'
}

export interface Goal {
  id: string;
  title: string;
  description?: string;
  goalType: GoalType;
  weight: number;
  score?: 1 | 2 | 3;
  scfValue?: 'PASS' | 'FAIL';
}

// Competencies
export interface Competency {
  id: string;
  category: string;
  subcategory: string;
  title: LocalizedString;
  indicators: LocalizedStringArray;
  tovLevelCode: 'A' | 'B' | 'C' | 'D';
}

export interface LocalizedString {
  en: string;
  nl: string;
  es: string;
}
```

### API Types (src/types/api.ts)

```typescript
export interface ApiResponse<T> {
  data?: T;
  error?: ApiError;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiError {
  message: string;
  status: number;
  details?: Record<string, string[]>;
}
```

---

## Dependencies to Add

```json
{
  "devDependencies": {
    "typescript": "^5.4.0",
    "@types/file-saver": "^2.0.7",
    "@types/uuid": "^9.0.8"
  }
}
```

Note: `@types/react` and `@types/react-dom` already present.

---

## Effort Estimation

| Phase | Scope | Effort | Risk |
|-------|-------|--------|------|
| 1. Foundation | Config, types setup | 2-3 days | Low |
| 2. Core Layer | Services, utils | 5-7 days | Medium |
| 3. State Management | Contexts, hooks | 4-5 days | Medium |
| 4. Components | 118 files | 15-20 days | Low |
| 5. Strictness | Type hardening | 5-7 days | Medium |

**Total: 6-8 weeks for complete migration**

### Parallel Development Note

During migration, .js and .ts/.tsx files can coexist. No need for "big bang" migration. Each file can be converted independently as it's modified.

---

## Risks and Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Breaking changes | High | Incremental migration, extensive tests |
| Third-party lib types | Medium | Use @types packages or declare modules |
| Build time increase | Low | tsconfig exclude patterns |
| Team learning curve | Medium | Start with permissive config |
| Test file conversion | Medium | Can leave tests as .jsx initially |

---

## Success Metrics

1. **Type Coverage**: Target 80% by end of Phase 4
2. **Runtime Errors**: Reduction in undefined/null runtime errors
3. **Developer Experience**: IDE autocomplete for API responses
4. **Build Stability**: Zero type errors in CI

---

## Recommendation

**Start with Phase 1 + api.js conversion as proof of concept.**

The API client (services/api.js) provides the highest ROI:
- Typed API responses flow to every component
- Auto-complete for all API methods
- Compile-time validation of request payloads
- Single point of entry for backend data

Once api.ts is converted with proper response types, the benefits propagate naturally as components are updated to use the typed API.
