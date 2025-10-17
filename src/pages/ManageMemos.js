import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { memosAPI } from '../services/api';
import { MDXEditor, headingsPlugin, listsPlugin, quotePlugin, thematicBreakPlugin, linkPlugin, linkDialogPlugin, tablePlugin, markdownShortcutPlugin } from '@mdxeditor/editor';
import '@mdxeditor/editor/style.css';

const ManageMemos = () => {
  const navigate = useNavigate();
  const [memos, setMemos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedMemo, setSelectedMemo] = useState(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    loadMemos();
  }, []);

  const loadMemos = async () => {
    try {
      const data = await memosAPI.getAll();
      setMemos(data);
    } catch (err) {
      setError('Failed to load memos');
    } finally {
      setLoading(false);
    }
  };

  const handleView = async (memoId) => {
    try {
      const memo = await memosAPI.getOne(memoId);
      setSelectedMemo(memo);
      setShowModal(true);
    } catch (err) {
      setError('Failed to load memo details');
    }
  };

  const handleEdit = (memoId) => {
    navigate(`/edit-memo/${memoId}`);
  };

  const handleDelete = async (memoId) => {
    if (!window.confirm('Are you sure you want to delete this memo?')) {
      return;
    }

    try {
      await memosAPI.delete(memoId);
      setMemos(prev => prev.filter(m => m.id !== memoId));
    } catch (err) {
      setError('Failed to delete memo');
    }
  };

  const handleExport = (memo) => {
    // Create a text representation of the memo
    let content = `${memo.name}\n`;
    content += `Generated: ${new Date(memo.createdAt).toLocaleString()}\n`;
    content += `Template: ${memo.templateName}\n`;
    content += `Source Files: ${memo.sourceFiles.join(', ')}\n`;
    content += '\n' + '='.repeat(80) + '\n\n';

    memo.sections.forEach((section, index) => {
      content += `${index + 1}. ${section.title}\n`;
      content += '-'.repeat(80) + '\n';
      content += section.content + '\n\n';
    });

    // Create and download file
    const blob = new Blob([content], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${memo.name.replace(/[^a-z0-9]/gi, '_')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedMemo(null);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Manage Memos</h2>
          <p>View, export, and manage your generated underwriting memos</p>
        </div>
        <button 
          className="btn btn-primary"
          onClick={() => navigate('/generate-memo')}
          style={{ marginLeft: 'auto' }}
        >
          ✍️ Generate Memo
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
            <p>Loading memos...</p>
          </div>
        </div>
      ) : memos.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">📄</div>
            <h3>No memos yet</h3>
            <p>Generate your first memo to get started</p>
          </div>
        </div>
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Template</th>
                <th>Source Files</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {memos.map(memo => (
                <tr key={memo.id}>
                  <td><strong>{memo.name}</strong></td>
                  <td>
                    <span className="badge badge-blue">
                      {memo.templateName}
                    </span>
                  </td>
                  <td>
                    <span className="badge badge-gray">
                      {memo.sourceFiles?.length || 0} files
                    </span>
                  </td>
                  <td>{new Date(memo.createdAt).toLocaleDateString()}</td>
                  <td>
                    <div className="table-actions">
                      <button
                        className="btn-icon"
                        onClick={() => handleView(memo.id)}
                        title="View"
                      >
                        👁️
                      </button>
                      <button
                        className="btn-icon"
                        onClick={() => handleEdit(memo.id)}
                        title="Edit"
                      >
                        ✏️
                      </button>
                      <button
                        className="btn-icon"
                        onClick={() => handleExport(memo)}
                        title="Export"
                      >
                        💾
                      </button>
                      <button
                        className="btn-icon delete"
                        onClick={() => handleDelete(memo.id)}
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

      {showModal && selectedMemo && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '800px' }}>
            <div className="modal-header">
              <h3>{selectedMemo.name}</h3>
            </div>
            <div className="modal-body">
              <div style={{ marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
                  <div>
                    <strong style={{ color: '#475569', fontSize: '0.875rem' }}>Template:</strong>
                    <p style={{ margin: '0.25rem 0', color: '#1e293b' }}>{selectedMemo.templateName}</p>
                  </div>
                  <div>
                    <strong style={{ color: '#475569', fontSize: '0.875rem' }}>Source Files:</strong>
                    <p style={{ margin: '0.25rem 0', color: '#1e293b' }}>
                      {selectedMemo.sourceFiles?.join(', ')}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <strong style={{ color: '#475569' }}>Memo Content:</strong>
                <div style={{ marginTop: '1rem' }}>
                  {selectedMemo.sections?.map((section, index) => (
                    <div
                      key={section.id}
                      style={{
                        padding: '1.5rem',
                        background: '#f8fafc',
                        borderRadius: '8px',
                        marginBottom: '1rem'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                        <span className="badge badge-gray">{index + 1}</span>
                        <strong style={{ color: '#1e293b', fontSize: '1.125rem' }}>{section.title}</strong>
                      </div>
                      <div
                        style={{
                          color: '#334155',
                          lineHeight: '1.6'
                        }}
                      >
                        <MDXEditor
                          key={`memo-section-${section.id}`}
                          markdown={section.content || ''}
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
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '0.875rem', color: '#64748b' }}>
                  <p>Created: {new Date(selectedMemo.createdAt).toLocaleString()}</p>
                  <p>Last Updated: {new Date(selectedMemo.updatedAt).toLocaleString()}</p>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-primary"
                onClick={() => handleExport(selectedMemo)}
              >
                💾 Export
              </button>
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

export default ManageMemos;


