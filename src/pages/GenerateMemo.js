import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { templatesAPI, personasAPI, agentAPI } from '../services/api';

const GenerateMemo = () => {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState([]);
  const [personas, setPersonas] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [selectedPersona, setSelectedPersona] = useState('');
  const [memoName, setMemoName] = useState('');
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingTemplates, setLoadingTemplates] = useState(true);
  const [loadingPersonas, setLoadingPersonas] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadTemplates();
    loadPersonas();
  }, []);

  const loadTemplates = async () => {
    try {
      const data = await templatesAPI.getAll();
      setTemplates(data);
    } catch (err) {
      setError('Failed to load templates');
    } finally {
      setLoadingTemplates(false);
    }
  };

  const loadPersonas = async () => {
    try {
      const data = await personasAPI.getAll();
      setPersonas(data);
    } catch (err) {
      console.error('Failed to load personas:', err);
      // Don't set error - personas are optional
    } finally {
      setLoadingPersonas(false);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files) {
      setFiles(Array.from(e.target.files));
    }
  };

  const removeFile = (index) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!selectedTemplate) {
      setError('Please select a template');
      return;
    }

    if (files.length === 0) {
      setError('Please upload at least one file');
      return;
    }

    setLoading(true);

    try {
      // Start agent generation directly with template and files
      const agentFormData = new FormData();
      agentFormData.append('templateId', selectedTemplate);
      agentFormData.append('memoName', memoName || 'Untitled Memo');
      
      // Add persona if selected
      if (selectedPersona) {
        agentFormData.append('personaId', selectedPersona);
      }
      
      // Add files for agent to process
      files.forEach(file => {
        agentFormData.append('files', file);
      });

      const agentResult = await agentAPI.startGeneration(agentFormData);
      
      // Redirect to edit page where user can watch agent work
      navigate(`/edit-memo/${agentResult.memoId}`);

    } catch (err) {
      console.error('Agent start error:', err);
      setError(err.response?.data?.error || err.message || 'Failed to start agent generation');
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h2>Generate Memo</h2>
        <p>Upload financial documents and select a template to generate an underwriting memo</p>
      </div>

      {error && (
        <div className="alert alert-error">
          <span>⚠️</span>
          <span>{error}</span>
        </div>
      )}

      <>
          <div className="card">
            <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Memo Name *</label>
            <input
              type="text"
              value={memoName}
              onChange={(e) => setMemoName(e.target.value)}
              className="form-input"
              placeholder="e.g., Company XYZ Q3 2023 Analysis"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Select Template *</label>
            {loadingTemplates ? (
              <div className="loading">
                <div className="spinner"></div>
                <p>Loading templates...</p>
              </div>
            ) : templates.length === 0 ? (
              <div className="alert alert-info">
                <span>ℹ️</span>
                <span>No templates available. Please create a template first.</span>
              </div>
            ) : (
              <select
                value={selectedTemplate}
                onChange={(e) => setSelectedTemplate(e.target.value)}
                className="form-select"
                required
              >
                <option value="">-- Select a template --</option>
                {templates.map(template => (
                  <option key={template.id} value={template.id}>
                    {template.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Select Persona (Optional)</label>
            {loadingPersonas ? (
              <div className="loading" style={{ padding: '1rem' }}>
                <div className="spinner" style={{ width: '24px', height: '24px' }}></div>
                <p style={{ fontSize: '0.875rem' }}>Loading personas...</p>
              </div>
            ) : (
              <>
                <select
                  value={selectedPersona}
                  onChange={(e) => setSelectedPersona(e.target.value)}
                  className="form-select"
                >
                  <option value="">-- Use default settings --</option>
                  {personas.map(persona => (
                    <option key={persona.id} value={persona.id}>
                      {persona.name} ({persona.model})
                    </option>
                  ))}
                </select>
                <small style={{ color: '#64748b', fontSize: '0.875rem', marginTop: '0.5rem', display: 'block' }}>
                  Choose a persona to customize the AI's analysis style and model. Leave blank to use default settings.
                </small>
              </>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Upload Documents * (10K, 10Q, etc.)</label>
            <div className="file-upload">
              <input
                id="files-upload"
                type="file"
                multiple
                accept=".pdf,.txt"
                onChange={handleFileChange}
              />
              <label htmlFor="files-upload">
                <div className="upload-icon">📁</div>
                <p>Click to upload documents (10K, 10Q, etc.)</p>
                <small>PDF or TXT files • Multiple files allowed</small>
              </label>
            </div>
            {files.length > 0 && (
              <div style={{ marginTop: '1rem' }}>
                {files.map((file, index) => (
                  <div key={index} className="selected-file" style={{ marginBottom: '0.5rem' }}>
                    <span>📄 {file.name}</span>
                    <button
                      type="button"
                      className="remove-file"
                      onClick={() => removeFile(index)}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading || templates.length === 0}
          >
            {loading ? (
              <>
                <div className="spinner" style={{ width: '20px', height: '20px', borderWidth: '2px' }}></div>
                Generating Memo...
              </>
            ) : (
              <>
                🤖 Generate Memo with AI
              </>
            )}
          </button>
            </form>
          </div>

          <div className="card">
            <h3>How it works</h3>
            <ol style={{ paddingLeft: '1.5rem', color: '#64748b' }}>
              <li style={{ marginBottom: '0.5rem' }}>Select a template that defines the memo structure</li>
              <li style={{ marginBottom: '0.5rem' }}>Upload relevant documents (10K, 10Q, financial statements, etc.)</li>
              <li style={{ marginBottom: '0.5rem' }}>AI agent creates a plan and drafts sections one by one</li>
              <li style={{ marginBottom: '0.5rem' }}>You can watch the agent's thinking process in real-time</li>
              <li style={{ marginBottom: '0.5rem' }}>Agent may ask you questions if it needs clarification</li>
            </ol>
          </div>
        </>
    </div>
  );
};

export default GenerateMemo;


