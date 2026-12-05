import { track } from './analytics.js';
import { clearToken, rememberToken, rememberUser, savedToken } from './authStorage.js';
import { curatedBooks, curatedBookById } from './curatedBooks.js';

export const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const statisticsPdfUrl = (typeof window !== 'undefined' ? window.PEERUP_CONFIG?.statisticsPdfUrl : null)
  || import.meta.env.VITE_STATISTICS_PDF_URL;
export const statisticsBook = {
  id: 'statistics', title: 'Statistics', authors: 'James T. McClave · Terry Sincich',
  description: 'Учебник по статистике: сбор и описание данных, вероятность, проверка гипотез и регрессия. Для студентов 1–2 курсов.',
  subject: 'Статистика', pdfSize: 27338805, hasCover: false, published: true,
};
export { savedToken, clearToken };

async function request(path, options = {}) {
  const token = savedToken();
  const headers = { ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), ...options.headers };
  if (token) headers.Authorization = `Bearer ${token}`;
  let response;
  try {
    response = await fetch(`${apiBaseUrl}/api/v1${path}`, { ...options, headers, cache: 'no-store' });
  } catch (error) {
    if (path === '/assistant/chat' && error?.name === 'TimeoutError')
      throw new Error('Ответ занимает слишком много времени. Попробуй ещё раз.');
    throw new Error('Нет соединения с сервером PeerUp. Попробуй ещё раз позже.');
  }
  if (!response.ok) {
    if (path === '/assistant/chat' && response.status === 401) {
      throw new Error('Чат PeerUp временно недоступен. Попробуй позже.');
    }
    if (response.status === 401 && token && !path.startsWith('/auth/login')
      && response.headers.get('content-type')?.includes('application/json')) {
      clearToken();
      dispatchEvent(new Event('peerup:auth-expired'));
    }
    if (response.status === 401) throw new Error('Неверный email или пароль либо срок входа истёк.');
    if (response.status === 403) throw new Error('Для этой страницы нет доступа.');
    if (response.status === 400 && path === '/auth/reset-password') throw new Error('Ссылка недействительна или устарела.');
    if (response.status === 503 && path === '/auth/forgot-password') throw new Error('Восстановление временно недоступно.');
    if (response.status === 413) throw new Error('Файл слишком большой: PDF до 50 МБ.');
    if (response.status === 400 && path === '/auth/register') throw new Error('Проверьте имя, email, пароль и поля выбранной роли.');
    if (response.status === 400 && path === '/admin/books') throw new Error('Проверь поля и файл: нужен PDF до 50 МБ, обложка PNG или JPEG.');
    if (response.status === 400 && path === '/mentor/profile') throw new Error('Проверь описание, названия, год и ссылки. Для ссылок нужен адрес https://.');
    if (response.status === 400 && path.endsWith('/review')) throw new Error('Выбери оценку от 1 до 5 и напиши отзыв от 10 символов.');
    if (response.status === 400 && path.startsWith('/goals')) throw new Error('Выбери тип цели, предмет и хотя бы одну тему.');
    if (response.status === 400 && (path.includes('/slots') || path.includes('/slot-bookings') || path.includes('/slot-waitlist')))
      throw new Error('Проверь дату, длительность, тему и ссылку Zoom.');
    if (response.status === 409 && (path.includes('/slots') || path.includes('/slot-bookings') || path.includes('/slot-waitlist')))
      throw new Error('Это время уже занято или действие недоступно. Обнови расписание.');
    if (response.status === 409 && path.startsWith('/goals')) throw new Error('Цель в архиве. Верни её в активные, чтобы отмечать темы.');
    if (response.status === 409) throw new Error('Этот адрес уже зарегистрирован или действие недоступно.');
    if (path === '/assistant/chat' && response.status === 429) throw new Error('Слишком много сообщений. Попробуй через минуту.');
    if (path === '/assistant/chat' && response.status === 503) throw new Error('AI-помощник пока не настроен на сервере.');
    if (path === '/assistant/chat' && response.status === 504) throw new Error('Ответ занимает слишком много времени. Попробуй ещё раз.');
    if (path === '/assistant/chat' && response.status === 502) throw new Error('AI-помощник временно недоступен. Попробуй позже.');
    throw new Error(`Сервер не смог выполнить запрос (${response.status}).`);
  }
  if (![202, 204].includes(response.status) && !response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Сервер PeerUp временно недоступен. Вход сохранён; попробуй ещё раз позже.');
  }
  return [202, 204].includes(response.status) ? null : response.json();
}

function rememberAuth(response) {
  rememberToken(response.token, response.expiresAt, response.user);
  return response.user;
}

export const register = fields => request('/auth/register', { method: 'POST', body: JSON.stringify(fields) }).then(rememberAuth);
export const login = fields => request('/auth/login', { method: 'POST', body: JSON.stringify(fields) }).then(rememberAuth);
export const loadMe = () => savedToken()
  ? request('/auth/me', { signal: AbortSignal.timeout(10000) }).then(user => { rememberUser(user); return user; })
  : Promise.resolve(null);
