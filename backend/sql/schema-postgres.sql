-- PeerUp data stays outside Supabase's default public API schema.
CREATE SCHEMA IF NOT EXISTS peerup;
REVOKE ALL ON SCHEMA peerup FROM PUBLIC, anon, authenticated;

-- Accounts and opaque bearer sessions. Only the Java API accesses these tables.
CREATE TABLE IF NOT EXISTS peerup.users (
    id varchar(36) PRIMARY KEY,
    email varchar(320) NOT NULL UNIQUE,
    display_name varchar(80) NOT NULL,
    password_hash varchar(100) NOT NULL,
    role varchar(20) NOT NULL CONSTRAINT users_role_check CHECK (role IN ('STUDENT', 'MENTOR', 'TEACHER', 'ADMIN', 'SUPERADMIN')),
    mentor_request_status varchar(20) CHECK (mentor_request_status IN ('PENDING', 'REJECTED')),
    requested_role varchar(20) CHECK (requested_role IN ('MENTOR', 'TEACHER')),
    institution varchar(120),
    faculty varchar(120),
    program varchar(160),
    course_year integer CHECK (course_year BETWEEN 1 AND 6),
    study_goal varchar(40),
    professional_status varchar(40),
    experience_note varchar(500),
    expertise_chapters varchar(80),
    active boolean NOT NULL DEFAULT true,
    created_at timestamp(6) with time zone NOT NULL
);

-- Existing installations used a four-role check; widen it without touching accounts.
ALTER TABLE peerup.users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE peerup.users ADD CONSTRAINT users_role_check
    CHECK (role IN ('STUDENT', 'MENTOR', 'TEACHER', 'ADMIN', 'SUPERADMIN'));
ALTER TABLE peerup.users ADD COLUMN IF NOT EXISTS mentor_request_status varchar(20);
ALTER TABLE peerup.users ADD COLUMN IF NOT EXISTS requested_role varchar(20);
ALTER TABLE peerup.users ADD COLUMN IF NOT EXISTS institution varchar(120);
ALTER TABLE peerup.users ADD COLUMN IF NOT EXISTS faculty varchar(120);
ALTER TABLE peerup.users ADD COLUMN IF NOT EXISTS program varchar(160);
ALTER TABLE peerup.users ADD COLUMN IF NOT EXISTS course_year integer;
ALTER TABLE peerup.users ADD COLUMN IF NOT EXISTS study_goal varchar(40);
ALTER TABLE peerup.users ADD COLUMN IF NOT EXISTS professional_status varchar(40);
ALTER TABLE peerup.users ADD COLUMN IF NOT EXISTS experience_note varchar(500);
ALTER TABLE peerup.users ADD COLUMN IF NOT EXISTS expertise_chapters varchar(80);
ALTER TABLE peerup.users DROP CONSTRAINT IF EXISTS users_requested_role_check;
ALTER TABLE peerup.users ADD CONSTRAINT users_requested_role_check
    CHECK (requested_role IS NULL OR requested_role IN ('MENTOR', 'TEACHER'));
ALTER TABLE peerup.users DROP CONSTRAINT IF EXISTS users_course_year_check;
ALTER TABLE peerup.users ADD CONSTRAINT users_course_year_check
    CHECK (course_year IS NULL OR course_year BETWEEN 1 AND 6);
ALTER TABLE peerup.users DROP CONSTRAINT IF EXISTS users_mentor_request_status_check;
ALTER TABLE peerup.users ADD CONSTRAINT users_mentor_request_status_check
    CHECK (mentor_request_status IN ('PENDING', 'REJECTED'));

CREATE TABLE IF NOT EXISTS peerup.auth_sessions (
    token_hash varchar(64) PRIMARY KEY,
    user_id varchar(36) NOT NULL REFERENCES peerup.users(id) ON DELETE CASCADE,
    created_at timestamp(6) with time zone NOT NULL,
    expires_at timestamp(6) with time zone NOT NULL
);

CREATE INDEX IF NOT EXISTS auth_sessions_expiry_idx ON peerup.auth_sessions (expires_at);
REVOKE ALL ON TABLE peerup.users, peerup.auth_sessions FROM PUBLIC, anon, authenticated;

