export const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const tokenKey = 'peerup.authToken';

export const savedToken = () => sessionStorage.getItem(tokenKey);
export const clearToken = () => sessionStorage.removeItem(tokenKey);

async function request(path, options = {}) {
  const token = savedToken();
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers.Authorization = `Bearer ${token}`;
  let response;
  try {
    response = await fetch(`${apiBaseUrl}/api/v1${path}`, { ...options, headers, cache: 'no-store' });
  } catch {
    throw new Error('Нет соединения с сервером PeerUp. Попробуй ещё раз позже.');
  }
  if (!response.ok) {
    if (response.status === 401 && token && !path.startsWith('/auth/login')) {
      clearToken();
      dispatchEvent(new Event('peerup:auth-expired'));
    }
    if (response.status === 401) throw new Error('Неверный email или пароль либо срок входа истёк.');
    if (response.status === 403) throw new Error('Для этой страницы нет доступа.');
    if (response.status === 409) throw new Error('Этот адрес уже зарегистрирован или действие недоступно.');
    throw new Error(`Сервер не смог выполнить запрос (${response.status}).`);
  }
  return response.status === 204 ? null : response.json();
}

function rememberAuth(response) {
  sessionStorage.setItem(tokenKey, response.token);
  return response.user;
}

export const register = fields => request('/auth/register', { method: 'POST', body: JSON.stringify(fields) }).then(rememberAuth);
export const login = fields => request('/auth/login', { method: 'POST', body: JSON.stringify(fields) }).then(rememberAuth);
export const loadMe = () => savedToken() ? request('/auth/me') : Promise.resolve(null);
export const updateProfile = displayName => request('/auth/me', { method: 'PATCH', body: JSON.stringify({ displayName }) });
export const requestMentorRole = () => request('/auth/mentor-request', { method: 'POST' });
export async function logout() {
  try { if (savedToken()) await request('/auth/logout', { method: 'POST' }); }
  finally { clearToken(); }
}

export const loadCatalog = () => request('/chapters');
export const loadStudentQuestions = () => request('/questions');
export const createQuestion = ({ text, lesson, section }) => request('/questions', {
  method: 'POST', body: JSON.stringify({ text, lesson, section }),
});
export const loadMentorQuestions = () => request('/mentor/questions');
export const answerQuestion = (id, answer) => request(`/mentor/questions/${id}/answer`, {
  method: 'POST', body: JSON.stringify({ answer }),
});
export const loadUsers = () => request('/admin/users');
export const changeUserRole = (id, role) => request(`/admin/users/${id}/role`, {
  method: 'PATCH', body: JSON.stringify({ role }),
});
export const rejectMentorRequest = id => request(`/admin/users/${id}/mentor-request/reject`, { method: 'POST' });
