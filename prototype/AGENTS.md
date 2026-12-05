# Prototype Instructions

Переходы между страницами анимируют только основной контент (200 мс, 5 px, ease-out). Оболочка навигации остаётся на месте. Панель чата открывается за 200 мс и закрывается за 150 мс со смещением 8 px. При reduced motion движение отключается.

База знаний открывается выбором факультета IAF (International Accounting and Finance) или IBA (International Bank Administration). Четыре материала CIMA относятся к IAF для 1–4 курсов бакалавриата и магистратуры. В IBA они доступны как дополнительная литература. Introduction to Probability and Statistics относится к IBA. Учебник Statistics (McClave и Sincich) входит в основные подборки IAF и IBA.

На главной после заголовка «Учись в своём темпе» сразу идёт кнопка «База знаний». Это относится ко всем языкам и размерам экрана.

## Уточнение мобильной главной от 23 ноября 2026

Пользователь выбрал мобильный образец с иллюстрацией книг и академической шапочки справа от текста, тёмно-синей кнопкой «База знаний», блоком «Популярные функции» сразу под первым экраном и плавающей нижней панелью из четырёх пунктов: «Главная», «База знаний», «Задать вопрос», «Профиль». Дополнительные разделы открываются через кнопку меню в мобильной шапке. На компьютере сохраняй левую боковую панель. Это уточнение заменяет указания ниже о синей мобильной кнопке, иллюстрации под кнопкой и пяти пунктах нижней панели.

## Мобильная главная и навигация от 23 ноября 2026

На компьютере сохраняй левую боковую навигацию PeerUp. На телефоне показывай закреплённую нижнюю панель с основными разделами; дополнительные открывай снизу через «Ещё», не через боковой выдвижной блок. Главная использует нейтральный текст «Учись в своём темпе», синюю основную кнопку на всех размерах и отдельную мобильную компоновку иллюстрации без обрезания.

## Анимация логотипа от 18 ноября 2026

В логотипе PeerUp плавно и едва заметно покачивается только хвост лисы; лицо и название неподвижны. Сохраняй небольшой размах, медленный цикл и отключение анимации при `prefers-reduced-motion: reduce`.

## Размер боковой навигации от 17 ноября 2026

По присланной пользователем схеме блока Duolingo боковая панель на широком экране имеет ширину около 256 CSS px: 222,4 px содержимого плюс по 16 px внутренних отступов (субпиксельное расхождение зависит от масштаба браузера). Для PeerUp используй такую же ширину, пункты высотой около 56 px, шрифт 15 px/18 px с весом 700 и межбуквенным интервалом 0,8 px, значки около 30 px. Сохраняй белую/тёмную темы, цвета значков и настоящие разделы PeerUp.

## Светлая и тёмная темы от 17 ноября 2026

Рядом с поиском в шапке публичных страниц показывай кнопку переключения светлой и тёмной тем. Выбор сохраняется между посещениями в этом браузере. Тёмная палитра должна охватывать все рабочие страницы, формы, боковое меню и оболочку PDF-читалки, сохраняя оригинальный вид страниц PDF.

## Цветные значки боковой навигации от 17 ноября 2026

Пользователь уточнил: белый фон боковой панели и синий активный пункт сохраняются, а значкам нужно вернуть индивидуальные цвета. Домик и книга жёлтые, значок тем светло-синий; другие значки — в своих прежних цветах. Это уточнение заменяет правило о тёмно-синих значках ниже.

## Цвет боковой навигации от 17 ноября 2026

Пользователь уточнил, что боковая панель должна быть белой, как сама платформа. Текст и значки — тёмно-синие, активный пункт — синий с белыми надписью и значком. Это решение заменяет тёмный фон и разноцветные значки из предыдущего образца.

## Боковая навигация от 17 ноября 2026

На публичных страницах используй вертикальную тёмную панель слева по предоставленному образцу Duolingo: знак PeerUp вверху, крупные пункты с цветными значками и заметная рамка вокруг активного раздела. Основные пункты ведут на главную, в базу знаний, темы, вопросы, рейтинг менторов и профиль; дополнительные рабочие разделы раскрываются через «Ещё». На узком экране панель открывается слева по кнопке в шапке. Верхняя горизонтальная и нижняя мобильная навигация заменены этой панелью. В PDF-читалке и админке сохраняются их отдельные макеты.

## Интерактивное вступление от 17 ноября 2026

Пользователь попросил убрать интерактивное вступление. При открытии платформы показывай обычную главную без автоматического знакомства.

## Финальный знак PeerUp от 15 ноября 2026

Пользователь утвердил лису из `../output/logo-dem-smooth-chin.png` как финальный знак бренда. Сохраняй её форму, глаза, оттенки и градиенты. Четыре цветных формата для разных носителей подготовлены в `../output/brand-kit/`, чёрно-белые — в `../output/brand-kit-mono/`. Это более новое решение о фирменном знаке, чем приведённое ниже предпочтение текстового названия.

## Футер от 9 ноября 2026

