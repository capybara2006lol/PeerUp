# Prototype Instructions

## Product decisions from the user

- Use the first selected PeerUp concept as the visual source: warm off-white academic editorial style, navy serif display type, royal-blue primary actions, and notebook photography.
- The initial product is a desktop website for first- and second-year students studying Fundamental of Statistics.
- The design covers the complete student learning-to-question journey and a mentor workspace. Lesson content and questions are demonstrative until the trusted course base is connected.
- The student starts by finding a book or topic, reads the available PeerUp material, and only then asks a mentor from that topic. Keep the book library as the primary home-page path and topic search available there; show clearly which sections have full lessons versus brief guides.
- Keep copy direct and sparse across every page. Avoid repeating the same explanation, question text, source note, or call to action within a screen. Show one clear next action per step.
- Make the home page a neutral welcome to PeerUp, ready for more books and subjects. Do not headline or feature one course or book there; keep the current book and course details in the library and topic pages.
- Keep a left sidebar modeled on the supplied reference: grouped labels, outline icons, generous rows, and a light pill for the active page. Use Russian labels and include only working destinations. On narrow screens, open it as a drawer from the header menu.
- Name the library destination "Книги". Show available books as cover cards; currently there is one book, McClave & Sincich's Statistics. Opening its card shows a short description without a table of contents, then a "Читать книгу" action opens the reader.
- "Читать книгу" opens the PDF directly in a full-screen reader with page and zoom controls, without a separate table-of-contents panel or the site navigation. Each PeerUp topic can jump to its printed page. The supplied PDF is staged locally at `public/books/statistics-12th-edition.pdf` and ignored by Git; deploy a rights-cleared copy through `VITE_STATISTICS_PDF_URL` for hosted reading.
- Authentication has five roles: student/question asker, mentor, teacher, admin, and superadmin. Students register themselves. Admin assigns student, mentor, and teacher roles; only superadmin assigns admin or superadmin. Admin cannot view or edit admin/superadmin accounts. Mentor and teacher share the answer workspace in this MVP; admin manages users, while superadmin can also answer questions. Questions belong to the signed-in student.
- Registration lets a person choose Student or Mentor. Choosing Mentor creates a student account with a pending mentor application; an admin or superadmin may approve or reject it. The profile shows name, email, role, and application status, lets the user edit their name, and lets an existing student apply as a mentor. Only approved mentors can answer questions.
- Admin and superadmin enter a distinct `/admin` workspace with overview, mentor applications, book publishing, and user management. Approving a mentor application grants the MENTOR role. Admins can upload PDF books with metadata and optional cover; published books appear in the library and open in the PDF reader. The first Statistics book remains the course-linked book with topic navigation.
- Keep "Задать вопрос" visible as a sidebar destination for guests and students. The form lets a signed-in student choose a chapter and topic; links from a topic or lesson preselect that topic. Submitted questions remain attached to the selected section.
- On each topic page, do not display the short PeerUp summary/lesson paragraph as reading material. Show a prominent direct link to that topic's printed page in the PDF, then let the student ask a question. Hide the demonstrative one-question "Проверь себя" CTA from topic pages until real topic-specific exercises are ready.
- Keep the PDF reader's chapter and topic selectors visible, matching the selection flow in the question form. Selecting a chapter jumps to its first topic; selecting a topic jumps to its mapped PDF page. Keep the selectors aligned with the current topic when the reader changes pages manually.
- Free topic questions flow to approved mentors and teachers. The first answer earns its author 10 points; a public mentor leaderboard shows points and answer counts. Prevent duplicate rewards for the same question.
- Individual Zoom lessons are a distinct paid-service path. For this MVP, students send a lesson request with mentor, topic, and preferred time; mentors accept or decline it. Price, payment, and automatic Zoom links are not configured yet, so the UI must not claim a lesson is paid or scheduled automatically.

Run the local server yourself and open the preview in the browser available to this environment. Do not give the user server-start instructions when you can run it.

Before making substantial visual changes, use the Product Design plugin's `get-context` skill when the visual source is unclear or no longer matches the current goal. When the user gives durable prototype-specific design feedback, preferences, or decisions, record them in `AGENTS.md`.

When implementing from a selected generated mock, treat that image as the source of truth for layout, component anatomy, density, spacing, color, typography, visible content, and hierarchy.

Build app UI in `src/`. Keep `.openai/hosting.json`, `worker/index.js`, `scripts/prepare-sites-build.mjs`, and `tests/sites-worker.test.mjs` intact so the same local prototype can be handed to Sites. Before a Sites handoff, run `npm run build` and `npm run test:sites`; the build must leave `dist/client/index.html`, `dist/server/index.js`, and `dist/.openai/hosting.json`.
