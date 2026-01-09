import { useState, useEffect, useCallback, useRef } from 'react';
import { calibrationApi } from '../../../../services/api';

/**
 * Custom hook for managing calibration session state and operations
 * @param {string} sessionId - The calibration session ID
 * @returns {Object} Session state and handlers
 */
export function useCalibrationSession(sessionId) {
  // Data state - combined related states
  const [sessionData, setSessionData] = useState({
    session: null,
    items: [],
    distribution: null,
    anomalies: [],
    comparison: null,
  });

  // UI state - combined related states
  const [uiState, setUiState] = useState({
    isLoading: true,
    error: null,
    selectedCell: null,
    expandedItemId: null,
    activeTab: 'grid',
  });

  // Operation state - combined action loading states
  const [operationState, setOperationState] = useState({
    isStarting: false,
    isCompleting: false,
    isSaving: false,
  });

  // Edit modal state
  const [editModalState, setEditModalState] = useState({
    isOpen: false,
    form: { name: '', notes: '', targetDistribution: {} },
  });

  // Confirmation modal state (replaces native confirm())
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    onConfirm: null,
  });

  // Ref for tracking mounted state to prevent memory leaks
  const mountedRef = useRef(true);
  // Ref for AbortController to cancel in-flight requests on unmount
  const abortControllerRef = useRef(null);

  const loadSession = useCallback(async () => {
    // Abort any previous in-flight request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Create new AbortController for this request
    const abortController = new AbortController();
    abortControllerRef.current = abortController;
    const { signal } = abortController;

    if (!mountedRef.current) return;

    try {
      setUiState(prev => ({ ...prev, isLoading: true, error: null }));

      const session = await calibrationApi.getSession(sessionId, { signal });

      // Check if still mounted before updating state
      if (!mountedRef.current) return;

      let items = [];
      let distribution = null;
      let anomalies = [];
      let comparison = null;

      if (['IN_PROGRESS', 'PENDING_APPROVAL', 'COMPLETED'].includes(session.status)) {
        const [itemsData, distData, anomalyData, comparisonData] = await Promise.all([
          calibrationApi.getItems(sessionId, {}, { signal }),
          calibrationApi.getDistribution(sessionId, { signal }),
          calibrationApi.getAnomalies(sessionId, { signal }).catch(() => ({ anomalies: [] })),
          calibrationApi.getComparison(sessionId, { signal }).catch(() => null),
        ]);

        // Check if still mounted before updating state
        if (!mountedRef.current) return;

        items = itemsData.items || [];
        distribution = distData;
        anomalies = anomalyData.anomalies || [];
        comparison = comparisonData;
      }

      setSessionData({ session, items, distribution, anomalies, comparison });
    } catch (err) {
      // Ignore abort errors - these are expected on unmount/navigation
      if (err.name === 'AbortError') return;

      // Only update error state if still mounted
      if (!mountedRef.current) return;
      console.error('Failed to load calibration session:', err);
      setUiState(prev => ({ ...prev, error: err.message }));
    } finally {
      if (mountedRef.current) {
        setUiState(prev => ({ ...prev, isLoading: false }));
      }
    }
  }, [sessionId]);

  // Effect with cleanup to prevent memory leaks and cancel in-flight requests
  useEffect(() => {
    mountedRef.current = true;
    loadSession();

    return () => {
      mountedRef.current = false;
      // Cancel any in-flight requests on unmount
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [loadSession]);

  const handleStartSession = async () => {
    try {
      setOperationState(prev => ({ ...prev, isStarting: true }));
      await calibrationApi.startSession(sessionId);
      await loadSession();
    } catch (err) {
      console.error('Failed to start session:', err);
      setUiState(prev => ({ ...prev, error: err.message }));
    } finally {
      setOperationState(prev => ({ ...prev, isStarting: false }));
    }
  };

  // Opens confirmation modal instead of native confirm()
  const handleCompleteSession = () => {
    setConfirmModal({
      isOpen: true,
      onConfirm: async () => {
        try {
          setOperationState(prev => ({ ...prev, isCompleting: true }));
          await calibrationApi.completeSession(sessionId, { applyChanges: true });
          await loadSession();
        } catch (err) {
          console.error('Failed to complete session:', err);
          setUiState(prev => ({ ...prev, error: err.message }));
        } finally {
          setOperationState(prev => ({ ...prev, isCompleting: false }));
          setConfirmModal({ isOpen: false, onConfirm: null });
        }
      },
    });
  };

  const handleConfirmModalClose = () => {
    setConfirmModal({ isOpen: false, onConfirm: null });
  };

  const handleAdjustItem = async (itemId, adjustmentValues) => {
    try {
      await calibrationApi.adjustItem(sessionId, itemId, adjustmentValues);
      const [itemsData, distData] = await Promise.all([
        calibrationApi.getItems(sessionId),
        calibrationApi.getDistribution(sessionId),
      ]);
      if (!mountedRef.current) return;
      setSessionData(prev => ({
        ...prev,
        items: itemsData.items || [],
        distribution: distData,
      }));
    } catch (err) {
      console.error('Failed to adjust item:', err);
      if (mountedRef.current) {
        setUiState(prev => ({ ...prev, error: err.message }));
      }
    }
  };

  const handleFlagItem = async (itemId, flagData) => {
    try {
      await calibrationApi.flagItem(sessionId, itemId, flagData);
      const itemsData = await calibrationApi.getItems(sessionId);
      if (!mountedRef.current) return;
      setSessionData(prev => ({ ...prev, items: itemsData.items || [] }));
    } catch (err) {
      console.error('Failed to flag item:', err);
      if (mountedRef.current) {
        setUiState(prev => ({ ...prev, error: err.message }));
      }
    }
  };

  const handleAnomalyClick = () => {
    setUiState(prev => ({ ...prev, activeTab: 'list' }));
  };

  const handleOpenEditModal = () => {
    setEditModalState({
      isOpen: true,
      form: {
        name: sessionData.session?.name || '',
        notes: sessionData.session?.notes || '',
        targetDistribution: sessionData.session?.targetDistribution || { topTalent: 20, solid: 70, concern: 10 },
      },
    });
  };

  const handleCloseEditModal = () => {
    setEditModalState(prev => ({ ...prev, isOpen: false }));
  };

  const handleEditSession = async () => {
    try {
      setOperationState(prev => ({ ...prev, isSaving: true }));
      setUiState(prev => ({ ...prev, error: null }));
      await calibrationApi.updateSession(sessionId, editModalState.form);
      await loadSession();
      setEditModalState(prev => ({ ...prev, isOpen: false }));
    } catch (err) {
      console.error('Failed to update session:', err);
      setUiState(prev => ({ ...prev, error: err.message }));
    } finally {
      setOperationState(prev => ({ ...prev, isSaving: false }));
    }
  };

  const handleExpandToggle = (itemId) => {
    setUiState(prev => ({
      ...prev,
      expandedItemId: prev.expandedItemId === itemId ? null : itemId,
    }));
  };

  const setSelectedCell = (cell) => {
    setUiState(prev => ({ ...prev, selectedCell: cell }));
  };

  const setActiveTab = (tab) => {
    setUiState(prev => ({ ...prev, activeTab: tab }));
  };

  const setEditForm = (form) => {
    setEditModalState(prev => ({ ...prev, form }));
  };

  // Derived state
  const { session, items, distribution, anomalies, comparison } = sessionData;
  const { isLoading, error, selectedCell, expandedItemId, activeTab } = uiState;
  const { isStarting, isCompleting, isSaving } = operationState;
  const { isOpen: isEditModalOpen, form: editForm } = editModalState;

  const isEditable = session?.status === 'IN_PROGRESS';
  const canStart = session && ['DRAFT', 'SCHEDULED'].includes(session.status);
  const canComplete = session?.status === 'IN_PROGRESS';

  return {
    // Data
    session,
    items,
    distribution,
    anomalies,
    comparison,
    // UI state
    isLoading,
    error,
    selectedCell,
    setSelectedCell,
    expandedItemId,
    activeTab,
    setActiveTab,
    // Operation state
    isStarting,
    isCompleting,
    isEditModalOpen,
    editForm,
    setEditForm,
    isSaving,
    // Derived
    isEditable,
    canStart,
    canComplete,
    // Confirmation modal (replaces native confirm)
    confirmModal,
    handleConfirmModalClose,
    // Handlers
    handleStartSession,
    handleCompleteSession,
    handleAdjustItem,
    handleFlagItem,
    handleAnomalyClick,
    handleOpenEditModal,
    handleCloseEditModal,
    handleEditSession,
    handleExpandToggle,
  };
}
