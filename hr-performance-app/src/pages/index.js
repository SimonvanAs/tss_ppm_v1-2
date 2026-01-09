// Main pages (all users)
export { Dashboard, MyReviews } from './main';

// Manager pages
export { Team, Approvals, NineGrid } from './manager';
// Legacy export for backwards compatibility
export { Team as TeamOverview } from './manager';

// HR pages
export { AllReviews, Calibration, Reports } from './hr';
// Legacy exports for backwards compatibility
export { Calibration as CalibrationList } from './hr';
export { Reports as AnalyticsDashboard } from './hr';

// Shared pages
export { ReviewDetail, NotFound } from './shared';
// Legacy export for backwards compatibility
export { ReviewDetail as ReviewForm } from './shared';

// Legacy pages (still at root level)
export { NewReview } from './NewReview';
export { HRDashboard } from './HRDashboard';
export { HistoryDashboard } from './HistoryDashboard';

// Calibration session pages (remaining at root)
export { CalibrationSession } from './CalibrationSession';
export { CalibrationReport } from './CalibrationReport';

// Admin pages
export {
  AdminLayout,
  AdminDashboard,
  UserManagement,
  OrgChart,
  TeamsManagement,
  FunctionTitles,
  TovLevels,
  Competencies,
  OpCoManagement,
  GlobalDashboard,
  ImportReviews,
  ImportEmployees,
  StartNewYear,
  WorkflowSettings,
  BrandingSettings,
} from './admin';
