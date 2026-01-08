import { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useForm } from '../contexts/FormContext';
import { useWhisperContext } from '../contexts/WhisperContext';
import { useAuth } from '../contexts/AuthContext';
import { DevRoleSwitcher } from './DevRoleSwitcher';
import './Header.css';

export function Header({ onMenuClick, showMenuButton = false }) {
  const { activeBackend, setActiveBackend, isModelLoading } = useWhisperContext();
  const { t, language, setLanguage, languageNames, availableLanguages } = useLanguage();
  const { progress, updateFormData } = useForm();
  const { user, logout, isAuthenticated } = useAuth();

  // Save status from ReviewContext (when on review form page)
  const [saveStatus, setSaveStatus] = useState(null);

  useEffect(() => {
    const handleSaveStatus = (e) => {
      setSaveStatus(e.detail);
    };

    window.addEventListener('review-save-status', handleSaveStatus);
    return () => {
      window.removeEventListener('review-save-status', handleSaveStatus);
      setSaveStatus(null);
    };
  }, []);

  const getProgressColor = () => {
    if (progress < 50) return '#DC3545';
    if (progress < 80) return '#FFA500';
    return '#28A745';
  };

  return (
    <header className="header" role="banner">
      <div className="header-content">
        <div className="header-left">
          {showMenuButton && (
            <button
              className="header-menu-button"
              onClick={onMenuClick}
              aria-label={t('sidebar.openMenu')}
            >
              <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
                <path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z"/>
              </svg>
            </button>
          )}
          <img src="/TSS_logo.png" alt="Total Specific Solutions" className="header-logo" />
          <h1 className="header-title">{t('app.title')}</h1>
        </div>

        <div className="header-center">
          {/* Show save status when on review form, otherwise show progress */}
          {saveStatus ? (
            <div className="header-save-status">
              {/* Aria-live region for save status announcements */}
              <div
                className="sr-only"
                role="status"
                aria-live="polite"
                aria-atomic="true"
              >
                {saveStatus.saving && t('review.saving')}
                {!saveStatus.saving && saveStatus.saved && t('review.saved')}
                {!saveStatus.saving && saveStatus.dirty && t('review.unsaved')}
              </div>
              {/* Aria-live region for errors - assertive for immediate attention */}
              {saveStatus.error && (
                <div
                  className="sr-only"
                  role="alert"
                  aria-live="assertive"
                >
                  {t('review.saveFailed')}
                </div>
              )}

              {saveStatus.saving && (
                <span className="save-status-indicator saving" aria-hidden="true">
                  <span className="save-spinner" />
                  {t('review.saving')}
                </span>
              )}
              {!saveStatus.saving && saveStatus.dirty && (
                <span className="save-status-indicator unsaved" aria-hidden="true">
                  {t('review.unsaved')}
                </span>
              )}
              {!saveStatus.saving && saveStatus.saved && (
                <span className="save-status-indicator saved" aria-hidden="true">
                  ✓ {t('review.saved')}
                </span>
              )}
              {saveStatus.error && (
                <span className="save-status-indicator error" aria-hidden="true">
                  ⚠ {t('review.saveFailed')}
                </span>
              )}
            </div>
          ) : (
            <div className="progress-container">
              <div
                className="progress-bar"
                role="progressbar"
                aria-valuenow={progress}
                aria-valuemin="0"
                aria-valuemax="100"
                aria-label={`${t('app.progress')}: ${progress}%`}
              >
                <div
                  className="progress-fill"
                  style={{
                    width: `${progress}%`,
                    backgroundColor: getProgressColor()
                  }}
                />
              </div>
              <span className="progress-text" aria-hidden="true">{progress}% {t('app.progress')}</span>
            </div>
          )}
        </div>

        <div className="header-right">
          <DevRoleSwitcher />
          <div className="language-version-container">
            <div className="language-selector-wrapper">
              {availableLanguages.map(lang => (
                <button
                  key={lang}
                  className={`language-flag-button ${language === lang ? 'active' : ''}`}
                  onClick={() => {
                    setLanguage(lang);
                    updateFormData({ language: lang });
                  }}
                  title={languageNames[lang]}
                  aria-label={languageNames[lang]}
                >
                  {lang === 'en' && (
                    <svg className="flag-icon" viewBox="0 0 60 30" width="24" height="12">
                      <clipPath id="gb-s"><path d="M0,0 v30 h60 v-30 z"/></clipPath>
                      <clipPath id="gb-t"><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z"/></clipPath>
                      <g clipPath="url(#gb-s)">
                        <path d="M0,0 v30 h60 v-30 z" fill="#012169"/>
                        <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6"/>
                        <path d="M0,0 L60,30 M60,0 L0,30" clipPath="url(#gb-t)" stroke="#C8102E" strokeWidth="4"/>
                        <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10"/>
                        <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6"/>
                      </g>
                    </svg>
                  )}
                  {lang === 'nl' && (
                    <svg className="flag-icon" viewBox="0 0 9 6" width="24" height="16">
                      <rect fill="#21468B" width="9" height="6"/>
                      <rect fill="#FFF" width="9" height="4"/>
                      <rect fill="#AE1C28" width="9" height="2"/>
                    </svg>
                  )}
                  {lang === 'es' && (
                    <svg className="flag-icon" viewBox="0 0 750 500" width="24" height="16">
                      <rect width="750" height="500" fill="#c60b1e"/>
                      <rect width="750" height="250" y="125" fill="#ffc400"/>
                    </svg>
                  )}
                </button>
              ))}
            </div>
            <span className="version-label">TSS PPM generator v2.0.0</span>
          </div>

          {isAuthenticated && user && (
            <div className="user-menu">
              <span className="user-name" title={user.email}>
                {user.displayName || user.email}
              </span>
              <span className="user-role">{user.role}</span>
              <button
                className="logout-button"
                onClick={() => logout()}
                title="Logout"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="session-bar">
        <div className="dictation-toggle">
          <label className="toggle-label">
            <span className="toggle-text">{t('voice.browserDictation')}</span>
            <div className="toggle-switch-wrapper">
              <input
                type="checkbox"
                className="toggle-input"
                checked={activeBackend === 'browser'}
                onChange={(e) => setActiveBackend(e.target.checked ? 'browser' : 'server')}
              />
              <span className={`toggle-switch ${isModelLoading ? 'loading' : ''}`}></span>
            </div>
          </label>
        </div>
      </div>
    </header>
  );
}
