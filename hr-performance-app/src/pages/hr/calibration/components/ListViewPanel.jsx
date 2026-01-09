import { useLanguage } from '../../../../contexts/LanguageContext';
import { CalibrationEmployeeCard } from '../../../../components/calibration';

export function ListViewPanel({
  items,
  filteredItems,
  selectedCell,
  isEditable,
  expandedItemId,
  onClearSelection,
  onExpandToggle,
  onAdjust,
  onFlag,
}) {
  const { t } = useLanguage();

  return (
    <div className="list-view-panel">
      <div className="list-header">
        <span className="list-count">
          {filteredItems.length} {t('pages.calibration.grid.employees')}
          {items.filter(i => i.isAdjusted).length > 0 && (
            <span className="adjusted-count">
              ({items.filter(i => i.isAdjusted).length} {t('pages.calibration.grid.adjusted')})
            </span>
          )}
        </span>
        {selectedCell && (
          <button
            className="btn btn-sm btn-ghost"
            onClick={onClearSelection}
          >
            Show All
          </button>
        )}
      </div>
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
    </div>
  );
}
