// Calls the NodeBackend tasks API. Requests go to /api on the same origin:
// Vite's dev server proxies them in development, nginx in the container.
const BASE = '/api/tasks';

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${BASE}${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers },
    });
  } catch {
    throw new Error('Cannot reach the API. Is NodeBackend running?');
  }

  if (response.status === 204) return null;

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const fieldErrors = body?.errors ? Object.entries(body.errors).map(([field, msg]) => `${field} ${msg}`) : [];
    throw new Error(fieldErrors.join(', ') || body?.message || `Request failed (${response.status})`);
  }
  return body;
}

export const listTasks = () => request('');

export const createTask = (title) => request('', { method: 'POST', body: JSON.stringify({ title }) });

export const updateTask = (id, changes) =>
  request(`/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(changes) });

export const deleteTask = (id) => request(`/${encodeURIComponent(id)}`, { method: 'DELETE' });
