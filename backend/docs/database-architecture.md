# PeerUp: архитектура данных MVP

## Схема

```mermaid
erDiagram
    USERS ||--o{ AUTH_SESSIONS : "входит"
    USERS ||--o{ BOOKS : "загружает"
    BOOKS ||--o| BOOK_FILES : "файл и обложка"
    BOOK_FILES ||--o{ BOOK_FILE_CHUNKS : "части PDF"
    USERS ||--o{ QUESTIONS : "задаёт"
    USERS |o--o{ QUESTIONS : "отвечает"
    USERS ||--o{ MENTOR_POINTS : "получает баллы"
    USERS ||--o| MENTOR_PROFILES : "заполняет"
    MENTOR_PROFILES ||--o{ MENTOR_PROFILE_ITEMS : "содержит"
    USERS ||--o{ MENTOR_REVIEWS : "оставляет или получает"
    QUESTIONS ||--o| MENTOR_POINTS : "одна награда"
    USERS ||--o{ LESSON_REQUESTS : "студент или ментор"
    USERS ||--o{ MENTOR_SLOTS : "открывает"
    MENTOR_SLOTS ||--o{ SLOT_BOOKINGS : "занимают"
    USERS ||--o{ SLOT_BOOKINGS : "бронирует"
    USERS ||--o{ SLOT_WAITLIST : "ожидает"
    USERS ||--o{ STUDENT_GOALS : "ставит цели"
    STUDENT_GOALS ||--o{ STUDENT_GOAL_TOPICS : "содержит план"
    COURSE_SECTIONS ||--o{ STUDENT_GOAL_TOPICS : "тема плана"
    USERS ||--o{ NOTIFICATIONS : "получает"
    COURSE_CHAPTERS ||--o{ COURSE_SECTIONS : "содержит"
    COURSE_SECTIONS |o--o{ QUESTIONS : "контекст вопроса"
    COURSE_SECTIONS ||--o{ LESSON_REQUESTS : "тема занятия"
    COURSE_SECTIONS ||--o{ SLOT_BOOKINGS : "тема занятия"
    COURSE_SECTIONS ||--o{ SLOT_WAITLIST : "желаемая тема"

    USERS {
      varchar36 id PK
      varchar320 email UK
      varchar80 display_name
      varchar100 password_hash
      varchar20 role
      varchar20 mentor_request_status
      boolean active
      timestamptz created_at
    }
    AUTH_SESSIONS {
      varchar64 token_hash PK
      varchar36 user_id FK
      timestamptz created_at
      timestamptz expires_at
    }
    BOOKS {
      varchar36 id PK
      varchar200 title
      varchar250 authors
      varchar2000 description
      varchar120 subject
      varchar80 pdf_storage_name
      varchar80 cover_storage_name
      bigint pdf_size
      boolean published
      varchar36 uploaded_by_user_id FK
      timestamptz created_at
    }
    BOOK_FILES {
      varchar36 book_id PK,FK
      bytea pdf_data
      varchar64 pdf_sha256
      bytea cover_data
    }
    BOOK_FILE_CHUNKS {
      varchar36 id PK
      varchar36 book_id FK
      integer position
      bytea data
    }
    QUESTIONS {
      varchar36 id PK
      varchar36 student_id FK
      varchar50 lesson_id
      varchar10 section_number FK
      varchar4000 question_text
      varchar8000 answer_text
      varchar36 answered_by_user_id FK
      timestamptz created_at
      timestamptz answered_at
    }
    MENTOR_POINTS {
      varchar36 question_id PK,FK
      varchar36 mentor_id FK
      integer points
      timestamptz awarded_at
    }
    MENTOR_PROFILES {
      varchar36 mentor_id PK,FK
      varchar2000 bio
    }
    MENTOR_PROFILE_ITEMS {
      varchar36 id PK
      varchar36 mentor_id FK
      varchar20 item_type
      varchar160 title
      varchar160 organization
      integer award_year
      varchar500 proof_url
      integer sort_order
    }
    MENTOR_REVIEWS {
      varchar36 id PK
      varchar36 mentor_id FK
      varchar36 student_id FK
      integer rating
      varchar2000 review_text
      timestamptz created_at
      timestamptz updated_at
    }
    LESSON_REQUESTS {
      varchar36 id PK
      varchar36 student_id FK
      varchar36 mentor_id FK
      varchar10 section_number FK
      timestamptz preferred_at
      varchar2000 note
      varchar20 status
      timestamptz created_at
      timestamptz updated_at
      timestamptz completed_at
    }
    MENTOR_SLOTS {
      varchar36 id PK
      varchar36 mentor_id FK
      timestamptz starts_at
      timestamptz ends_at
      integer duration_minutes
      varchar20 status
      timestamptz created_at
      timestamptz updated_at
    }
    SLOT_BOOKINGS {
      varchar36 id PK
      varchar36 slot_id FK
      varchar36 student_id FK
      varchar10 section_number FK
      varchar20 status
      varchar500 zoom_url
      timestamptz created_at
      timestamptz completed_at
    }
    SLOT_WAITLIST {
      varchar36 id PK
      varchar36 mentor_id FK
      varchar36 student_id FK
      timestamptz desired_starts_at
      integer duration_minutes
      bigint queue_number
      varchar20 status
      varchar36 assigned_booking_id FK
    }
    STUDENT_GOALS {
      varchar36 id PK
      varchar36 student_id FK
      varchar30 goal_type
      varchar80 subject_id
      varchar120 title
      date target_date
      timestamptz created_at
      timestamptz archived_at
    }
    STUDENT_GOAL_TOPICS {
      varchar36 id PK
      varchar36 goal_id FK
      varchar10 section_number FK
      integer position
      timestamptz completed_at
    }
    NOTIFICATIONS {
      varchar36 id PK
      varchar36 recipient_id FK
      varchar40 type
      varchar160 title
      varchar500 body
      varchar255 action_path
      timestamptz created_at
      timestamptz read_at
    }
    COURSE_CHAPTERS {
      integer id PK
      varchar200 title
      varchar1000 summary
      varchar1000 goal
    }
    COURSE_SECTIONS {
      varchar10 number PK
      integer chapter_id FK
      varchar200 title
      varchar1000 summary
      integer page
      text content_body
    }
```

