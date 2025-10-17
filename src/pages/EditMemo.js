import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { memosAPI, agentAPI } from '../services/api';
import { MDXEditor, headingsPlugin, listsPlugin, quotePlugin, thematicBreakPlugin, linkPlugin, linkDialogPlugin, tablePlugin, markdownShortcutPlugin, toolbarPlugin, UndoRedo, BoldItalicUnderlineToggles, BlockTypeSelect, ListsToggle, CreateLink } from '@mdxeditor/editor';
import '@mdxeditor/editor/style.css';
import AgentThinkingViewer from '../components/AgentThinkingViewer';

const EditMemo = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [memo, setMemo] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    sections: []
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [previewSection, setPreviewSection] = useState(null);
  const [selectedSectionIndex, setSelectedSectionIndex] = useState(0);
  const [agentSession, setAgentSession] = useState(null);
  const [showAgentPanel, setShowAgentPanel] = useState(false); // Start collapsed
  const [sectionsSidebarCollapsed, setSectionsSidebarCollapsed] = useState(false);
  const sectionEditorRef = useRef(null);

  const loadMemo = useCallback(async () => {
    try {
      const data = await memosAPI.getOne(id);
      setMemo(data);
      
      // Ensure sections is an array
      let sections = data.sections || [];
      if (typeof sections === 'string') {
        try {
          sections = JSON.parse(sections);
        } catch (e) {
          console.error('Failed to parse sections:', e);
          sections = [];
        }
      }
      if (!Array.isArray(sections)) {
        sections = [];
      }
      
      setFormData({
        name: data.name,
        sections: sections
      });

      // Check if there's an agent session for this memo (always load if exists)
      if (data.agentSession) {
        setAgentSession(data.agentSession);
        // Auto-open panel if session is active
        if (['initializing', 'planning', 'drafting', 'awaiting_user'].includes(data.agentSession.status)) {
          setShowAgentPanel(true);
        }
      }
    } catch (err) {
      setError('Failed to load memo');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadMemo();
  }, [loadMemo]);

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
          scrollToSectionEditor();
          return;
        }
      }
      
      // Try to find by section ID (e.g., #section-abc123)
      const sectionIndex = formData.sections.findIndex(s => s.id === sectionIdentifier);
      if (sectionIndex !== -1) {
        setSelectedSectionIndex(sectionIndex);
        scrollToSectionEditor();
      }
    }
  }, [location.hash, formData.sections]);

  // Scroll to section editor smoothly
  const scrollToSectionEditor = () => {
    if (sectionEditorRef.current) {
      sectionEditorRef.current.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'start' 
      });
    }
  };

  // Update URL hash when section changes
  const handleSectionSelect = (index) => {
    setSelectedSectionIndex(index);
    // Update URL hash without triggering navigation
    const newHash = `#section-${index}`;
    window.history.replaceState(null, '', `${location.pathname}${newHash}`);
  };

  // Copy section deep link to clipboard
  const handleCopySectionLink = async () => {
    const url = `${window.location.origin}${location.pathname}#section-${selectedSectionIndex}`;
    try {
      await navigator.clipboard.writeText(url);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2000);
    } catch (err) {
      console.error('Failed to copy link:', err);
      setError('Failed to copy link to clipboard');
      setTimeout(() => setError(null), 2000);
    }
  };

  // Handle sections update from AgentThinkingViewer
  const handleSectionsUpdate = useCallback((sections) => {
    setFormData(prev => {
      const sectionsChanged = JSON.stringify(prev.sections) !== JSON.stringify(sections);
      if (sectionsChanged) {
        console.log('[EditMemo] Sections updated by agent');
        return { ...prev, sections };
      }
      return prev;
    });
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSectionChange = (index, field, value) => {
    setFormData(prev => {
      const newSections = [...prev.sections];
      newSections[index] = {
        ...newSections[index],
        [field]: value
      };
      return {
        ...prev,
        sections: newSections
      };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    
    try {
      setSaving(true);
      setError(null);
      
      await memosAPI.update(id, formData);
      
      setSuccess(true);
      // Auto-hide success message after 3 seconds
      setTimeout(() => {
        setSuccess(false);
      }, 3000);
      
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update memo');
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (window.confirm('Are you sure you want to cancel? Any unsaved changes will be lost.')) {
      navigate('/manage-memos');
    }
  };

  const togglePreview = (sectionId) => {
    setPreviewSection(previewSection === sectionId ? null : sectionId);
  };

  const toggleAgentPanel = () => {
    const newState = !showAgentPanel;
    setShowAgentPanel(newState);
    
    // Only auto-collapse sections sidebar when agent panel OPENS
    // When closing agent panel, leave sidebars in their current state
    if (newState) {
      setSectionsSidebarCollapsed(true);
      // Add body class to trigger main sidebar auto-collapse
      document.body.classList.add('agent-panel-open');
    }
    // Note: We intentionally don't remove 'agent-panel-open' class or
    // change sidebar state when closing agent panel to preserve user's layout preference
  };

  // Cleanup body class on unmount
  useEffect(() => {
    return () => {
      document.body.classList.remove('agent-panel-open');
    };
  }, []);

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h2>Edit Memo</h2>
        </div>
        <div className="card">
          <div className="loading">
            <div className="spinner"></div>
            <p>Loading memo...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!memo) {
    return (
      <div>
        <div className="page-header">
          <h2>Edit Memo</h2>
        </div>
        <div className="alert alert-error">
          <span>⚠️</span>
          <span>Memo not found</span>
        </div>
      </div>
    );
  }

  const currentSection = formData.sections[selectedSectionIndex];

  return (
    <div className="edit-template-container">
      {/* Sticky Top Bar */}
      <div className="sticky-top-bar">
        <div className="top-bar-content">
          <div className="top-bar-left">
            <h2>{formData.name || 'Edit Memo'}</h2>
            <p>{formData.sections.length} sections</p>
          </div>
          <div className="top-bar-right">
            {agentSession && (
              <button
                type="button"
                className={`btn ${showAgentPanel ? 'btn-primary' : 'btn-secondary'}`}
                onClick={toggleAgentPanel}
                title="Toggle Agent Panel"
              >
                🤖 Agent {showAgentPanel ? '▶' : '◀'}
              </button>
            )}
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
        {error && (
          <div className="alert alert-error">
            <span>⚠️</span>
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="alert alert-success">
            <span>✓</span>
            <span>Memo updated successfully!</span>
          </div>
        )}
      </div>

      {/* Main Content Area with Agent Panel */}
      <div className="edit-template-layout">
        {/* Section Navigation Sidebar */}
        <div className={`sections-sidebar ${sectionsSidebarCollapsed ? 'collapsed' : ''}`}>
          <button 
            className="sections-sidebar-toggle"
            onClick={() => setSectionsSidebarCollapsed(!sectionsSidebarCollapsed)}
            title={sectionsSidebarCollapsed ? 'Expand sections' : 'Collapse sections'}
          >
            {sectionsSidebarCollapsed ? '▶' : '◀'}
          </button>
          
          <div className="sections-sidebar-header">
            <h3>Sections</h3>
          </div>
          
          <div className="sections-list">
            {Array.isArray(formData.sections) && formData.sections.map((section, index) => (
              <div
                key={section.id}
                className={`section-list-item ${selectedSectionIndex === index ? 'active' : ''}`}
                onClick={() => handleSectionSelect(index)}
              >
                <div className="section-list-item-content">
                  <span className="section-number">{index + 1}</span>
                  <div className="section-list-item-text">
                    <span className="section-list-item-title">{section.title}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {formData.sections.length === 0 && (
            <div className="sections-empty">
              <p>No sections available</p>
            </div>
          )}
        </div>

        {/* Section Editor */}
        <div className="section-editor" ref={sectionEditorRef}>
          {formData.sections.length === 0 ? (
            <div className="card">
              <div className="empty-state">
                <div className="empty-state-icon">📝</div>
                <h3>No sections</h3>
                <p>This memo has no sections to edit</p>
              </div>
            </div>
          ) : currentSection ? (
            <>
              {/* Memo Info Card - Only show at section 0 */}
              {selectedSectionIndex === 0 && (
                <div className="card" style={{ marginBottom: '1.5rem' }}>
                  <h3>Memo Information</h3>
                  
                  <div className="form-group" style={{ marginBottom: '1rem' }}>
                    <label className="form-label">Memo Name</label>
                    <input
                      type="text"
                      name="name"
                      className="form-input"
                      value={formData.name}
                      onChange={handleInputChange}
                      required
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label className="form-label" style={{ fontSize: '0.875rem', color: '#64748b' }}>Template</label>
                      <p style={{ margin: '0.25rem 0', color: '#1e293b' }}>{memo.templateName}</p>
                    </div>
                    <div>
                      <label className="form-label" style={{ fontSize: '0.875rem', color: '#64748b' }}>Source Files</label>
                      <p style={{ margin: '0.25rem 0', color: '#1e293b' }}>
                        {memo.sourceFiles?.join(', ')}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Section Edit Card */}
              <div className="card">
                <div className="section-editor-header">
                  <div>
                    <h3>Section {selectedSectionIndex + 1}: {currentSection.title}</h3>
                    <p style={{ color: '#64748b', fontSize: '0.875rem', marginTop: '0.25rem' }}>
                      Edit section content
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={handleCopySectionLink}
                    title="Copy link to this section"
                    style={{ fontSize: '0.875rem', padding: '0.5rem 1rem' }}
                  >
                    🔗 Copy Link
                  </button>
                </div>

                <div className="form-group">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <label className="form-label" style={{ margin: 0 }}>Section Content</label>
                    <button
                      type="button"
                      className="btn-preview"
                      onClick={() => togglePreview(currentSection.id)}
                    >
                      {previewSection === currentSection.id ? '📝 Edit' : '👁️ Preview'}
                    </button>
                  </div>
                  
                  {previewSection === currentSection.id ? (
                    <div className="markdown-preview">
                      <MDXEditor
                        key={`preview-${currentSection.id}`}
                        markdown={currentSection.content || ''}
                        readOnly={true}
                        plugins={[
                          headingsPlugin(),
                          listsPlugin(),
                          quotePlugin(),
                          thematicBreakPlugin(),
                          linkPlugin(),
                          linkDialogPlugin(),
                          tablePlugin(),
                          markdownShortcutPlugin()
                        ]}
                      />
                    </div>
                  ) : (
                    <div className="mdx-editor-container">
                      <MDXEditor
                        key={`edit-${currentSection.id}`}
                        markdown={currentSection.content || ''}
                        onChange={(value) => handleSectionChange(selectedSectionIndex, 'content', value)}
                        plugins={[
                          headingsPlugin(),
                          listsPlugin(),
                          quotePlugin(),
                          thematicBreakPlugin(),
                          linkPlugin(),
                          linkDialogPlugin(),
                          tablePlugin(),
                          markdownShortcutPlugin(),
                          toolbarPlugin({
                            toolbarContents: () => (
                              <>
                                <UndoRedo />
                                <BlockTypeSelect />
                                <BoldItalicUnderlineToggles />
                                <ListsToggle />
                                <CreateLink />
                              </>
                            )
                          })
                        ]}
                        contentEditableClassName="mdx-editor-editable"
                      />
                    </div>
                  )}
                </div>

                <div className="markdown-hint">
                  <strong>Markdown Tips:</strong> Use the toolbar above or markdown shortcuts like **bold**, *italic*, # for headers, - for lists
                </div>
              </div>
            </>
          ) : null}
        </div>

        {/* Agent Panel - Right Side */}
        {agentSession && (
          <div className={`agent-panel ${showAgentPanel ? 'open' : 'closed'}`}>
            <div className="agent-panel-header">
              <h3>🤖 Agent Process</h3>
              <button
                className="agent-panel-close"
                onClick={() => setShowAgentPanel(false)}
                title="Close panel"
              >
                ✕
              </button>
            </div>
            <div className="agent-panel-content">
              <AgentThinkingViewer 
                sessionId={agentSession.id} 
                memoSections={formData.sections}
                onSectionsUpdate={handleSectionsUpdate}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EditMemo;