На всех публичных страницах показывай единый футер с текстовым знаком «Peer Up», кратким описанием, ссылками на работающие разделы, помощь `/help` и Telegram `@OrgeIra`. Не показывай его в полноэкранной PDF-читалке и отдельной админке. На мобильном экране оставляй место для закреплённой нижней навигации. Текст футера должен переводиться на русский, узбекский и английский.

## Название в шапке от 9 ноября 2026

Пользователь попросил убрать графический логотип дизайнера и вернуть простое текстовое название «Peer Up» в шапке и мобильном меню. Иконка вкладки с графическим знаком также убрана. Это решение заменяет более раннее указание использовать `peerup-logo.png` и `peerup-mark.png`.

## Уточнение дизайна от 7 ноября 2026

Сохраняй короткий путь к книге: карточка книги сразу открывает PDF по кнопке «Читать книгу», а описание доступно отдельной ссылкой. На мобильной странице книги действие чтения должно быть видно без прокрутки. В поиске тем пустое состояние наставников ведёт к вопросу по найденной теме. На странице темы книжная ссылка и вопрос находятся перед дополнительным примером; ответ на мини-задание скрыт до раскрытия. Мобильное меню не дублирует основной пункт «Задать вопрос», а навигация по главам в PDF раскрывается по запросу, сохраняя номер страницы и закладки видимыми.

## Решения по аудиту от 6 ноября 2026

Актуальное наполнение главной — статистика для студентов 1–2 курсов и самостоятельных учащихся. Основное действие ведёт к поиску тем. Другие предметы и форматы сохраняют маршруты. Пустые форматы скрыты с витрины. В темах 1.1 и 2.4 допустимы самостоятельные примеры PeerUp. При регистрации студента обязательны имя, email и пароль. Учебная анкета заполняется позже. Подтверждённый контакт поддержки — https://t.me/OrgeIra. Эти решения обновляют ранние указания ниже.

## Product decisions from the user

