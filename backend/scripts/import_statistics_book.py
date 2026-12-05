"""Import the locally supplied Statistics PDF into PostgreSQL once.

Run after apply_postgres_schema.py. Credentials stay in the ignored .env.local.
"""

import hashlib
import os
import uuid
from pathlib import Path

import psycopg


ROOT = Path(__file__).resolve().parents[1]
PDF = ROOT / "data" / "source" / "statistics-12th-edition.pdf"
for line in (ROOT / ".env.local").read_text(encoding="utf-8-sig").splitlines():
    if "=" in line and not line.lstrip().startswith("#"):
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))

pdf = PDF.read_bytes()
if not pdf.startswith(b"%PDF-") or len(pdf) > 50 * 1024 * 1024:
    raise SystemExit("Statistics PDF is missing, invalid or larger than 50 MB")
chunk_size = 512 * 1024
expected_chunks = (len(pdf) + chunk_size - 1) // chunk_size
pdf_sha256 = hashlib.sha256(pdf).hexdigest()

with psycopg.connect(
    host=os.environ["DATABASE_HOST"],
    port=int(os.environ["DATABASE_PORT"]),
    dbname=os.environ.get("DATABASE_NAME", "postgres"),
    user=os.environ["DATABASE_USER"],
    password=os.environ["DATABASE_PASSWORD"],
    sslmode="require",
    connect_timeout=15,
    autocommit=True,
) as connection:
    with connection.cursor() as cursor:
        cursor.execute(
            "SELECT id FROM peerup.users WHERE lower(email) = lower(%s) AND role = 'SUPERADMIN'",
            (os.environ["SUPERADMIN_EMAIL"],),
        )
        owner = cursor.fetchone()
        if owner is None:
            raise RuntimeError("Superadmin account is required before importing the book")
        cursor.execute(
            """INSERT INTO peerup.books
                (id, title, authors, description, subject, pdf_storage_name,
                 cover_storage_name, pdf_size, published, uploaded_by_user_id, created_at)
                VALUES ('statistics', 'Statistics', 'James T. McClave · Terry Sincich',
                'Учебник по статистике: сбор и описание данных, вероятность, проверка гипотез и регрессия. Для студентов 1–2 курсов.',
                'Статистика', 'statistics-database.pdf', NULL, %s, FALSE, %s, now())
                ON CONFLICT (id) DO NOTHING""",
            (len(pdf), owner[0]),
        )
        cursor.execute("SELECT pdf_size FROM peerup.books WHERE id = 'statistics'")
        if cursor.fetchone()[0] != len(pdf):
            raise RuntimeError("Statistics book metadata has a different PDF size")
        cursor.execute(
            """INSERT INTO peerup.book_files (book_id, pdf_sha256)
                VALUES ('statistics', %s) ON CONFLICT (book_id) DO NOTHING""",
            (pdf_sha256,),
        )
        cursor.execute("SELECT pdf_sha256 FROM peerup.book_files WHERE book_id = 'statistics'")
        if cursor.fetchone()[0] != pdf_sha256:
            raise RuntimeError("Statistics PDF hash differs from the existing book")
        cursor.execute("SELECT position FROM peerup.book_file_chunks WHERE book_id = 'statistics'")
        existing = {position for (position,) in cursor.fetchall()}
        for position in range(expected_chunks):
            if position not in existing:
                chunk = pdf[position * chunk_size:(position + 1) * chunk_size]
                cursor.execute(
                    """INSERT INTO peerup.book_file_chunks (id, book_id, position, data)
                        VALUES (%s, 'statistics', %s, %s) ON CONFLICT (book_id, position) DO NOTHING""",
                    (str(uuid.uuid4()), position, chunk),
                )
            if (position + 1) % 10 == 0 or position + 1 == expected_chunks:
                print(f"Stored {position + 1}/{expected_chunks} PDF chunks", flush=True)
        cursor.execute(
            """SELECT count(*), sum(octet_length(data)), min(position), max(position)
                FROM peerup.book_file_chunks WHERE book_id = 'statistics'"""
        )
        count, size, first, last = cursor.fetchone()
        if (count, size, first, last) != (expected_chunks, len(pdf), 0, expected_chunks - 1):
            raise RuntimeError("Statistics PDF chunks are incomplete")
        cursor.execute("UPDATE peerup.books SET published = TRUE WHERE id = 'statistics'")
        print(f"Statistics PDF stored in PostgreSQL: {len(pdf)} bytes; SHA-256 {pdf_sha256}")
