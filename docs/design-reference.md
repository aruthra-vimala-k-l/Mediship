# Design reference: Claude Design PDF (sortit.pdf)

Aru's new design pack, 46 pages: 43 mobile/desktop screens, a component sheet (p45) and a flow map (p46).
Reference only. **No redesign has been started.** This note lists what exists and how it differs from the app today.

## Screens in the PDF

**Customer app (mobile, pp. 1-33)**
1. Splash (p1), Log in (2), Sign up with three optional data choices: personalisation, analytics, updates (3), Enter code (4), "What should we call you?" first name only (5), You're in (6), Set location (7)
2. Home with greeting, search, "Snap prescription", big Broadcast tile ("18 pharmacies active near you"), category chips, order-in-progress and refill-due cards, "Order again", bottom tabs Home / Refills / Messages / Profile (8)
3. Find medicine, results (9) and "Nothing found" (10); OTC categories (11)
4. Request cart, OTC (12) and with a prescription item flagged "Photo required" (13); "ordering for someone else" and "Pickup at pharmacy" rows
5. Upload prescription: empty, uploading 62%, "Looks clear", "Hard to read, retake" (14-17)
6. Live broadcast radar with 02:59 timer and a "no one accepts" preview (18)
7. Offers list: Krishna / Sri Balaji / Lakshmi, badges Accepted first, Nearest, Verified (19); partial offer "Has 1 of 2 items" (20)
8. Pharmacy found (21), Review and pay (22), payment failed shown on the pay screen itself, "still held for 03:12" (23)
9. Collect with code (24), Order complete with rating and "Repeat every month" (25)
10. Refills (26), Messages inbox (27), Chat thread with quick replies (28), Orders history (29), Profile menu (30)
11. Failures: no pharmacy yet (31), hold expired (32), prescription check failed (33)

**Pharmacy app (mobile, pp. 34-36):** push-style new-request alert (34), request detail (35), confirm stock and hold time 15/30/45 min (36).

**Pharmacy desktop (pp. 37-42):** Dashboard with today's stats and active holds (37-38), Requests table (39), empty state (40), request detail (41), hold-time step (42). Top nav: Dashboard, Requests, Orders, Subscription, Shop profile. "Open now" switch and a "Free during the pilot" subscription card.

**Website (pp. 43-44):** landing page with hero, How it works (Ask, Match, Pick up), pharmacy pitch band, Safety and privacy, FAQ (Does Sortit sell medicines? What do I pay? Prescription medicines? Emergencies?), footer with grievance contact placeholder.

**Design system (p45) and flow map (p46):** buttons (Primary orange, Secondary, Outline, Quiet), chips and badges, inputs, tabular timers, offer card, request card, empty state, loading skeleton, toasts. Rule on the sheet: one orange button per screen.

## How it differs from the current app

| Area | Design pack | Current app |
| --- | --- | --- |
| Brand | lowercase `sortit` wordmark; Signal Orange `#FF7A2F` with ink text; green and cream | "Sortit" text; accent `#E87A3E` (src/brand.ts) |
| Navigation | persistent bottom tabs: Home, Refills, Messages, Profile | no shared tab bar; chat is reached per order |
| Messages | inbox of conversations (p27) plus thread with quick replies | per-order chat screen only |
| Orders | dedicated history list (p29) | exists (`orders`), different layout |
| Sign-up | data-choice toggles, first-name-only step, "pharmacies see only your first name" | demo/real sign-up with consent tick; name step exists in `setup`, no analytics/updates toggles |
| Rx photo | quality feedback states "Looks clear" / "Hard to read" | no quality check (listed as a known gap) |
| Offers | partial stock ("Has 1 of 2 items") and substitution wording | pharmacy accepts the whole request only; partial accept needs a DB change |
| Cart | "ordering for someone else" row | not built |
| Payment failure | inline on Review and pay with the hold countdown still visible | separate `pay-failed` screen |
| Pharmacy app | desktop layout with stats (requests, accepted, median time to accept, collected), Orders, Subscription, Shop profile, Open-now switch | one mobile-style dashboard with sample stats; no Subscription or Shop profile; PR 3 adds register, status and admin screens that the pack does not cover |
| Registration / approval | not shown | built in PR 3 (licence upload, admin approval): needs designing in the same style |
| Website | full landing page | none yet (export is the app itself) |
| Empty/loading/toast | component sheet defines skeleton, empty state and toasts | ad hoc |

## What a redesign pass would involve (for Aru to decide, not started)

Rough sizes assume the existing screens stay hand-edited (they are no longer regenerated from wireframes).

1. **Tokens and components (small):** swap colours and wordmark in `src/brand.ts`, then add shared Button, Chip, Badge, Toast, Skeleton, EmptyState and Timer components so screens stop repeating inline styles. Everything after this builds on it.
2. **Customer restyle (medium):** apply the new look to the ~25 existing customer screens, add the bottom tab bar, Messages inbox, and the sign-up data choices.
3. **New behaviour that needs backend work (medium to large):** partial offers and substitution, Rx photo quality check, "ordering for someone else". Each needs DB, RPC and test changes, so they should be separate decisions.
4. **Pharmacy side (medium):** desktop layout for the dashboard and requests, Orders, Subscription (needs a billing decision), Shop profile, plus restyle of the registration, status and admin screens from PR 3.
5. **Website (medium):** the landing page as a separate web route or small site, with the safety copy reviewed.
6. **Re-run the browser end-to-end tests** after each step; text changes in screens will need the checks updated.

Suggested order if credits are tight: step 1, then the home, offers, checkout and collect screens (the demo path), then the pharmacy dashboard. Leave step 3 until the pilot shows it is needed.
