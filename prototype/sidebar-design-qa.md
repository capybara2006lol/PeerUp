# Left sidebar design QA

## Source and result

- Reference: `qa/sidebar-reference.png` (306 × 646 px, supplied by the user).
- Implemented desktop crop: `qa/sidebar-implementation.png` (306 × 646 px).
- Side-by-side comparison: `qa/sidebar-comparison.png`.
- Mobile drawer: `qa/sidebar-mobile.png` (375 × 812 px viewport).
- Tested route: `http://127.0.0.1:4173/#/topics`.

## Visual review

The sidebar matches the reference's 306 px width, white surface, subtle gray group labels, outlined icons, 58 px navigation rows, and pale rounded active state. The navigation is in Russian to match PeerUp. Only live destinations are shown: Home, Topics, My questions, and Mentors. The reference's games, progress, leaderboard, notification, and settings entries have no corresponding product pages yet, so they are omitted.

The first comparison showed inactive labels heavier than the reference. Their weight was reduced to 500, with 600 retained for the active label, and the desktop screenshot was recaptured. No P0, P1, or P2 visual issues remain.

## Interaction review

- Desktop routes for all four sidebar buttons opened the expected pages; the current item receives `aria-current="page"`.
- The mobile drawer opened at a 375 px viewport, covered the content with a backdrop, and closed from its close button. Escape also closes it.
- When closed, the drawer is hidden from the accessibility tree.
- Browser console had no errors or warnings during the review.

final result: passed
