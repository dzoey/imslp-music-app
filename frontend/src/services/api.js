import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true
});

const auth = axios.create({
  baseURL: '/auth',
  withCredentials: true
});

export async function getCategories() {
  const response = await api.get('/categories');
  return response.data;
}

export async function getComposers(letter = null, instrument = null, period = null) {
  const params = {};
  if (letter) params.letter = letter;
  if (instrument) params.instrument = instrument;
  if (period) params.period = period;
  
  const response = await api.get('/composers', { params });
  return response.data;
}

export async function searchWorks(filters, type = 'scores') {
  const response = await api.post('/search', { filters, type });
  return response.data;
}

export async function getWorkDetails(id) {
  const response = await api.get(`/work/${encodeURIComponent(id)}`);
  return response.data;
}

export async function getRecordings(filters) {
  const response = await api.post('/recordings', { filters });
  return response.data;
}

export async function checkCredentials() {
  const response = await auth.get('/credentials');
  return response.data;
}

export async function saveCredentials(username, password) {
  const response = await auth.post('/credentials', { username, password });
  return response.data;
}

export async function clearCredentials() {
  const response = await auth.delete('/credentials');
  return response.data;
}

export function getProxyUrl(url) {
  return `/api/proxy?url=${encodeURIComponent(url)}`;
}