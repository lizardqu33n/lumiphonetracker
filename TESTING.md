# 0.22.0 v4 fixes verification

395 code tests pass. Type checking, current-source bundle reproducibility, extension validation and packaging pass. The supplied v4 archive had stale runtime bundles and one old wording assertion; all three bundles have been rebuilt and the test now checks the current rule. An added regression confirms Notes instructions survive Contacts being removed from custom wording.

Seven focused Edge checks (`bun scripts/check-wording-blocks.ts`) cover Blocks/Full prompt editing, retained syntax/safety in Preview, the explicit setup connection picker, zero model calls during selection and input review, and no horizontal overflow in the narrow mock sidebar. Fourteen shared time/contact browser checks also pass. Existing code coverage verifies address/alias tag retention, Calendar-free default templates, named-contact projection, distinct same-name call/transaction lines and trusted user/chat protections.

Real Lumiverse installation, real provider requests, concurrent real users and the actual mobile drawer remain unverified. The update stays at 0.22.0, with no GitHub push.

# 0.22.0 heart artwork verification

The supplied selected/unselected PNGs are embedded byte-for-byte in the existing marker variables. SHA-256 checks verify the original files and 24x24 dimensions. Code inspection of their alpha channels confirms transparent backgrounds (alpha 0-255); no background or resizing was added. Source images total 431 bytes (580 base64 characters).

Eight local Edge checks verify selected hearts for expanded sections/notes, unselected hearts when collapsed, 24px pixel rendering, label spacing and mobile width. Desktop/mobile screenshots were reviewed. Empty-state decoration reuses the unselected heart; neutral/custom glyph overrides remain available. 389 code tests, type checking and release build/package checks pass. Real Lumiverse placement remains unverified. Version remains 0.22.0.

# 0.22.0 shared-value/link verification

388 code tests pass, including six focused shared-value tests. They cover canonical contact-book precedence over stale embedded copies, legacy fallback, one contact detail occurrence in combined continuity, compact Main metadata, app/field suppression, safe whole-fact People-note deduplication, retained note context/data, exact identity matching, ambiguous-address/alias rejection, historical timestamps and unchanged receipt input.

`bun scripts/check-linked-data.ts` passes 14 local Edge checks: editing Scene time/date updates Weather, Calendar's current-story line, top strip and closed display; Time off hides only linked current time. A confirmed phone/email links texts, Calls and Email to the same contact while preserving 7 PM / Yesterday historical labels. Contact page, thread header and logs show the linked person. No styles or class names changed.

Type checking, build reproducibility, extension checks and packaging pass. Existing saved data and shorthand syntax are unchanged. No real multi-user Lumiverse placement, real model behavior or long-running server memory was verified in this local pass. Version remains the unpublished 0.22.0.

# 0.22.0 closed-display and memory verification

382 code tests pass, including four new count tests: shared story with personal receipts, separate chats, explicit groups, outgoing-text exclusion, x3 missed calls counting once, app/field switches, Off/no-chat and unchanged saved state. Type checking and release build/package checks also pass.

`bun scripts/check-outer-screen.ts` passes 24 local Edge browser checks. It verifies real Scene time, omitted empty counts, supplied embedded icons, Open phone name/description, compact 174x80 display, keyboard/touch opening, personal receipt clearing, chat switching, Off/no-chat, CSS customization, opaque external surface and protected Reset after hostile CSS. Desktop and 390x640 mobile captures were reviewed. The existing composer, keyboard and Calendar checks are run for regression after the shared badge/clock change.

Memory: after warmup, 2,000 closed snapshots plus 500 open/close cycles with 200 synthetic saved texts changed collected browser JS heap from 6,279,096 to 6,302,372 bytes (about 23 KB); DOM count stayed 1,030, with 87 nodes in the tested view and seven descendants in the fixed external screen. Disposal lowered collected heap to 6,207,556 bytes. No node or observer host accumulation was found. Two hundred failed Main AI generation events caused no additional tracker backend requests in the browser mock.

`bun scripts/benchmark-failures.ts` tested 2,000 failed backend refresh requests in four batches: queues, pending reads and pending refresh count all finished at zero, with 78,575 bytes of retained-heap increase after warmup. `bun scripts/benchmark-lightweight.ts src/phone-store.ts 1000` combined 20 refreshes into one history read: 134 ms, about 36.5 MiB observed RSS increase and 3.6 MiB retained heap. These synthetic observations include runtime allocation/GC behavior; they are not proof that a real multi-user Lumiverse server cannot leak or stall.

Real server process memory, long-running multi-user traffic, real widget dragging/snap placement, mobile drawer and device keyboard remain unverified. No host APIs or permissions were added. Current version remains the unpublished 0.22.0; nothing has been pushed.

# 0.22.0 Calendar verification

378 code tests pass, including 12 focused Calendar tests (71 assertions). Type checking, build, built-file reproducibility, extension checks and packaging are run for this staged update.

`bun test tests/calendar.test.ts` covers optional-app defaults and old settings/profile migration; shared events with per-user authorization and separate chats; remove/add retention and prompt suppression; valid-line acceptance and placeholder rejection; story-clock comparisons without guessing; saved-message incremental updates without history fetches; user versions, exact quotes, hard locks and Restore; completion retention; tombstones and Undo; the 30-entry cap and early-history insertion; source deletion/swipes, capacity released after regeneration/deletion, and protected syntax with custom wording.

`bun scripts/check-calendar.ts` passes 19 local Edge browser checks. It covers Add/Edit/complete/delete, derived Home due badge, shared Scene clock, removed-app retention, chat switching, four field protections, opaque surfaces and narrow-width overflow/actions. Desktop and 390x640 mobile screenshots were reviewed. Calendar uses the unchanged Notes artwork temporarily; no new host APIs, permissions, background timers or model calls were introduced.

The already-completed composer and keyboard regression browser checks passed (18 and 28 checks respectively).

Real Lumiverse placement, concurrent actions by two real users, real model compliance with event syntax, the mobile drawer and device keyboard remain unverified. Multi-user/chat separation is tested with mocks. These are story-time reminders, so there are no device alarms or system notifications to verify. The existing short-height Messages placeholder limitation remains outside this step. Outer-screen mode is covered in the newer verification above. Current unpublished version remains 0.22.0.

# 0.20.2 Calls verification

336 code tests and type checking pass. Four focused browser checks verify an expanded card under 120px at default desktop sizing (measured 101.2px), expanded actions at least 44px by 44px, all four actions on one aligned row and the retained Home soft key. Desktop, 390x844 mobile and 390x480 short-viewport screenshots were reviewed using isolated story fixtures.

All eight trimmed icon modules are retained. This is targeted Calls layout verification, not a claim that every historical UI assertion or real device behavior was tested. No real Lumiverse host/mobile keyboard was available. Existing mixed call/email arrival notice wording and the short-height Messages empty-state limitation are outside this Calls spacing change.

# 0.20.1 icon-crop verification

336 code tests pass, including all 70 embedded PNGs. Crop checks verify PNG/RGBA hashes, exact nonzero-alpha histogram preservation and a visible pixel on each cropped edge. Python verification confirms the same metadata. The only removed pixels have alpha zero; no resizing is performed during cropping.

Three focused browser checks pass: all 70 images decode with audited tight bounds at 2x density; header/field controls retain at least 44px targets; emoji retain contain sizing. Home, Scene, Contacts, Weather and the emoji picker were visually reviewed. These are targeted crop checks, not a claim that every historical layout check passes the new flipphone design. The earlier short-height empty-thread placeholder limitation is outside this icon-only change. No real Lumiverse placement or device keyboard was verified.

Portrait validation still requires 128px stored portraits and remains unchanged. Unit fixtures now use independent fixed-size images, rather than runtime app icons whose canvases were cropped. Original source-cell provenance remains in EMOJI-ASSETS.json and ASSET-OPTIMIZATION.json; the crop stage is audited in ICON-CROPS.json.

# 0.20.0 verification

335 code tests pass, including eight macro-split tests. Type checking, reproducible built-file checks, extension validation and packaging pass. The original ZIP failed type checking because fixtures lacked required inferred/locked properties, and its new Contacts macro failed the existing all-switches-off regression; both were corrected before release.

New coverage verifies split output recombines into phone_format, enabled/disabled app and field behavior, trusted pull identity with missing/conflicting context, wording per requesting user, one shared interceptor snapshot across every registered macro, dynamic overrides and safe escaping of stored text. Existing player, unread, syntax, chat-isolation, conflict-recovery, encoding, debounce and asset checks remain passing.

Current local compact styling was preserved. One existing browser assertion was updated to verify centered proportional artwork inside its padded control instead of requiring the image to fill the entire tap target; full target checks remain. All 62 focused browser checks passed. No real Lumiverse server, live provider or model-quality evaluation was available. Custom model compliance, real dry-run assembly and multi-user server behavior still require installation testing. Frontend size remains below the 2.5 MB build budget.

# 0.19.3 local verification

Current candidate: 327 code tests, 62 focused browser checks, type checking, reproducible built-file verification and package validation pass locally. No real-server heap/profile was measured.

Asset checks cover all 44 optimized PNGs, audited hashes, nearest-neighbor decoded RGBA, proportional dimensions, transparent backgrounds and original emoji-cell provenance. Browser checks decode every image at 2x density and verify sharp weather scaling. Fonts and CSS layout are unchanged. Emoji/contact images are capped at 64px, weather at 192px; large custom-CSS enlargement has less source detail. The original sleepy cell remains audited as 362x367 and its derivative is 63x64, preserving the full-cell aspect ratio.

Accepted-history tests cover length/tail early exits, key-order equivalence, and earlier entry/swipe/text drift with an unchanged last entry. A synthetic 1,000-entry comparison (1,133,781 canonical characters, five iterations) measured about 18.1ms old / 18.5ms new for unchanged data, 17.2ms / 0.001ms for appended data, 16.8ms / 0.021ms for changed tail data, and 16.1ms / 0.036ms for a changed earliest entry. These are illustrative local timings, not stable thresholds or evidence that all edits get faster. The new path avoids two whole-journal strings; full build/replay/validation costs remain.

Snapshot regression tests call the actual PhoneView.receive method 1,000 times with serialization sentinels on state and portraits: equal chat/revision/player performs no serialization and newer personal receipts still apply. Changed chat/revision/player reaches the full comparison. Revision changes continue to compare complete portrait data rather than lengths.

Backend mocks inject failures into personal settings, appearance reads/writes, receipt reads and portrait requests. They verify safe domain.code diagnostics, initials fallback, failed error delivery on all four paths, later recovery and no private exception values in logs. Optional card/persona avatar failures also report safe operations without blocking the phone.

