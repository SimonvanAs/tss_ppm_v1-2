import { useOpCo } from '../../contexts/OpCoContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAuth } from '../../contexts/AuthContext';
import './OpCoSelector.css';

/**
 * OpCo Selector dropdown for users with multi-OpCo access
 * Only visible when user has groupAccess=true
 */
export function OpCoSelector({ collapsed }) {
  const { t } = useLanguage();
  const { hasRole } = useAuth();
  const {
    opcos,
    selectedOpCoId,
    selectedOpCo,
    isLoading,
    hasMultiOpCoAccess,
    selectOpCo,
    ALL_OPCOS_VALUE,
  } = useOpCo();

  // Only show for users with multi-OpCo access
  if (!hasMultiOpCoAccess) {
    return null;
  }

  // Check if user can see "All OpCos" option (Admin only)
  const canViewAllOpCos = hasRole('ADMIN');

  const handleChange = (e) => {
    selectOpCo(e.target.value);
  };

  // Collapsed state shows only icon
  if (collapsed) {
    return (
      <div className="opco-selector collapsed" title={selectedOpCo?.displayName || t('opco.select')}>
        <div className="opco-selector-icon">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
            <path d="M12 7V3H2v18h20V7H12zM6 19H4v-2h2v2zm0-4H4v-2h2v2zm0-4H4V9h2v2zm0-4H4V5h2v2zm4 12H8v-2h2v2zm0-4H8v-2h2v2zm0-4H8V9h2v2zm0-4H8V5h2v2zm10 12h-8v-2h2v-2h-2v-2h2v-2h-2V9h8v10zm-2-8h-2v2h2v-2zm0 4h-2v2h2v-2z"/>
          </svg>
        </div>
      </div>
    );
  }

  return (
    <div className="opco-selector">
      <label className="opco-selector-label">{t('opco.label')}</label>
      <div className="opco-selector-dropdown">
        <select
          value={selectedOpCoId || ''}
          onChange={handleChange}
          disabled={isLoading}
          aria-label={t('opco.select')}
        >
          {isLoading ? (
            <option value="">{t('common.loading')}</option>
          ) : (
            <>
              {opcos.map((opco) => (
                <option key={opco.id} value={opco.id}>
                  {opco.displayName || opco.name}
                </option>
              ))}
              {canViewAllOpCos && opcos.length > 1 && (
                <>
                  <option disabled>───────────</option>
                  <option value={ALL_OPCOS_VALUE}>{t('opco.allOpCos')}</option>
                </>
              )}
            </>
          )}
        </select>
        <span className="opco-selector-arrow">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
            <path d="M7 10l5 5 5-5z"/>
          </svg>
        </span>
      </div>
    </div>
  );
}

export default OpCoSelector;