-- Metadata and new uploads are stored in PostgreSQL. Older disk files remain readable.
CREATE TABLE IF NOT EXISTS peerup.books (
    id varchar(36) PRIMARY KEY,
    title varchar(200) NOT NULL,
    authors varchar(250) NOT NULL,
    description varchar(2000) NOT NULL,
    subject varchar(120) NOT NULL,
    pdf_storage_name varchar(80) NOT NULL UNIQUE,
    cover_storage_name varchar(80),
    pdf_size bigint NOT NULL,
    published boolean NOT NULL DEFAULT true,
    uploaded_by_user_id varchar(36) NOT NULL REFERENCES peerup.users(id),
    created_at timestamp(6) with time zone NOT NULL
);
CREATE INDEX IF NOT EXISTS books_published_created_idx ON peerup.books (published, created_at DESC);
REVOKE ALL ON TABLE peerup.books FROM PUBLIC, anon, authenticated;

-- Saved PDF pages belong to the signed-in reader. The built-in statistics book
-- uses a stable virtual ID and therefore has no foreign key to books.
CREATE TABLE IF NOT EXISTS peerup.reader_bookmarks (
    id varchar(36) PRIMARY KEY,
    user_id varchar(36) NOT NULL REFERENCES peerup.users(id) ON DELETE CASCADE,
    book_id varchar(36) NOT NULL,
    page_number integer NOT NULL CHECK (page_number > 0),
    created_at timestamp(6) with time zone NOT NULL,
    UNIQUE (user_id, book_id, page_number)
);
CREATE INDEX IF NOT EXISTS reader_bookmarks_user_created_idx
    ON peerup.reader_bookmarks (user_id, created_at DESC);
REVOKE ALL ON TABLE peerup.reader_bookmarks FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS peerup.book_files (
    book_id varchar(36) PRIMARY KEY REFERENCES peerup.books(id) ON DELETE CASCADE,
    pdf_data bytea,
    pdf_sha256 varchar(64),
    cover_data bytea,
    CONSTRAINT book_files_pdf_limit CHECK (octet_length(pdf_data) <= 52428800),
    CONSTRAINT book_files_cover_limit CHECK (cover_data IS NULL OR octet_length(cover_data) <= 3145728)
);
ALTER TABLE peerup.book_files ALTER COLUMN pdf_data DROP NOT NULL;
ALTER TABLE peerup.book_files ADD COLUMN IF NOT EXISTS pdf_sha256 varchar(64);
REVOKE ALL ON TABLE peerup.book_files FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS peerup.book_file_chunks (
    id varchar(36) PRIMARY KEY,
    book_id varchar(36) NOT NULL REFERENCES peerup.book_files(book_id) ON DELETE CASCADE,
    position integer NOT NULL CHECK (position >= 0),
    data bytea NOT NULL CHECK (octet_length(data) BETWEEN 1 AND 1048576),
    CONSTRAINT book_file_chunks_order UNIQUE (book_id, position)
);
CREATE INDEX IF NOT EXISTS book_file_chunks_book_idx ON peerup.book_file_chunks (book_id, position);
REVOKE ALL ON TABLE peerup.book_file_chunks FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS peerup.questions (
    id varchar(36) PRIMARY KEY,
    student_id varchar(36) NOT NULL,
    lesson_id varchar(50),
    section_number varchar(10),
    question_text varchar(4000) NOT NULL,
    answer_text varchar(8000),
    answered_by_user_id varchar(36),
    created_at timestamp(6) with time zone NOT NULL,
    answered_at timestamp(6) with time zone
);

ALTER TABLE peerup.questions ADD COLUMN IF NOT EXISTS answered_by_user_id varchar(36);

REVOKE ALL ON TABLE peerup.questions FROM PUBLIC, anon, authenticated;

