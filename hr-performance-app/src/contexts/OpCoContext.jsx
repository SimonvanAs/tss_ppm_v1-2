import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from './AuthContext';
import { adminApi, apiClient } from '../services/api';

const OpCoContext = createContext(null);

const STORAGE_KEY = 'tss-ppm-selected-opco';
const ALL_OPCOS_VALUE = '__all__';

/**
 * OpCo Context Provider
 * Manages OpCo selection for users with multi-OpCo access
 */
export function OpCoProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const [opcos, setOpcos] = useState([]);
  const [selectedOpCoId, setSelectedOpCoId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Check if user has multi-OpCo access
  const hasMultiOpCoAccess = useMemo(() => {
    if (!user) return false;
    // Users with groupAccess=true can access multiple OpCos
    return user.groupAccess === true;
  }, [user]);

  // Load saved OpCo selection from localStorage
  useEffect(() => {
    if (!isAuthenticated || !user) return;

    const savedOpCoId = localStorage.getItem(STORAGE_KEY);
    if (savedOpCoId && hasMultiOpCoAccess) {
      setSelectedOpCoId(savedOpCoId);
    } else if (user.opcoId) {
      // Default to user's assigned OpCo
      setSelectedOpCoId(user.opcoId);
    }
  }, [isAuthenticated, user, hasMultiOpCoAccess]);

  // Fetch available OpCos for users with multi-access
  useEffect(() => {
    if (!isAuthenticated || !hasMultiOpCoAccess) {
      setOpcos([]);
      return;
    }

    const fetchOpCos = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const result = await adminApi.getOpCos();
        const opcoList = result.opcos || [];
        setOpcos(opcoList);

        // If no selection yet and we have opcos, select the first one
        if (!selectedOpCoId && opcoList.length > 0) {
          const defaultOpCo = user?.opcoId || opcoList[0].id;
          setSelectedOpCoId(defaultOpCo);
          localStorage.setItem(STORAGE_KEY, defaultOpCo);
        }
      } catch (err) {
        console.error('[OpCoContext] Failed to fetch OpCos:', err);
        setError(err.message || 'Failed to load OpCos');
      } finally {
        setIsLoading(false);
      }
    };

    fetchOpCos();
  }, [isAuthenticated, hasMultiOpCoAccess, user?.opcoId]);

  // Update API client header when selection changes
  useEffect(() => {
    if (selectedOpCoId && selectedOpCoId !== ALL_OPCOS_VALUE) {
      apiClient.setOpCoId(selectedOpCoId);
    } else {
      apiClient.setOpCoId(null);
    }
  }, [selectedOpCoId]);

  /**
   * Select a different OpCo
   */
  const selectOpCo = useCallback((opcoId) => {
    if (!hasMultiOpCoAccess) return;

    setSelectedOpCoId(opcoId);
    if (opcoId) {
      localStorage.setItem(STORAGE_KEY, opcoId);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, [hasMultiOpCoAccess]);

  /**
   * Clear OpCo selection (called on logout)
   */
  const clearSelection = useCallback(() => {
    setSelectedOpCoId(null);
    setOpcos([]);
    localStorage.removeItem(STORAGE_KEY);
    apiClient.setOpCoId(null);
  }, []);

  /**
   * Get the currently selected OpCo object
   */
  const selectedOpCo = useMemo(() => {
    if (!selectedOpCoId || selectedOpCoId === ALL_OPCOS_VALUE) return null;
    return opcos.find(o => o.id === selectedOpCoId) || user?.opco || null;
  }, [selectedOpCoId, opcos, user?.opco]);

  /**
   * Check if "All OpCos" is selected
   */
  const isAllOpCosSelected = selectedOpCoId === ALL_OPCOS_VALUE;

  const value = {
    // State
    opcos,
    selectedOpCoId,
    selectedOpCo,
    isLoading,
    error,
    hasMultiOpCoAccess,
    isAllOpCosSelected,

    // Actions
    selectOpCo,
    clearSelection,

    // Constants
    ALL_OPCOS_VALUE,
  };

  return (
    <OpCoContext.Provider value={value}>
      {children}
    </OpCoContext.Provider>
  );
}

/**
 * Hook to access OpCo context
 */
export function useOpCo() {
  const context = useContext(OpCoContext);
  if (!context) {
    throw new Error('useOpCo must be used within an OpCoProvider');
  }
  return context;
}

export default OpCoContext;
