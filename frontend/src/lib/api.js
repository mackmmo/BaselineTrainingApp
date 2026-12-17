import { readApiResponse } from './apiResponse.js';
const base = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
// Django returns the current CSRF token with auth responses. Login can rotate it.
let csrf = '';
export async function api(path, method = 'GET', body) {
  const response = await fetch(`${base}/api/${path}`, {
    method,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(method !== 'GET' ? { 'X-CSRFToken': csrf } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const data = await readApiResponse(response);
  if (data?.csrf) csrf = data.csrf;
  return data;
}
