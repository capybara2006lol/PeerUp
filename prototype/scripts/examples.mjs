import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const lessons = [
  ['2.4', 'mean-median', {
    ru: ['Как одна оценка меняет среднее и медиану', 'Пять студентов набрали 50, 55, 60, 65 и 70 баллов. Как изменятся показатели группы, если последний результат вырастет до 100?', 'Сумма баллов равна 300. Делим на пять и получаем среднее 60. Медиана тоже 60 — это третий результат в отсортированном ряду.', 'После замены сумма равна 330, среднее — 66. Третий результат по-прежнему 60. Для описания студента в середине группы медиана сохранила смысл, хотя среднее выросло на 6 баллов.'],
    en: ['How one score changes the mean and median', 'Five students scored 50, 55, 60, 65 and 70 points. What changes if the last score rises to 100?', 'The scores total 300. Divide by five to get a mean of 60. The median is also 60, the third score in the sorted list.', 'The new total is 330 and the mean is 66. The third score is still 60. The median still describes the student in the middle even though the mean rose by six points.'],
    uz: ['Bitta ball o‘rtacha qiymat va medianaga qanday ta’sir qiladi?', 'Besh talaba 50, 55, 60, 65 va 70 ball oldi. Oxirgi natija 100 ballga ko‘tarilsa, nima o‘zgaradi?', 'Ballar yig‘indisi 300. Uni beshga bo‘lsak, o‘rtacha qiymat 60 chiqadi. Tartiblangan qatordagi uchinchi ball ham 60, demak mediana 60.', 'Yangi yig‘indi 330, o‘rtacha qiymat esa 66. Uchinchi ball hamon 60. O‘rtacha qiymat olti ballga oshgan bo‘lsa ham, mediana qator o‘rtasidagi talabaning natijasini ko‘rsatadi.'],
  }],
  ['2.5', 'standard-deviation', {
    ru: ['Как рассчитать стандартное отклонение', 'Два автобуса трижды опоздали. У первого задержки составили 4, 4 и 4 минуты, у второго — 1, 4 и 7. У какого автобуса время прибытия было стабильнее?', 'В обеих тройках среднее равно 4. У второго автобуса отклонения от среднего равны −3, 0 и 3. Квадраты отклонений дают в сумме 18.', 'Описываем все три поездки, поэтому делим на 3. Дисперсия равна 6 мин², стандартное отклонение √6 ≈ 2,45 минуты. У первого автобуса оно равно нулю. Если бы по трём поездкам оценивали дисперсию всех рейсов, для выборочной оценки делили бы на 2.'],
    en: ['How to calculate standard deviation', 'Two buses were late three times each. One was late by 4, 4 and 4 minutes, the other by 1, 4 and 7. Which had more consistent arrival times?', 'Both means are 4. For the second bus the deviations are −3, 0 and 3 minutes. Their squares sum to 18.', 'To describe these three trips, divide by 3. The variance is 6 min² and the standard deviation is √6 ≈ 2.45 minutes. The first bus has zero standard deviation. To estimate the variance of all trips from this sample, the denominator would be 2.'],
    uz: ['Standart og‘ishni qanday hisoblash mumkin?', 'Ikki avtobus uch martadan kechikdi. Birinchisi 4, 4 va 4 daqiqa, ikkinchisi 1, 4 va 7 daqiqa kechikdi. Qaysi avtobusning kelish vaqti barqarorroq edi?', 'Ikkalasida ham o‘rtacha kechikish 4 daqiqa. Ikkinchi avtobus uchun o‘rtachadan og‘ishlar −3, 0 va 3. Ularning kvadratlari yig‘indisi 18.', 'Aynan shu uch qatnovni tavsiflash uchun 18 ni 3 ga bo‘lamiz. Dispersiya 6 daqiqa², standart og‘ish √6 ≈ 2,45 daqiqa. Birinchi avtobusda standart og‘ish nol. Barcha qatnovlar dispersiyasini shu tanlanma orqali baholash uchun esa 2 ga bo‘lamiz.'],
  }],
  ['3.5', 'conditional-probability', {
    ru: ['Условная вероятность: кого считать в знаменателе?', 'Из 40 студентов курс повторяли 12. Из этих 12 экзамен сдали 9. Какова вероятность сдачи для случайно выбранного студента из тех, кто повторял курс?', 'Условие сужает группу до 12 человек. Среди них 9 сдали экзамен, поэтому искомая вероятность равна 9 / 12 = 75%.', 'Доля 9 / 40 = 22,5% отвечает на другой вопрос: какая часть всей группы и повторяла курс, и сдала экзамен. Чтобы вычислить вероятность повторения курса среди сдавших, нужно знать общее число сдавших.'],
    en: ['Conditional probability: who belongs in the denominator?', 'Of 40 students, 12 retook a course. Nine of those 12 passed the exam. What is the probability of passing for a randomly selected student who retook the course?', 'The condition narrows the group to 12 students. Nine passed, so the probability is 9 / 12 = 75%.', 'The fraction 9 / 40 = 22.5% describes the share of the whole group who both retook the course and passed. To find the probability of having retaken the course among those who passed, we need the total number who passed.'],
    uz: ['Shartli ehtimollik: maxrajga kimlarni kiritamiz?', '40 talabadan 12 nafari kursni qayta o‘qidi. Shu 12 talabadan 9 nafari imtihondan o‘tdi. Kursni qayta o‘qiganlar orasidan tasodifan tanlangan talabaning imtihondan o‘tgan bo‘lish ehtimoli qancha?', 'Shart guruhni 12 talabaga qisqartiradi. Ulardan 9 nafari imtihondan o‘tgan, demak ehtimollik 9 / 12 = 75%.', '9 / 40 = 22,5% esa butun guruhda ham kursni qayta o‘qigan, ham imtihondan o‘tgan talabalar ulushidir. Imtihondan o‘tganlar orasida kursni qayta o‘qiganlar ulushini topish uchun imtihondan o‘tganlarning umumiy soni kerak.'],
  }],
];

