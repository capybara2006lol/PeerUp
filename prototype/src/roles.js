export const roleLabels = {
  STUDENT: 'Студент',
  MENTOR: 'Ментор',
  TEACHER: 'Преподаватель',
  ADMIN: 'Администратор',
  SUPERADMIN: 'Суперадмин',
};

export const canAnswer = role => ['MENTOR', 'TEACHER', 'SUPERADMIN'].includes(role);
export const canManageUsers = role => ['ADMIN', 'SUPERADMIN'].includes(role);
