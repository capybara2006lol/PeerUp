# Statistics book reader QA

## Evidence

- Book overview: `qa/book-detail-desktop.png` at 1440 × 900 CSS pixels and `qa/book-detail-mobile.png` at 390 px width.
- Reader: `qa/book-reader-desktop.png` at 1440 × 900 CSS pixels and `qa/book-reader-mobile.png` at 390 px width.
- Local overview route: `http://127.0.0.1:4173/#/book/statistics`.
- Local reader route: `http://127.0.0.1:4173/#/book/statistics/read`.

## Review

The book card opens a brief overview. Its reading action opens a full-screen PDF view immediately, with page and zoom controls. The separate table-of-contents panel and site navigation are absent from this view. A page number can be entered directly. The link from PeerUp topic § 1.1 opens PDF page 29, which is printed page 2. The 27-page offset was checked against the supplied PDF's page 1 and later chapter pages.

The browser's direct PDF URL showed a blank surface in the in-app browser. PDF.js page rendering is used so the PDF appears immediately, and it was visually verified on desktop and mobile. The mobile layout has no horizontal page overflow; the page can be enlarged with the zoom control.

The supplied PDF is staged locally for the preview and excluded from Git. Hosted reading needs an authorized PDF URL via `VITE_STATISTICS_PDF_URL` or the same local asset at build time.

## Checks

- Opened the book overview from its card and confirmed it shows a short description without the contents. Then started reading; PDF page 1 rendered without a contents panel.
- Advanced to page 2 with the next-page control and entered page 29 directly.
- Followed a PeerUp topic's source link to rendered PDF page 29 of 904.
- Browser console showed no errors or warnings.
- Production build, Sites tests, PDF byte-for-byte hash check, and Git whitespace check passed.

final result: passed
