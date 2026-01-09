import { useState, useEffect, useCallback } from 'react';
import { calibrationApi } from '../../../../services/api';

/**
 * Custom hook for managing calibration session state and operations
 * @param {string} sessionId - The calibration session ID
 * @returns {Object} Session state and handlers
 */
export function useCalibrationSession(sessionId) {
  const [session, setSession] = useState(null);
  const [items, setItems] = useState([]);
  const [distribution, setDistribution] = useState(null);
  const [anomalies, setAnomalies] = useState([]);
  const [comparison, setComparison] = useState(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCell, setSelectedCell] = useState(null);
  const [expandedItemId, setExpandedItemId] = useState(null);
  const [activeTab, setActiveTab] = useState('grid');
  const [isStarting, setIsStarting] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', notes: '', targetDistribution: {} });
  const [isSaving, setIsSaving] = useState(false);

  const loadSession = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const sessionData = await calibrationApi.getSession(sessionId);
      setSession(sessionData);

      if (['IN_PROGRESS', 'PENDING_APPROVAL', 'COMPLETED'].includes(sessionData.status)) {
        const [itemsData, distData, anomalyData, comparisonData] = await Promise.all([
          calibrationApi.getItems(sessionId),
          calibrationApi.getDistribution(sessionId),
          calibrationApi.getAnomalies(sessionId).catch(() => ({ anomalies: [] })),
          calibrationApi.getComparison(sessionId).catch(() => null),
        ]);

        setItems(itemsData.items || []);
        setDistribution(distData);
        setAnomalies(anomalyData.anomalies || []);
        setComparison(comparisonData);
      }
    } catch (err) {
      console.error('Failed to load calibration session:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const handleStartSession = async () => {
    try {
      setIsStarting(true);
      await calibrationApi.startSession(sessionId);
      await loadSession();
    } catch (err) {
      console.error('Failed to start session:', err);
      setError(err.message);
    } finally {
      setIsStarting(false);
    }
  };

  const handleCompleteSession = async () => {
    if (!confirm('Are you sure you want to complete this calibration? All adjusted scores will be applied to the reviews.')) {
      return;
    }

    try {
      setIsCompleting(true);
      await calibrationApi.completeSession(sessionId, { applyChanges: true });
      await loadSession();
    } catch (err) {
      console.error('Failed to complete session:', err);
      setError(err.message);
    } finally {
      setIsCompleting(false);
    }
  };

  const handleAdjustItem = async (itemId, adjustmentValues) => {
    try {
      await calibrationApi.adjustItem(sessionId, itemId, adjustmentValues);
      const [itemsData, distData] = await Promise.all([
        calibrationApi.getItems(sessionId),
        calibrationApi.getDistribution(sessionId),
      ]);
      setItems(itemsData.items || []);
      setDistribution(distData);
    } catch (err) {
      console.error('Failed to adjust item:', err);
      setError(err.message);
    }
  };

  const handleFlagItem = async (itemId, flagData) => {
    try {
      await calibrationApi.flagItem(sessionId, itemId, flagData);
      const itemsData = await calibrationApi.getItems(sessionId);
      setItems(itemsData.items || []);
    } catch (err) {
      console.error('Failed to flag item:', err);
      setError(err.message);
    }
  };

  const handleAnomalyClick = () => {
    setActiveTab('list');
  };

  const handleOpenEditModal = () => {
    setEditForm({
      name: session?.name || '',
      notes: session?.notes || '',
      targetDistribution: session?.targetDistribution || { topTalent: 20, solid: 70, concern: 10 },
    });
    setIsEditModalOpen(true);
  };

  const handleCloseEditModal = () => {
    setIsEditModalOpen(false);
  };

  const handleEditSession = async () => {
    try {
      setIsSaving(true);
      setError(null);
      await calibrationApi.updateSession(sessionId, editForm);
      await loadSession();
      setIsEditModalOpen(false);
    } catch (err) {
      console.error('Failed to update session:', err);
      setError(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleExpandToggle = (itemId) => {
    setExpandedItemId(expandedItemId === itemId ? null : itemId);
  };

  const isEditable = session?.status === 'IN_PROGRESS';
  const canStart = session && ['DRAFT', 'SCHEDULED'].includes(session.status);
  const canComplete = session?.status === 'IN_PROGRESS';

  return {
    session,
    items,
    distribution,
    anomalies,
    comparison,
    isLoading,
    error,
    selectedCell,
    setSelectedCell,
    expandedItemId,
    activeTab,
    setActiveTab,
    isStarting,
    isCompleting,
    isEditModalOpen,
    editForm,
    setEditForm,
    isSaving,
    isEditable,
    canStart,
    canComplete,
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
