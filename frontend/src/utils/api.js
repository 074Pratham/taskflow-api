const BASE_URL = '/api/v1';

const getHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};

const request = async (method, path, body = null) => {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: getHeaders(),
    ...(body && { body: JSON.stringify(body) }),
  });
  const data = await res.json();
  if (!res.ok) throw { status: res.status, message: data.message, errors: data.errors };
  return data;
};

export const api = {
  // Auth
  register: (body) => request('POST', '/auth/register', body),
  login: (body) => request('POST', '/auth/login', body),
  logout: () => request('POST', '/auth/logout'),
  getMe: () => request('GET', '/auth/me'),
  changePassword: (body) => request('PUT', '/auth/change-password', body),

  // Tasks
  getTasks: (query = '') => request('GET', `/tasks${query}`),
  getTask: (id) => request('GET', `/tasks/${id}`),
  createTask: (body) => request('POST', '/tasks', body),
  updateTask: (id, body) => request('PUT', `/tasks/${id}`, body),
  deleteTask: (id) => request('DELETE', `/tasks/${id}`),
  archiveTask: (id) => request('PATCH', `/tasks/${id}/archive`),

  // Admin
  getDashboard: () => request('GET', '/admin/dashboard'),
  getUsers: (query = '') => request('GET', `/admin/users${query}`),
  updateUserRole: (id, role) => request('PATCH', `/admin/users/${id}/role`, { role }),
  toggleUserStatus: (id) => request('PATCH', `/admin/users/${id}/status`),
};