- Use the first selected PeerUp concept as the visual source: warm off-white academic editorial style, navy serif display type, royal-blue primary actions, and notebook photography.
- The initial product is a desktop website for first- and second-year students studying Fundamental of Statistics.
- The design covers the complete student learning-to-question journey and a mentor workspace. Lesson content and questions are demonstrative until the trusted course base is connected.
- The student starts in the knowledge base, selects a subject and material, reads what is available, and only then asks a mentor from a topic. Keep the knowledge base as the primary home-page path and the current statistics topic search available there; show clearly which sections have full lessons versus brief guides.
- Keep copy direct and sparse across every page. Avoid repeating the same explanation, question text, source note, or call to action within a screen. Show one clear next action per step.
- Make the home page a neutral welcome to PeerUp, ready for more books and subjects. Do not headline or feature one course or book there; keep the current book and course details in the library and topic pages.
- Use a top navigation bar on the public site with the main destinations visible on desktop. On mobile, use the selected reference design: compact cap-and-wordmark header, search shortcut, a left slide-out menu with grouped working destinations, and a fixed bottom bar for home, knowledge base, questions, and profile. Keep notifications, language, settings, topics, and role-specific destinations available. The admin workspace also uses horizontal navigation.
- The mobile home page follows the user's two reference screenshots: navy serif hero, cap-on-books illustration, popular features, recommended materials, and a navy help banner. Do not invent a PeerUp Pro purchase flow, chats, friends, or article creation before those features exist; every prominent action must open a working PeerUp route.
- Use the designer-supplied PeerUp navy-and-gold horizontal logo from `PeerUp_NewColors_PNG.png` in the site header and mobile drawer; use its matching icon-only mark as the favicon. The prepared transparent assets are `public/assets/peerup-logo.png` and `public/assets/peerup-mark.png`. Do not replace them with the earlier Phosphor cap and text wordmark.
- Name the sidebar destination "База знаний". Its first screen lists subjects (currently only "Статистика"). Each subject has "Книги", "Презентации", and "Видео" sections. Show real books as cover cards under "Статистика → Книги"; presentations and videos remain honest empty states until material is added. Opening a book shows a short description without a table of contents, then "Читать книгу" opens the reader. Preserve old book and topic URLs.
- "Читать книгу" opens the PDF directly in a full-screen reader with page and zoom controls, without a separate table-of-contents panel or the site navigation. Each PeerUp topic can jump to its printed page. The supplied Statistics PDF is stored in Supabase Storage and imported into PostgreSQL as book `statistics`; the browser fetches the PDF from the public Storage URL. If the Java API is unavailable, the library shows this one verified book. It is ignored by Git. Other dynamic books and private features still need the Java API running and routed from `/api/v1`.
- The user deploys frontend updates manually from GitLab to peerup.uz. Keep the Statistics Storage URL in the public runtime `peerup-config.js` so a static build reads the PDF from Supabase without copying it onto the web host. The public browser config must never contain database passwords or Supabase secret keys.
- Authentication has five roles: student/question asker, mentor, teacher, admin, and superadmin. Students register themselves. Admin assigns student, mentor, and teacher roles; only superadmin assigns admin or superadmin. Admin cannot view or edit admin/superadmin accounts. Mentor and teacher share the answer workspace in this MVP; admin manages users, while superadmin can also answer questions. Questions belong to the signed-in student.
- Registration lets a person choose Student, Mentor, or Teacher and collects faculty, study program, course or professional status, and a relevant study goal or statistics specializations. Choosing Mentor or Teacher creates a student account with a pending application for that role; an admin or superadmin may approve or reject it. Only approved mentors and teachers can answer questions. Existing students can apply as mentors from their profile.
- Admin and superadmin enter a distinct `/admin` workspace with overview, mentor applications, book publishing, and user management. Approving a mentor application grants the MENTOR role. Admins can upload PDF books with metadata and optional cover into PostgreSQL; published books appear in the library and open in the PDF reader. The first Statistics book remains the course-linked book with topic navigation and is managed as a database record.
- Keep "Задать вопрос" visible as a sidebar destination for guests and students. The form lets a signed-in student choose a chapter and topic; links from a topic or lesson preselect that topic. Submitted questions remain attached to the selected section.
- Students can create multiple private learning goals: subject exam, internal exam, skill building, or review of earlier topics. Each goal has a subject (currently Statistics), an optional target date and title, and an ordered plan of selected course topics. Show "Мои цели" in student navigation, let the student open each topic and explicitly mark it studied, display progress, and allow archiving and restoring a goal. Do not claim automatic mastery or exam readiness from checked topics.
- On each topic page, do not display the short PeerUp summary/lesson paragraph as reading material. Show a prominent direct link to that topic's printed page in the PDF, then let the student ask a question. Hide the demonstrative one-question "Проверь себя" CTA from topic pages until real topic-specific exercises are ready.
- Keep the PDF reader's chapter and topic selectors visible, matching the selection flow in the question form. Selecting a chapter jumps to its first topic; selecting a topic jumps to its mapped PDF page. Keep the selectors aligned with the current topic when the reader changes pages manually.
- Readers can save exact PDF pages as bookmarks and jump back to them. Signed-in bookmarks are private database records; guest bookmarks remain in that browser. Topic search results show approved mentors and teachers who selected the matching statistics chapter in their profile.
- Free topic questions flow to approved mentors and teachers. The first answer earns its author 10 points; a public mentor leaderboard shows points and answer counts. Prevent duplicate rewards for the same question.
- Approved mentors can edit their own public bio, achievements, and certificates in their profile. Each achievement or certificate has a title and optional organization, year, and HTTPS proof link; this MVP does not upload certificate files or mark self-reported items as verified. Public mentor pages show answer points separately from the average student review rating. A student may leave one editable 1–5 star review per mentor after receiving that mentor's answer or after the mentor marks an accepted past lesson as conducted.
- Individual Zoom lessons have their own booking path. Price, payment, and automatic Zoom meeting creation are not configured; the UI must not claim an online payment or an automatically created Zoom link.
- Mentors publish their own lesson slots, 30 minutes by default, with 45- and 60-minute options. They can extend a slot to 45 or 60 minutes if it does not overlap another slot. Students book an open slot or join a first-come-first-served waitlist for an exact mentor, start time, and duration. When a student cancels, or the mentor opens that exact time, the first eligible student in the queue is booked automatically and both receive in-app notifications. Mentors can manually add a Zoom URL; automatic Zoom meeting creation and payment remain unconfigured. Preserve the old lesson-request records as accessible history during this transition.
- Show a short confirmation at the top after important actions. Store private, readable notifications for new questions, answers, mentor applications, lesson requests, and mentor decisions; show unread counts for signed-in users. Do not ask for or reveal personal contact details in the lesson request flow. Browser or device push while the site is closed is outside this MVP.
- Keep site photos and the built-in book cover in WebP for faster loading. Show the interface in Russian, Uzbek, and English, with a language selector in the header and PDF reader; remember the choice across visits. Keep signed-in sessions for five days across browser restarts, unless the user signs out or the server expires the token first. Cache the current user's display data with the session so a temporary API outage does not show a false logout; keep retrying server verification and show the connection error. Never extend the original session expiry when refreshing the cached user.

Run the local server yourself and open the preview in the browser available to this environment. Do not give the user server-start instructions when you can run it.

Before making substantial visual changes, use the Product Design plugin's `get-context` skill when the visual source is unclear or no longer matches the current goal. When the user gives durable prototype-specific design feedback, preferences, or decisions, record them in `AGENTS.md`.

When implementing from a selected generated mock, treat that image as the source of truth for layout, component anatomy, density, spacing, color, typography, visible content, and hierarchy.

Build app UI in `src/`. Keep `.openai/hosting.json`, `worker/index.js`, `scripts/prepare-sites-build.mjs`, and `tests/sites-worker.test.mjs` intact so the same local prototype can be handed to Sites. Before a Sites handoff, run `npm run build` and `npm run test:sites`; the build must leave `dist/client/index.html`, `dist/server/index.js`, and `dist/.openai/hosting.json`.
