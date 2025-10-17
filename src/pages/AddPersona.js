import React, { useState } from 'react';
import { personasAPI } from '../services/api';

const OPENAI_MODELS = [
  { value: 'gpt-5', label: 'GPT-5 (Recommended)', description: 'Most capable, balanced performance' },
  { value: 'gpt-5-mini', label: 'GPT-5 Mini', description: 'Fast and cost-effective' },
  { value: 'gpt-5-nano', label: 'GPT-5 Nano', description: 'Ultra-fast and efficient' },
];

const DEFAULT_PERSONA_PROMPT = 'You are an expert underwriting analyst.';

const AddPersona = () => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    model: 'gpt-5',
    personaPrompt: DEFAULT_PERSONA_PROMPT,
    toolsConfig: {
      planning: true,
      currentMemoState: true,
      documentSearch: true, // Always enabled
      webSearch: false,
      humanInLoop: false
    }
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleToolToggle = (toolName) => {
    if (toolName === 'documentSearch') return; // Cannot disable document search
    setFormData(prev => ({
      ...prev,
      toolsConfig: {
        ...prev.toolsConfig,
        [toolName]: !prev.toolsConfig[toolName]
      }
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!formData.name.trim()) {
      setError('Please enter a persona name');
      return;
    }

    if (!formData.personaPrompt.trim()) {
      setError('Please enter a persona prompt');
      return;
    }

    setLoading(true);

    try {
      await personasAPI.create(formData);
      
      setSuccess(true);
      setFormData({ 
        name: '', 
        description: '', 
        model: 'gpt-5',
        personaPrompt: DEFAULT_PERSONA_PROMPT,
        toolsConfig: {
          planning: true,
          currentMemoState: true,
          documentSearch: true,
          webSearch: false,
          humanInLoop: false
        }
      });

    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create persona');
    } finally {
      setLoading(false);
    }
  };

  const selectedModel = OPENAI_MODELS.find(m => m.value === formData.model);

  return (
    <div>
      <div className="page-header">
        <h2>Add Persona</h2>
        <p>Create an AI persona to customize how memos are generated</p>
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
          <span>Persona created successfully!</span>
        </div>
      )}

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Persona Name *</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              className="form-input"
              placeholder="e.g., Senior Credit Analyst, Risk-Focused Analyst"
              required
            />
            <small style={{ color: '#64748b', fontSize: '0.875rem' }}>
              A descriptive name to identify this persona
            </small>
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              className="form-textarea"
              rows={2}
              placeholder="Brief description of this persona's characteristics..."
            />
          </div>

          <div className="form-group">
            <label className="form-label">OpenAI Model *</label>
            <select
              name="model"
              value={formData.model}
              onChange={handleInputChange}
              className="form-input"
              required
            >
              {OPENAI_MODELS.map(model => (
                <option key={model.value} value={model.value}>
                  {model.label}
                </option>
              ))}
            </select>
            {selectedModel && (
              <small style={{ color: '#64748b', fontSize: '0.875rem' }}>
                {selectedModel.description}
              </small>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Persona Prompt *</label>
            <textarea
              name="personaPrompt"
              value={formData.personaPrompt}
              onChange={handleInputChange}
              className="form-textarea"
              rows={6}
              placeholder="You are an expert underwriting analyst..."
              required
            />
            <small style={{ color: '#64748b', fontSize: '0.875rem' }}>
              This system prompt defines how the AI will behave when generating memos. Be specific about the perspective, tone, and expertise level.
            </small>
          </div>

          <div className="form-group">
            <label className="form-label">Agent Tools Configuration</label>
            <div style={{ border: '1px solid #e5e7eb', borderRadius: '8px', padding: '16px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.toolsConfig.planning}
                    onChange={() => handleToolToggle('planning')}
                    style={{ width: '18px', height: '18px' }}
                  />
                  <div>
                    <div style={{ fontWeight: 600, color: '#111827' }}>📋 Planning Tool</div>
                    <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>Agent creates a plan before drafting</div>
                  </div>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.toolsConfig.currentMemoState}
                    onChange={() => handleToolToggle('currentMemoState')}
                    style={{ width: '18px', height: '18px' }}
                  />
                  <div>
                    <div style={{ fontWeight: 600, color: '#111827' }}>📝 Current Memo State</div>
                    <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>Agent can read already drafted sections</div>
                  </div>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '12px', opacity: 0.6 }}>
                  <input
                    type="checkbox"
                    checked={true}
                    disabled
                    style={{ width: '18px', height: '18px' }}
                  />
                  <div>
                    <div style={{ fontWeight: 600, color: '#111827' }}>🔍 Document Search (Always Enabled)</div>
                    <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>Agent searches uploaded documents</div>
                  </div>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.toolsConfig.webSearch}
                    onChange={() => handleToolToggle('webSearch')}
                    style={{ width: '18px', height: '18px' }}
                  />
                  <div>
                    <div style={{ fontWeight: 600, color: '#111827' }}>🌐 Web Search</div>
                    <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>Agent can search the web for current information</div>
                  </div>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.toolsConfig.humanInLoop}
                    onChange={() => handleToolToggle('humanInLoop')}
                    style={{ width: '18px', height: '18px' }}
                  />
                  <div>
                    <div style={{ fontWeight: 600, color: '#111827' }}>❓ Human in the Loop</div>
                    <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>Agent can ask you questions during generation</div>
                  </div>
                </label>
              </div>
            </div>
            <small style={{ color: '#64748b', fontSize: '0.875rem', marginTop: '0.5rem', display: 'block' }}>
              Configure which tools the agent can use when generating memos with this persona.
            </small>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
          >
            {loading ? (
              <>
                <div className="spinner" style={{ width: '20px', height: '20px', borderWidth: '2px' }}></div>
                Creating Persona...
              </>
            ) : (
              <>
                💡 Create Persona
              </>
            )}
          </button>
        </form>
      </div>

      <div className="card">
        <h3>💡 Tips for Creating Personas</h3>
        <ul style={{ paddingLeft: '1.5rem', color: '#64748b' }}>
          <li style={{ marginBottom: '0.5rem' }}>
            <strong>Be specific:</strong> Define the expertise level, perspective, and focus areas
          </li>
          <li style={{ marginBottom: '0.5rem' }}>
            <strong>Set the tone:</strong> Specify if analysis should be conservative, balanced, or aggressive
          </li>
          <li style={{ marginBottom: '0.5rem' }}>
            <strong>Include context:</strong> Mention industry focus, risk tolerance, or regulatory considerations
          </li>
          <li style={{ marginBottom: '0.5rem' }}>
            <strong>Example prompts:</strong>
            <ul style={{ marginTop: '0.5rem', paddingLeft: '1.5rem' }}>
              <li>"You are a senior credit analyst with 15 years of experience in commercial lending. Focus on debt service coverage and covenant analysis."</li>
              <li>"You are a risk-focused underwriter specializing in emerging markets. Emphasize geopolitical and currency risks."</li>
              <li>"You are a venture capital analyst evaluating early-stage technology companies. Focus on market opportunity and team assessment."</li>
            </ul>
          </li>
        </ul>
      </div>
    </div>
  );
};

export default AddPersona;

