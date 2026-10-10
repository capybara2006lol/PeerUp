export const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
export const apiEnabled = Boolean(apiBaseUrl);

const studentStorageKey = 'mindboost.studentId';
const mentorStorageKey = 'mindboost.mentorKey';

export function studentId() {
  let id = localStorage.getItem(studentStorageKey);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(studentStorageKey, id);
  }
  return id;
}

export const savedMentorKey = () => sessionStorage.getItem(mentorStorageKey) || '';
export function saveMentorKey(key) {
  if (key) sessionStorage.setItem(mentorStorageKey, key);
  else sessionStorage.removeItem(mentorStorageKey);
}

async function request(path, { mentorKey, ...options } = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (mentorKey) headers['X-Mentor-Key'] = mentorKey;
  let response;
  try {
    response = await fetch(`${apiBaseUrl}/api/v1${path}`, { ...options, headers });
  } catch {
    throw new Error('Нет соединения с сервером MindBoost. Попробуй ещё раз позже.');
  }
  if (!response.ok) {
    if (response.status === 401) throw new Error('Неверный код наставника.');
    throw new Error(`Сервер не смог выполнить запрос (${response.status}).`);
  }
  return response.json();
}

export const loadStudentQuestions = () => request(`/questions?studentId=${encodeURIComponent(studentId())}`);
export const createQuestion = ({ text, lesson, section }) => request('/questions', {
  method: 'POST',
  body: JSON.stringify({ studentId: studentId(), text, lesson, section }),
});
export const loadMentorQuestions = key => request('/mentor/questions', { mentorKey: key });
export const answerQuestion = (id, answer, key) => request(`/mentor/questions/${id}/answer`, {
  method: 'POST', mentorKey: key, body: JSON.stringify({ answer }),
});
