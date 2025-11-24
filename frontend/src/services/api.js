import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
});

// Request interceptor to add token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Projects
export const projectAPI = {
  getAll: (params) => api.get('/projects', { params }),
  getById: (id) => api.get(`/projects/${id}`),
  create: (data) => api.post('/projects', data),
  update: (id, data) => api.put(`/projects/${id}`, data),
  delete: (id) => api.delete(`/projects/${id}`),
};

// Test Cases
export const testCaseAPI = {
  getAll: (params) => api.get('/testcases', { params }),
  getById: (id) => api.get(`/testcases/${id}`),
  create: (data) => api.post('/testcases', data),
  update: (id, data) => api.put(`/testcases/${id}`, data),
  delete: (id) => api.delete(`/testcases/${id}`),
  bulkDelete: (ids) => api.post('/testcases/bulk-delete', { ids }),
  getHistory: (id) => api.get(`/testcases/${id}/history`),
};

// Test Executions
export const executionAPI = {
  getAll: (params) => api.get('/executions', { params }),
  getById: (id) => api.get(`/executions/${id}`),
  create: (data) => api.post('/executions', data),
  update: (id, data) => api.put(`/executions/${id}`, data),
  delete: (id) => api.delete(`/executions/${id}`),
  uploadAttachment: (id, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post(`/executions/${id}/attachments`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  deleteAttachment: (id, attachmentId) => api.delete(`/executions/${id}/attachments/${attachmentId}`),
};

// Test Plans
export const testPlanAPI = {
  getAll: (params) => api.get('/testplans', { params }),
  getById: (id) => api.get(`/testplans/${id}`),
  create: (data) => api.post('/testplans', data),
  update: (id, data) => api.put(`/testplans/${id}`, data),
  delete: (id) => api.delete(`/testplans/${id}`),
};

// Test Suites
export const testSuiteAPI = {
  getAll: (params) => api.get('/testsuites', { params }),
  getById: (id) => api.get(`/testsuites/${id}`),
  create: (data) => api.post('/testsuites', data),
  update: (id, data) => api.put(`/testsuites/${id}`, data),
  delete: (id) => api.delete(`/testsuites/${id}`),
  addTestCase: (id, testCaseId) => api.post(`/testsuites/${id}/testcases/${testCaseId}`),
  removeTestCase: (id, testCaseId) => api.delete(`/testsuites/${id}/testcases/${testCaseId}`),
};

// Requirements
export const requirementAPI = {
  getAll: (params) => api.get('/requirements', { params }),
  getById: (id) => api.get(`/requirements/${id}`),
  create: (data) => api.post('/requirements', data),
  update: (id, data) => api.put(`/requirements/${id}`, data),
  delete: (id) => api.delete(`/requirements/${id}`),
  getTraceability: (projectId) => api.get(`/requirements/traceability/${projectId}`),
};

// Reports
export const reportAPI = {
  getMetrics: (params) => api.get('/reports/metrics', { params }),
  getExecutionSummary: (params) => api.get('/reports/execution-summary', { params }),
  getCoverage: (params) => api.get('/reports/coverage', { params }),
  getTrends: (params) => api.get('/reports/trends', { params }),
  export: (data) => api.post('/reports/export', data, { responseType: 'blob' }),
};

// Users
export const userAPI = {
  getAll: () => api.get('/users'),
  getById: (id) => api.get(`/users/${id}`),
  update: (id, data) => api.put(`/users/${id}`, data),
  delete: (id) => api.delete(`/users/${id}`),
  updateProfile: (data) => api.put('/users/profile', data),
};

export default api;
