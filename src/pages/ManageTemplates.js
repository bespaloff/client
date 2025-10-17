import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { templatesAPI } from '../services/api';

const ManageTemplates = () => {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    try {
      const data = await templatesAPI.getAll();
      setTemplates(data);
    } catch (err) {
      setError('Failed to load templates');
    } finally {
      setLoading(false);
    }
  };

  const handleView = async (templateId) => {
    try {
      const template = await templatesAPI.getOne(templateId);
      setSelectedTemplate(template);
      setShowModal(true);
    } catch (err) {
      setError('Failed to load template details');
    }
  };

  const handleEdit = (templateId) => {
    navigate(`/edit-template/${templateId}`);
  };

  const handleDelete = async (templateId) => {
    if (!window.confirm('Are you sure you want to delete this template?')) {
      return;
    }

    try {
      await templatesAPI.delete(templateId);
      setTemplates(prev => prev.filter(t => t.id !== templateId));
    } catch (err) {
      setError('Failed to delete template');
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedTemplate(null);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Manage Templates</h2>
          <p>View and manage your underwriting templates</p>
        </div>
        <button 
          className="btn btn-primary"
          onClick={() => navigate('/create-template')}
          style={{ marginLeft: 'auto' }}
        >
          📋 Create Template
        </button>
      </div>

      {error && (
        <div className="alert alert-error">
          <span>⚠️</span>
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="card">
          <div className="loading">
            <div className="spinner"></div>
            <p>Loading templates...</p>
          </div>
        </div>
      ) : templates.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <h3>No templates yet</h3>
            <p>Create your first template to get started</p>
          </div>
        </div>
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Description</th>
                <th>Sections</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {templates.map(template => (
                <tr key={template.id}>
                  <td><strong>{template.name}</strong></td>
                  <td>{template.description || 'No description'}</td>
                  <td>
                    <span className="badge badge-blue">
                      {template.sections?.length || 0} sections
                    </span>
                  </td>
                  <td>{new Date(template.createdAt).toLocaleDateString()}</td>
                  <td>
                    <div className="table-actions">
                      <button
                        className="btn-icon"
                        onClick={() => handleView(template.id)}
                        title="View"
                      >
                        👁️
                      </button>
                      <button
                        className="btn-icon"
                        onClick={() => handleEdit(template.id)}
                        title="Edit"
                      >
                        ✏️
                      </button>
                      <button
                        className="btn-icon delete"
                        onClick={() => handleDelete(template.id)}
                        title="Delete"
                      >
                        🗑️
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && selectedTemplate && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{selectedTemplate.name}</h3>
            </div>
            <div className="modal-body">
              {selectedTemplate.description && (
                <div style={{ marginBottom: '1.5rem' }}>
                  <strong style={{ color: '#475569' }}>Description:</strong>
                  <p style={{ marginTop: '0.5rem', color: '#64748b' }}>
                    {selectedTemplate.description}
                  </p>
                </div>
              )}
              
              <div>
                <strong style={{ color: '#475569' }}>Sections ({selectedTemplate.sections?.length || 0}):</strong>
                <div style={{ marginTop: '1rem' }}>
                  {selectedTemplate.sections?.map((section, index) => (
                    <div
                      key={section.id}
                      style={{
                        padding: '1rem',
                        background: '#f8fafc',
                        borderRadius: '8px',
                        marginBottom: '0.75rem'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                        <span className="badge badge-gray">{index + 1}</span>
                        <strong style={{ color: '#1e293b' }}>{section.title}</strong>
                        {section.required && (
                          <span className="badge badge-blue">Required</span>
                        )}
                      </div>
                      <p style={{ color: '#64748b', fontSize: '0.875rem', margin: 0 }}>
                        {section.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '0.875rem', color: '#64748b' }}>
                  <p>Created: {new Date(selectedTemplate.createdAt).toLocaleString()}</p>
                  <p>Last Updated: {new Date(selectedTemplate.updatedAt).toLocaleString()}</p>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={closeModal}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageTemplates;


