import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3080/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true, // Important: send cookies with requests
});

// Add response interceptor to handle 401 errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Redirect to login page on authentication error
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Templates API
export const templatesAPI = {
  create: async (formData) => {
    const response = await api.post('/templates/create', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },
  
  getAll: async () => {
    const response = await api.get('/templates');
    return response.data;
  },
  
  getOne: async (id) => {
    const response = await api.get(`/templates/${id}`);
    return response.data;
  },
  
  update: async (id, data) => {
    const response = await api.put(`/templates/${id}`, data);
    return response.data;
  },
  
  delete: async (id) => {
    const response = await api.delete(`/templates/${id}`);
    return response.data;
  },
  
  getSectionHistory: async (id, sectionId) => {
    const response = await api.get(`/templates/${id}/sections/${sectionId}/history`);
    return response.data;
  },
  
  restoreSectionVersion: async (id, sectionId, versionTimestamp) => {
    const response = await api.post(`/templates/${id}/sections/${sectionId}/restore`, { versionTimestamp });
    return response.data;
  },
};

// Memos API
export const memosAPI = {
  generate: async (formData) => {
    const response = await api.post('/memos/generate', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },
  
  getAll: async () => {
    const response = await api.get('/memos');
    return response.data;
  },
  
  getOne: async (id) => {
    const response = await api.get(`/memos/${id}`);
    return response.data;
  },
  
  update: async (id, data) => {
    const response = await api.put(`/memos/${id}`, data);
    return response.data;
  },
  
  delete: async (id) => {
    const response = await api.delete(`/memos/${id}`);
    return response.data;
  },
};

// Personas API
export const personasAPI = {
  create: async (data) => {
    const response = await api.post('/personas/create', data);
    return response.data;
  },
  
  getAll: async () => {
    const response = await api.get('/personas');
    return response.data;
  },
  
  getOne: async (id) => {
    const response = await api.get(`/personas/${id}`);
    return response.data;
  },
  
  update: async (id, data) => {
    const response = await api.put(`/personas/${id}`, data);
    return response.data;
  },
  
  delete: async (id) => {
    const response = await api.delete(`/personas/${id}`);
    return response.data;
  },
};

// Auth API
export const authAPI = {
  getCurrentUser: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },
  
  login: async (username) => {
    const response = await api.post('/auth/login', { username });
    return response.data;
  },
  
  logout: async () => {
    const response = await api.post('/auth/logout');
    return response.data;
  },
};

// Agent API
export const agentAPI = {
  startGeneration: async (formData) => {
    const response = await api.post('/agent/start', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  getSessionStatus: async (sessionId) => {
    const response = await api.get(`/agent/sessions/${sessionId}/status`);
    return response.data;
  },

  getSessionMessages: async (sessionId, since = null) => {
    const params = since !== null ? { since } : {};
    const response = await api.get(`/agent/sessions/${sessionId}/messages`, { params });
    return response.data;
  },

  getPendingQuestions: async (sessionId) => {
    const response = await api.get(`/agent/sessions/${sessionId}/questions`);
    return response.data;
  },

  answerQuestion: async (questionId, answer) => {
    const response = await api.post(`/agent/questions/${questionId}/answer`, { answer });
    return response.data;
  },

  cancelSession: async (sessionId) => {
    const response = await api.post(`/agent/sessions/${sessionId}/cancel`);
    return response.data;
  },
};

export default api;


