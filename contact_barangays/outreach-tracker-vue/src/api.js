const base = '/api';

async function request(path, options = {}) {
  const response = await fetch(base + path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}

export const api = {
  state: () => request('/state'),
  create: (meeting) => request('/meetings', { method: 'POST', body: meeting }),
  update: (id, meeting) => request(`/meetings/${id}`, { method: 'PUT', body: meeting }),
  remove: (id, version) => request(`/meetings/${id}`, { method: 'DELETE', body: { version } }),
  merge: (sourceId, targetId) => request('/meetings/merge', {
    method: 'POST',
    body: { source_id: sourceId, target_id: targetId },
  }),
};