Все таблицы находятся в схеме `peerup`. Пять ролей хранятся в `users.role` и ограничены проверкой в PostgreSQL; отдельная таблица ролей для фиксированного набора не нужна. `users.mentor_request_status` хранит `PENDING` или `REJECTED`; `NULL` означает, что открытой заявки нет. `users.requested_role` отличает заявку преподавателя от заявки ментора. Поля `faculty`, `program`, `course_year`, `study_goal`, `professional_status`, `experience_note` и `expertise_chapters` хранят ответы регистрации; главы специализации выбирает сам наставник, и по ним сайт подбирает наставников к теме. `auth_sessions` хранит только SHA-256 хеш токена, `users` — BCrypt хеш пароля. `answered_by_user_id` фиксирует, кто дал ответ. `mentor_points` хранит по одной записи с 10 баллами на отвеченный вопрос. `mentor_profiles` и `mentor_profile_items` хранят био и перечисленные ментором достижения и сертификаты с необязательной ссылкой. `mentor_reviews` ограничивает отзывы одной записью на пару ментор–студент и оценкой 1–5. `mentor_slots` хранит опубликованные интервалы 30/45/60 минут, `slot_bookings` — записи и введённую ментором ссылку Zoom, `slot_waitlist` — ожидание точного времени с порядковым номером. Отмена записи и назначение первого в очереди выполняются в одной транзакции при блокировке строки ментора. `lesson_requests` сохраняет старые заявки и `completed_at` для отмеченного ментором проведённого урока. `notifications` хранит события для конкретного пользователя с датой прочтения; API всегда фильтрует их по идентификатору из токена. `reader_bookmarks` хранит личные закладки по книге и номеру страницы; при удалении аккаунта его закладки удаляются вместе с ним. Индексы ускоряют поиск своих вопросов, очереди без ответа, рейтинга, слотов, записей, отзывов и непрочитанных уведомлений.

Старые анонимные вопросы могли появиться до регистрации пользователей. Их `student_id` и `section_number` могут не существовать в новых справочниках. Внешние ключи для этих полей созданы с `NOT VALID`: прежние записи остаются, а новые записи обязаны ссылаться на существующие аккаунты и разделы. После разбора старых записей ограничения можно валидировать командой `ALTER TABLE ... VALIDATE CONSTRAINT ...`.

`student_goals` хранит тип, предмет, название и необязательную дату цели; `student_goal_topics` фиксирует порядок выбранных тем и дату отметки. Сервер проверяет владельца цели по токену студента. Архивирование обратимо и не удаляет прогресс. Текущий каталог планов содержит только предмет Statistics; таблица допускает будущие предметы.

## Поток данных

