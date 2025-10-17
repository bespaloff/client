import React from 'react';
import { formatDate } from '../utils/templateHelpers';

/**
 * Modal component for displaying and managing section history
 */
const SectionHistoryModal = ({
  isOpen,
  onClose,
  sectionHistory = [],
  selectedVersion,
  onToggleVersion,
  onRestore,
  restoring
}) => {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Section History</h2>
          <button 
            className="modal-close"
            onClick={onClose}
          >
            ✕
          </button>
        </div>
        
        <div className="modal-body">
          {sectionHistory.length === 0 ? (
            <div className="empty-state">
              <p>No history for this section yet.</p>
              <p style={{ fontSize: '0.875rem', color: '#64748b', marginTop: '0.5rem' }}>
                History will be saved each time you update this section.
              </p>
            </div>
          ) : (
            <div className="version-history-list">
              {sectionHistory.map((version) => (
                <div 
                  key={version.timestamp} 
                  className={`version-item ${selectedVersion === version.timestamp ? 'selected' : ''}`}
                >
                  <div className="version-header">
                    <div className="version-info">
                      <h4>{version.title}</h4>
                      <p className="version-meta">
                        <span className="version-date">{formatDate(version.timestamp)}</span>
                        <span className="version-separator">•</span>
                        <span className="version-user">{version.userName}</span>
                      </p>
                    </div>
                    <div className="version-actions">
                      {selectedVersion === version.timestamp ? (
                        <button
                          className="btn btn-link"
                          onClick={() => onToggleVersion(null)}
                        >
                          Hide Details
                        </button>
                      ) : (
                        <button
                          className="btn btn-link"
                          onClick={() => onToggleVersion(version.timestamp)}
                        >
                          View Details
                        </button>
                      )}
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => onRestore(version.timestamp)}
                        disabled={restoring}
                      >
                        {restoring ? 'Restoring...' : 'Restore'}
                      </button>
                    </div>
                  </div>
                  
                  {selectedVersion === version.timestamp && (
                    <div className="version-details">
                      <div className="version-description">
                        <strong>Description:</strong>
                        <div style={{ marginTop: '0.5rem', whiteSpace: 'pre-wrap' }}>
                          {version.description || 'No description'}
                        </div>
                      </div>
                      <div style={{ marginTop: '1rem' }}>
                        <strong>Required:</strong> {version.required ? 'Yes' : 'No'}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
        
        <div className="modal-footer">
          <button 
            className="btn btn-secondary"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default SectionHistoryModal;

