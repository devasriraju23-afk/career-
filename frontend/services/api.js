/**
 * API Service Layer
 * Centralized Axios instance with JWT auth interceptors,
 * error handling, and typed endpoint functions.
 */
import axios from 'axios';
import Cookies from 'js-cookie';

const TOKEN_KEY = 'career_ai_token';
const USER_KEY  = 'career_ai_user';

// ─── Axios instance ──────────────────────────────────────────────────────────
const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = Cookies.get(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => Promise.reject(error));

// Global response error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid — clear session
      clearSession();
      if (typeof window !== 'undefined') {
        window.location.href = '/auth/login';
      }
    }
    return Promise.reject(error);
  }
);

// ─── Session helpers ─────────────────────────────────────────────────────────
export const saveSession = (token, user) => {
  Cookies.set(TOKEN_KEY, token, { expires: 1, sameSite: 'strict' }); // 1 day
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const clearSession = () => {
  Cookies.remove(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};

export const getStoredUser = () => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const isAuthenticated = () => !!Cookies.get(TOKEN_KEY);

// ─── Auth endpoints ──────────────────────────────────────────────────────────
export const authAPI = {
  register: (data) => api.post('/api/auth/register', data),
  login:    (data) => api.post('/api/auth/login', data),
  logout:   ()     => api.post('/api/auth/logout'),
};

// ─── User / Profile endpoints ────────────────────────────────────────────────
export const userAPI = {
  getProfile:   ()       => api.get('/api/user/profile'),
  updateProfile:(data)   => api.put('/api/user/profile', data),
  getStats:     ()       => api.get('/api/user/stats'),
  addSkill:     (skill)  => api.post('/api/user/skills/add', { skill }),
  removeSkill:  (skill)  => api.delete(`/api/user/skills/${encodeURIComponent(skill)}`),
};

// ─── Recommendation endpoints ────────────────────────────────────────────────
export const recommendAPI = {
  getFromSkills:  (skills, interests = []) =>
    api.post('/api/recommend/', { skills, interests }),
  getFromProfile: () =>
    api.get('/api/recommend/from-profile'),
  listCareers:    () =>
    api.get('/api/recommend/careers'),
};

// ─── Report endpoints ────────────────────────────────────────────────────────
export const reportAPI = {
  generate: (opts = {}) =>
    api.post('/api/report/generate', {
      include_roadmap:   opts.includeRoadmap   ?? true,
      include_skill_gap: opts.includeSkillGap  ?? true,
    }),
  getStatus: (taskId) =>
    api.get(`/api/report/status/${taskId}`),
  download: (opts = {}) =>
    api.post('/api/report/download', {
      include_roadmap:   opts.includeRoadmap   ?? true,
      include_skill_gap: opts.includeSkillGap  ?? true,
    }, { responseType: 'blob' }),
};

// ─── Error message extractor ─────────────────────────────────────────────────
export const getErrorMessage = (error) => {
  if (error.response?.data?.detail) {
    const detail = error.response.data.detail;
    if (Array.isArray(detail)) {
      return detail.map(d => d.msg || d.message).join(', ');
    }
    return String(detail);
  }
  if (error.message) return error.message;
  return 'An unexpected error occurred';
};

export default api;