```mermaid
flowchart LR
    UI[Сайт PeerUp] -->|HTTPS /api/v1| API[Java Spring Boot API]
    UI -->|PDF Statistics| STORAGE[(Supabase Storage: books)]
    API -->|JDBC + SSL| DB[(Supabase PostgreSQL: peerup)]
    DB -->|peerup.book_files и book_file_chunks: PDF и обложки| API
    API -->|PDF опубликованной книги| UI
```

Браузер не получает пароль базы и не обращается к PostgreSQL напрямую. API проверяет Bearer токен и роль на каждом запросе. Содержание глав и разделов хранится в PostgreSQL; исходный каталог из `catalog.json` загружается только в пустые таблицы. Книга Statistics имеет запись `id=statistics` в `peerup.books`; контрольная сумма и обложка находятся в `peerup.book_files`, а PDF хранится частями по 512 КБ в `peerup.book_file_chunks`. Публичная копия PDF этой книги есть в Supabase Storage, откуда её напрямую читает сайт. API отдаёт запрошенные диапазоны байтов для других книг и показывает только опубликованные книги. Старые файлы, загруженные до миграции, по-прежнему читаются из `BOOK_UPLOAD_DIR`. Загружать и менять публикацию могут Admin и Superadmin. Для новых книг ещё нет тем, поэтому навигация по темам остаётся у курса Statistics.

## Права ролей

| Действие | Student | Mentor | Teacher | Admin | Superadmin |
| --- | :---: | :---: | :---: | :---: | :---: |
| Читать каталог | ✓ | ✓ | ✓ | ✓ | ✓ |
| Задать вопрос и видеть свои | ✓ | — | — | — | — |
| Создавать личные цели и отмечать темы | ✓ | — | — | — | — |
| Видеть очередь и отвечать | — | ✓ | ✓ | — | ✓ |
| Получать баллы за ответ | — | ✓ | ✓ | — | — |
| Заполнять био и достижения ментора | — | ✓ (свои) | — | — | — |
| Оставлять отзыв после взаимодействия | ✓ | — | — | — | — |
| Бронировать слот, вставать в очередь и отменять свою запись | ✓ | — | — | — | — |
| Открывать и продлевать свои слоты, добавлять Zoom-ссылку | — | ✓ | — | — | — |
| Отправить заявку на Zoom-урок | ✓ | — | — | — | — |
| Рассмотреть свою заявку на урок | — | ✓ | ✓ | — | — |
| Управлять Student/Mentor/Teacher | — | — | — | ✓ | ✓ |
| Назначать Admin/Superadmin | — | — | — | — | ✓ |
| Загружать и публиковать книги | — | — | — | ✓ | ✓ |

Самостоятельная регистрация всегда создаёт `STUDENT`. Выбор ментора при регистрации создаёт ожидающую заявку, а не права на ответы. Admin или Superadmin может одобрить заявку назначением `MENTOR` либо отклонить; студент может подать повторную заявку. Admin не видит Admin и Superadmin. Смена собственной роли через API запрещена. Mentor и Teacher пока имеют одинаковые права при ответе на вопросы.

## Конфигурация и применение

1. Скопировать [`.env.example`](../.env.example) в `.env.local`, указать пароль БД и реквизиты первого суперадмина. `.env.local` исключён из Git.
2. Установить `psycopg` для Python 3: `python -m pip install "psycopg[binary]"`.
3. Из каталога backend выполнить `python scripts/apply_postgres_schema.py`. Скрипт применяет [`schema-postgres.sql`](../sql/schema-postgres.sql) в одной транзакции, проверяет таблицы, связи, закрытие доступа Data API и сохранение количества вопросов. При наличии только старой схемы `mindboost` переименовывает её в `peerup`.
4. Запустить `python scripts/start_postgres.py`. Профиль `postgres` подключает JDBC к Supabase и проверяет соответствие JPA схеме (`ddl-auto=validate`). Миграции делает SQL-скрипт, а не Hibernate.

Для локальной разработки без PostgreSQL действует профиль по умолчанию с H2. Это отдельная база в `backend/data/`; его записи автоматически не переносятся в Supabase. Для размещённого сервера те же параметры задаются переменными окружения, без `.env.local`. Используется Session pooler на порту 5432, небольшой пул JDBC (до 3 соединений) и `sslmode=require`.

Схема `peerup` не входит в публичную схему Supabase. Скрипт отзывает права у `PUBLIC`, `anon`, `authenticated`; таблицы доступны серверу через PostgreSQL. Не добавляйте `peerup` в Exposed schemas панели Supabase.
