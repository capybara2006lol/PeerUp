# Statistics PDF asset

Place the supplied PDF at `backend/data/source/statistics-12th-edition.pdf`, then run the backend's schema and `scripts/import_statistics_book.py`. The reader fetches the published Statistics PDF from Supabase Storage; the Java API also serves the PostgreSQL copy.

The PDF is ignored by Git and stays outside Vite's `public` directory, so the frontend build does not copy it. Other books, accounts, questions and admin actions require the Java API at `/api/v1`.
