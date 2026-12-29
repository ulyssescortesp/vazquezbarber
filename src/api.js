const TOKEN_KEY = 'vazquezbarber_admin_token';

export function getAdminToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAdminToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request(url, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (options.auth) {
    const token = getAdminToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Error de conexión con el servidor.');
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  getServices: () => request('/api/services'),
  getProducts: () => request('/api/products'),
  getSlots: (date) => request(`/api/slots?date=${encodeURIComponent(date)}`),
  createAppointment: (payload) =>
    request('/api/appointments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  createProductOrder: (payload) =>
    request('/api/product-orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminLogin: (username, password) =>
    request('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  adminMe: () => request('/api/admin/me', { auth: true }),
  adminChangePassword: (currentPassword, newPassword) =>
    request('/api/admin/change-password', {
      method: 'POST',
      auth: true,
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
  adminGetAppointments: ({ date = 'upcoming', status = 'all', search = '' } = {}) => {
    const params = new URLSearchParams();
    if (date) params.set('date', date);
    if (status) params.set('status', status);
    if (search) params.set('search', search);
    return request(`/api/admin/appointments?${params.toString()}`, { auth: true });
  },
  adminUpdateStatus: (id, status) =>
    request(`/api/admin/appointments/${id}`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify({ status }),
    }),
  adminBlockSlot: (date, time, reason) =>
    request('/api/admin/block-slot', {
      method: 'POST',
      auth: true,
      body: JSON.stringify({ date, time, reason }),
    }),
  adminDeleteAppointment: (id) =>
    request(`/api/admin/appointments/${id}`, {
      method: 'DELETE',
      auth: true,
    }),

  adminGetProductOrders: () => request('/api/admin/product-orders', { auth: true }),
  adminUpdateProductOrder: (id, status) =>
    request(`/api/admin/product-orders/${id}`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify({ status }),
    }),
  adminDeleteProductOrder: (id) =>
    request(`/api/admin/product-orders/${id}`, {
      method: 'DELETE',
      auth: true,
    }),

  getSchedule: () => request('/api/schedule'),
  adminSaveSchedule: (payload) =>
    request('/api/admin/schedule', {
      method: 'PUT',
      auth: true,
      body: JSON.stringify(payload),
    }),
  adminCloseDate: (date, reason) =>
    request('/api/admin/closed-dates', {
      method: 'POST',
      auth: true,
      body: JSON.stringify({ date, reason }),
    }),
  adminReopenDate: (date) =>
    request(`/api/admin/closed-dates/${encodeURIComponent(date)}`, {
      method: 'DELETE',
      auth: true,
    }),

  adminCreateProduct: (payload) =>
    request('/api/admin/products', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  adminUpdateProduct: (id, payload) =>
    request(`/api/admin/products/${id}`, {
      method: 'PUT',
      auth: true,
      body: JSON.stringify(payload),
    }),
  adminDeleteProduct: (id) =>
    request(`/api/admin/products/${id}`, {
      method: 'DELETE',
      auth: true,
    }),
};