const labels = { ru: ['Русский','К теме','Решение'], uz: ['O‘zbekcha','Mavzuga qaytish','Yechim'], en: ['English','Back to topic','Solution'] };
export async function writeExamples(root, origin) {
  const routes = [];
  for (const [section, slug, versions] of lessons) {
    const url = lang => '/' + lang + '/examples/' + slug + '.html';
    const languages = Object.keys(versions);
    const alternate = languages.map(lang => `<link rel="alternate" hreflang="${lang}" href="${origin}${url(lang)}">`).join('\n');
    const navigation = languages.map(lang => `<a lang="${lang}" hreflang="${lang}" href="${url(lang)}">${labels[lang][0]}</a>`).join(' · ');
    for (const [lang, [title, question, steps, result]] of Object.entries(versions)) {
      const route = url(lang);
      const html = `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} — PeerUp</title><meta name="description" content="${question}"><meta property="og:description" content="${question}"><link rel="canonical" href="${origin}${route}">${alternate}
<style>body{font:1.15rem/1.65 system-ui,sans-serif;color:#142943;background:#fafafa;margin:0}main{max-width:42rem;margin:auto;padding:2rem 1.25rem}header{display:flex;justify-content:space-between;flex-wrap:wrap;gap:1rem}a{color:#184c89}h1{line-height:1.15;font-family:Georgia,serif}article{margin:3rem 0}footer{border-top:1px solid #ccc;padding-top:1rem}</style></head><body><main><header><a href="/">PeerUp</a><nav>${navigation}</nav></header><article><h1>${title}</h1><p>${question}</p><h2>${labels[lang][2]}</h2><p>${steps}</p><p>${result}</p></article><footer><a href="/section/${section}">${labels[lang][1]} § ${section}</a></footer></main></body></html>`;
      const dest = path.join(root, route);
      await mkdir(path.dirname(dest), {recursive:true});
      await writeFile(dest, html);
      routes.push(route);
    }
  }
  return routes;
}

