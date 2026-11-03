# Design QA — mobile PeerUp home and menu

## Reference and implementation

- User screenshots: `codex-clipboard-b990088c-921c-410c-90dd-fb569e1c22a3.png` (home) and `codex-clipboard-7f83770e-8712-4c25-ae7e-f877329971cf.png` (open drawer).
- Checked the running site at `http://127.0.0.1:4173/#/` in the in-app browser at mobile widths 575 and 375 CSS pixels. Also checked the desktop width at 1280 pixels.
- Compared the home and open-drawer states against the corresponding references. The reference shows a signed-in user; the checked browser is a guest, so it correctly shows **Войти** instead of notification and avatar controls.

## Findings

- The mobile header, navy serif hero, cap-and-books artwork, rounded knowledge-base action, four quick cards, recommended materials, navy help banner, bottom navigation and left drawer follow the reference hierarchy.
- The 375-pixel screen wraps the hero title to three lines. Text and controls remain readable and the page has no horizontal overflow.
- The drawer groups working destinations and highlights the current section. Clicking **База знаний** opened `#/knowledge`; the header search opened `#/topics`; both routes rendered their content. The bottom bar exposes home, knowledge base, question, and profile routes.
- The reference's Pro subscription, friends, chats and article action were replaced by existing PeerUp destinations because those features and payment are not configured. The banner leads to the working question flow.
- Russian, Uzbek and English source strings for the new UI are present. The application build and frontend test suites pass.

## Remaining polish

- P3: The mobile brand uses the existing Phosphor graduation-cap icon. The reference's custom cap logo can replace it when an approved logo asset is available.
- P3: The generated books artwork follows the reference palette and composition but is a new illustration, not a pixel-for-pixel copy.

## Final result

final result: passed
