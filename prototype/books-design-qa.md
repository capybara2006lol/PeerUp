# Books screen design QA

## Evidence

- User reference: `qa/books-reference.png` (book library layout).
- Desktop implementation: `qa/books-desktop.png` at 1440 × 900 CSS pixels.
- Mobile implementation: `qa/books-mobile.png` at 390 px width.
- Route: `http://127.0.0.1:4173/#/books`.

## Comparison

The screen follows the reference's sequence: page title, collection banner, cover-first book card, book details, and one clear Open action. PeerUp's serif titles, warm white surfaces, blue action color, and existing left sidebar remain consistent with the selected visual system. The card uses the first-page cover of the user-supplied *Statistics* PDF. Only one book is shown because this is the only book in the current catalog.

The reference shows several unrelated books and uses green controls. Those are intentionally replaced by the current statistics book and PeerUp's blue controls. The card opens the existing chapter and topic contents rather than the PDF itself.

## Verification

- Sidebar item reads “Книги” and routes to `/books`.
- Cover and “Открыть содержание” open `/topics`; “К книгам” returns to `/books`.
- Mobile 390 px layout has no horizontal overflow, and the full card and action remain visible.
- Browser console reported no errors or warnings.
- `npm run build`, `npm run test:sites`, and `git diff --check` passed.

final result: passed