CREATE INDEX IF NOT EXISTS questions_student_created_idx ON peerup.questions (student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS questions_open_created_idx ON peerup.questions (created_at) WHERE answer_text IS NULL;

-- Course navigation and original PeerUp lesson text. Existing questions are untouched.
CREATE TABLE IF NOT EXISTS peerup.course_chapters (
    id integer PRIMARY KEY,
    title varchar(200) NOT NULL,
    summary varchar(1000) NOT NULL,
    goal varchar(1000) NOT NULL
);

CREATE TABLE IF NOT EXISTS peerup.course_sections (
    number varchar(10) PRIMARY KEY,
    chapter_id integer NOT NULL REFERENCES peerup.course_chapters(id),
    title varchar(200) NOT NULL,
    summary varchar(1000) NOT NULL,
    page integer NOT NULL,
    content_body text
);

CREATE INDEX IF NOT EXISTS course_sections_chapter_idx ON peerup.course_sections (chapter_id);
REVOKE ALL ON TABLE peerup.course_chapters, peerup.course_sections FROM PUBLIC, anon, authenticated;

-- A student's learning goal and its ordered reading plan.
CREATE TABLE IF NOT EXISTS peerup.student_goals (
    id varchar(36) PRIMARY KEY,
    student_id varchar(36) NOT NULL REFERENCES peerup.users(id),
    goal_type varchar(30) NOT NULL CHECK (goal_type IN ('SUBJECT_EXAM', 'INTERNAL_EXAM', 'SKILL_BUILDING', 'TOPIC_REVIEW')),
    subject_id varchar(80) NOT NULL,
    title varchar(120) NOT NULL,
    target_date date,
    created_at timestamp(6) with time zone NOT NULL,
    archived_at timestamp(6) with time zone
);
CREATE INDEX IF NOT EXISTS student_goals_owner_created_idx ON peerup.student_goals (student_id, created_at DESC);

CREATE TABLE IF NOT EXISTS peerup.student_goal_topics (
    id varchar(36) PRIMARY KEY,
    goal_id varchar(36) NOT NULL REFERENCES peerup.student_goals(id) ON DELETE CASCADE,
    section_number varchar(10) NOT NULL REFERENCES peerup.course_sections(number),
    position integer NOT NULL CHECK (position >= 0),
    completed_at timestamp(6) with time zone,
    CONSTRAINT student_goal_topics_unique_section UNIQUE (goal_id, section_number),
    CONSTRAINT student_goal_topics_unique_position UNIQUE (goal_id, position)
);
CREATE INDEX IF NOT EXISTS student_goal_topics_order_idx ON peerup.student_goal_topics (goal_id, position);
REVOKE ALL ON TABLE peerup.student_goals, peerup.student_goal_topics FROM PUBLIC, anon, authenticated;

-- Legacy anonymous questions may reference IDs that predate accounts or sections.
-- NOT VALID preserves those rows while enforcing references for every new question.
ALTER TABLE peerup.questions DROP CONSTRAINT IF EXISTS questions_student_id_fkey;
ALTER TABLE peerup.questions ADD CONSTRAINT questions_student_id_fkey
    FOREIGN KEY (student_id) REFERENCES peerup.users(id) NOT VALID;

ALTER TABLE peerup.questions DROP CONSTRAINT IF EXISTS questions_section_number_fkey;
ALTER TABLE peerup.questions ADD CONSTRAINT questions_section_number_fkey
    FOREIGN KEY (section_number) REFERENCES peerup.course_sections(number) NOT VALID;

ALTER TABLE peerup.questions DROP CONSTRAINT IF EXISTS questions_answered_by_user_id_fkey;
ALTER TABLE peerup.questions ADD CONSTRAINT questions_answered_by_user_id_fkey
    FOREIGN KEY (answered_by_user_id) REFERENCES peerup.users(id) NOT VALID;

-- One reward per answered question. The primary key prevents duplicate points.
CREATE TABLE IF NOT EXISTS peerup.mentor_points (
    question_id varchar(36) PRIMARY KEY REFERENCES peerup.questions(id),
    mentor_id varchar(36) NOT NULL REFERENCES peerup.users(id),
    points integer NOT NULL CHECK (points > 0),
    awarded_at timestamp(6) with time zone NOT NULL
);
CREATE INDEX IF NOT EXISTS mentor_points_mentor_idx ON peerup.mentor_points (mentor_id);
INSERT INTO peerup.mentor_points (question_id, mentor_id, points, awarded_at)
SELECT q.id, q.answered_by_user_id, 10, COALESCE(q.answered_at, q.created_at)
FROM peerup.questions q
JOIN peerup.users u ON u.id = q.answered_by_user_id
WHERE q.answer_text IS NOT NULL AND u.role IN ('MENTOR', 'TEACHER')
ON CONFLICT (question_id) DO NOTHING;
REVOKE ALL ON TABLE peerup.mentor_points FROM PUBLIC, anon, authenticated;

-- Mentor-owned public profiles and student reviews. Data API roles cannot access these tables.
CREATE TABLE IF NOT EXISTS peerup.mentor_profiles (
    mentor_id varchar(36) PRIMARY KEY REFERENCES peerup.users(id) ON DELETE CASCADE,
    bio varchar(2000) NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS peerup.mentor_profile_items (
    id varchar(36) PRIMARY KEY,
    mentor_id varchar(36) NOT NULL REFERENCES peerup.mentor_profiles(mentor_id) ON DELETE CASCADE,
    item_type varchar(20) NOT NULL CHECK (item_type IN ('ACHIEVEMENT', 'CERTIFICATE')),
    title varchar(160) NOT NULL,
    organization varchar(160),
    award_year integer CHECK (award_year BETWEEN 1900 AND 2100),
    proof_url varchar(500),
    sort_order integer NOT NULL
);
CREATE INDEX IF NOT EXISTS mentor_profile_items_mentor_idx ON peerup.mentor_profile_items (mentor_id, sort_order);
CREATE TABLE IF NOT EXISTS peerup.mentor_reviews (
    id varchar(36) PRIMARY KEY,
    mentor_id varchar(36) NOT NULL REFERENCES peerup.users(id) ON DELETE CASCADE,
    student_id varchar(36) NOT NULL REFERENCES peerup.users(id) ON DELETE CASCADE,
    rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
    review_text varchar(2000) NOT NULL,
    created_at timestamp(6) with time zone NOT NULL,
    updated_at timestamp(6) with time zone NOT NULL,
    CONSTRAINT mentor_reviews_one_per_student UNIQUE (mentor_id, student_id)
);
CREATE INDEX IF NOT EXISTS mentor_reviews_mentor_idx ON peerup.mentor_reviews (mentor_id, created_at DESC);
REVOKE ALL ON TABLE peerup.mentor_profiles, peerup.mentor_profile_items, peerup.mentor_reviews
    FROM PUBLIC, anon, authenticated;

-- A Zoom lesson starts as a request; payment and meeting creation are separate later steps.
CREATE TABLE IF NOT EXISTS peerup.lesson_requests (
    id varchar(36) PRIMARY KEY,
    student_id varchar(36) NOT NULL REFERENCES peerup.users(id),
    mentor_id varchar(36) NOT NULL REFERENCES peerup.users(id),
    section_number varchar(10) NOT NULL REFERENCES peerup.course_sections(number),
    preferred_at timestamp(6) with time zone NOT NULL,
    note varchar(2000),
    status varchar(20) NOT NULL CHECK (status IN ('REQUESTED', 'ACCEPTED', 'DECLINED')),
    created_at timestamp(6) with time zone NOT NULL,
    updated_at timestamp(6) with time zone NOT NULL,
    completed_at timestamp(6) with time zone
);
ALTER TABLE peerup.lesson_requests ADD COLUMN IF NOT EXISTS completed_at timestamp(6) with time zone;
CREATE INDEX IF NOT EXISTS lesson_requests_student_idx ON peerup.lesson_requests (student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS lesson_requests_mentor_idx ON peerup.lesson_requests (mentor_id, created_at DESC);
REVOKE ALL ON TABLE peerup.lesson_requests FROM PUBLIC, anon, authenticated;

-- A mentor publishes 30, 45 or 60 minute slots. One confirmed booking occupies a slot.
CREATE TABLE IF NOT EXISTS peerup.mentor_slots (
    id varchar(36) PRIMARY KEY,
    mentor_id varchar(36) NOT NULL REFERENCES peerup.users(id),
    starts_at timestamp(6) with time zone NOT NULL,
    ends_at timestamp(6) with time zone NOT NULL,
    duration_minutes integer NOT NULL CHECK (duration_minutes IN (30, 45, 60)),
    status varchar(20) NOT NULL CHECK (status IN ('OPEN', 'BOOKED', 'CANCELLED')),
    created_at timestamp(6) with time zone NOT NULL,
    updated_at timestamp(6) with time zone NOT NULL,
    CHECK (ends_at > starts_at)
);
CREATE INDEX IF NOT EXISTS mentor_slots_mentor_time_idx ON peerup.mentor_slots (mentor_id, starts_at);
CREATE UNIQUE INDEX IF NOT EXISTS mentor_slots_active_start_uq ON peerup.mentor_slots (mentor_id, starts_at)
    WHERE status <> 'CANCELLED';

CREATE TABLE IF NOT EXISTS peerup.slot_bookings (
    id varchar(36) PRIMARY KEY,
    slot_id varchar(36) NOT NULL REFERENCES peerup.mentor_slots(id),
    student_id varchar(36) NOT NULL REFERENCES peerup.users(id),
    section_number varchar(10) NOT NULL REFERENCES peerup.course_sections(number),
    note varchar(2000),
    status varchar(20) NOT NULL CHECK (status IN ('CONFIRMED', 'CANCELLED', 'COMPLETED')),
    zoom_url varchar(500),
    created_at timestamp(6) with time zone NOT NULL,
    updated_at timestamp(6) with time zone NOT NULL,
    completed_at timestamp(6) with time zone
);
CREATE UNIQUE INDEX IF NOT EXISTS slot_bookings_one_confirmed_uq ON peerup.slot_bookings (slot_id)
    WHERE status = 'CONFIRMED';
CREATE INDEX IF NOT EXISTS slot_bookings_student_idx ON peerup.slot_bookings (student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS slot_bookings_slot_idx ON peerup.slot_bookings (slot_id, created_at DESC);

CREATE TABLE IF NOT EXISTS peerup.slot_waitlist (
    id varchar(36) PRIMARY KEY,
    mentor_id varchar(36) NOT NULL REFERENCES peerup.users(id),
    student_id varchar(36) NOT NULL REFERENCES peerup.users(id),
    desired_starts_at timestamp(6) with time zone NOT NULL,
    duration_minutes integer NOT NULL CHECK (duration_minutes IN (30, 45, 60)),
    section_number varchar(10) NOT NULL REFERENCES peerup.course_sections(number),
    note varchar(2000),
    status varchar(20) NOT NULL CHECK (status IN ('WAITING', 'ASSIGNED', 'CANCELLED')),
    queue_number bigint NOT NULL,
    assigned_booking_id varchar(36) REFERENCES peerup.slot_bookings(id),
    created_at timestamp(6) with time zone NOT NULL,
    updated_at timestamp(6) with time zone NOT NULL,
    CONSTRAINT slot_waitlist_mentor_order_uq UNIQUE (mentor_id, queue_number)
);
CREATE UNIQUE INDEX IF NOT EXISTS slot_waitlist_one_active_uq
    ON peerup.slot_waitlist (mentor_id, student_id, desired_starts_at, duration_minutes)
    WHERE status = 'WAITING';
CREATE INDEX IF NOT EXISTS slot_waitlist_match_idx
    ON peerup.slot_waitlist (mentor_id, desired_starts_at, duration_minutes, status, queue_number);
REVOKE ALL ON TABLE peerup.mentor_slots, peerup.slot_bookings, peerup.slot_waitlist
    FROM PUBLIC, anon, authenticated;

-- In-app alerts are private to their recipient and survive page reloads.
CREATE TABLE IF NOT EXISTS peerup.notifications (
    id varchar(36) PRIMARY KEY,
    recipient_id varchar(36) NOT NULL REFERENCES peerup.users(id) ON DELETE CASCADE,
    type varchar(40) NOT NULL,
    title varchar(160) NOT NULL,
    body varchar(500) NOT NULL,
    action_path varchar(255) NOT NULL,
    created_at timestamp(6) with time zone NOT NULL,
    read_at timestamp(6) with time zone
);
CREATE INDEX IF NOT EXISTS notifications_recipient_created_idx
    ON peerup.notifications (recipient_id, created_at DESC);
CREATE INDEX IF NOT EXISTS notifications_unread_idx
    ON peerup.notifications (recipient_id) WHERE read_at IS NULL;
REVOKE ALL ON TABLE peerup.notifications FROM PUBLIC, anon, authenticated;

ALTER TABLE peerup.users ADD COLUMN IF NOT EXISTS reset_hash varchar(64);
ALTER TABLE peerup.users ADD COLUMN IF NOT EXISTS reset_expires_at timestamptz;
CREATE UNIQUE INDEX IF NOT EXISTS ix_users_reset_hash ON peerup.users(reset_hash);

ALTER TABLE peerup.mentor_profiles ADD COLUMN IF NOT EXISTS languages varchar(160);