Encoding fixes cover three source bytes plus matching legacy test literals. All src files decode as UTF-8; the package check now uses a fatal UTF-8 decoder for TypeScript/CSS source. A curly-apostrophe negation test covers did not/cannot/was not contractions and a positive actual call.

Browser regressions cover staggered tag/message/backend notifications producing one coalesced sync; failed-generation bursts and partial tags producing none; a later saved reply updating the phone; a change arriving during an in-flight read receiving one follow-up; chat switching/closing and extension disposal cancelling the old timer. Existing conflict-recovery and protected-Reset/layout checks remain included. Passive refreshes intentionally wait for a 75 ms quiet interval. Events arriving after that interval or during a slow read can legitimately require another sync.

Real server timing, mobile behavior and main-process memory use remain unverified. This is a local candidate and has not been pushed. Final code/browser/build results are reported with delivery.

# 0.19.2 verification

The revised patch passed 320 code tests, type checking, built-file checks, extension validation and 52 focused browser checks. The prior review's two failure cases now pass: editing a relationship preserves a newer phone number after Save to latest, and detected accepted-history drift invalidates readiness so openView rebuilds and advances the revision. The browser regression is now part of scripts/test-ui.ts, alongside the existing focused UI checks.

No real Lumiverse server, live provider, multi-user/mobile session or main-process heap was tested locally. A same-field edit still needs the user's explicit choice; this is not automatic field-by-field conflict resolution. This change does not establish the cause of earlier saved-message failures or server memory pressure. The full legacy browser suite still contains retired Helper UI assertions and is not claimed as passing. The 29 obsolete historical documents were removed; current guides and required emoji asset data remain.

# 0.19.1 diagnostic verification

Targeted mocks reproduce tracker-read failures, write timeouts, unread-read failures, stale edit revisions, notification failure after a successful persisted update, and failure of both snapshot/error delivery. They verify fixed safe labels, old data surviving a rejected write, no retry, no unhandled rejection, and a subsequent successful open. Classifier tests cover scope errors, permission errors, timeout, database busy, connection failure, saved-source validation, invalid JSON and unknown errors. Raw exception text and private values are not logged.

No real Lumiverse 1.3.0 / c70da166e83a or Bun 1.4.5 server run was available. The reported 44 sync and 28 saved-message warnings cannot be diagnosed retroactively because 0.19.0 discarded their causes. This change adds no host calls, retry loops or UI changes. Browser checks were not repeated for this backend-only change; the prior 48 checks apply to 0.19.0. 316 code tests, type checking, reproducible built-file verification and package validation passed locally (Bun 1.4.4).

# 0.19.0 verification

314 code tests and type checking passed. 48 focused browser checks passed, including the wizard-only connection picker, no automatic-source controls, no model call on selection/input review, one call on Run, preview without saving and explicit confirmation. Existing focused layout/draft/read/Reset regressions remain covered. Reproducible build and package checks passed. The old full browser suite contains retired Helper UI assertions and is not claimed as passing.

The actual backend mock confirms no backend generation-event subscriptions or normal model requests, and a model dispatch only through the wizard. New append-path tests compare saved state with complete replay, including ordinary user edits, caps/data rules, text authorship, calls, bank, malformed blocks, duplicate events, source replacement, restart, persona/user projection and archived Helper facts. Historical Helper unit tests remain only for backward-compatibility algorithms; that runner is not imported into production bundles.

Synthetic 1,000-message workload: one startup history read, then zero history reads for 20 new ordinary replies and 40 cached view/prompt reads. This is a host-call count, not proof that the real memory-pressure stall is fixed. Long journals still cost validation/copying/serialization. Full rebuild fallbacks remain for correctness.

No real Lumiverse install, live connection, multi-user/mobile server or main-process heap was profiled. Details and source/API checks: docs/SIMPLE-WORKFLOW.md. The build is prepared for the authorized GitHub publication.

