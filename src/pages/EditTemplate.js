import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useTemplate } from '../hooks/useTemplate';
import { useSectionHistory } from '../hooks/useSectionHistory';
import SectionSidebar from '../components/SectionSidebar';
import SectionEditor from '../components/SectionEditor';
import SectionHistoryModal from '../components/SectionHistoryModal';

const EditTemplate = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  
  // Use custom hooks for template and history management
  const {
    template,
    formData,
    loading,
    saving,
    error,
    success,
    saveTemplate,
    updateField,
    updateSection,
    addSection,
    deleteSection,
    toggleRequired,
    setFormData,
    setSuccess
  } = useTemplate(id);

  const {
    showHistoryModal,
    sectionHistory,
    loadingHistory,
    selectedVersion,
    restoring,
    historySectionId,
    error: historyError,
    loadHistory,
    restoreVersion,
    closeHistoryModal,
    toggleVersionDetails
  } = useSectionHistory(id);

  // Local UI state
  const [selectedSectionIndex, setSelectedSectionIndex] = useState(0);
  const [sectionsSidebarCollapsed, setSectionsSidebarCollapsed] = useState(false);

  // Handle deep linking to specific sections via URL hash
  useEffect(() => {
    if (!formData.sections.length) return;

    const hash = location.hash;
    if (!hash) return;

    // Support both #section-INDEX and #section-ID formats
    const sectionMatch = hash.match(/^#section-(.+)$/);
    if (sectionMatch) {
      const sectionIdentifier = sectionMatch[1];
      
      // Try to find by index first (e.g., #section-0, #section-1)
      const indexMatch = sectionIdentifier.match(/^\d+$/);
      if (indexMatch) {
        const index = parseInt(sectionIdentifier, 10);
        if (index >= 0 && index < formData.sections.length) {
          setSelectedSectionIndex(index);
          return;
        }
      }
      
      // Try to find by section ID (e.g., #section-abc123)
      const sectionIndex = formData.sections.findIndex(s => s.id === sectionIdentifier);
      if (sectionIndex !== -1) {
        setSelectedSectionIndex(sectionIndex);
      }
    }
  }, [location.hash, formData.sections]);

  // Update URL hash when section changes
  const handleSectionSelect = (index) => {
    setSelectedSectionIndex(index);
    // Update URL hash without triggering navigation
    const newHash = `#section-${index}`;
    window.history.replaceState(null, '', `${location.pathname}${newHash}`);
  };

  // Handle save
  const handleSave = async (e) => {
    e.preventDefault();
    await saveTemplate();
  };

  // Handle cancel
  const handleCancel = () => {
    if (window.confirm('Are you sure you want to cancel? Any unsaved changes will be lost.')) {
      navigate('/manage-templates');
    }
  };

  // Handle add section
  const handleAddSection = () => {
    const newIndex = addSection();
    handleSectionSelect(newIndex);
  };

  // Handle delete section
  const handleDeleteSection = (index) => {
    if (window.confirm('Are you sure you want to delete this section?')) {
      deleteSection(index);
      
      // Adjust selected section index if needed
      if (selectedSectionIndex >= index && selectedSectionIndex > 0) {
        setSelectedSectionIndex(selectedSectionIndex - 1);
      }
    }
  };

  // Handle restore section version
  const handleRestoreSectionVersion = async (versionTimestamp) => {
    if (!window.confirm('Are you sure you want to restore this section to this version? This will create a new version entry with the restored content.')) {
      return;
    }

    const result = await restoreVersion(versionTimestamp, (restoredTemplate) => {
      // Update form data with restored template
      setFormData(restoredTemplate);
      setSuccess(true);
      
      setTimeout(() => {
        setSuccess(false);
      }, 3000);
    });

    if (!result.success) {
      // Error is already handled by the hook
      console.error('Failed to restore version');
    }
  };

  // Loading state
  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h2>Edit Template</h2>
        </div>
        <div className="card">
          <div className="loading">
            <div className="spinner"></div>
            <p>Loading template...</p>
          </div>
        </div>
      </div>
    );
  }

  // Template not found
  if (!template) {
    return (
      <div>
        <div className="page-header">
          <h2>Edit Template</h2>
        </div>
        <div className="alert alert-error">
          <span>⚠️</span>
          <span>Template not found</span>
        </div>
      </div>
    );
  }

  const currentSection = formData.sections[selectedSectionIndex];
  const displayError = error || historyError;

  return (
    <div className="edit-template-container">
      {/* Sticky Top Bar */}
      <div className="sticky-top-bar">
        <div className="top-bar-content">
          <div className="top-bar-left">
            <h2>{formData.name || 'Edit Template'}</h2>
            <p>{formData.sections.length} sections</p>
          </div>
          <div className="top-bar-right">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleCancel}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? (
                <>
                  <div className="spinner-small"></div>
                  Saving...
                </>
              ) : (
                <>
                  💾 Save Changes
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Alerts */}
      <div className="edit-template-alerts">
        {displayError && (
          <div className="alert alert-error">
            <span>⚠️</span>
            <span>{displayError}</span>
          </div>
        )}

        {success && (
          <div className="alert alert-success">
            <span>✓</span>
            <span>Template updated successfully!</span>
          </div>
        )}
      </div>

      {/* Main Content Area */}
      <div className="edit-template-layout">
        {/* Section Navigation Sidebar */}
        <SectionSidebar
          sections={formData.sections}
          selectedIndex={selectedSectionIndex}
          onSelectSection={handleSectionSelect}
          onAddSection={handleAddSection}
          isCollapsed={sectionsSidebarCollapsed}
          onToggleCollapse={() => setSectionsSidebarCollapsed(!sectionsSidebarCollapsed)}
        />

        {/* Section Editor */}
        <div className="section-editor">
          <SectionEditor
            section={currentSection}
            sectionIndex={selectedSectionIndex}
            onSectionChange={(field, value) => updateSection(selectedSectionIndex, field, value)}
            onDelete={() => handleDeleteSection(selectedSectionIndex)}
            onToggleRequired={() => toggleRequired(selectedSectionIndex)}
            onLoadHistory={loadHistory}
            loadingHistory={loadingHistory}
            historySectionId={historySectionId}
            showTemplateInfo={selectedSectionIndex === 0}
            templateName={formData.name}
            templateDescription={formData.description}
            onTemplateChange={updateField}
          />
        </div>
      </div>

      {/* Section History Modal */}
      <SectionHistoryModal
        isOpen={showHistoryModal}
        onClose={closeHistoryModal}
        sectionHistory={sectionHistory}
        selectedVersion={selectedVersion}
        onToggleVersion={toggleVersionDetails}
        onRestore={handleRestoreSectionVersion}
        restoring={restoring}
      />
    </div>
  );
};

export default EditTemplate;
