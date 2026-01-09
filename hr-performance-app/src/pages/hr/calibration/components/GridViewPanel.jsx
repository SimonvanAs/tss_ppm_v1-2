import { useLanguage } from '../../../../contexts/LanguageContext';
import { CalibrationEmployeeCard } from '../../../../components/calibration';

export function GridViewPanel({
  selectedCell,
  filteredItems,
  isEditable,
  expandedItemId,
  onClearSelection,
  onExpandToggle,
  onAdjust,
  onFlag,
}) {
  const { t } = useLanguage();

  if (selectedCell) {
    return (
      <div className="grid-view-panel">
        <div className="selected-cell-header">
          <h4>
            {t('pages.calibration.employees.title')} {selectedCell.replace('-', '')}
          </h4>
          <button
            className="btn btn-sm btn-ghost"
            onClick={onClearSelection}
          >
            Clear Filter
          </button>
        </div>
        {filteredItems.length === 0 ? (
          <div className="empty-state">
            <p>{t('pages.calibration.employees.noEmployees')}</p>
          </div>
        ) : (
          <div className="employee-list">
            {filteredItems.map(item => (
              <CalibrationEmployeeCard
                key={item.id}
                item={item}
                isEditable={isEditable}
                expanded={expandedItemId === item.id}
                onExpandToggle={onExpandToggle}
                onAdjust={onAdjust}
                onFlag={onFlag}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="grid-view-panel">
      <div className="grid-instructions">
        <svg viewBox="0 0 24 24" width="48" height="48" fill="#ccc">
          <path d="M13 7h-2v4H7v2h4v4h2v-4h4v-2h-4V7zm-1-5C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z" />
        </svg>
        <p>{t('pages.calibration.grid.clickToSelect')}</p>
      </div>
    </div>
  );
}
