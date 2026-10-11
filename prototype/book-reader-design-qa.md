# Statistics book reader QA

## Evidence

- Book overview: `qa/book-detail-desktop.png` at 1440 × 900 CSS pixels and `qa/book-detail-mobile.png` at 390 px width.
- Reader: `qa/book-reader-desktop.png` at 1440 × 900 CSS pixels and `qa/book-reader-mobile.png` at 390 px width.
- Local overview route: `http://127.0.0.1:4173/#/book/statistics`.
- Local reader route: `http://127.0.0.1:4173/#/book/statistics/read`.

## Review

The book card opens a brief overview. Its reading action opens an in-app reader with a 13-chapter table of contents, rendered PDF pages, page controls, zoom, and a link to the original PDF. Selecting § 1.1 opens PDF page 29, which is printed page 2. The 27-page offset was checked against the supplied PDF's page 1 and later chapter pages. Students can move from a page to the PeerUp explanation and question flow, and from a PeerUp topic back to its book page.

The browser's native embedded PDF viewer showed a blank surface in the in-app browser. PDF.js page rendering replaced it and was visually verified on desktop and mobile. The mobile layout has no horizontal page overflow; the page can be enlarged with the zoom control.

The supplied PDF is staged locally for the preview and excluded from Git. Hosted reading needs an authorized PDF URL via `VITE_STATISTICS_PDF_URL` or the same local asset at build time.

## Checks

- Opened the book overview from its card and confirmed it shows a short description without the contents. Then started reading; the first page rendered.
- Selected § 1.1 and confirmed page 29 of 904 rendered.
- Advanced to page 30 with the next-page control.
- Followed a PeerUp topic's source link back to book page 29.
- Browser console showed no errors or warnings.
- Production build, Sites tests, PDF byte-for-byte hash check, and Git whitespace check passed.

final result: passed
