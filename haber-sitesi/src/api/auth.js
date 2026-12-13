import { apiFetch, setToken } from './client';

export async function login(email, password) {
  const data = await apiFetch('/auth/login', {
    method: 'POST',
    body: { email, password },
    token: '',
  });
  const token = data?.token;
  const user = data?.user;
  if (token) setToken(token);
  return { token, user };
}

export function logout() {
  setToken(null);
}

export async function fetchMe(token) {
  return apiFetch('/auth/me', { token });
}
