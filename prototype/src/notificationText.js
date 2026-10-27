const messages = {
  SLOT_EXTENDED: {
    en: ['Lesson time extended', 'Your mentor extended the lesson. Check the new duration.'],
    uz: ['Dars vaqti uzaytirildi', 'Mentor darsni uzaytirdi. Yangi davomiyligini tekshiring.'],
  },
  SLOT_CANCELLED: {
    en: ['Lesson cancelled by mentor', 'The mentor cancelled this time. You can choose another.'],
    uz: ['Mentor darsni bekor qildi', 'Mentor bu vaqtni bekor qildi. Boshqa vaqtni tanlashingiz mumkin.'],
  },
  SLOT_BOOKED: {
    en: ['Student booked a lesson', 'A student booked your available time.'],
    uz: ['Talaba darsga yozildi', "Talaba sizning bo'sh vaqtingizga yozildi."],
  },
  WAITLIST_JOINED: {
    en: ['Student joined the waitlist', 'A student is waiting for an available time.'],
    uz: ["Talaba navbatga qo'shildi", "Talaba bo'sh vaqtni kutmoqda."],
  },
  BOOKING_CANCELLED: {
    en: ['Student cancelled a lesson', 'The time is open again. The first student on the waitlist may be booked.'],
    uz: ['Talaba darsni bekor qildi', "Vaqt yana bo'sh. Navbatdagi birinchi talaba yozilishi mumkin."],
  },
  ZOOM_LINK: {
    en: ['Zoom lesson link', 'Your mentor added the Zoom link.'],
    uz: ['Zoom darsiga havola', 'Mentor Zoom havolasini qo‘shdi.'],
  },
  LESSON_COMPLETED: {
    en: ['Lesson completed', 'You can now leave a review for your mentor.'],
    uz: ["Dars o'tkazildi", 'Endi mentorga sharh qoldirishingiz mumkin.'],
  },
  WAITLIST_CONFLICT: {
    en: ['Waitlist request ended', 'This time could not be booked for you. Check your lessons.'],
    uz: ['Kutish yakunlandi', "Sizni bu vaqtga yozib bo'lmadi. Darslaringizni tekshiring."],
  },
  WAITLIST_ASSIGNED: {
    en: ['A time opened for you', 'You have been booked automatically. Check the lesson details.'],
    uz: ["Siz uchun vaqt bo'shadi", 'Siz avtomatik ravishda darsga yozildingiz. Tafsilotlarni tekshiring.'],
  },
  MENTOR_APPROVED: {
    en: ['Application approved', 'You can now answer student questions.'],
    uz: ['Ariza tasdiqlandi', 'Endi talabalar savollariga javob bera olasiz.'],
  },
  MENTOR_REJECTED: {
    en: ['Application declined', 'You can apply again from your profile.'],
    uz: ['Ariza rad etildi', 'Profilingizdan qayta ariza berishingiz mumkin.'],
  },
  MENTOR_APPLICATION: {
    en: ['New mentor application', 'A student has applied to become a mentor.'],
    uz: ['Yangi mentor arizasi', "Talaba mentor bo'lish uchun ariza berdi."],
  },
  LESSON_REQUEST: {
    en: ['New lesson request', 'A student requested a lesson. Open it to see the topic.'],
    uz: ['Yangi dars arizasi', "Talaba dars uchun ariza berdi. Mavzuni ko'rish uchun oching."],
  },
  QUESTION_CREATED: {
    en: ['New student question', 'A student asked a question. Open it to reply.'],
    uz: ['Talabadan yangi savol', 'Talaba savol berdi. Javob berish uchun oching.'],
  },
  QUESTION_ANSWERED: {
    en: ['Your question was answered', 'A mentor answered your question.'],
    uz: ['Savolingizga javob berildi', 'Mentor savolingizga javob berdi.'],
  },
  MENTOR_REVIEW: {
    en: ['New review', 'A student left a review on your profile.'],
    uz: ['Yangi sharh', 'Talaba profilingizga sharh qoldirdi.'],
  },
};

export function localizedNotification(item, language) {
  if (language === 'ru') return { title: item.title, body: item.body };
  if (item.type === 'LESSON_DECISION') {
    const accepted = item.title === 'Ментор согласился';
    return language === 'uz'
      ? { title: accepted ? 'Mentor rozi bo‘ldi' : 'Mentor arizani rad etdi',
        body: accepted ? 'Mentor dars arizangizga rozi bo‘ldi.' : 'Mentor dars arizangizni rad etdi.' }
      : { title: accepted ? 'Mentor accepted' : 'Mentor declined the request',
        body: accepted ? 'The mentor accepted your lesson request.' : 'The mentor declined your lesson request.' };
  }
  const [title, body] = messages[item.type]?.[language] || [item.title, item.body];
  return { title, body };
}