export const updateProfile = fields => request('/auth/me', { method: 'PATCH', body: JSON.stringify(fields) });
export const requestMentorRole = () => request('/auth/mentor-request', { method: 'POST' });
export async function logout() {
  try { if (savedToken()) await request('/auth/logout', { method: 'POST' }); }
  finally { clearToken(); }
}

export const loadCatalog = () => request('/chapters');
export const sendAssistantMessage = fields => request('/assistant/chat', {
  method: 'POST', body: JSON.stringify(fields), signal: AbortSignal.timeout(35000),
});
export const loadGoals = () => request('/goals');
export const loadGoal = id => request(`/goals/${encodeURIComponent(id)}`);
export const createGoal = fields => request('/goals', { method: 'POST', body: JSON.stringify(fields) });
export const setGoalTopic = (id, sectionNumber, completed) => request(
  `/goals/${encodeURIComponent(id)}/topics/${encodeURIComponent(sectionNumber)}`,
  { method: 'PUT', body: JSON.stringify({ completed }) },
);
export const archiveGoal = id => request(`/goals/${encodeURIComponent(id)}/archive`, { method: 'POST' });
export const restoreGoal = id => request(`/goals/${encodeURIComponent(id)}/restore`, { method: 'POST' });
export const builtInBooks = [statisticsBook, ...curatedBooks];
export const loadBooks = () => request('/books')
  .then(items => [...items, ...curatedBooks.filter(book => !items.some(item => item.id === book.id))])
  .catch(() => builtInBooks);
export const loadAdminBooks = () => request('/admin/books');
export const uploadBook = formData => request('/admin/books', { method: 'POST', body: formData });
export const setBookPublished = (id, published) => request(`/admin/books/${id}/published`, {
  method: 'PATCH', body: JSON.stringify({ published }),
});
export const uploadedBookPdfUrl = id => id === 'statistics'
  ? statisticsPdfUrl
  : (typeof window !== 'undefined' ? window.PEERUP_CONFIG?.bookPdfUrls?.[id] : null)
    || curatedBookById(id)?.pdfUrl
    || `${apiBaseUrl}/api/v1/books/${encodeURIComponent(id)}/pdf`;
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
export const loadBookmarks = () => request('/bookmarks');
export const addBookmark = fields => request('/bookmarks', { method: 'POST', body: JSON.stringify(fields) });
export const removeBookmark = id => request(`/bookmarks/${encodeURIComponent(id)}`, { method: 'DELETE' });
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
export const completeLessonRequest = id => request(`/mentor/lesson-requests/${id}/complete`, { method: 'POST' }).then(recordLesson);
export const loadMentorSlots = id => request(`/mentors/${encodeURIComponent(id)}/slots`);
export const loadOwnSlots = () => request('/mentor/slots');
export const openMentorSlot = fields => request('/mentor/slots', { method: 'POST', body: JSON.stringify(fields) });
export const extendMentorSlot = (id, durationMinutes) => request(`/mentor/slots/${id}/duration`, {
  method: 'PATCH', body: JSON.stringify({ durationMinutes }),
});
export const closeMentorSlot = id => request(`/mentor/slots/${id}`, { method: 'DELETE' });
export const loadStudentSlotBookings = () => request('/slot-bookings');
export const bookMentorSlot = fields => request('/slot-bookings', { method: 'POST', body: JSON.stringify(fields) });
export const cancelSlotBooking = id => request(`/slot-bookings/${id}/cancel`, { method: 'POST' });
export const loadMentorSlotBookings = () => request('/mentor/slot-bookings');
export const setBookingZoomLink = (id, url) => request(`/mentor/slot-bookings/${id}/zoom-link`, {
  method: 'PATCH', body: JSON.stringify({ url }),
});
export const completeSlotBooking = id => request(`/mentor/slot-bookings/${id}/complete`, { method: 'POST' }).then(recordLesson);
export const loadStudentWaitlist = () => request('/slot-waitlist');
export const joinSlotWaitlist = fields => request('/slot-waitlist', { method: 'POST', body: JSON.stringify(fields) });
export const leaveSlotWaitlist = id => request(`/slot-waitlist/${id}/cancel`, { method: 'POST' });
export const loadMentorWaitlist = () => request('/mentor/slot-waitlist');
export const loadNotifications = () => request('/notifications');
export const readNotification = id => request(`/notifications/${id}/read`, { method: 'POST' });
export const readAllNotifications = () => request('/notifications/read-all', { method: 'POST' });
export const loadUsers = () => request('/admin/users');
export const changeUserRole = (id, role) => request(`/admin/users/${id}/role`, {
  method: 'PATCH', body: JSON.stringify({ role }),
});
export const rejectMentorRequest = id => request(`/admin/users/${id}/mentor-request/reject`, { method: 'POST' });

export const requestRecovery = email => request('/auth/forgot-password', {method:'POST',body:JSON.stringify({email})});
export const resetPassword = (token,password) => request('/auth/reset-password', {method:'POST',body:JSON.stringify({token,password})});

function recordLesson(result) {
  if (result?.completedAt || result?.status === 'COMPLETED') track('lesson_completed');
  return result;
}
