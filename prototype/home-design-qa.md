# Neutral home page QA

## Evidence

- Desktop: `qa/home-desktop.png` at 1440 × 900 CSS pixels.
- Mobile: `qa/home-mobile.png` at 390 px width.
- Local route: `http://127.0.0.1:4173/#/`.

## Review

The first screen introduces PeerUp rather than the current statistics course or its only book. A neutral study photo replaces the statistics notebook. The primary action opens the book library; topic search remains available below the introduction. Course and book specifics stay on their respective pages.

## Checks

- The main action opened `/books`.
- Searching for `медиана` showed topic 2.4; opening it reached `/section/2.4`.
- Desktop and mobile layouts were visually checked; the mobile page has no horizontal overflow.
- Production build, Sites tests, and Git whitespace check passed.

final result: passed