Frontend IDs use the documented [ctx.uuid.v4() helper](https://docs.lumiverse.chat/frontend-api/uuid/) when frontend-uuid-v1 is advertised. The pinned older types omit that member, so a narrow documented interface is used. Older hosts fall back to local request/DOM identifiers only. Tests cover host-helper use, the built frontend having no direct crypto.randomUUID calls, and the phone/emoji picker running with that browser API blocked. No additional permission is needed. Actual host installation acceptance remains unverified.

# 0.18.15 local candidate

304 code tests, type checking, reproducible build/package checks and 40 focused browser checks passed. Nine new targeted tests and actual-backend assertions cover prompt-interceptor fast paths, exact trusted context, recent-text admission, cancellation/deadlines, a cooperative local budget, bounded outstanding work, late history and generation-safe errors. See docs/INTERCEPTOR-TIMEOUT.md for precise limits. No real-server RAM, live provider or recovery behavior was tested. This candidate has not been pushed.

# 0.18.14 verification

295 code tests, type checking, reproducible built-file checks, manifest validation and 40 focused browser checks passed. The installable package includes source, built files, tests and guides.

New coverage: per-chat opt-in and old-chat migration; zero history/model work while off; retained journals/state; shared activation and isolated chats; late Helper results; actual backend macro/interceptor handling; mixed read coalescing with fresh follow-up and mutation barriers; preview-only reads never writing; compact UI snapshots retaining rename/lock data; transport receipt filtering without storage deletion; lazy connection/portrait requests; unchanged DOM/input focus; closed updates displayed on reopening; escaped drafts and outgoing bubbles only after sending; protected Reset.

Synthetic 1,000-message benchmark: 21 mixed requests now cause 2 history reads, versus 21 in the prior build. The actual UI snapshot is 1,539 bytes versus a 194,925-byte internal document in that fixture. These are synthetic request/size measurements, not live server memory measurements. Run scripts/benchmark-refresh.ts with Bun to reproduce the current result.

No real Lumiverse main-process heap, live connection, mobile device, or real multi-user/two-tab timing was profiled. Sequential reads still validate current history; no guessed generation ID or time-based cache was added. The full UI suite has the previously documented styling/assertion limitations below; the 40 focused checks are a separate passing run. Other deployment limitations below still apply.

# Verification report - 0.18.13

283 code tests pass with type checking and reproducible build/package validation. Added regressions for authoritative replay memoization, persona/chat identity, edit/swipe invalidation, bounded cache payloads, old journal compaction, optional lean history, Unicode scanning and timeout during blocked preparation. See docs/HISTORY-INVESTIGATION.md for isolated before/after measurements and the final synthetic workloads. The scanner passed a separate 5,000-input comparison. All 23 focused browser checks passed against the final local candidate.

This version is prepared for server testing; synthetic checks do not establish that real-host memory growth is resolved. The original real-host main-process memory growth, two real browser tabs, the recorded display timeout and provider behavior remain unverified. Native macros lack a shared documented generation ID, so serial calls still validate fresh history rather than relying on an unsafe timestamp or time-based cache. Legacy/helper evidence is preserved. The new lean-history capability is defined in the installed official types and is used only when advertised by the host; otherwise the existing API is used. Public documentation retrieval and real lean-host behavior could not be verified. Earlier full-suite UI limitations remain documented below.

## 0.18.12 - Cleanup


Checked November 18, 2026. 272 code tests (2,241 assertions), 23 focused browser checks, type checking and reproducible build/package validation passed.

- Reproduced the cleanup defects against the previously published HelperAI and SetupWizard source. The new generation-map and failed-setup-payload tests fail before the patch and pass after it.
- A thousand failed/stopped generation cycles across distinct chats leave zero active sets, queues, draining tasks or running model calls. Main AI makes no provider request in this test.
- Browser stress sends a thousand Main AI generation completion notifications with an error field while delaying the host reply. Only one or two sync requests are dispatched. The previous frontend dispatched one for each event. This verifies bounded outstanding refresh work under the tested response timing, rather than measuring heap bytes.
- Chat switching rejects old snapshots. Restarting during a pending refresh retains one listener per generation event. Failure cleanup does not make spent setup tickets runnable, clear a different running request or save story data on failure.
- Frontend request maps have timeouts and disposal cleanup. Store serial queues clean up after completion. The existing helper provider timer and abort listener use finally cleanup. Spent setup metadata, preview plans and automatic-attempt journals remain for their existing deduplication/preview behavior. No old story data or attempt history was purged.

No real Lumiverse browser/server heap was profiled. These confirmed retention and refresh-backlog issues may contribute to memory growth but do not establish the cause of the reported normal Main AI symptom. A provider or host that ignores cancellation, host events that never arrive, the native model connection and server memory behavior remain unverified. Previously documented full-suite UI limitations remain.

## 0.18.11 - Font roles


269 code tests and 20 focused browser checks passed with type checking and reproducible builds/package validation. All four Google Fonts are explicitly loaded and checked through document.fonts. Computed font checks cover phone titles, App Store labels and sidebar body text. App tile geometry verifies centered actions below the artwork and names. Reviewed phone and sidebar captures. Prior full-suite limitations remain documented below. A real Lumiverse install and mobile device were not used.

## 0.18.10 - Fredoka and Nunito


269 code tests and 18 focused browser checks passed, plus type checking and reproducible build/package validation. Browser verification explicitly loads both bundled Google Fonts through document.fonts and checks loaded FontFace objects. Reviewed Fredoka/Nunito phone and sidebar captures. The local Lumiverse sandbox source permits data fonts and blocks remote font requests, so fonts are embedded. The previous full-suite limitations remain. A real Lumiverse install and real mobile device were not tested.

## 0.18.9 - Pastel hierarchy


Checked November 17, 2026. 269 code tests and 17 focused browser checks passed with type checking and reproducible build/package validation. Reviewed Contacts, Notes, App Store and tracking screenshots. Verified embedded plus/minus controls, accessible names and tooltips, add/remove icon switching, compact tracking chips and narrow drawer fitting. Existing focused checks cover phone layout and proportional images. The previously documented full browser suite limitations remain. Live Lumiverse, a real mobile drawer/keyboard, and font availability on other devices remain unverified. Font stacks use local system fallbacks without external loading.

## 0.18.8 - Button fitting


269 code tests and 12 focused browser checks passed, along with type checking and reproducible build/package validation. Reviewed Notes and Contacts captures. Image-only controls are square, retain at least 44px targets, contain their artwork and use object-fit: contain. The full-suite limitations documented below and real-host/mobile verification remain outstanding.

## 0.18.7 - Annotated corrections


Checked November 17, 2026. 269 code tests and 11 focused browser checks passed, plus type checking and reproducible build/package validation. The focused command is bun scripts/test-ui.ts --screenshots-only. Reviewed contact, Scene, Notes, thread/composer and Email screenshots. Checked icon-only Add with its tooltip and accessible name, contact image proportions, centered thread header, aligned composer, corner target containment at narrow width and consistent Email typography. The previously documented full-suite sidebar/emoji failures remain outside this correction pass. No real Lumiverse install or mobile keyboard was available.

## 0.18.6 - Screenshot corrections


Checked November 17, 2026. 269 code tests, type checking and reproducible build/package validation passed. Seven focused browser checks passed through bun scripts/test-ui.ts --screenshots-only. Reviewed captures of Bank, Notes, Contacts, Home and Scene. Checks cover header artwork and full click targets, compact readable Bank inputs, wrapping note titles and nonduplicated title/body text, proportional Message artwork, location containment and all Scene targets with long text at narrow width.

The complete browser suite did not pass. It stops in older sidebar assertions that expect sizes, smooth scaling and visible labels changed by the existing local theme. An emoji tooltip assertion also failed during a separate run. Those unrelated production components were left as supplied. The focused run uses the normal renderer and mock host. No live Lumiverse install or the original affected chat was tested.

## 0.18.5 - Unlock artwork


269 code tests, type checking, reproducible builds and package validation passed for the updated unlock asset. Lock and Restore assets were checked unchanged during replacement. The latest full browser run covered the preceding UI changes with 358 checks. No live Lumiverse install was used.

## 0.18.4 - Compact buttons and readable controls

Checked November 17, 2026. 269 code tests and 358 browser checks passed. Verified actual rendered dark foregrounds on pastel buttons and inputs, 32px desktop action height, unbroken Notes counters and reviewed Notes/Weather screenshots. Live Lumiverse and custom CSS overrides remain unverified.


Checked November 17, 2026. 269 code tests and 355 browser checks passed, along with type checking and reproducible build/package validation. Reviewed Scene and Contact detail screenshots for spacing and readable value columns. Native Lumiverse and uploaded custom CSS combinations remain unverified.


## 0.18.2 - Names, blank characters and field controls

Checked November 13, 2026 (America/Chicago). 269 code tests with 2,091 assertions and 355 browser checks passed. Type checking, reproducible builds and package validation passed.

- Added regression checks for presence lists with missing spaces and U+2800, old JSON presence arrays, combined-name AI contact rejection, rebuilds from a prior journal, text tag spacing and exact quotes containing U+2800.
- Browser checks cover separate presence chips and contact rows, visible labels on repeated protection controls, field actions beside Scene values and narrow phone widths. Existing locking, restore, opacity and protected Reset checks run too.
- Existing manually entered or edited contact records stay protected. No live Lumiverse install or the original affected chat was available.

## 0.18.1 - Field action icons

267 code tests and 349 browser checks passed. The browser verified three distinct embedded icons at 32 px, 44 px tap targets, accessible names, and Lock, Unlock and Restore behavior. Type checking, reproducible builds and package validation passed. Live Lumiverse was not used.

Checked November 7, 2026 (America/Chicago), using Bun, TypeScript and headless Microsoft Edge through Playwright. No live Lumiverse session or real model connection was used.

## 0.18.0 - Weather app rework

267 code tests with 2,070 assertions and 346 browser checks passed. Type checking, reproducible builds and package validation passed.

- Code checks cover legacy weather and profile migration, fixed conditions and Other, valid-line acceptance, exact temperatures with their original units, alert clearing with a story quote, edits, hard locks, and enabled-only Main AI and Custom connection format lines.
- Browser checks cover the embedded sprite, large temperature display, F/C label changes without data conversion, optional chips, alert clearing, locks, an opaque Weather card and narrow layout. Existing phone opacity and protected Reset checks also run.
- Decoded all nine embedded PNGs and compared their RGBA pixels against the nine full 418 by 418 cells. All have transparent pixels. The equal-grid cut leaves two columns of the Windy art in the Fog cell. The other cell edges are clear. The images total 889,228 PNG bytes and 1,185,846 data-URI characters. See [the asset measurements](docs/WEATHER-ASSETS.json).
- Installation in a live Lumiverse, the native mobile drawer, and model adherence to the new instructions remain unverified.

## 0.17.1 - Model request failures and wizard choices

261 code tests and 337 browser checks passed. Type checking, reproducible builds
and package validation passed.

- Checked the [Lumiverse generation API](https://docs.lumiverse.chat/backend-api/generation/)
  and the local Lumiverse 1.2.5 worker and provider code. The raw reply documents
  `finish_reason`. The worker forwards generation exceptions as text rather than
  a documented HTTP status field. The host rejects non-OK requests before returning
  a reply. Provider exception text can carry a status such as `failed (429)`.
- The old code collapsed 429 into the generic provider category. It did not inspect
  the status or rate-limit phrase, and the UI discarded the provider explanation.
  The new classifier tests all requested statuses, text-only rate limits, network
  errors and safe unknown-message fallback. Structured error bodies contribute only
  their message. Credential and header echoes are withheld from display and Copy.
- Tests reject content-filtered, truncated, abnormal and missing finish reasons
  before checking the reply body. Even valid-looking partial JSON is rejected.
  Empty replies and malformed JSON after successful completion have separate messages.
- Setup and both manual and automatic Custom connection extraction use the same
  checked reply path. Failed model output and error detail are never committed to
  tracker storage. Failed manual model requests are tested with unchanged saved
  data. Automatic generation IDs still have an attempt marker before dispatch to
  prevent a duplicate host event from rerunning the request after restart.
- Browser checks cover safe Copy for wizard and Refresh errors, section selection
  shortcuts, chat switches and reload. Scoped backend tests verify that wizard
  choices cannot cross users or chats, including a spoofed user ID.
- The existing ` - ` label separator is still covered. The earlier `Â·` came from
  an already mis-encoded middle dot in the extension's label builder.

Live provider errors, real server grants and clipboard behavior in a native
Lumiverse install remain unverified. Native chat generation belongs to Lumiverse.
Its documented `GENERATION_ENDED` event has an error message but no finish reason.
The extension checks finish reasons on its own raw calls.

## 0.17.0: wizard review and field protection

245 code tests / 1959 assertions and 328 browser checks pass. Type checking,
reproducible builds and package validation pass. No live host/model used.

- Review input returns known source characters, request messages and one model
  request. A mock tokenizer throws if called, proving it is no longer used.
- Full/first-name matches, same-preview duplicates, mandatory Merge/Keep both,
  distinct Keep both names, unedited missing-field filling and explicit confirmation.
- Existing contact merging preserves chosen values, empty-field fill, address/name
  aliases, archived originals, renaming/deletion, rebuilds and player restrictions.
- New wizard provenance does not set editedByUser, user versions or a tag lock;
  normal later facts can update it. Unknown old provenance is not guessed.
- Fake filling starts OFF, uses local 555-01xx and the selected domain, marks values,
  skips source-proven/edited/explicitly cleared values, and keeps source quotes.
- AI edit exception starts OFF; newer exact value-bearing quotes are required ON.
  Hard locks win, Restore changes only its field, saved versions survive restarts,
  and admitted older facts survive disabling the switch or upgrading a legacy journal.
- Shared-chat users see the same story/control data. Another chat has none of these
  changes. Existing personal unread/appearance/profile/wording tests still pass.
- Browser tests cover counts without price/token text, duplicate review and Keep
  both, contact-page merge, setup/made-up markers, domain editing, warning,
  Restore my version and locks while the exception is on. Existing opacity and
  protected Reset/hostile-CSS recovery tests still pass.
- No new API or permissions. Mock scoped calls still require the trusted user ID;
  raw generation still requires the selected model. Profiles exclude both new
  exceptions/domain and cannot enable them implicitly.

Unverified live: native multi-user grants/storage, real-model extraction and correct
attribution, provider behavior, real mobile drawer/keyboard/file behavior. Source
quotes do not prove that a fact belongs to the right person; preview still matters.
Old wizard and user edits were identical in storage; old origin labels/locks cannot
be safely corrected automatically. Merge history is retained in storage, with no
new history/undo screen. See docs/WIZARD-FIX-2.md for the exact scope and limits.

## 0.16.2: raw model and failure reporting

221 code tests / 1877 assertions and 316 browser checks pass. Type checking,
reproducible builds and package validation pass. No real Lumiverse or paid model
connection used.

- First tightened the setup mock to reject missing raw models: six existing tests
  failed with the same generic message. After passing the reviewed model, all pass.
- Backend RPC and setup/browser mocks require a trusted user ID and nonempty model.
  Background Custom connection tests also enforce and inspect the selected model.
- Safe permission/provider/timeout categories, empty/invalid replies, redacted
  server warnings and no automatic retries are covered. Failed runs add no data.
- Real-install limits: the user's exact upstream exception remains unknown. Local
  host 1.2.5 confirms the raw model behavior, but live server/provider success,
  permission grants, billing, extraction quality and mobile UI are unverified.
- No phone_format, parser, permission, layout or appearance changes.

See docs/FIX-0.16.2.md for the SDK type/example discrepancy and request path.

## 0.16.1: sidebar setup fix

218 code tests / 1819 assertions and 316 browser checks pass. Type checking,
reproducible build and package checks pass. No real Lumiverse or model connection used.

- Reproduced the old exact custom-connection error with Main AI and no saved ID;
  fixed code uses the requesting user's documented default. Explicit custom choice,
  missing/default ambiguity and changed-default-before-Run cases are covered.
- Fifteen field choices, source-proven contact/attire/Misc imports, unselected-field
  rejection, private Misc continuity and player-field restrictions are covered.
- All scoped mock calls require a trusted user ID; preview tickets remain pinned
  to user/chat/revision. Existing user edits and deletion protections still pass.
- Connection labels are tested as name - model, without the mis-encoded separator.
- Browser tests verify the sidebar-only wizard, all fifteen switches, no extra picker,
  Main AI with no custom ID, permission failure, free cost review, explicit Run/Save,
  opaque surface, narrow layout and clearing choices/previews on chat switches.
- Existing full-suite opacity, hostile CSS and protected Reset checks still pass.

Unverified: actual server grants/default-connection resolution, card/persona/lorebook
access, native mobile drawer and keyboard, real provider token counts/billing and
model extraction accuracy. No direct access to the user's real server logs was used.
See docs/FIX-0.16.1.md for the cause and documented Main AI resolution limit.

## 0.16.0: Contacts and setup wizard

**213 code tests / 1784 assertions; 311 browser checks pass.** Type checking,
source/build reproducibility and installable package checks pass. No real Lumiverse
server, model provider, paid connection or second real user was used.

- Contacts code tests cover whole-name classification, first-name review only,
  no-access fallback, user-locked tags, address normalization/duplicate ambiguity,
  rename/delete migration, AI metadata rejection, compact/app-scoped NPC continuity
  preserved original-address read receipts and NPC-to-player persona-switch replay. Legacy field values remain unchanged.
- Source/API mocks enforce trusted userId on card/persona/lorebook/token/connection/
  generation calls. Another user's persona/ticket cannot be substituted. The actual
  backend RPC test checks prepare, run, confirmation and saved chat data.
- Wizard tests prove no paid call before Run, no state write before confirmation,
  JSON/source-quote validation, rejection of Scene/unselected apps/inventions,
  preservation of edits/cleared metadata/tombstones, source-change detection,
  chat/revision pinning and rejection of duplicate runs. Failure has no retry loop.
- Browser checks cover alphabetical letter headers, round portraits, full pages,
  tag locking, phone/custom details, removed Email edit field, duplicate warnings,
  Edit-only deletion with confirmation, list scroll restoration and return from a
  contact to its originating text thread.
- Wizard browser checks cover the three choices (no Scene), clear permission failure,
  free approximate-token review, cost warning, explicit Run, unsaved preview,
  explicit Save and no background model requests. Setup surfaces are opaque.
- Existing opacity, protected Reset/toolbar, hostile CSS uploads, chat switching,
  per-user unread state, drafts/no-Send, avatars, emoji and settings profiles still pass.

Unverified live: actual card/persona/lorebook access under server grants, native
multi-user storage and persona context, mobile drawer/keyboard behavior, native
preset/dry-run prompt assembly and real connection/provider token billing. Models'
extraction and attribution accuracy is not proven by literal source-quote checks;
review the preview. The documented token API may be approximate and does not quote
an exact money charge. Group-member card enumeration is not provided by the current
Chat DTO; no undocumented metadata lookup was invented. Call/numpad artwork is
included, with no new dialing/keypad behavior. See docs/PART-6.md for access limits.

## 0.15.0: labels and CSS file uploads

**198 code tests / 1663 assertions; 290 browser checks pass.** Type checking,
reproducible build checks and package validation pass. No real Lumiverse session,
mobile file chooser or paid model connection was used.

- Code tests accept UTF-8 .css files above the former 32,000-character limit and
  reject wrong extensions, invalid UTF-8, binary NUL content and files over 256 KB.
- Preference tests retain legacy phone CSS, save independent phone/sidebar contents,
  serialize concurrent updates, preserve dismissed hints and separate users. Reset
  clears both. The operator-scoped backend mock enforces trusted userId for new
  sidebar-style storage just as for existing appearance.
- Browser checks use actual file inputs for every previous custom-CSS scenario.
  Both complete source stylesheets upload successfully, including @container and
  escaped arrow glyphs. Uploaded sidebar root styles do not break settings layout.
- New checks cover the Connections/Custom connection/Settings profiles labels, no
  CSS textarea, compact file pickers, invalid and oversized uploads, escaped URL
  rejection without replacing saved styles, and actual recoloring inside the scope.
- Hostile body/sibling/toolbar selectors do not escape the settings scope. Fixed,
  oversized content is clipped below the toolbar. Reset is visible/clickable when
  both areas are hidden, restores both in the same session even on save failure,
  and persists both cleared when storage recovers. Old opacity, no-Send, draft,
  per-user unread, profile/wording and chat-switch checks still pass.

Not verified live: native mobile/desktop file chooser presentation in Lumiverse,
CSP/style insertion under the actual installed host, old-browser scope fallback,
real multi-user persistence or server restart, and real model connections. Tests
use standard native CSS scope in local Edge; they do not prove real-host placement.
No permission, macro contract, saved connection or story behavior changed.

## 0.14.0: personal presets and editable prompt wording

**196 code tests / 1642 assertions; 276 browser checks pass.** Type checking,
reproducible built-file comparison and installable package checks pass.
No live Lumiverse server, real second user or model connection was used.

- Preset tests cover the exact allowlist, every excluded category, read-only Default
  and Minimal, duplicate/long names, 20-preset cap, separate users, stale saves and
  deletion/rename. Applying uses the existing chat revision check: excluded settings,
  story state and other chats stay unchanged; users in one chat share the switches.
- Wording tests cover separate users and Main/Helper selections, 10-total cap,
  4,000-character validation, read-only Default, safe fallback warnings, resetting
  despite stale personal revision, generated syntax once, inactive-app sections,
  native macro escaping, Main-AI instruction filtering in Helper mode, and unchanged Helper rejection of text/email output.
- The actual backend runs against an operator-scoped mock that throws for missing
  userId. New storage calls and replies use transport identity. Spoofed identities
  and unauthorized chats fail safely. Real pull/interceptor output equals Preview;
  an actual mock Helper request's system instructions equal its Preview too.
  Applying and previewing make no model request. Helper locked rules survive custom prose.
- Browser checks cover collapsed sections, apply confirmation, saving and built-in
  read-only controls, custom save/selection/reset, missing syntax warning, plain-text
  HTML display, character/estimated-token labels, Helper Preview without generation,
  narrow-sidebar wrapping, no-chat controls and protected Reset. A delayed Apply
  after switching to another chat changes only the original chat.
- Existing opacity, hostile custom-CSS Reset, shared story/separate unread state,
  Messages draft/no-Send, emoji, portraits and Helper failure checks still pass.

Not verified live: multi-user server authentication and storage routing in a running
Lumiverse; persistence across an actual server restart; native preset/dry-run macro
execution under the installed host version; real mobile drawer/keyboard behavior;
real connection/provider responses or model compliance with custom language.
Mock identity enforcement and browser rendering do not prove those host/model paths.
No paid requests were made. The optional automatic preset for new chats is omitted.

## 0.13.0: Step E emoji picker

**188 code tests / 1493 assertions; 259 browser checks pass.** Type checking,
reproducible build comparison and package checks pass. No live Lumiverse install,
provider or paid request was used.

- Asset generation cuts full row-major grid cells, with only the explicitly
  approved sleepy-Z spill correction. PNG decode tests check exact RGBA hashes,
  dimensions/order and every nonzero alpha count against the audited sources.
  Backgrounds have real alpha-0 pixels; most painted pixels are alpha 253, not
  fully opaque. The 362x367 sleepy output preserves its full original cell and
  all five spill/fringe rows. No backdrop, face trimming or resizing was applied.
- Pure code checks known/unknown shortcode splitting, literal HTML, ordinary
  colons, cursor replacement and the reply length limit. Shorthand tests preserve
  codes in weather, notes/contact values; forbidden pipe placement still rejects.
  Escaped text tags keep literal colons/pipes; draft insertion makes no Send call.
- Real browser checks cover display in Weather, Notes, message previews/bubbles,
  unknown names/markup staying text, all 28 choices, opaque picker, 2x pixelated
  scaling, cursor/selection insertion, keyboard focus/arrows/End/Enter/Escape,
  name tooltips, no external image request and short viewport operation.
- Incoming text updates preserve the insertion cursor. Detached old-chat picker
  controls cannot affect the new chat. Outgoing emoji appears only after a sent
  user tag. Existing protected Reset, unread/user isolation, portraits, top strip,
  sidebar and opaque-screen checks still pass.
- phone-macros.ts (including phone_format), shorthand.ts, schema.ts and messages.ts
  were checked against the published prior version and are unchanged. Rendering
  is DOM-only, with text nodes and whitelisted static img sources; no HTML parsing.

**Not verified in a real install:** host CSP/data-URI behavior, native mobile/IME
cursor events, real composer insertion and small-screen emoji legibility. Browser
mocks and screenshots cannot establish those host-specific behaviors. No new
Lumiverse API, permission, setting, preset instruction or macro was introduced.

Image data added: 2,818,584 PNG bytes / 3,758,768 data-URI characters (~3.6 MiB).
Exact source alpha statistics, cut bounds and output hashes are in
[EMOJI-ASSETS.json](docs/EMOJI-ASSETS.json); see [EMOJI.md](docs/EMOJI.md).

## 0.12.0: story strip and compact sidebar

**185 code tests / 1251 assertions; 239 browser checks pass.** Type checking,
reproducible built-file comparison and manifest/package checks pass. No live
Lumiverse server, second user, real connection or paid request was used.

- Home title is removed; the single story strip uses saved Time/Date cells and
  existing effective switches, hides empty values, and leaves data untouched.
  Checks cover time-only, date-only, both off, new empty chats, all core screens
  and Close. No device time/date is generated; macros and backend are unchanged.
- Eight supplied PNGs have verified bytes, names and 64x64 headers. Browser checks
  confirm 32px toolbar / 24px section art, smooth scaling, decorative attributes,
  44px targets, hover and actual keyboard Tab tooltips, and narrow text captions.
- Simulated host title plus padded content root verifies flush placement. Toolbar
  is outside scrolling content; results occupy a separate flow line and expire
  after five seconds. Narrow/short scrolling does not overlap the toolbar and
  Reset remains reachable even with a failed floating-phone mount. Toolbar/root/
  result backgrounds remain opaque under translucent host fills.
- Only one outer section opens at a time. All nine app tiles fit a normal 320px
  desktop drawer; no On phone pill remains. Removed apps have no tracking chips.
  Native checkmarks preserve non-color state. CSS starts collapsed inside
  Appearance; Advanced is two columns and retains both safety hints/OFF defaults.
- Main Refresh still makes zero model calls and is disabled while streaming;
  Helper tooltip/section contain the cost note. Existing missing-connection,
  category-only failure logging, shared-chat/per-user separation, stale saves,
  hostile-CSS Reset, portraits, drafts, unread badges and nine opaque apps pass.

**Needs real-install verification:** exact native title-bar spacing outside the
provided root, real mobile drawer/keyboard/desktop pop-out placement and event
routing. No API for styling arbitrary outer host spacing is documented or used;
only the documented drawer root gets our own class/padding reset. No private
host selectors, new permission, setting, tab or app is introduced. Narrow/short
sidebars can still scroll; the toolbar itself does not scroll away.

Icon budget: 46,981 original PNG bytes, 62,828 data-URI characters (~61.4 KiB),
63,161 bytes in src/ui-icons.ts. No external icon requests. See
[TOP-STRIP-SIDEBAR.md](docs/TOP-STRIP-SIDEBAR.md) and STYLING.md.

## 0.11.0: compact layout, text threads and portraits

**184 code tests / 1215 assertions; 202 browser checks pass.** Type checking,
reproducible built-file comparison and manifest/package checks pass. No real
Lumiverse server, second-user login, provider or paid request was used.

- Scene Time/Date share a compact row. Contacts are flat portrait rows with roles,
  presence and inline details; player-field protection and the You marker remain.
- Conversation rows include a portrait, latest preview with ellipsis, known time
  and badge. Threads preserve direct/group identity and newest-first list order,
  side-aligned bubbles, consecutive grouping and only established story dates.
- Composer stays docked while bubbles scroll. Tests cover its four-line bound,
  exact-chat refusal, outgoing only after actual send, escaped/group-aware draft
  insertion, unsupported-composer fallback, persistent read status, personal hint
  dismissal, rapid-arrival bottom scrolling and short viewport layout.
- Browser upload checks reject SVG, mismatched MIME and over-5-MB input.
  Code checks also reject GIF and wrong bytes. A real canvas crop is checked pixel-wise, output is 128
  square and under 20 KB, custom beats card, Remove restores source fallback,
  image error restores initial, and Save/Cancel preserve portrait/name drafts.
- Server tests cover byte/type/dimension checks, unknown contact rejection,
  authorization and revision guards, shared custom portraits across two users,
  case-only and ordinary rename, deletion/removal, restart and a full 512-KiB
  budget keeping all existing portraits. Portraits stay out of macros/Helper input.
- Optional avatar mocks enforce trusted userId on chat/card/persona/image calls.
  Two users in the SAME chat receive different own-persona bytes. Missing grants
  do not call card/persona/image APIs. Names match exactly ignoring case; unmatched,
  duplicate or wrong-player names do not choose a guessed portrait.
- Existing player-only text recipient rules, all nine opaque app screens, native
  draft safeguards, narrow sidebar, 1x/2x launcher and hostile-CSS Reset still pass.
  Screenshot review covers Scene, Contacts, desktop/mobile and short thread views.
  The test drawer is closed for phone-only mobile screenshots; this is fixture
  layout, not a private host style change. Sidebar tests still run separately.

**Not verified in a real install:** actual optional grants/operator behavior,
card/persona image-byte transport, authenticated host CSP, group-member discovery,
live cross-user events, real mobile drawer/keyboard/safe-area behavior, native
WebView image decoding and provider compliance with group tags. The ordinary
group-member lookup is not documented and is deliberately NOT implemented; those
NPCs use custom portraits or initials. Active persona is checked against the
requesting user's confirmed player name; no private chat override fields are read.

This checkpoint does not include the next requested top strip, sidebar toolbar,
accordion or the eight supplied sidebar icons. See docs/PORTRAITS-THREADS.md.

## 0.10.2: player-phone Messages filtering

**177 code tests / 1157 assertions; 177 browser checks pass.** Type checking,
built-file reproducibility and manifest/package checks pass.

- NPC-to-NPC is rejected; explicit confirmed player names and absent recipients
  are incoming. Name matching normalizes case/outer spaces. A user's own sent
  replies remain outgoing. AI-authored player messages still need the switch ON.
- An unknown player identity never comes from NPC contacts or assistant names;
  unknown or multi-recipient/group targets are rejected, while omitted `to` is
  accepted as implicit incoming. Tests do not claim to resolve unnamed groups.
- An old cached/accepted NPC-to-NPC text is removed by the real Main AI Refresh
  path with zero model calls. Repeated reads produce one fixed server warning,
  without names or message values. Saved tags are preserved. Existing display
  interception still removes tags, so rejected content stays hidden in story.
- Browser checks verify two allowed incoming texts versus one rejected NPC text,
  only two badge items/conversations, and an actual sent outgoing user reply.
  Earlier opaque-screen, hostile-CSS Reset and theme/launcher tests still pass.
- The strict operator-host test uses the current call receipt format and asserts
  separate missed-call read state for two users, alongside the existing emails.

**Needs real-install verification:** native tag hiding/cold loading, actual
Refresh/event delivery in a shared chat, trusted persona resolution in live group
chats, final prompt rendering and model compliance. No real Lumiverse server,
second-user session or paid connection was used. No new API or permission is used.

## 0.10.1: call sources, counts and supplied default theme

**172 code tests / 1133 assertions; 173 browser checks pass.** Type checking,
built-file reproducibility and manifest/package checks pass. No real host or
paid connection was used.

- Identical calls from separate messages remain separate. Rereads, selected
  swipes and restarts stay idempotent; regeneration replaces just its source.
- Helper request includes actual source IDs. Validation checks exact source
  quotes, literal caller/time and explicit repeats. An actual Helper runner with
  mocked generation pins the establishing source instead of its trigger; repeat
  runs produce one record. Forged source/quote, wrong count and outgoing-player
  bypasses are rejected. Existing pre-attribution journals retain their old
  anchor because their true historical source cannot be recovered reliably.
- x3 is one record and one unread item; missing count defaults to 1. Bad counts
  are dropped independently. Browser checks show Missed x3 once and verify the
  bounded numeric editor changes it to Missed x4 without adding a row.
- Source-scoped edits/deletions, legacy ID/receipt migration and reserved old cap
  slots are tested. No previously admitted record is displaced by newly distinct
  historical repeats during migration.
- Both supplied CSS files are bundled unchanged as defaults. Browser checks
  cover all nine opaque app screens, the transparent 1x/2x launcher, narrow
  sidebar, custom CSS, protected Reset after hostile CSS and same-session recovery.

**Still unverified in a real install:** actual multi-user permissions and event
routing, real selected-swipe/regeneration event timing, real Helper/provider
wording and source-attribution compliance, paid connection behavior, mobile
WebView/light-theme appearance and native sidebar placement. The conservative
English call-proof checks may reject valid complex phrasing; they do not prove
arbitrary natural-language semantics. No new host API is introduced.

## Part 4: optional Calls, Email and Bank (0.10.0)

**164 code tests / 1060 assertions; 171 browser checks pass.** Type checking, reproducible build comparison and manifest/package validation also pass. No real Lumiverse session,
second-user login, model connection, paid request, telephone/email action or
bank service was used.

- New and existing chats start all three apps removed. Add/Remove retains shared
  records, user corrections and switches. Invalid membership still rejects.
- Shorthand records validate independently; placeholders, oversized descriptions,
  formulas and malformed values drop safely. Email escapes, 1500-character body,
  malformed tags and streaming prefixes are covered. Saved source is unchanged.
- Player-writing OFF rejects AI player emails/outgoing calls, mismatched user
  authors, negated/ambiguous evidence and manual-editor bypass attempts. Trusted
  backend permission stamps cannot be forged; established manual records survive
  turning the setting off.
- Caps keep older entries, reject new ones, persist the full notice, and do not
  refill from previously rejected or deleted records. Edits/deletes resist repeated
  AI entries. Accounts never change from transactions or calculated balances.
- Newer quoted balance confirmation protects user edits; Helper cannot roll back
  from old recent-window facts. Repeated incomplete rebuilds preserve only
  previously proved balances, never validate an unproved one by fallback.
- The strict actual-backend mock authorizes TWO users for the SAME chat. Either
  can change shared App Store/settings and see the same story arrays. A read
  receipt affects only that user; unread-email pull macros differ per user.
  A separate authorized user/chat stays isolated. Missing identity still causes
  no unscoped call. Receipt read failure omits only email continuity, never the
  writing instructions, and logs no private error values.
- Helper parsing rejects texts/emails, accepts enabled call/bank/transaction
  records and receives all phone tags stripped. Main AI email instructions remain
  in Helper mode; Email-only Helper configuration makes no model request. Email continuity contains sender/subject only.
- Browser checks cover nine App Store PNGs with six default Home apps; adding all
  three yields nine labelled Home icons; empty screens, call direction, no dialing,
  missed/email badges clearing, literal body markup/URLs with no HTML/links/images,
  user correction, retained data after Remove/Add and separate-chat switching and detached-record-form rejection.
  All three screens/cards are checked for full opacity. Earlier launcher 1x/2x,
  sidebar narrow/sticky controls, hostile CSS Reset, drafts and core apps still pass.

**Real-install limits:** actual host sharing/authorization and two logged-in users;
player-name/address alias mapping and full natural-language meaning; native tag
interception on user messages/cold load/streaming; shared WebSocket event delivery;
real Helper/provider compliance/cost/cancellation; final outgoing prompt stripping;
mobile/WebView PNG appearance, drawer/keyboard behavior and concurrent workers.
The parser conservatively handles simple player-call statements and one literal
numeric figure; it does not claim broad semantic recognition or number conversion.
No private host selectors or new owner-only check is added. The user explicitly
chose shared story/settings and personal reads/appearance/dismissals. No personal
story fork, settings-presets UI or editable-prompt UI is introduced.

See [PART-4.md](docs/PART-4.md) for API evidence, exact scope and protocol limits.
Historical checkpoints follow and retain their original counts.

## Part 3: sidebar settings and App Store (0.9.0)

**143 code tests / 890 assertions; 148 browser checks pass.** Type checking,
built-source comparison and manifest/package checks are included in packaging.

New code tests verify all six core apps start added; old on/off field switches
migrate app membership without losing state/edits; Remove/Add preserves saved
data and choices; invalid membership is rejected; removed apps suppress macros
and instructions; all removed means no Helper model request; separate user/chat
settings stay authorized; Home dismissal is per user; old Settings dismissal
migrates safely; Scene and Contacts retain independent combined continuity.
The strict backend operator mock still enforces trusted userId, including the
new chats.get(chatId,userId) name lookup. Earlier Helper, receipt and generation
safety tests pass.

New browser cases cover visible section scopes, only App Store expanded by
default, six current built-ins, no phone Settings/App Store icon, Remove/Add,
data retention, exact empty Home text, persisted hint, correct chat name/apps
on switch, no-chat state, appearance availability, original-chat late saves and
ignored detached old controls. Narrow tests use a visible 250px mock drawer
inside a 390px viewport, check horizontal overflow and sticky top recovery
actions, and capture sidebar-narrow.png. The old harness's hide-drawer-on-mobile
shortcut was removed so this check cannot silently pass on an invisible drawer.
Existing story editing/drafting, source/streaming, opaque-screen, launcher 1x/2x,
hostile CSS and failed-placement Reset regressions pass after the move.

Shared switches are mocked implementations of the documented mountSwitch
contract. The actual host's React tree, theme and mount ownership were not run.
CSS and top actions are outside the phone's Shadow DOM and custom-style clip;
Reset still restores it without refresh, even when phone creation fails.

**Still unverified:** real multi-user sessions and any shared-chat participant
preference expectation (the existing settings remain chat-scoped, not a new
participant layer); real mobile drawer attachment, keyboard, scrolling and UI
scale; real shared React controls, theme/host overlay order, permission changes,
concurrent workers/tabs, Helper connections/providers and final outgoing prompt
stripping. A mock drawer is not a real Lumiverse install. The hosted shared-
components docs timed out; the local developer-docs copy and installed types
0.6.77 were checked. No general shared button API was documented there.

See [PART-3.md](docs/PART-3.md) for scope, migration, API evidence and the reported
(but unimplemented) tab.activate idea. Historical checkpoints follow.

## Launcher fit / transparency (0.8.1)

135 code tests (854 assertions) and 135 browser checks pass. The new PNG is
embedded unchanged as a data URI, with its real 88 x 128 dimensions and alpha.
Only src/styles.css and the launcher asset change production behavior; no handler,
host call, permission or navigation changes. The existing documented chromeless
widget already removes host chrome. The old visible box was our launcher CSS.

Default A keeps the 50 x 50 target, contained art about 34 x 50 and zero padding.
B is demonstrated as 38 x 55 art inside a 50 x 55 invisible target, retaining the
existing minimum width. Tests at 1x/2x check full-height image sizing, adequate
source pixels, object-fit containment, smooth rendering, transparency and no box
shadow in normal/hover states. Only the image receives drop-shadow. Tests check
an inside keyboard focus ring, click/Enter activation, badge stacking and complete
badge bounds, custom sizing/shadow variables, minimum target and no external
image requests. Screenshots compare dark/light test backgrounds and both fits.
Existing opaque-screen and hostile-CSS/sidebar Reset regressions still pass.

A browser check initially exposed intrinsic image dimensions expanding an auto
Grid row for the non-square PNG. Explicit bounded Grid tracks fix it; the image
box now stays within the tap target. The comparison preview is test-only and its
dashed guides never appear in the extension. No demo messages or badges are added.

**Not verified in a real install:** Lumiverse light-theme compositing, actual
mobile density/WebView scaling, host pointer dragging/snapping, native desktop
pop-out clipping and saved custom CSS from other users. The browser harness has
no real Lumiverse drag implementation. The protected placement is unchanged and
can clip large custom shadows at its edges; no host-private CSS is used to bypass
it. Light-background screenshots are not real Lumiverse light-theme verification.

## Part 2: Helper failures and Refresh tracker (0.8.0)

**135 code tests / 854 assertions; 119 browser checks pass.** Type checking,
reproducible built-file checks and manifest/package checks also pass.

- Strict operator mock runs the actual backend for two trusted users with separate
  saved connections, generation userId, chat-authorized journals and per-user/chat
  read receipts. Unauthorized refresh cannot list connections or call a model.
- Each of the seven fixed categories is asserted in the return value, server log
  and persisted notice, with no exception/story/model/profile data in the log.
- Main refresh rebuilds from saved messages with generation permission denied and
  zero provider calls. Helper refresh sends one request and returns its real result.
- Complete Markdown fences and valid neighboring shorthand/legacy JSON fields are
  accepted; incomplete structures, forbidden text output and invalid values stay
  rejected. Empty explicit updates remain valid no-ops.
- A provider ignoring cancellation is bounded by the deadline; its late result
  never lands. Stale revision/source history, source changes and chat switches
  preserve the prior protections. A stop/completion queue race has a regression.
- Browser tests check the single Refresh button in both modes, Refreshed/category
  results, cost note, disabled streaming, 1-10 messages, one completed-reply request,
  missing-connection fallback, opaque screens and hostile-CSS sidebar Reset.
  Existing launcher 1x/2x density, drafts, badges, editing and mobile regressions pass.

The reported live Helper failure was not observed directly. Earlier connection
and generation calls already carried userId; this is an audit/hardening and
failure-reporting fix, not proof that the live failure was an identity error.
See [PART-2.md](docs/PART-2.md) for the call audit, category meanings and API limits.

**Still unverified:** a real second user and saved connection; native operator
permissions and trusted event IDs; final provider routing, error shapes, costs and
cancellation; frontend/backend streaming order and startup mid-stream; actual
server prompt stripping, composer behavior, host mobile placement and concurrent
processes/tabs. No paid request was made. A local host build/source review and
strict mocks do not establish live-host behavior. No undocumented isGenerating
property or guessed user/chat fallback was added.

Historical checkpoints below retain their original scope; Part 2 is now complete.

## Launcher-only update (0.7.1)

The provided PNG is embedded byte-for-byte as a static data URI in src/launcher-icon.ts. The actual file is 256 x 256 RGBA, not 128 x 128. It is assigned through an ordinary img.src property; there is no HTML injection or external image request. Image alt is empty/aria-hidden because the native button is labelled Open phone. Normal image-rendering:auto and object-fit:contain are used, with no pixelated scaling.

Eighteen new browser checks run at deviceScaleFactor 1 and 2: decode/transparency, native resolution, about 40px artwork within the original 50px target at the original position, smooth scaling, decorative accessibility, badge layering, click and Enter activation, live custom-CSS sizing/shape/background, and no external image loading. The 1x/2x dark-theme screenshots, custom 2x view and overlaid-badge view were visually inspected. The badge used for the overlay test is a temporary test-only DOM fixture; no production unread badge behavior was added. Existing Home icons, read receipts and sidebar Reset are unchanged. No new variables or permissions.

Still not verified: the real host's mobile launcher size/placement, actual device/WebView resampling and OS density, real-user custom CSS, or how the art looks in the user's live Lumiverse install. Headless desktop Edge density emulation is not physical mobile-device verification. Part 2 was not included in that launcher checkpoint.

## Part 1: shorthand and compliance (0.7.0)

Main AI and Helper AI are asked for the same compact shorthand. It maps into the existing validated journal schema, preserving saved JSON blocks and earlier Helper journals. No new Spindle call, permission, identity source, UI setting or control is introduced. The strict operator-scoped backend mock and existing user/chat isolation tests still pass. Actual native server context remains subject to the earlier compatibility limit.

New tests cover every shorthand record; old JSON/data equivalence and long legacy values; independent valid-line acceptance; per-identity duplicate rejection; placeholders and empty attire; 12/19/14/6-word boundaries; malformed separators, quotes and inference; one-pass entity decoding; incomplete/multiple/oversized blocks; hiding; confirmed-presence admission; current-place deduplication; evidence and user edits; opt-in inference; same-source partial edits and alternate swipes; literal macro safety; Helper shorthand parsing and forbidden narration/texts. The default Helper fixture now returns shorthand, exercising request, validation, journal persistence and rebuild without a provider. Older JSON response fixtures remain as compatibility tests.

Length limits apply to NEW shorthand values. Legacy JSON keeps its character-based limits so old long facts remain readable. New compliance admission rules still apply on replay. Invalid shorthand records are atomic; valid records for other names still update. Legacy arrays remain atomic. Syntax diagnostics retain safe field names/line numbers/fixed reasons; no new phone notices are added.

Contacts: new AI records require confirmed Present membership. With Present off and no matching previously confirmed presence, they are not admitted. Mere prose mentions/offscreen names do not qualify. Existing absent contacts retain known values. This is a deterministic canonical-list check, not semantic proof of physical presence. The existing player card/manual contacts remain supported. Known old invalid placeholder updates are ignored rather than overwriting facts. A new Locations entry matching the current Scene location is skipped; existing named place records may update.

Key-item function, meaningful places, actual story establishment and changed-only model compliance remain prompt/model obligations; a line parser cannot prove those semantics. No balances or story figures are computed or adjusted. The user-docs review found no new API or macro-registration change; conflicts and build-version limits are recorded in [USER-DOCS-REVIEW.md](docs/USER-DOCS-REVIEW.md).

The same-data [TOKEN-REPORT.md](docs/TOKEN-REPORT.md) measures complete before/after strings, including whitespace: empty-chat phone_format 2,147 to 1,680 characters; populated 2,788 to 2,364; sample block 815 to 552. Tokens are only rough character-count/4 estimates, not model-tokenizer counts. Full outputs/sample blocks are bundled separately, never inserted into a chat.

**Historical Part 1 checkpoint:** Part 2 was not included. Existing Helper failure notices/categories, Update now button, scheduling, connection picker, user ID flow and read receipts are unchanged. Only its requested output format/parser changed for Part 1. The generic notice described that checkpoint; 0.8.0 now names failure categories.

## Stylesheet update

The supplied stylesheet is copied byte-for-byte into src/styles.css. STYLING.md documents its 62 variables and 107 stable classes. The browser suite also exposed fractional-height rounding that clipped the closed-phone text notice; its measured height now rounds up. No navigation, tracker rules or class names changed.

## Native preset-path fix (0.6.4)

The real-server report confirmed 0.6.3 and granted macro_interceptor permission, yet phone_format still logged no userId. Inspection of the official host at commit 45f8db563e1c314ed2aab227613b28eb5ea1084e found the missed dispatch path: prompt-assembly.service.ts evaluates native preset content with sourceOwner:"host"; MacroEvaluator.ts deliberately skips the macro interceptor for that owner. The registered pull macro is still called. Its RPC contains no top-level userId, but serializes the host-built environment, including env.extra.userId and env.chat.id. buildEnv populates that userId from its authenticated user context or the owning chat. This explains why granting the permission did not fix native preset entries.

The pull handler now accepts those exact host-supplied paths, or valid top-level IDs where a host supplies them. If top-level and environment IDs disagree, it returns empty before any read. Model/preset text, args, variable values, tag attributes, saved helper owner and foreground/active-chat state are never identity sources. Every actual operator-scoped API call still receives the resolved user, and the chat is authorized before reading. No global cache or write is introduced.

**Contract limit, stated plainly:** commit and optional top-level chatId are in the published minimal pull DTO. env.extra.userId and env.chat.id in pull RPCs are implementation fields verified in official host source, not promised by that minimal DTO or the prose macro page. This is a guarded compatibility adapter, not a new Spindle API. Hosts omitting both supported identity representations still get empty output and the same safe warning; generation continues. No exact payload from the user's running host was captured, and 0.6.4 has not yet been tested on it.

**Regression:** the new actual-backend test directly invokes the registered pull handler with the host-shaped preset payload, completely bypassing the macro interceptor. Before the fix it failed: expected tracker-writing instructions, received an empty string. After the fix it passes in both dry and normal commit modes under the strict operator mock. Additional checks cover an empty new chat, simultaneous users in different chats, unauthorized access, conflicting IDs and spoofed identity only in args/variables. No preview writes or provider calls occur. Previous template-hook tests remain, but are no longer used as evidence that native preset dispatch was tested.

There are no new permissions, screens, settings, stylesheet or tracker-format changes in 0.6.4. Keep {{phone_format}} as the preset entry. Existing safe empty reasons and optional prompt processing are unchanged.

Pinned primary-source evidence: [native preset assembly](https://github.com/prolix-oc/Lumiverse/blob/45f8db563e1c314ed2aab227613b28eb5ea1084e/src/services/prompt-assembly.service.ts), [interceptor bypass](https://github.com/prolix-oc/Lumiverse/blob/45f8db563e1c314ed2aab227613b28eb5ea1084e/src/macros/MacroEvaluator.ts), [pull RPC serialization](https://github.com/prolix-oc/Lumiverse/blob/45f8db563e1c314ed2aab227613b28eb5ea1084e/src/spindle/worker-host.ts), [environment construction](https://github.com/prolix-oc/Lumiverse/blob/45f8db563e1c314ed2aab227613b28eb5ea1084e/src/macros/MacroEnv.ts). Published contract: [macro docs](https://docs.lumiverse.chat/backend-api/macros/) and official lumiverse-spindle-types 0.6.77.

## Blank-format attempt (0.6.3, incomplete native-preset coverage)

**Cause:** 0.6.2 required top-level userId AND chatId on its pull macro context before it even called formatMacro. Missing either returned empty. The documented minimal pull DTO guarantees only commit and optional chatId, not top-level userId. Current official host source also constructs the pull payload without a top-level userId. That makes the no-userId guard a concrete explanation consistent with the reported multi-user blank; the exact payload of the user's installed version has not been captured. Missing chat is separately reproduced. Main AI, no stored facts and only SOME disabled items do not explain an empty format.

**Fix:** registerMacroInterceptor runs before macro parsing, with its documented userId and env snapshot. It replaces only the six owned phone macro tokens and leaves other macro names and caller dynamic overrides for native evaluation. env.chat.id is used only when it is a non-empty host-supplied value; the official MacroEnv builder confirms that layout, though the minimal type describes chat as a general record. No user ID is read from story/tag attributes, args, preset text, extra fields, saved helperOwner or global current-user state. The same path works with commit:false and commit:true and never saves during resolution. Calls still authorize the exact chat. A volatile result avoids cached values across changed settings; the only shared snapshot is local to one template invocation.

The new macro_interceptor permission is used only to resolve phone tokens using that per-evaluation context. Grant it on update. No UI, format, model calls or other settings were added. The original {{phone_format}} preset entry stays the same.

**Empty chat:** a valid new chat with no saved document and no messages still supplies default enabled writing instructions in Main AI. A saved settings-only document applies its switches with no need for tracked values. Continuity macros are empty until facts/texts exist. Tests also cover weather as the only enabled item. formatMacro's writing branch depends on settings, not on an accepted block or populated field; that behavior was already present and is now reachable via documented context.

**If context is truly absent:** there is no documented way to recover the exact evaluation's user/chat from a context-free pull invocation. The macro interceptor can use env.chat.id when the host supplies it. If it too lacks userId or chat, the result is empty and generation continues. chats.getActive(userId) is documented, but represents a persisted foreground selection; it can differ from a concurrent/background generation. It is deliberately not used as a substitute. A context handler also documents request chat/user on supported hosts, but no global handoff/cache or extra context_handler permission was added.

**One-line console warnings:** `Lumi Phone Tracker: phone_format empty: REASON.` Fixed reasons are `no userId`, `no chat`, `extension setting`, `all items off`, or `Helper AI mode`. Extension setting covers missing read/macro permission or an unavailable/unauthorized tracker read; it is not a new switch. A fully disabled extension cannot run and therefore cannot log. Helper AI alone does NOT blank phone_format: the existing no-state-block rule and enabled text instructions/continuity remain. Helper AI mode is logged only when its complete format result is actually empty (all applicable items also off). No story text, values, names, chat IDs or exception details appear in these warnings.

**Tests:** the old backend failed the new registration regression. The updated strict operator mock invokes the documented macro hook without any top-level pull chatId, checks explicit user IDs on all supported user-scoped calls, and supplies the exact evaluation chat in env. Both normal and dry modes produce writing instructions in an empty chat; no storage writes or provider calls occur. Concurrent users resolve only their own chats; unauthorized cross-user reads return empty. Tests cover absent user, absent chat, failed reads, partial switches, all-off, Helper behavior, permission denial, dynamic override precedence and all five fixed warning reasons. No chats.getActive call is made by macro resolution.

Sources: [macro contexts and dry resolves](https://docs.lumiverse.chat/backend-api/macros/), [documented macro interceptor](https://docs.lumiverse.chat/backend-api/macro-interceptor/), [generation context handlers](https://docs.lumiverse.chat/backend-api/context-handlers/), [active-chat semantics](https://docs.lumiverse.chat/backend-api/chats/), official lumiverse-spindle-types 0.6.77, and corroborating official [MacroEnv builder](https://github.com/prolix-oc/Lumiverse/blob/main/src/macros/MacroEnv.ts) / [pull payload construction](https://github.com/prolix-oc/Lumiverse/blob/main/src/spindle/worker-host.ts). Host source was consulted to confirm the cause/layout, not to introduce a new API.

## User-context fix and call audit (0.6.2, retained history)

The strict operator mock first failed with exactly **userId is required for operator-scoped extensions**, at backend.ts's player-name `macros.resolve` call reached through the prompt interceptor. After the fix, both Dry Run and normal interceptor invocations pass. The interceptor previously requested `required: true`, so the uncaught failure aborted generation. It is now optional, catches read/authorization failures and returns the original prompt unchanged. Missing chat/user does the same. Macro failures return empty. Warnings contain fixed explanations, not story text, field values or raw exceptions; even a logging failure is contained.

| Handler / call | Audit and fix |
| --- | --- |
| Pull macro -> PhoneStore -> `macros.resolve("{{user}}", options)` | Previously missing userId. The read path now takes explicit user context and passes `options.userId` with `commit:false`. Preview also authorizes the chat before reading it. |
| Prompt interceptor -> same read path | Uses `InterceptorContextDTO.userId` and `.chatId` from the host. Neither current frontend chat nor saved helper owner substitutes for identity. |
| Backend lifecycle events -> sync -> same read path | The typed optional second callback argument supplies userId; it now survives player resolution. Events without user context cannot start an extraction or sync. Generation started/stopped still maintain streaming state without storage calls. |
| Frontend tag handlers | Payload documents chatId/isUser/isStreaming but no userId. Handlers call only `ctx.sendToBackend`; the backend receives the authenticated second callback argument. No identity is copied from tag attributes or the payload. |
| Backend message-content processor | Has `ctx.userId`, but only performs a pure tag-hiding transform. Makes no storage, chat, macro or generation call. |
| `spindle.chats.get` / `getActive` | Already receive userId. Preview authorization now uses it too. |
| `spindle.chat.getMessages` | Takes chatId and optional message-read options, with no userId option in the published contract. No invented argument added; authorized chat identifies the read. |
| `spindle.variables.chat.get` / `set` | No userId parameter. Documentation says these derive the owner from the chat record. No local/global variable APIs are used. |
| Appearance and Reset: `userStorage.getJson` / `setJson` | Already pass options.userId from the authenticated frontend callback; no missing-ID defect found. Missing callback identity now drops the request without broadcasting. Reset's local same-session recovery is unchanged. |
| Read receipts: same userStorage calls | Storage was already scoped. Their preceding chat sync was affected by the player-resolution omission and is fixed. |
| Legacy `userStorage.exists` / `read` | Already pass the user ID positionally. No `spindle.storage` calls are used. |
| Helper `connections.list` / `generate.raw` | Already pass userId, including the raw request object. The later preview and shared player-resolution path lost it; both are fixed. Macro preview now checks only the invoking user's connection, never another saved helper owner's profile. |
| Registration, permissions, logging, capability declaration | Extension-local APIs; no userId parameter. Targeted `sendToFrontend` calls use the authenticated user; unscoped frontend requests are ignored. |

**Historical 0.6.2 limit, attempted in 0.6.3 and corrected for presets in 0.6.4:** the official minimal pull context does not guarantee userId. Returning empty was safe but left phone_format blank. Version 0.6.3 now uses the documented macro interceptor's userId and env.chat snapshot before native macro parsing. It requires macro_interceptor permission. The legacy pull function is only a fallback, still returning empty rather than inventing identity.

Regression coverage includes all six macro handlers; missing/null/blank context; unauthorized users; failed reads and failed logging; zero preview writes; exact original prompt pass-through; authenticated lifecycle sync; read receipts; appearance save/Reset; missing frontend identity despite a forged payload userId; manual and completion-triggered Helper requests. The mock requires explicit IDs for user-scoped API methods, but correctly does not invent IDs for chat-derived APIs. No model provider was called.

Sources: [macros](https://docs.lumiverse.chat/backend-api/macros/), [interceptors](https://docs.lumiverse.chat/backend-api/interceptors/), [variables](https://docs.lumiverse.chat/backend-api/variables/), [chat mutation](https://docs.lumiverse.chat/backend-api/chat-mutation/), [frontend communication](https://docs.lumiverse.chat/backend-api/frontend-communication/), [message tags](https://docs.lumiverse.chat/frontend-api/message-tags/), [macro interceptor](https://docs.lumiverse.chat/backend-api/macro-interceptor/), and the official lumiverse-spindle-types 0.6.77 API declarations (recommended by the TypeScript setup docs). The prose interceptor/events pages omit some identity details exposed by those declarations. No API signature was widened to invent an argument.

## Passed in code

- 127 behavioral tests, 750 assertions, zero failures, across seven test files.
- Typecheck; backend/frontend builds; manifest, entry/export and bundle/source checks; packaged source/built-file matching.
- Earlier parsing, independent valid-line acceptance, safe warning logs, partial-tag hiding, raw saved-tag retention, chronological replay, user edits, caps, notes, migration, macros, auth checks, chat isolation, swipes/regeneration/deletion and recent-tag/media transformations.
- Messages grouping, incoming-only unread receipts, recipient-aware outgoing records, read persistence, escaped draft tags, cancellation, exact-chat composer checks and no extension Send call.
- Helper defaults to Main AI; no model call in Main AI, with missing permission, for another user or with every extractable field disabled.
- Completion-only automation: no calls during tracked streaming; success requires a matching saved assistant row; duplicate events and a fresh scheduler after restart do not repeat an attempted generation. Stops/errors and raw-helper completions without saved messages do not trigger calls.
- Actual input contains only the last configured N cleaned rows plus compact enabled continuity and limits; all tracker/text tags are removed regardless of main-prompt retention. No full-chat or Messages dump is supplied. Only a connection ID is retained from profile data.
- Missing connection falls back to Main AI with Connection not found and no model call. Invalid JSON, markdown fences, forbidden keys/texts/Misc, invalid structures and provider errors keep old values and show Tracker update failed; no retry loop. Warning logs omit story/field values, profile/model names and provider error text.
- Pinned chat and revision: late results remain in their requesting chat, cannot overwrite later edits/history, and are discarded when Main AI is selected. Cancellation signals are sent. This cannot prove an already-started provider request was free.
- Separate helper result journal survives restart and rebuilds through the shared Scene/Weather/Contacts/Locations/Notes rules. Story edits/deletion/alternate swipes invalidate the affected result; edits only to stripped phone tags do not discard unrelated extracted story facts. Helper never writes story rows or texts. Player private fields are removed; null preserves old values.
- User-edited values need a newer exact evidence quote, not a quote from an older row. Literal older facts are prevented from replacing newer confirmed fields. These are conservative text checks, not semantic proof of canon.
- The actual backend is loaded with a strict operator-scoped mocked host. It checks user-scoped connections, the raw generation adapter, chat-authorized read receipts, zero default Main calls, explicit Helper Refresh tracker, and generation-hook registration. Unknown return data from the published raw API is checked for a content string.

## Passed in a browser with a mock host

119 checks exercise actual frontend, store, read service and Helper AI controller. Host placement, events, connections, provider response and composer are substitutes.

- Browser fixtures now establish Bea in an earlier shorthand scene before testing her absent card; an offscreen-only Ivo contact is not admitted. Older JSON rows remain in the same history, and no fixture data enters production bundles.
- All seven icons/navigation, explanation dismissal, Scene/Weather edits, Contacts/player restrictions, Locations, Notes, grouped switches, safe text rendering and CSS customization.
- Retained zero-height placement regression (old code observed at exactly 0 height), delayed mounting, late appearance responses, same-session Reset, failed storage/placement recovery and the single protected sidebar Reset/confirmation.
- Opaque backgrounds across Home and every app, frame/content/cards/sections under translucent theme fills, plus solid dark fallback without a theme fill.
- Real-data Messages workflow: multi-sender conversations, badges clearing only the opened conversation, optional known time, restart read persistence, new/closed-phone notices, draft/caret preservation, append-without-send, cancellation, explicit simulated user Send before filing, manual recipient tags, default AI-player-text rejection, unsupported/wrong-chat composer safety and stale-form refusal after switching.
- Helper AI source/connection choice, exact cost note, editable 1-10 message count, no request merely from choosing a mode/profile, explicit Refresh tracker, disabled updates during streaming, one request on completed saved reply, invalid-JSON notice/retained data/no retry, late source-chat saving, missing-profile fallback and visible Main AI selection without another call.
- Desktop, mobile-sized and short/keyboard-sized viewports; no browser errors. Home, Scene, Messages, recovery and Helper Settings screenshots were visually inspected. Test-only fixtures/screenshots are not in production bundles.

## Not verified without a real Lumiverse install and connection

- Real model compliance with shorthand, changed-only updates, evidence suffixes, short item names, word limits, scene presence and no ordinary-prop logging. No real second-user session or connection was used. Native streaming, saved-history rebuild, server macro context and final provider-prompt stripping still need live checks. Character/4 estimates are not actual provider billing/token measurements.

- Native preset Dry Run and normal generation after installing 0.6.4 on the reported server; whether its Lumiverse build serializes the pull environment as the inspected source does. The user confirmed 0.6.3 and its permission, not successful 0.6.4 behavior. Server/version/runtime-specific dispatch, live simultaneous users and final provider prompt contents still need verification.

- Repeating the reported failing Dry Run and normal generation on the user's install after updating. Grant/revoke/update handling for macro_interceptor; whether that host supplies userId and env.chat.id on the macro interceptor during the real preset Dry Run and all generation paths; no live payload was captured. Correct native placement of the resolved text, cache invalidation, nested/scoped macro composition and concurrent users need real-server verification. Host timeout/process isolation, optional-interceptor fallback and final provider prompt payload need real-host verification. The local strict mock proves the reported missing-ID call is fixed, not that native installation was tested.

- GitHub install/update/security scanning, native permissions and revocation/regrant, restart/disable/re-enable, real host placement/styles/transforms, desktop pop-outs and actual mobile/iOS WebViews.
- Native generation event ordering, saved-message timing, authenticated event user IDs, group/concurrent/background swipes, stopped partial replies and startup during an already-running stream. The scheduler uses documented events; it cannot observe a start event the host never delivered. Final content must match the selected saved assistant row or automatic extraction is skipped safely.
- Real saved connection listing/removal, chosen provider/model routing, cancellation/timeouts, model pricing/usage, real shorthand compliance, once-per-reply behavior through the actual host and source-chat persistence after a live chat switch.
- No provider-specific schema mode is forced. Shorthand-only prompting plus strict validation is implemented (older JSON responses remain a compatibility path); a real model may still return invalid data, which must be ignored. Model compliance with changed-only facts, exact chronology, story versus memory/lie, complete attire, no invented details/texts/player thoughts and newer-quote protection still needs live testing.
- Council settings were read in documentation only. The docs expose read-only Council configuration; they do not document an extension call to run its built-in Sidecar LLM. This extension uses its separate saved-connection picker.
- Actual composer append/focus/draft persistence, attachments, selections, user Send/edit/cancel behavior, saved user author metadata, user-tag interception/hiding and native streaming paint/cold-load behavior.
- Real macro resolution and trusted contexts, operator/multiplayer scope, long histories/pull timeouts, simultaneous processes/tabs, and interactions with other extensions. In-process queues do not prove distributed locking across multiple workers.
- Actual outgoing provider prompt stripping (default recent texts 3, trackers 0), configured retention, source markers and media preservation. Code tests verify transformations, not a final network payload. Helper input is tested separately to strip ALL phone tags.
- Human first-use clarity: a new person should identify each app within about five seconds. No human usability study was performed. Custom CSS can intentionally make the phone transparent or hide it; native recovery still needs a real-host check.

The earlier real-install v0.4.1 failure was user-reported. Its layout cause was reproduced locally and retained as a regression, but this environment has not validated 0.6.4 in that install. Publishing source to GitHub does not verify native installation or make a model request.

Earlier reports: [Step 5](docs/STEP-5-TESTING.md), [Step 4](docs/STEP-4-TESTING.md), [Step 3](docs/STEP-3-TESTING.md). Previous archives are preserved. All original build steps are delivered. Parts 1 and 2 are complete. Stop after Part 2 for review.

### 0.21 candidate and Home icon

Focused local browser checks cover Here now keyboard navigation and editing, contact Edit/Cancel and Add detail artwork, cross-app Back routing, Email body display, stated Bank balance, the embedded Home image and tight alpha bounds, and preserved Home keyboard behavior. The supplied house background was removed and the image cropped before embedding. Real Lumiverse placement, mobile keyboards, and model compliance with the revised prompt wording remain unverified.

## 0.21.1 lightweight tracking

New backend tests cover bounded fingerprints and JSON byte counting, edits/deletions/order/swipes, a settings read completing during a blocked rebuild, duplicate snapshots during an active follow-up, a mutation forcing fresh validation, queued edit barriers, revoked users, failed-batch cleanup, isolated small UI projections, safe counters and logger failure. An actual compiled no-macros backend is loaded against a host mock: native macros and template interceptors never register, including after permission changes; saved-tag processing, prompt cleanup and frontend handling still register.

Unverified without a real multi-user Lumiverse install: prompt-worker selection with other installed extensions, host main-process RAM, long-running failed-generation behavior, live disconnections and operator replacement/reload of the alternate package. The docs do not guarantee prompt-process routing; the inspected local host source supplies that implementation detail. No claim is made that these changes fix all server lag.

## 0.21.2 profiles

Tests cover both AI permissions on/off through profile persistence, per-user separation, legacy profile migration, malformed values, application to the pinned chat, and unchanged story data. The confirmation lists both states before applying. Real Lumiverse multi-user persistence remains unverified.

## 0.21.2 usability additions

Profile tests cover in-place Save changes, read-only built-ins, per-user storage and a concrete Apply summary. Undo tests cover deleted notes, merged contacts, settings, editor-only availability and rejection after story changes. Auto-start tests cover Off defaults, personal storage, exclusion from profiles, future-chat activation and an explicit chat Off winning without clearing the preference; phone_format returns empty afterward. Browser checks cover profile update/summary, specific save feedback, Undo, retained app/contact/scroll on reopening, and the new checkbox. Undo backups contain changed manual metadata only, not story journals, and are capped at 256 KiB.

Real Lumiverse mobile keyboard behavior, live multi-user auto-start races, actual creation timestamps and long-session Undo behavior remain unverified. New-chat initialization uses documented chats.get(..., userId) metadata; CHAT_CREATED is not documented in the current extension event list. Browser tests run a host simulator, not a real server.

## 0.22.0 step 1: composer counter and saved-text confirmation

Unit checks cover empty/160/161 counts, combining marks and emoji graphemes; no send on draft; exact saved-text matching; explicit groups; unknown/different player; wrong recipient; AI-authored player text; old history, edited messages and swipes; one confirmation per matching record; and reset on chat changes. Authorship is derived from the source role, never from tag attributes or a guessed frontend API. Only a last-history index and session-local draft tickets are needed in the UI; no journal is sent. Phone macro wording is unchanged.

Focused browser checks cover counter updates/reset, the unchanged 3,000-character input limit, escaped draft/bubble handling, no Send call and no filing before saving, cancellation without a saved message, actual mock-saved user text, clearing old feedback on new input, chat switching and a 390×480 mobile-sized viewport. Desktop/mobile screenshots were inspected. The short-height empty-thread placeholder still clips as previously observed; the counter, input, emoji button and Add to draft remain inside the composer.

Not verified in a real Lumiverse install: live composer/save event ordering, shared-server timing, actual mobile keyboards and device rendering. A mock saved-message confirmation is not a real host or provider test. Steps 2–4 have not been implemented or tested.

## 0.22.0 step 2: number keys and D-pad

Unit checks cover 1-9, unknown/modified/repeated/composing/prevented keys, grid geometry, clamped edges, incomplete rows, one/two/three/four-column layouts and visual reordering. The 28 focused browser checks cover optional apps, arrows/Enter, focus staying inside the phone, unchanged accessible names, input/form/reply/contenteditable exclusions, outside-page typing, closed/Off guards, app removal/renumbering, live badge/focus variables, hidden badges, two/four-column layouts, CSS order, mobile width and focus surviving a background snapshot. Styling screenshots were inspected. No new host APIs, backend hooks or permissions are used.

Real Lumiverse shortcut conflicts, other extensions, mobile hardware keyboards and live host focus behavior remain unverified. Browser checks use an isolated host simulator. Alarm/Calendar and outer-screen work remain unimplemented.
