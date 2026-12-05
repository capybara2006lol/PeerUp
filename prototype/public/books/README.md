# PDF assets

Place the supplied PDF at `backend/data/source/statistics-12th-edition.pdf`, then run the backend's schema and `scripts/import_statistics_book.py`. The reader fetches the published Statistics PDF from Supabase Storage; the Java API also serves the PostgreSQL copy.

The Statistics PDF is ignored by Git and stays outside Vite's `public` directory, so the frontend build does not copy it. Other books, accounts, questions and admin actions require the Java API at `/api/v1`.

The five faculty PDFs supplied in November 2026 are copied into this directory under stable names and read by the frontend directly. `*.pdf` is ignored by Git, so a checkout alone does not contain them. Build from the workspace containing these PDFs and deploy the resulting `dist/client/books/` files with the rest of `dist/client/`, or place the same files at `/books/` on the web host. Their metadata and covers are in `src/curatedBooks.js` and `public/assets/`.

The two largest files exceed the Java admin upload limit of 50 MiB. They are served as static assets with byte-range support; do not route their PDF URLs through the admin upload endpoint.
