import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { personasAPI } from '../services/api';

const ManagePersonas = () => {
  const navigate = useNavigate();
  const [personas, setPersonas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedPersona, setSelectedPersona] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedTools, setEditedTools] = useState(null);

  useEffect(() => {
    loadPersonas();
  }, []);

  const loadPersonas = async () => {
    try {
      const data = await personasAPI.getAll();
      setPersonas(data);
    } catch (err) {
      setError('Failed to load personas');
    } finally {
      setLoading(false);
    }
  };

  const handleView = async (personaId) => {
    try {
      const persona = await personasAPI.getOne(personaId);
      setSelectedPersona(persona);
      setEditedTools(persona.toolsConfig || {
        planning: true,
        currentMemoState: true,
        documentSearch: true,
        webSearch: false,
        humanInLoop: false
      });
      setIsEditing(false);
      setShowModal(true);
    } catch (err) {
      setError('Failed to load persona details');
    }
  };

  const handleToolToggle = (toolName) => {
    if (toolName === 'documentSearch') return; // Cannot disable document search
    setEditedTools(prev => ({
      ...prev,
      [toolName]: !prev[toolName]
    }));
  };

  const handleSaveTools = async () => {
    try {
      const updated = await personasAPI.update(selectedPersona.id, {
        toolsConfig: editedTools
      });
      setSelectedPersona(updated.persona);
      setPersonas(prev => prev.map(p => p.id === selectedPersona.id ? updated.persona : p));
      setIsEditing(false);
      setError(null);
    } catch (err) {
      setError('Failed to update tools configuration');
    }
  };

  const handleCancelEdit = () => {
    setEditedTools(selectedPersona.toolsConfig);
    setIsEditing(false);
  };

  const handleDelete = async (personaId) => {
    if (!window.confirm('Are you sure you want to delete this persona?')) {
      return;
    }

    try {
      await personasAPI.delete(personaId);
      setPersonas(prev => prev.filter(p => p.id !== personaId));
    } catch (err) {
      setError('Failed to delete persona');
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedPersona(null);
    setIsEditing(false);
    setEditedTools(null);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Manage Personas</h2>
          <p>View and manage your AI personas</p>
        </div>
        <button 
          className="btn btn-primary"
          onClick={() => navigate('/add-persona')}
          style={{ marginLeft: 'auto' }}
        >
          💡 Add Persona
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
            <p>Loading personas...</p>
          </div>
        </div>
      ) : personas.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">💡</div>
            <h3>No personas yet</h3>
            <p>Create your first persona to customize how memos are generated</p>
          </div>
        </div>
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Description</th>
                <th>Model</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {personas.map(persona => (
                <tr key={persona.id}>
                  <td><strong>{persona.name}</strong></td>
                  <td>{persona.description || 'No description'}</td>
                  <td>
                    <span className="badge badge-blue">
                      {persona.model}
                    </span>
                  </td>
                  <td>{new Date(persona.createdAt).toLocaleDateString()}</td>
                  <td>
                    <div className="table-actions">
                      <button
                        className="btn-icon"
                        onClick={() => handleView(persona.id)}
                        title="View"
                      >
                        👁️
                      </button>
                      <button
                        className="btn-icon delete"
                        onClick={() => handleDelete(persona.id)}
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

      {showModal && selectedPersona && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{selectedPersona.name}</h3>
            </div>
            <div className="modal-body">
              {selectedPersona.description && (
                <div style={{ marginBottom: '1.5rem' }}>
                  <strong style={{ color: '#475569' }}>Description:</strong>
                  <p style={{ marginTop: '0.5rem', color: '#64748b' }}>
                    {selectedPersona.description}
                  </p>
                </div>
              )}
              
              <div style={{ marginBottom: '1.5rem' }}>
                <strong style={{ color: '#475569' }}>OpenAI Model:</strong>
                <p style={{ marginTop: '0.5rem' }}>
                  <span className="badge badge-blue">{selectedPersona.model}</span>
                </p>
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <strong style={{ color: '#475569' }}>Persona Prompt:</strong>
                <div 
                  style={{ 
                    marginTop: '0.5rem', 
                    padding: '1rem', 
                    background: '#f8fafc', 
                    borderRadius: '8px',
                    color: '#1e293b',
                    fontFamily: 'monospace',
                    fontSize: '0.875rem',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word'
                  }}
                >
                  {selectedPersona.personaPrompt}
                </div>
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                  <strong style={{ color: '#475569' }}>Agent Tools:</strong>
                  {!isEditing && (
                    <button 
                      className="btn-icon" 
                      onClick={() => setIsEditing(true)}
                      title="Edit tools"
                      style={{ fontSize: '0.875rem', padding: '0.25rem 0.5rem' }}
                    >
                      ✏️ Edit
                    </button>
                  )}
                </div>
                <div style={{ border: '1px solid #e5e7eb', borderRadius: '8px', padding: '12px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: isEditing ? 'pointer' : 'default' }}>
                      <input
                        type="checkbox"
                        checked={editedTools?.planning}
                        onChange={() => handleToolToggle('planning')}
                        disabled={!isEditing}
                        style={{ width: '16px', height: '16px' }}
                      />
                      <div>
                        <div style={{ fontWeight: 500, color: '#111827', fontSize: '0.875rem' }}>📋 Planning Tool</div>
                        <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Agent creates a plan before drafting</div>
                      </div>
                    </label>

                    <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: isEditing ? 'pointer' : 'default' }}>
                      <input
                        type="checkbox"
                        checked={editedTools?.currentMemoState}
                        onChange={() => handleToolToggle('currentMemoState')}
                        disabled={!isEditing}
                        style={{ width: '16px', height: '16px' }}
                      />
                      <div>
                        <div style={{ fontWeight: 500, color: '#111827', fontSize: '0.875rem' }}>📝 Current Memo State</div>
                        <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Agent can read already drafted sections</div>
                      </div>
                    </label>

                    <label style={{ display: 'flex', alignItems: 'center', gap: '10px', opacity: 0.6 }}>
                      <input
                        type="checkbox"
                        checked={true}
                        disabled
                        style={{ width: '16px', height: '16px' }}
                      />
                      <div>
                        <div style={{ fontWeight: 500, color: '#111827', fontSize: '0.875rem' }}>🔍 Document Search (Always Enabled)</div>
                        <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Agent searches uploaded documents</div>
                      </div>
                    </label>

                    <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: isEditing ? 'pointer' : 'default' }}>
                      <input
                        type="checkbox"
                        checked={editedTools?.webSearch}
                        onChange={() => handleToolToggle('webSearch')}
                        disabled={!isEditing}
                        style={{ width: '16px', height: '16px' }}
                      />
                      <div>
                        <div style={{ fontWeight: 500, color: '#111827', fontSize: '0.875rem' }}>🌐 Web Search</div>
                        <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Agent can search the web for current information</div>
                      </div>
                    </label>

                    <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: isEditing ? 'pointer' : 'default' }}>
                      <input
                        type="checkbox"
                        checked={editedTools?.humanInLoop}
                        onChange={() => handleToolToggle('humanInLoop')}
                        disabled={!isEditing}
                        style={{ width: '16px', height: '16px' }}
                      />
                      <div>
                        <div style={{ fontWeight: 500, color: '#111827', fontSize: '0.875rem' }}>❓ Human in the Loop</div>
                        <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Agent can ask you questions during generation</div>
                      </div>
                    </label>
                  </div>
                </div>
              </div>

              <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '0.875rem', color: '#64748b' }}>
                  <p>Created: {new Date(selectedPersona.createdAt).toLocaleString()}</p>
                  <p>Last Updated: {new Date(selectedPersona.updatedAt).toLocaleString()}</p>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              {isEditing ? (
                <>
                  <button className="btn btn-secondary" onClick={handleCancelEdit}>
                    Cancel
                  </button>
                  <button className="btn btn-primary" onClick={handleSaveTools}>
                    💾 Save Tools
                  </button>
                </>
              ) : (
                <button className="btn btn-secondary" onClick={closeModal}>
                  Close
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManagePersonas;


