import axios from 'axios';

const configured = import.meta.env.VITE_API_URL;
const api = axios.create({
  baseURL: configured === undefined ? 'http://localhost:3000' : configured,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.error ||
      (error.request && !error.response ? 'Нет соединения с сервером' : error.message);
    return Promise.reject(new Error(message));
  }
);

export const fetchProblems = (search = '') =>
  api.get('/problems', { params: search ? { search } : {} });

export const createProblem = (body) => api.post('/problems', body);
export const updateProblem = (id, body) => api.put(`/problems/${id}`, body);
export const deleteProblem = (id) => api.delete(`/problems/${id}`);

export const fetchContests = () => api.get('/contests');
export const createContest = (body) => api.post('/contests', body);
export const updateContest = (id, body) => api.put(`/contests/${id}`, body);
export const deleteContest = (id) => api.delete(`/contests/${id}`);

export const fetchSubmissions = () => api.get('/submissions');
export const createSubmission = (body) => api.post('/submissions', body);
export const updateSubmission = (id, body) => api.put(`/submissions/${id}`, body);
export const deleteSubmission = (id) => api.delete(`/submissions/${id}`);

export const login = (email, password) => api.post('/auth/login', { email, password });
export const register = (email, password) => api.post('/auth/register', { email, password });
export const fetchProfile = () => api.get('/auth/profile');
