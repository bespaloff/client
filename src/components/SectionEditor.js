import React, { useState } from 'react';
import { 
  MDXEditor, 
  headingsPlugin, 
  listsPlugin, 
  quotePlugin, 
  thematicBreakPlugin, 
  linkPlugin, 
  linkDialogPlugin, 
  tablePlugin, 
  markdownShortcutPlugin, 
  toolbarPlugin, 
  UndoRedo, 
  BoldItalicUnderlineToggles, 
  BlockTypeSelect, 
  ListsToggle, 
  CreateLink 
} from '@mdxeditor/editor';
import '@mdxeditor/editor/style.css';

/**
 * Component for editing a section with MDX editor
 */
const SectionEditor = ({
  section,
  sectionIndex,
  onSectionChange,
  onDelete,
  onToggleRequired,
  onLoadHistory,
  loadingHistory,
  historySectionId,
  showTemplateInfo = false,
  templateName = '',
  templateDescription = '',
  onTemplateChange
}) => {
  const [previewMode, setPreviewMode] = useState(false);

  const togglePreview = () => {
    setPreviewMode(!previewMode);
  };

  if (!section) {
    return (
      <div className="card">
        <div className="empty-state">
          <div className="empty-state-icon">📝</div>
          <h3>No sections yet</h3>
          <p>Add your first section to get started</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Template Info Card - Only show when requested (usually at section 0) */}
      {showTemplateInfo && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <h3>Template Information</h3>
          
          <div className="form-group">
            <label className="form-label">Template Name</label>
            <input
              type="text"
              name="name"
              className="form-input"
              value={templateName}
              onChange={(e) => onTemplateChange('name', e.target.value)}
              required
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Template Description</label>
            <textarea
              name="description"
              className="form-textarea"
              value={templateDescription}
              onChange={(e) => onTemplateChange('description', e.target.value)}
              rows="3"
            />
          </div>
        </div>
      )}

      {/* Section Edit Card */}
      <div className="card">
        <div className="section-editor-header">
          <div>
            <h3>Section {sectionIndex + 1}</h3>
            <p style={{ color: '#64748b', fontSize: '0.875rem', marginTop: '0.25rem' }}>
              Edit section details and content
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onLoadHistory(section.id)}
              disabled={loadingHistory}
              title="View section history"
            >
              {loadingHistory && historySectionId === section.id ? (
                <>
                  <div className="spinner-small"></div>
                  Loading...
                </>
              ) : (
                <>
                  🕒 History
                </>
              )}
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={onDelete}
            >
              🗑️ Delete Section
            </button>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Section Title</label>
          <input
            type="text"
            className="form-input"
            value={section.title}
            onChange={(e) => onSectionChange('title', e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label">
            <input
              type="checkbox"
              checked={section.required || false}
              onChange={onToggleRequired}
              style={{ marginRight: '0.5rem' }}
            />
            Required Section
          </label>
        </div>

        <div className="form-group">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <label className="form-label" style={{ margin: 0 }}>Section Description</label>
            <button
              type="button"
              className="btn-preview"
              onClick={togglePreview}
            >
              {previewMode ? '📝 Edit' : '👁️ Preview'}
            </button>
          </div>
          
          {previewMode ? (
            <div className="markdown-preview">
              <MDXEditor
                key={`preview-${section.id}`}
                markdown={section.description || ''}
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
                key={`edit-${section.id}`}
                markdown={section.description || ''}
                onChange={(value) => onSectionChange('description', value)}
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
  );
};

export default SectionEditor;

