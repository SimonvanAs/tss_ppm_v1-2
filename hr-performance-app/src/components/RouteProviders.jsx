import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { LanguageProvider } from '../contexts/LanguageContext';
import { FormProvider } from '../contexts/FormContext';
import { WhisperProvider } from '../contexts/WhisperContext';
import { Header } from './Header';
import { Sidebar } from './sidebar';
import { WhisperLoadingBanner } from './WhisperLoadingBanner';

/**
 * Page wrapper with sidebar layout
 */
export function PageWrapper({ children, showSidebar = true }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Close sidebar on route change (mobile)
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const handleCloseSidebar = () => setSidebarOpen(false);

  return (
    <div className={`app ${showSidebar ? 'with-sidebar' : ''}`}>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      {showSidebar && (
        <Sidebar isOpen={sidebarOpen} onClose={handleCloseSidebar} />
      )}
      <div className="app-main-wrapper">
        <Header
          onMenuClick={() => setSidebarOpen(true)}
          showMenuButton={showSidebar}
        />
        <main id="main-content" className="main-content">
          {children}
        </main>
        <footer className="app-footer" role="contentinfo">
          <span className="app-footer-ai">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">
              <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2M7.5 13A2.5 2.5 0 0 0 5 15.5 2.5 2.5 0 0 0 7.5 18a2.5 2.5 0 0 0 2.5-2.5A2.5 2.5 0 0 0 7.5 13m9 0a2.5 2.5 0 0 0-2.5 2.5 2.5 2.5 0 0 0 2.5 2.5 2.5 2.5 0 0 0 2.5-2.5 2.5 2.5 0 0 0-2.5-2.5z"/>
            </svg>
            <span>Made with AI assistance</span>
          </span>
          <div className="app-footer-links">
            <button
              className="app-footer-link privacy-link"
              onClick={() => navigate('/privacy')}
            >
              Privacy Policy
            </button>
            <span className="app-footer-separator">|</span>
            <a
              href="https://github.com/SimonvanAs/tss_ppm"
              target="_blank"
              rel="noopener noreferrer"
              className="app-footer-link"
            >
              View source code on GitHub
              <span className="sr-only"> (opens in new tab)</span>
            </a>
          </div>
        </footer>
        <WhisperLoadingBanner />
      </div>
    </div>
  );
}

/**
 * Standard route providers wrapper for protected pages
 * Wraps children with LanguageProvider, WhisperProvider, FormProvider, and PageWrapper
 */
export function RouteProviders({ children, showSidebar = true, includeFormProvider = true }) {
  if (includeFormProvider) {
    return (
      <LanguageProvider>
        <WhisperProvider>
          <FormProvider>
            <PageWrapper showSidebar={showSidebar}>
              {children}
            </PageWrapper>
          </FormProvider>
        </WhisperProvider>
      </LanguageProvider>
    );
  }

  return (
    <LanguageProvider>
      <WhisperProvider>
        <PageWrapper showSidebar={showSidebar}>
          {children}
        </PageWrapper>
      </WhisperProvider>
    </LanguageProvider>
  );
}
