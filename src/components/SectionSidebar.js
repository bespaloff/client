import React from 'react';

/**
 * Sidebar component for displaying and navigating sections
 */
const SectionSidebar = ({
  sections = [],
  selectedIndex,
  onSelectSection,
  onAddSection,
  isCollapsed = false,
  onToggleCollapse
}) => {
  return (
    <div className={`sections-sidebar ${isCollapsed ? 'collapsed' : ''}`}>
      {onToggleCollapse && (
        <button 
          className="sections-sidebar-toggle"
          onClick={onToggleCollapse}
          title={isCollapsed ? 'Expand sections' : 'Collapse sections'}
        >
          {isCollapsed ? '▶' : '◀'}
        </button>
      )}
      
      <div className="sections-sidebar-header">
        <h3>Sections</h3>
        <button
          type="button"
          className="btn-add-section"
          onClick={onAddSection}
          title="Add new section"
        >
          + Add
        </button>
      </div>
      
      <div className="sections-list">
        {Array.isArray(sections) && sections.map((section, index) => (
          <div
            key={section.id}
            className={`section-list-item ${selectedIndex === index ? 'active' : ''}`}
            onClick={() => onSelectSection(index)}
          >
            <div className="section-list-item-content">
              <span className="section-number">{index + 1}</span>
              <div className="section-list-item-text">
                <span className="section-list-item-title">{section.title}</span>
                {section.required && (
                  <span className="badge badge-blue badge-small">Required</span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {sections.length === 0 && (
        <div className="sections-empty">
          <p>No sections yet</p>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onAddSection}
          >
            Add First Section
          </button>
        </div>
      )}
    </div>
  );
};

export default SectionSidebar;

