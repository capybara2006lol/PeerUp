# PeerUp mobile home design QA — 23 November 2026

final result: passed

## Source and rendered evidence

- Source: `C:/Users/user/AppData/Local/Temp/codex-clipboard-9ef40667-5369-4a68-bfef-bd745f2ed166.png`, 576 × 900 px, light theme, Russian, guest home.
- Implementation: `C:/Users/user/.codex/visualizations/2026/10/08/01a11cfc-a4c4-7d00-bb6f-ada24c1b76f9/peerup-mobile-final.jpg`, browser capture at 560 × 900 CSS px (JPEG 545 × 876 px).
- Side-by-side comparison: `C:/Users/user/.codex/visualizations/2026/10/08/01a11cfc-a4c4-7d00-bb6f-ada24c1b76f9/peerup-comparison-final.jpg`. The implementation was proportionally normalized to the 576 × 900 px source; the source's dark device border was kept.
- Desktop evidence: `C:/Users/user/.codex/visualizations/2026/10/08/01a11cfc-a4c4-7d00-bb6f-ada24c1b76f9/peerup-desktop-final.jpg`, 1440 × 900 CSS px.

## Comparison and iteration

- Pass 1 found a short header, an early hero title and CTA, an oversized image position, and a five-item navigation bar. The header, hero rhythm, image position and navigation were corrected.
- Pass 2 found the CTA and popular-functions panel 11–16 px lower than the source, a small welcome label, and a guest navigation label reading “Войти”. The hero height, label size and navigation text were corrected.
- Final geometry at the reference viewport: CTA top 547 px, popular-functions panel top 653 px, floating navigation top 780 px and bottom 866 px. These match the supplied reference within normal browser rendering differences.

## Fidelity review

- Typography: serif hero headline, three-line supporting copy, uppercase welcome label and bold CTA match the source hierarchy.
- Spacing: first-screen, CTA, feature panel and bottom navigation line up with the source; 320 px has no horizontal overflow.
- Colors: white background, dark navy text and CTA, pale blue feature panel and gold illustration accents follow the selected palette. The desktop hero CTA now uses the same navy.
- Image: the existing graduation-books artwork is placed to the right of the text with the intended right-edge crop; it is no longer below the CTA.
- Copy and links: the four bottom destinations are Главная, База знаний, Задать вопрос and Профиль. The guest profile destination opens login. The header menu exposes Topics, Mentors, Settings and Help; its theme and language controls remain available.
- Intentional brand difference: the source shows an older cap wordmark; the implementation keeps the previously approved PeerUp fox mark.

## Interaction and responsive checks

- The bottom Knowledge link navigated to `/knowledge`; Home returned to `/`.
- The header menu opened, showed its additional links, and the Topics link navigated to `/topics` and closed the menu.
- At 320, 390 and 560 CSS px the bottom navigation is visible and the sidebar is hidden. At 1440 CSS px the sidebar is visible and the bottom navigation is hidden.
- `npm run build` passed and prerendered 109 public pages. No actionable P0/P1/P2 visual mismatch remains.

## Historical sidebar QA

historical result: passed

## Evidence

- Source visual truth: `sidebar-reference.png` (user-supplied Duolingo sidebar, 310 × 670 px).
- Final implementation: `sidebar-comparison.png` (PeerUp sidebar crop, 310 × 670 px).
- Side-by-side comparison: `sidebar-qa-comparison.png` (620 × 670 px, source left, PeerUp right).
- Full desktop: `sidebar-desktop.png` (1265 × 712 px).
- Mobile drawer: `sidebar-mobile-final.png` (375 × 811 px capture at a requested 390 × 844 CSS viewport).
- Desktop source and implementation crops use the same 310 × 670 pixel size, with no density normalization or rescaling. The sidebar was captured on the home route with its first item active.

## Visual review

- **Typography:** Bold uppercase navigation labels follow the reference's hierarchy. PeerUp uses its existing DM Sans; the selected item uses bright blue. The longer PeerUp destinations were shortened where needed for the sidebar.
- **Spacing and layout:** Dark full-height rail, logo at the top, 64 px rows, 8 px gaps, and active rounded rectangle align closely with the reference. Desktop rail width is 310 px. Mobile uses the same design as a left drawer.
- **Colors:** Dark blue-green background, white labels, blue selected state and bright icon colors match the reference's contrast and rhythm while retaining PeerUp brand colors.
- **Assets and icons:** The existing approved fox brand mark was preserved. A dark-background wordmark variant changes only the text colors. Navigation icons use filled Phosphor assets; their exact pictograms differ intentionally because the destinations are PeerUp's working routes.
- **Copy:** PeerUp labels map to real pages. The reference's Duolingo-only destinations are intentionally replaced by Главная, База знаний, Темы, Задать вопрос, Менторы, Войти/Профиль and Ещё.

## Interaction and responsive checks

- Clicking База знаний from the mobile drawer navigated to `/knowledge` and closed the drawer.
- Ещё expanded to show working Help and Settings links plus the language control.
- Sidebar labels were checked in Russian, Uzbek and English.
- The drawer opens and closes on mobile; Escape, backdrop and close-button paths are provided, with keyboard focus kept in the open drawer.
- At 320, 390, 768 and 1440 CSS px, the sidebar switches between drawer and fixed rail as intended. The 320 px knowledge-card overflow found during QA was corrected.
- The full-screen PDF route contains no sidebar, site header or footer.
- No browser console errors were reported in the inspected home view.

## Residual difference

The reference uses Duolingo's proprietary brand and custom multicolor icons. PeerUp keeps its own approved mark and its existing icon system; this is an intentional brand adaptation, not a missing asset.
