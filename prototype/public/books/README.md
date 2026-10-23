# Statistics PDF asset

Place the supplied PDF at `public/books/statistics-12th-edition.pdf`, then run the backend's schema and `scripts/import_statistics_book.py`. The reader fetches the published Statistics PDF from Supabase Storage; the Java API also serves the PostgreSQL copy.

The PDF is ignored by Git. The frontend does not include the textbook file in its deployment. Other books, accounts, questions and admin actions require the Java API at `/api/v1`.
