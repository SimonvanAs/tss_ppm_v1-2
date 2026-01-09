import { useLanguage } from '../../../../contexts/LanguageContext';
import {
  CalibrationGrid,
  AnomalyAlertPanel,
  DistributionComparison,
} from '../../../../components/calibration';
import { GridViewPanel } from './GridViewPanel';
import { ListViewPanel } from './ListViewPanel';
import { ManagersViewPanel } from './ManagersViewPanel';
import { filterItemsByCell } from '../utils/calibrationHelpers';

export function SessionContent({
  session,
  items,
  distribution,
  anomalies,
  comparison,
  selectedCell,
  setSelectedCell,
  expandedItemId,
  activeTab,
  setActiveTab,
  isEditable,
  onAnomalyClick,
  onExpandToggle,
  onAdjust,
  onFlag,
}) {
  const { t } = useLanguage();
  const filteredItems = filterItemsByCell(items, selectedCell);

  return (
    <>
      {anomalies.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <AnomalyAlertPanel
            anomalies={anomalies}
            onAnomalyClick={onAnomalyClick}
          />
        </div>
      )}

      <div className="calibration-content">
        {/* Left Panel - Grid and Distribution */}
        <div className="calibration-sidebar">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">{t('pages.calibration.distribution.title')}</h3>
            </div>
            <CalibrationGrid
              items={items}
              useCalibrated={true}
              selectedCell={selectedCell}
              onCellClick={setSelectedCell}
            />
          </div>

          {distribution && (
            <div className="card" style={{ marginTop: 16 }}>
              <div className="card-header">
                <h3 className="card-title">{t('pages.calibration.comparison.title')}</h3>
              </div>
              <DistributionComparison
                original={distribution.original?.tiers || {}}
                calibrated={distribution.calibrated?.tiers || {}}
                target={session.targetDistribution}
              />
            </div>
          )}
        </div>

        {/* Right Panel - Tabs */}
        <div className="calibration-main">
          {/* Tab Navigation */}
          <div className="tab-nav" style={{ marginBottom: 16 }}>
            <button
              className={`tab-btn ${activeTab === 'grid' ? 'active' : ''}`}
              onClick={() => setActiveTab('grid')}
            >
              {t('pages.calibration.grid.title')}
            </button>
            <button
              className={`tab-btn ${activeTab === 'list' ? 'active' : ''}`}
              onClick={() => setActiveTab('list')}
            >
              {t('pages.calibration.employees.title')}
              <span className="tab-count">{filteredItems.length}</span>
            </button>
            {comparison && (
              <button
                className={`tab-btn ${activeTab === 'managers' ? 'active' : ''}`}
                onClick={() => setActiveTab('managers')}
              >
                {t('pages.calibration.comparison.title')}
                <span className="tab-count">{comparison.managers?.length || 0}</span>
              </button>
            )}
          </div>

          {/* Tab Content */}
          <div className="tab-content">
            {activeTab === 'grid' && (
              <GridViewPanel
                selectedCell={selectedCell}
                filteredItems={filteredItems}
                isEditable={isEditable}
                expandedItemId={expandedItemId}
                onClearSelection={() => setSelectedCell(null)}
                onExpandToggle={onExpandToggle}
                onAdjust={onAdjust}
                onFlag={onFlag}
              />
            )}

            {activeTab === 'list' && (
              <ListViewPanel
                items={items}
                filteredItems={filteredItems}
                selectedCell={selectedCell}
                isEditable={isEditable}
                expandedItemId={expandedItemId}
                onClearSelection={() => setSelectedCell(null)}
                onExpandToggle={onExpandToggle}
                onAdjust={onAdjust}
                onFlag={onFlag}
              />
            )}

            {activeTab === 'managers' && (
              <ManagersViewPanel comparison={comparison} />
            )}
          </div>
        </div>
      </div>
    </>
  );
}
