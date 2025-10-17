import React, { useState } from 'react';
import { templatesAPI } from '../services/api';

const CreateTemplate = () => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
  });
  const [manualFile, setManualFile] = useState(null);
  const [exampleFile, setExampleFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleManualFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setManualFile(e.target.files[0]);
    }
  };

  const handleExampleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setExampleFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!manualFile) {
      setError('Please upload an underwriting manual');
      return;
    }

    setLoading(true);

    try {
      const data = new FormData();
      data.append('name', formData.name);
      data.append('description', formData.description);
      data.append('manual', manualFile);
      if (exampleFile) {
        data.append('example', exampleFile);
      }

      await templatesAPI.create(data);
      
      setSuccess(true);
      setFormData({ name: '', description: '' });
      setManualFile(null);
      setExampleFile(null);
      
      // Reset file inputs
      document.getElementById('manual-upload').value = '';
      document.getElementById('example-upload').value = '';

    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create template');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h2>Create Template</h2>
        <p>Upload your underwriting manual and example to create a new template</p>
      </div>

      {error && (
        <div className="alert alert-error">
          <span>⚠️</span>
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="alert alert-success">
          <span>✓</span>
          <span>Template created successfully!</span>
        </div>
      )}

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Template Name *</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              className="form-input"
              placeholder="e.g., Standard Underwriting Template"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              className="form-textarea"
              placeholder="Brief description of this template..."
            />
          </div>

          <div className="form-group">
            <label className="form-label">Underwriting Manual * (PDF or TXT)</label>
            <div className="file-upload">
              <input
                id="manual-upload"
                type="file"
                accept=".pdf,.txt"
                onChange={handleManualFileChange}
              />
              <label htmlFor="manual-upload">
                <div className="upload-icon">📄</div>
                <p>Click to upload underwriting manual</p>
                <small>PDF or TXT files only</small>
              </label>
            </div>
            {manualFile && (
              <div className="selected-file">
                <span>📄 {manualFile.name}</span>
                <button
                  type="button"
                  className="remove-file"
                  onClick={() => setManualFile(null)}
                >
                  ×
                </button>
              </div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Example Table (Optional)</label>
            <div className="file-upload">
              <input
                id="example-upload"
                type="file"
                accept=".pdf,.txt"
                onChange={handleExampleFileChange}
              />
              <label htmlFor="example-upload">
                <div className="upload-icon">📊</div>
                <p>Click to upload example underwriting table</p>
                <small>PDF or TXT files only</small>
              </label>
            </div>
            {exampleFile && (
              <div className="selected-file">
                <span>📊 {exampleFile.name}</span>
                <button
                  type="button"
                  className="remove-file"
                  onClick={() => setExampleFile(null)}
                >
                  ×
                </button>
              </div>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
          >
            {loading ? (
              <>
                <div className="spinner" style={{ width: '20px', height: '20px', borderWidth: '2px' }}></div>
                Creating Template...
              </>
            ) : (
              <>
                🤖 Create Template with AI
              </>
            )}
          </button>
        </form>
      </div>

      <div className="card">
        <h3>How it works</h3>
        <ol style={{ paddingLeft: '1.5rem', color: '#64748b' }}>
          <li style={{ marginBottom: '0.5rem' }}>Upload your underwriting manual (required)</li>
          <li style={{ marginBottom: '0.5rem' }}>Optionally upload an example underwriting table</li>
          <li style={{ marginBottom: '0.5rem' }}>AI analyzes the documents and extracts structured sections</li>
          <li style={{ marginBottom: '0.5rem' }}>A reusable template is created for generating memos</li>
        </ol>
      </div>
    </div>
  );
};

export default CreateTemplate;


