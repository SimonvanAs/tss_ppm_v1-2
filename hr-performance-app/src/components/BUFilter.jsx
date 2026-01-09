import { useState, useEffect, useRef, useCallback } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useOpCo } from '../contexts/OpCoContext';
import { adminApi } from '../services/api';
import './BUFilter.css';

const BU_FILTER_STORAGE_KEY = 'tss-ppm-bu-filter';

/**
 * Multi-select Business Unit filter component
 * - Fetches available BUs from API
 * - Persists selection in sessionStorage
 * - Resets when OpCo context changes
 */
export function BUFilter({ selectedBUs, onBUChange, disabled = false }) {
  const { t } = useLanguage();
  const { selectedOpCoId } = useOpCo();
  const [businessUnits, setBusinessUnits] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const previousOpCoRef = useRef(selectedOpCoId);

  // Fetch business units
  useEffect(() => {
    const fetchBusinessUnits = async () => {
      try {
        setIsLoading(true);
        const data = await adminApi.getBusinessUnits();
        setBusinessUnits(data.businessUnits || data || []);
      } catch (err) {
        console.error('Failed to fetch business units:', err);
        setBusinessUnits([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchBusinessUnits();
  }, [selectedOpCoId]);

  // Reset filter when OpCo changes
  useEffect(() => {
    if (previousOpCoRef.current !== selectedOpCoId && previousOpCoRef.current !== undefined) {
      onBUChange([]);
      sessionStorage.removeItem(BU_FILTER_STORAGE_KEY);
    }
    previousOpCoRef.current = selectedOpCoId;
  }, [selectedOpCoId, onBUChange]);

  // Load saved selection from sessionStorage on mount
  useEffect(() => {
    const saved = sessionStorage.getItem(BU_FILTER_STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          onBUChange(parsed);
        }
      } catch (e) {
        // Invalid JSON, ignore
      }
    }
  }, []);

  // Save selection to sessionStorage when it changes
  useEffect(() => {
    if (selectedBUs.length > 0) {
      sessionStorage.setItem(BU_FILTER_STORAGE_KEY, JSON.stringify(selectedBUs));
    } else {
      sessionStorage.removeItem(BU_FILTER_STORAGE_KEY);
    }
  }, [selectedBUs]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToggle = useCallback((buId) => {
    const newSelection = selectedBUs.includes(buId)
      ? selectedBUs.filter(id => id !== buId)
      : [...selectedBUs, buId];
    onBUChange(newSelection);
  }, [selectedBUs, onBUChange]);

  const handleSelectAll = useCallback(() => {
    onBUChange(businessUnits.map(bu => bu.id));
  }, [businessUnits, onBUChange]);

  const handleClearAll = useCallback(() => {
    onBUChange([]);
  }, [onBUChange]);

  const getDisplayText = () => {
    if (selectedBUs.length === 0) {
      return t('common.all') || 'All BUs';
    }
    if (selectedBUs.length === businessUnits.length) {
      return t('common.all') || 'All BUs';
    }
    if (selectedBUs.length === 1) {
      const bu = businessUnits.find(b => b.id === selectedBUs[0]);
      return bu?.name || '1 BU';
    }
    return `${selectedBUs.length} ${t('pages.calibration.businessUnit') || 'BUs'}`;
  };

  if (isLoading) {
    return (
      <div className="bu-filter-container">
        <div className="filter-select bu-filter-trigger" style={{ opacity: 0.6 }}>
          {t('common.loading') || 'Loading...'}
        </div>
      </div>
    );
  }

  if (businessUnits.length === 0) {
    return null;
  }

  return (
    <div className="bu-filter-container" ref={dropdownRef}>
      <button
        type="button"
        className={`filter-select bu-filter-trigger ${isOpen ? 'open' : ''}`}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
      >
        <span className="bu-filter-text">{getDisplayText()}</span>
        <svg
          className={`bu-filter-chevron ${isOpen ? 'open' : ''}`}
          viewBox="0 0 12 12"
          width="12"
          height="12"
        >
          <path fill="currentColor" d="M6 9L1 4h10z"/>
        </svg>
      </button>

      {isOpen && (
        <div className="bu-filter-dropdown" role="listbox" aria-multiselectable="true">
          <div className="bu-filter-actions">
            <button
              type="button"
              className="bu-filter-action-btn"
              onClick={handleSelectAll}
            >
              {t('common.selectAll') || 'Select All'}
            </button>
            <button
              type="button"
              className="bu-filter-action-btn"
              onClick={handleClearAll}
            >
              {t('common.clearAll') || 'Clear All'}
            </button>
          </div>
          <div className="bu-filter-divider" />
          <div className="bu-filter-options">
            {businessUnits.map(bu => (
              <label
                key={bu.id}
                className={`bu-filter-option ${selectedBUs.includes(bu.id) ? 'selected' : ''}`}
                role="option"
                aria-selected={selectedBUs.includes(bu.id)}
              >
                <input
                  type="checkbox"
                  checked={selectedBUs.includes(bu.id)}
                  onChange={() => handleToggle(bu.id)}
                  className="bu-filter-checkbox"
                />
                <span className="bu-filter-option-text">{bu.name}</span>
                {selectedBUs.includes(bu.id) && (
                  <svg className="bu-filter-check" viewBox="0 0 16 16" width="14" height="14">
                    <path fill="currentColor" d="M13.78 4.22a.75.75 0 010 1.06l-7.25 7.25a.75.75 0 01-1.06 0L2.22 9.28a.75.75 0 011.06-1.06L6 10.94l6.72-6.72a.75.75 0 011.06 0z"/>
                  </svg>
                )}
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default BUFilter;
