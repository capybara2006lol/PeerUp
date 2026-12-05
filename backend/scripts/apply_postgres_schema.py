"""Apply the idempotent PeerUp schema using local or process environment settings.

Requires psycopg 3. The ignored backend/.env.local file is read when present.
"""

import os
from pathlib import Path

import psycopg


backend = Path(__file__).resolve().parents[1]
local_env = backend / ".env.local"
if local_env.exists():
    for line in local_env.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            key, value = line.split("=", 1)
            os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))

required = ("DATABASE_HOST", "DATABASE_USER", "DATABASE_PASSWORD")
missing = [key for key in required if not os.environ.get(key)]
if missing:
    raise SystemExit("Missing database settings: " + ", ".join(missing))

schema = backend / "sql" / "schema-postgres.sql"
schema_sql = schema.read_text(encoding="utf-8")

with psycopg.connect(
    host=os.environ["DATABASE_HOST"],
    port=int(os.environ.get("DATABASE_PORT", "5432")),
    dbname=os.environ.get("DATABASE_NAME", "postgres"),
    user=os.environ["DATABASE_USER"],
    password=os.environ["DATABASE_PASSWORD"],
    sslmode="require",
    connect_timeout=10,
) as connection:
    with connection.cursor() as cursor:
        cursor.execute("SELECT to_regnamespace('peerup'), to_regnamespace('mindboost')")
        current_schema, legacy_schema = cursor.fetchone()
        if legacy_schema is not None and current_schema is None:
            cursor.execute("ALTER SCHEMA mindboost RENAME TO peerup")
        elif legacy_schema is not None and current_schema is not None:
            raise RuntimeError("Both peerup and mindboost schemas exist; merge must be reviewed first")
        cursor.execute("SELECT to_regclass('peerup.questions')")
        has_questions = cursor.fetchone()[0] is not None
        before = None
        if has_questions:
            cursor.execute("SELECT count(*) FROM peerup.questions")
            before = cursor.fetchone()[0]

        cursor.execute(schema_sql)

        cursor.execute("SELECT count(*) FROM peerup.questions")
        after = cursor.fetchone()[0]
        if before is not None and before != after:
            raise RuntimeError("Question count changed during schema migration")
        cursor.execute("SELECT to_regclass('peerup.course_chapters'), to_regclass('peerup.course_sections'), "
                       "to_regclass('peerup.users'), to_regclass('peerup.auth_sessions'), "
                       "to_regclass('peerup.books'), to_regclass('peerup.book_files'), "
                       "to_regclass('peerup.book_file_chunks'), "
                       "to_regclass('peerup.mentor_profiles'), "
                       "to_regclass('peerup.mentor_profile_items'), to_regclass('peerup.mentor_reviews'), "
                       "to_regclass('peerup.mentor_slots'), to_regclass('peerup.slot_bookings'), "
                       "to_regclass('peerup.slot_waitlist'), "
                       "to_regclass('peerup.student_goals'), to_regclass('peerup.student_goal_topics')")
        if any(value is None for value in cursor.fetchone()):
            raise RuntimeError("Required tables were not created")
        cursor.execute("SELECT to_regclass('peerup.reader_bookmarks')")
        if cursor.fetchone()[0] is None:
            raise RuntimeError("Reader bookmarks table was not created")
        cursor.execute("SELECT column_name FROM information_schema.columns "
                       "WHERE table_schema = 'peerup' AND table_name = 'users' "
                       "AND column_name IN ('requested_role', 'faculty', 'program', 'course_year', "
                       "'study_goal', 'professional_status', 'experience_note', 'expertise_chapters')")
        if len(cursor.fetchall()) != 8:
            raise RuntimeError("Registration profile columns were not created")
        cursor.execute("SELECT 1 FROM information_schema.columns WHERE table_schema = 'peerup' "
                       "AND table_name = 'lesson_requests' AND column_name = 'completed_at'")
        if cursor.fetchone() is None:
            raise RuntimeError("Lesson completion column was not created")
        cursor.execute("SELECT conname FROM pg_constraint WHERE conname IN "
                       "('questions_student_id_fkey', 'questions_section_number_fkey', "
                       "'questions_answered_by_user_id_fkey')")
        if len(cursor.fetchall()) != 3:
            raise RuntimeError("Question references were not created")
        cursor.execute("SELECT has_schema_privilege('anon', 'peerup', 'USAGE'), "
                       "has_table_privilege('authenticated', 'peerup.course_sections', 'SELECT'), "
                       "has_table_privilege('authenticated', 'peerup.users', 'SELECT'), "
                       "has_table_privilege('authenticated', 'peerup.auth_sessions', 'SELECT'), "
                       "has_table_privilege('authenticated', 'peerup.books', 'SELECT'), "
                       "has_table_privilege('authenticated', 'peerup.book_files', 'SELECT'), "
                       "has_table_privilege('authenticated', 'peerup.book_file_chunks', 'SELECT'), "
                       "has_table_privilege('authenticated', 'peerup.mentor_profiles', 'SELECT'), "
                       "has_table_privilege('authenticated', 'peerup.mentor_profile_items', 'SELECT'), "
                       "has_table_privilege('authenticated', 'peerup.mentor_reviews', 'SELECT'), "
                       "has_table_privilege('authenticated', 'peerup.mentor_slots', 'SELECT'), "
                       "has_table_privilege('authenticated', 'peerup.slot_bookings', 'SELECT'), "
                       "has_table_privilege('authenticated', 'peerup.slot_waitlist', 'SELECT'), "
                       "has_table_privilege('authenticated', 'peerup.student_goals', 'SELECT'), "
                       "has_table_privilege('authenticated', 'peerup.student_goal_topics', 'SELECT'), "
                       "has_table_privilege('authenticated', 'peerup.reader_bookmarks', 'SELECT')")
        if any(cursor.fetchone()):
            raise RuntimeError("PeerUp tables are exposed to the Supabase Data API")
        print(f"Schema ready; existing questions preserved: {after}")
