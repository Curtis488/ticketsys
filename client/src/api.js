async function request(path, { method = 'GET', body } = {}) {
  const isFile = body instanceof Blob;
  const res = await fetch('/api' + path, {
    method,
    headers: body ? { 'Content-Type': isFile ? body.type : 'application/json' } : undefined,
    body: isFile ? body : body && JSON.stringify(body),
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) window.dispatchEvent(new Event('signed-out'));
  if (!res.ok) throw new Error(data.errors?.join('; ') || data.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  me: () => request('/me').then((r) => r.user),
  changeName: (name) => request('/me', { method: 'PATCH', body: { name } }).then((r) => r.user),
  register: (account) => request('/register', { method: 'POST', body: account }), // { user, emailSent }
  login: (credentials) => request('/login', { method: 'POST', body: credentials }).then((r) => r.user),
  logout: () => request('/logout', { method: 'POST' }),
  // Without an email, it's for the logged-in client.
  requestPasswordLink: (email) => request('/password/request', { method: 'POST', body: { email } }),
  resetPassword: (token, password) => request('/password/reset', { method: 'POST', body: { token, password } }),
  dishes: () => request('/dishes'),
  addDish: (dish) => request('/dishes', { method: 'POST', body: dish }),
  updateDish: (id, changes) => request(`/dishes/${id}`, { method: 'PATCH', body: changes }),
  setDishPhoto: (id, photo) => request(`/dishes/${id}/photo`, { method: 'PUT', body: photo }),
  activeOrders: () => request('/orders'),
  // All of them, or with a `view` ({ period, date }) only those of one day, week, month or year.
  orderHistory: (view, before) => {
    const given = Object.entries({ ...view, before }).filter(([, value]) => value !== undefined);
    return request(`/orders/history?${new URLSearchParams(given)}`);
  },
  report: (period, date) => request(`/reports?period=${period}${date ? `&date=${date}` : ''}`),
  createOrder: (order) => request('/orders', { method: 'POST', body: order }),
  setOrderStatus: (id, status) => request(`/orders/${id}`, { method: 'PATCH', body: { status } }),
};
