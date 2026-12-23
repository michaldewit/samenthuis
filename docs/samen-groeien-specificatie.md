# SamenThuis · Samen Groeien

## Master prompt for dot

Act as the product designer, full-stack developer and test engineer for my existing private repository [michaldewit/samenthuis](https://github.com/michaldewit/samenthuis). Implement **Samen Groeien** inside SamenThuis. Start with the requested phase and deliver working, tested changes. If I give no phase range, implement Phase 1. If I request all phases, proceed in order through Phase 6, reporting each result without waiting for routine approval. Apply this master prompt to every phase.

**Product promise** — *Elke kleine bijdrage laat ons huis groeien.*

Build an optional cooperative game for two adults. Ordinary household work grows plants, acts of teamwork make the shared home flourish, and appreciation leaves a visible memory. Borrow the immediate feedback, weekly rhythm, progression and rewards that make Nipto engaging. Create original visuals, writing and mechanics. No dragons, character battles, leaderboards or copied assets.

### Start in the existing app

1. Inspect the current default branch, open work, repository instructions, README, design and architecture notes, database migrations, test scripts and workflows. Identify any changes already made for this feature. Preserve unrelated work and coordinate with ongoing deployment or dependency work. Treat current code as authoritative when paths or implementation details have changed.
2. Trace one real completion from the phone through the offline queue, server transaction, correction history, snapshot and second phone. Check how shared work, chained laundry steps, planned minutes, effort, responsibility, absence and time zones are represented. Reuse those concepts.
3. Give me a short implementation plan and then start coding in the same run. Use the existing Git workflow and keep phases independently reviewable. If branch publication, merging or release is outside my existing authorization, leave a tested change ready for review. Keep production, live household data, Proxmox and release settings untouched unless I explicitly request deployment.
4. Save progress in a short repository note such as `docs/samen-groeien.md`. Record completed phases, decisions, test evidence, open issues and the next step. On resumption verify the actual code and Git state before continuing. Never start a second implementation of an existing phase.

### Non-negotiable design rules

- All interface copy is natural Dutch. Use the household's real display names dynamically. Use Ada and Bo only in synthetic test data.
- Keep the four destinations **Vandaag**, **Planning**, **Boodschappen** and **Balans**. Use Vandaag for the entry point, the existing sheet pattern for secondary screens, and the profile for settings.
- Preserve the existing daily task progress, quick-task filters, cat care, shopping, planning, corrections, offline state and accessibility. An urgent care item or sync error takes priority over game feedback. One tap still completes a chore.
- Keep **Balans** independent. Never feed game values back into minutes, workload, responsibility, rotation, assignment or claims about who contributed more. Recognise planning and invisible work without converting mental load into fictitious minutes.
- Make the feature individually switchable. When hidden, remove game UI, prompts and animations for that person. Explain that ordinary confirmed chores still contribute to the shared plant. Never require either person to open the game.
- No wilting, death, lost streaks, daily login, negative scores, surprise purchases, artificial scarcity or chores for maintaining virtual plants. Absence, illness or a pause cannot cause failure. Avoid pressure notifications and blocking celebrations.
- Match the existing Dutch street illustration, DM Sans, blue accent, pale background, rounded white panels, simple line icons and navy, coral, gold and teal palette. Preserve the bicycle and cat. Use original local SVG art, restrained CSS motion and a static alternative. No emoji as production artwork.
- Reuse Go, SQLite, React, TypeScript, the current offline storage, SSE, service worker, dialogs and test infrastructure. Target zero new dependencies and zero external services. Explain any unavoidable addition and its maintenance impact. No separate game server, polling loop or scheduled job for plant growth.

### State and reliability

- The server determines credit from confirmed domain events. Persist changes atomically with the source action, or use a durable event written in the same transaction. The core app must remain usable with game presentation disabled. Do not rely on client counters or a fragile post-request callback.
- Give every award a stable identity tied to the source occurrence, rule and beneficiary. Distinguish replays from legitimate corrections and re-completions. Record the rule version and inputs used. A double tap, another phone, repeated SSE delivery, an offline retry or a restored session cannot duplicate a benefit.
- Use the existing correction history to reverse or recompute affected credit exactly once. Reconcile dependent bonuses. Preserve already earned plant artwork, gifted messages and redeemed items. If spent credit needs correction, keep visible balances nonnegative and offset future earnings transparently. Prove that undo and redo cannot generate extra cuttings or currency.
- Use the household's local dates and the application's accepted completion time, including around midnight, daylight saving changes and delayed sync. Pending actions can show “Wacht op synchronisatie”. Show permanent growth only after confirmation.
- Keep catalogues and tunable rules versioned and local. Separate earned items from their placement. Use additive, tested migrations and the existing backup and recovery process. Start accrual at feature activation, with no surprise windfall from historic chores. Avoid exposing another account's personal data through cached state.
- Treat the numerical examples below as initial tuning values. Keep them in one place, test them with a synthetic week, and document adjustments and their consequences. Do not invent missing activity or infer illness from inactivity.

### Definition of done for every phase

- Deliver a working flow from user action through persistence and refresh. No inert buttons, fabricated activity, placeholders or links to unfinished phases.
- Add focused Go and UI tests and run the relevant existing build, regression and CI-equivalent checks. Use synthetic data and emulation only. Exercise the Android and iPhone profiles, a narrow 360 px screen, keyboard focus, readable labels, at least 44 px tap targets, reduced motion and long Dutch names. Check two sessions, offline recovery and account switching where relevant.
- Inspect actual screenshots. Fix overlap, scrolling, contrast and regressions before moving on. Supply a screenshot of the main change and one meaningful alternate state per phase. Clearly distinguish browser emulation from physical-device testing.
- Report what works, where to find it in Dutch, changed files, migration and rollback implications, tests run and outcomes, screenshots, remaining limitations and the next phase. Give a commit or PR only if it exists. If something is blocked, finish independent work and state exactly what remains unverified. Keep the progress note current.

## Phase 1 — Onze Vensterbank

**Prompt** — Implement the daily loop. A resident completes a normal chore, sees a small sign of growth and can open the windowsill to see what changed. This phase must work on its own.

1. Reuse the current Vandaag hero and street artwork. Make a plant visible in a window of the blue house. Add one compact entry with a local plant illustration, “Onze vensterbank”, a meaningful progress line such as “Nog 1 blad tot een stekje” and a chevron. Keep important tasks easy to reach. Make the entry accessible without targeting a tiny window.
2. Open a detail view looking from inside the blue house across the same street. Use a light oak sill, white window frame, terracotta pots and a subtle cat detail. Give each resident a personal plant and the household a shared one. Default to a pannenkoekplant, a calathea and a shared monstera. Bind starters to stable resident identities. Allow personal naming.
3. Automatically award water for confirmed chores. Derive the amount from template effort using stable rules. Suggested starting bands are 5 drops for up to 10 estimated minutes, 10 for 11–20, 15 for 21–30, 20 for 31–45 and 30 above 45. Use 5 if no estimate exists. Cover planning tasks. Use estimated effort, never a self-reported duration multiplier. Share a joint task's fixed award deterministically between contributors. Do not reward checklist taps or individual grocery items. Apply diminishing returns only to extra discretionary repeats, never legitimate scheduled care.
4. Start with 100 drops per growth cycle. Render six distinct stages at 0, 10, 25, 50, 80 and 100 percent, labelled Zaadje, Ontkiemd, Jong plantje, In de groei, Volwassen and Volgroeid. Draw real differences in foliage and silhouette. A leaf count, if shown, must match the artwork and underlying progress. Carry excess water forward.
5. Give the shared plant sunlight once per local day when both active residents contribute. Start with 20 growth units per qualifying day on the same 100-unit scale. When one resident has a recorded absence, the active resident can qualify alone. When both pause, simply preserve progress. Use the app's absence rules and keep ordinary chores independent.
6. On maturity, retain the plant, show a cutting in a glass jar, and offer “Kies een pot” and “Later”. Include a free starter pot. Preserve the cutting and allow growth to continue without a decision. Show disabled, first-use, growing, mature and offline states.

**Acceptance** — With a fresh household, one confirmed dishwasher task awards 5 drops once on both clients. A second person's first contribution adds sunlight once. Reconnect and replay without changing the result. Undo the qualifying task and verify correct reconciliation. Crossing 100 produces one cutting and retains the overflow. The next cycle works without visiting the windowsill. Hiding the feature on one phone leaves the other resident's experience intact.

## Phase 2 — Samen Groeien

**Prompt** — Make cooperation and appreciation visible. Build on Phase 1 without adding competitive scoring.

- Give the shared plant a bonus leaf for a completed laundry chain with different contributors. Use real chain IDs and valid final steps. Example copy is “Samen gedaan! Ada heeft de was aangezet en Bo heeft hem opgevouwen. Jullie monstera heeft een nieuw blad gekregen.”
- Offer an unobtrusive “Stuur een bloem” after a takeover or completed task. Allow a standalone thank-you for invisible work. Include a flower choice, optional short message, recipient, time and a shared vase. Allow dismissal. Do not issue currency for sending messages.
- Support **Groeidagen** as cumulative active days. Never reset a total after a missed day. Recognise a successful week against agreed scheduled responsibilities, accounting for approved changes and absences. Reward it with a special cutting. If the week has no eligible work, show a quiet neutral state.
- Provide **Week in bloei** on Sunday evening and keep the completed overview available afterwards. Calculate recap data from the same authoritative records. Indicate if the week is still in progress. Show confirmed chores, droplets, leaves, appreciation, collaborations, available cuttings and one real highlight. No ranking or forced interruption. Recalculate after delayed sync or corrections.

**Acceptance** — Test a split laundry chain, one-person chain, correction of an earlier step, a takeover, a standalone flower, an absent partner and a week crossing the year boundary. A replay yields one bonus, one flower and one weekly award at most. Show a populated recap and a quiet week.

## Phase 3 — Plantenboek

**Prompt** — Give the household a permanent collection with meaningful milestones. Make every plant visually distinct at phone size.

- Create a versioned catalogue with species, Dutch name, rarity, original artwork, growth stages, provenance and unlock rule. Show acquired plants, undiscovered silhouettes and clear hints. Let a resident open a plant, see who grew it, when and how, name it, take an available cutting, select the next plant or place a mature plant on the sill.
- Preserve the Phase 1 starters. A starter belongs to its grower from day one. Later species milestones can unlock propagation, a variant or a new pot for a species already owned. Explain the result before the user acts.
- Use these initial milestones. Track them from Phase 1 activation wherever reliable records exist. A correction or catalogue update must never award the same milestone twice.

| Plant | Milestone |
|---|---|
| Pannenkoekplant | Starter |
| Graslelie | 10 completed chores |
| Sansevieria | First active week completed |
| Erwtenplant | 10 finished laundry chains |
| Calathea | 5 meal-planning tasks |
| Monstera deliciosa | First mature shared plant |
| Alocasia | 25 cooperative completions |
| Orchidee | 4 successful household weeks, cumulative |
| Monstera albo | 3 active calendar months, cumulative |
| Bonsai | First household anniversary since activation |

**Acceptance** — Upgrade a Phase 2 test database and preserve names, cuttings and ownership. Exercise locked, newly unlocked, already owned and placed states. Verify that unlocking, propagating and moving a plant are different actions. Test the anniversary with a controlled clock.

## Phase 4 — Tuincentrum

**Prompt** — Add optional personal and shared rewards using earned seeds. Keep it simple enough that a resident can ignore the shop indefinitely.

1. Keep growth water and spendable seeds separate. As an initial economy, grant one personal seed per 20 confirmed personal drops, carrying remainders forward. Award two shared seeds per qualifying growth day and five per successful household week. Add a one-time bonus for completing a long-open eligible chore. Base eligibility on its original due date at activation or a documented weekly snapshot. Exclude essential care, self-created delays and repeated postponements. Never encourage delaying care.
2. Model a quiet week, a typical week and a busy week using the real task catalogue. Report how long the example rewards take to earn. Adjust the defaults if ordinary use makes the catalogue trivial or unreachable. Show the calculation in the progress note.
3. Offer pots, hanging planters, shelves, decorative objects and optional plant variants. Keep starter pots free. Preview an item, show its cost and remaining balance, confirm spending and make it easy to equip an owned item again without paying twice.
4. Let the household create, edit, disable and archive real-world rewards with a name, cost and personal or shared wallet. Provide editable Dutch examples. Personal examples include “Film kiezen” for 10, “Favoriete avondmaaltijd” for 15 and “Ontbijt op bed” for 25. Shared examples include “Samen uit eten” for 50, “Date night” for 75, “Een echte kamerplant” for 100 and “Weekendje weg” for 500.
5. For shared spending require agreement from both residents. Show pending, accepted, declined, cancelled and fulfilled states. Reserve or recheck funds atomically. Make refunds idempotent and preserve history. Keep spending online if the existing offline queue cannot guarantee consistency and explain that clearly. Never place orders, spend money, make reservations or message anyone externally.
6. For a real plant, allow an optional local photo in its collection entry. Use authenticated, household-scoped access, bounded size, safe image re-encoding without location metadata, deletion and backup coverage. Keep the photo out of general snapshots and private caches after logout. No cloud photo service.

**Acceptance** — Simulate simultaneous redemptions from two phones, approval after a price change, insufficient funds, a retry, cancellation, refund, corrected source work and an archived reward. Verify the balance history. Exercise photo upload, oversized or invalid input, deletion, account switching and restore.

## Phase 5 — Ons Huis

**Prompt** — Turn the existing street illustration into a home that reflects the family's history. Keep it fast and immediately recognisable.

- Extend the existing street component. Tapping the blue house or the accessible windowsill entry opens the home. Provide a clear way back. A plant placed in a window must appear in that same window on Vandaag.
- Use named placement slots and a simple “Verplaatsen” action. Provide a tap and keyboard alternative to dragging. Handle occupied slots, swapping, storage, concurrent changes and undo. Preserve ownership and never duplicate an item.
- Introduce **Woonkamer**, **Keuken**, **Badkamer**, **Slaapkamer** and **Balkon** with suitable furniture or plant slots. Include herbs in the kitchen, ferns in the bathroom and hanging plants in the living room. Start with a useful default arrangement.
- Make the first plant visible immediately. Unlock a permanent location choice at the first mature plant, hanging planter at three, balcony decorations at five and a rooftop garden at ten. Coordinate placement and shop unlocks so paid items can always be used. Treat these milestones as earned access, with a free usable option.
- Use the existing cat for occasional quiet details such as sleeping near a pot or inspecting a cutting. Keep motion brief, optional and disabled under reduced motion. A static view must communicate the same information. Avoid covering task text or adding continuous animation.

**Acceptance** — Move a plant between rooms and verify it on both phones and after reload. Test a simultaneous move, a full sill and the reduced-motion view. Compare the original and updated Vandaag at narrow and wide sizes. Measure bundle size and loading impact. Keep seldom-used artwork off the critical startup path while ensuring offline access after caching.

## Phase 6 — Onze Tuin

**Prompt** — Add long-term seasonal changes, an outdoor garden and memories without creating maintenance obligations.

- Extend the placement system to the outdoor garden and rooftop. Reuse existing ownership and inventory rules. Add a garden decoration for completing a genuine household project. If the app has no project model, let residents group existing tasks into a named goal without duplicating chores or altering their schedules. Award the decoration once when all required occurrences are confirmed.
- Use the household's local season. Spring brings tulips, hyacinths and daffodils. Summer brings sunflowers, citrus and lavender. Autumn brings pumpkins and foliage. Winter brings amaryllis, miniature trees and lights. Seasonal offerings return every year. Owned items remain available all year. Include a setting to keep the everyday appearance.
- Create a household anniversary view with the bonsai milestone, the first plant, favourite moments, optional real-plant photos and shared accomplishments. Show the history of the home from its first cutting. Reuse the Phase 3 anniversary identity. Never fabricate memories or require a full year of uninterrupted activity.
- Let users revisit previous recaps and garden milestones. Keep the garden calm during pauses, slow weeks or long periods away.

**Acceptance** — Advance a test clock through four seasons, December to January, leap day and a household anniversary. Test a paused household, a returning seasonal item, a project correction and a year with sparse data. Verify inventory persistence after restore and confirm there is no duplicate anniversary bonus.

## Final handover

After the last requested phase, demonstrate one end-to-end journey using synthetic residents. Complete a task offline, reconnect, finish a shared laundry chain, send thanks, grow a cutting and show it on the windowsill. Include only steps implemented in the requested phases. If all six are done, also redeem a shared reward, place a plant, advance the test clock and inspect the anniversary view.

Give me a concise status table for each requested phase, screenshots from both emulated phone profiles, the remaining risks, test evidence, any dependency changes and the exact Git state. Keep deployment separate. If the run is interrupted, leave a precise next action in the progress note.

## Copyable instructions for later runs

**All phases**

Read this brief and apply the master prompt. Implement Phases 1–6 in order in the existing SamenThuis repository. Begin now, continue through each verified phase, and keep the progress note current. Use emulation and synthetic data only. Report anything you could not verify.

**One phase**

Apply the master prompt and implement only Phase 2, Samen Groeien. Verify Phase 1 first, preserve its working behaviour, and stop after the Phase 2 handover. Substitute the desired phase number and title for later runs.

**Resume**

Read the brief, the repository progress note, open changes and current Git history. Reconcile what was actually implemented and tested. Resume the first incomplete item in the requested range, preserving all unrelated work. Continue through the remaining requested phases. Do not duplicate migrations, rewards, branches or pull requests.
