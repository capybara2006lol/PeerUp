export const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const tokenKey = 'peerup.authToken';

export const savedToken = () => sessionStorage.getItem(tokenKey);
export const clearToken = () => sessionStorage.removeItem(tokenKey);

async function request(path, options = {}) {
  const token = savedToken();
  const headers = { ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), ...options.headers };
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
    if (response.status === 413) throw new Error('Файл слишком большой: PDF до 50 МБ.');
    if (response.status === 400 && path === '/admin/books') throw new Error('Проверь поля и файл: нужен PDF до 50 МБ, обложка PNG или JPEG.');
    if (response.status === 400 && path === '/mentor/profile') throw new Error('Проверь описание, названия, год и ссылки. Для ссылок нужен адрес https://.');
    if (response.status === 400 && path.endsWith('/review')) throw new Error('Выбери оценку от 1 до 5 и напиши отзыв от 10 символов.');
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
export const loadBooks = () => request('/books');
export const loadAdminBooks = () => request('/admin/books');
export const uploadBook = formData => request('/admin/books', { method: 'POST', body: formData });
export const setBookPublished = (id, published) => request(`/admin/books/${id}/published`, {
  method: 'PATCH', body: JSON.stringify({ published }),
});
export const uploadedBookPdfUrl = id => `${apiBaseUrl}/api/v1/books/${encodeURIComponent(id)}/pdf`;
export const uploadedBookCoverUrl = id => `${apiBaseUrl}/api/v1/books/${encodeURIComponent(id)}/cover`;
export const loadStudentQuestions = () => request('/questions');
export const createQuestion = ({ text, lesson, section }) => request('/questions', {
  method: 'POST', body: JSON.stringify({ text, lesson, section }),
});
export const loadMentorQuestions = () => request('/mentor/questions');
export const answerQuestion = (id, answer) => request(`/mentor/questions/${id}/answer`, {
  method: 'POST', body: JSON.stringify({ answer }),
});
export const loadMentorLeaderboard = () => request('/mentors/leaderboard');
export const loadMyMentorScore = () => request('/mentor/score');
export const loadMentorProfile = id => request(`/mentors/${encodeURIComponent(id)}`);
export const saveMentorProfile = fields => request('/mentor/profile', {
  method: 'PATCH', body: JSON.stringify(fields),
});
export const saveMentorReview = (id, fields) => request(`/mentors/${encodeURIComponent(id)}/review`, {
  method: 'PUT', body: JSON.stringify(fields),
});
export const loadStudentLessonRequests = () => request('/lesson-requests');
export const createLessonRequest = fields => request('/lesson-requests', {
  method: 'POST', body: JSON.stringify(fields),
});
export const loadMentorLessonRequests = () => request('/mentor/lesson-requests');
export const decideLessonRequest = (id, decision) => request(`/mentor/lesson-requests/${id}/${decision}`, { method: 'POST' });
export const completeLessonRequest = id => request(`/mentor/lesson-requests/${id}/complete`, { method: 'POST' });
export const loadNotifications = () => request('/notifications');
export const readNotification = id => request(`/notifications/${id}/read`, { method: 'POST' });
export const readAllNotifications = () => request('/notifications/read-all', { method: 'POST' });
export const loadUsers = () => request('/admin/users');
export const changeUserRole = (id, role) => request(`/admin/users/${id}/role`, {
  method: 'PATCH', body: JSON.stringify({ role }),
});
export const rejectMentorRequest = id => request(`/admin/users/${id}/mentor-request/reject`, { method: 'POST' });
