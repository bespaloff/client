import { useState } from 'react';
import { templatesAPI } from '../services/api';

/**
 * Custom hook for managing section history
 * @param {string} templateId - The ID of the template
 * @returns {Object} History state and methods
 */
export const useSectionHistory = (templateId) => {
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [sectionHistory, setSectionHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [selectedVersion, setSelectedVersion] = useState(null);
  const [restoring, setRestoring] = useState(false);
  const [historySectionId, setHistorySectionId] = useState(null);
  const [error, setError] = useState(null);

  /**
   * Load history for a specific section
   * @param {string} sectionId - The section ID to load history for
   */
  const loadHistory = async (sectionId) => {
    try {
      setLoadingHistory(true);
      setHistorySectionId(sectionId);
      setError(null);
      
      const data = await templatesAPI.getSectionHistory(templateId, sectionId);
      setSectionHistory(data.history || []);
      setShowHistoryModal(true);
    } catch (err) {
      setError('Failed to load section history');
      console.error(err);
    } finally {
      setLoadingHistory(false);
    }
  };

  /**
   * Restore a specific version of a section
   * @param {number} versionTimestamp - The timestamp of the version to restore
   * @param {Function} onSuccess - Callback to execute on successful restore
   * @returns {Promise<Object>} Result object with success status and restored data
   */
  const restoreVersion = async (versionTimestamp, onSuccess) => {
    try {
      setRestoring(true);
      setError(null);
      
      const response = await templatesAPI.restoreSectionVersion(
        templateId,
        historySectionId,
        versionTimestamp
      );
      
      // Close modal and reset state
      setShowHistoryModal(false);
      setSelectedVersion(null);
      
      // Execute success callback if provided
      if (onSuccess && typeof onSuccess === 'function') {
        onSuccess(response.template);
      }
      
      return {
        success: true,
        data: response.template
      };
    } catch (err) {
      const errorMessage = err.response?.data?.error || 'Failed to restore section version';
      setError(errorMessage);
      console.error(err);
      
      return {
        success: false,
        error: errorMessage
      };
    } finally {
      setRestoring(false);
    }
  };

  /**
   * Close the history modal
   */
  const closeHistoryModal = () => {
    setShowHistoryModal(false);
    setSelectedVersion(null);
    setError(null);
  };

  /**
   * Toggle version details view
   * @param {number} timestamp - The timestamp of the version to toggle
   */
  const toggleVersionDetails = (timestamp) => {
    setSelectedVersion(selectedVersion === timestamp ? null : timestamp);
  };

  return {
    showHistoryModal,
    sectionHistory,
    loadingHistory,
    selectedVersion,
    restoring,
    historySectionId,
    error,
    loadHistory,
    restoreVersion,
    closeHistoryModal,
    toggleVersionDetails,
    setShowHistoryModal
  };
};

