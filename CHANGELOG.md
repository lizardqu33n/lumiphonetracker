# Changelog

## 0.22.0 - Staged, steps 1-4

- Tightened global phone UI spacing (`src/styles.css`) so container, card, form, header, and input paddings and gaps stay at or under `5px` (preserving heart and lock clearance), and scoped `.lpt-contact-field-remove` text padding away from icon-only remove buttons.
- Fixed Weather shorthand parsing when the AI combines a listed condition with a description (`condition: rain | cold October rain...`), cleanly splitting `condition` and `weather_description` instead of dropping the line, and ensured `parseShorthand()` normalizes braille spaces (`\u2800`) directly on input.
- Compact button & composer pass: made all non-icon text buttons small (`12px`, `0.28em 0.65em` padding, overriding coarse-pointer `44px` inflation); compacted inline/card icon action & lock buttons (including Contact Edit remove `-` buttons) to `24px` with `2px` padding (`--lpt-action-btn-size`, `--lpt-action-btn-pad`) and bottom nav buttons to `36px` (`4px` padding); compacted Stats steppers/arrows to `26px`, removed the redundant field-control label on Stats rows, and kept Sheet fields controls on one line; shrunk the Messages reply box to a compact 1–2 line input (`30px`–`52px`) pinned flush to the bottom with a `28px` emoji button and compact `Add to draft` button.
- Added five tightly cropped pixel action icons in `src/action-images.ts` (`merge` `96×79`, `undo` `96×92`, `done` `94×96`, `powerOn` `91×96`, `powerOff` `92×96`), expanding `dev/ICON-CROPS.json` and `tests/icon-crops.test.ts` to 77 static icons: wired `merge` to Contact detail Merge, `undo` to the Undo bar, `done` + existing `FIELD_ICONS.restore` to Calendar event completion/reopening, and `powerOn`/`powerOff` to the sidebar Tracking toggle, Phone Home off-state enable button, and `Send to AI` context toggles.
- Second-pass UI polish: Calendar header now shows `Story date` only, tightens spacing above cards and between `Done`/edit/delete actions, shortens `Mark done` to `Done`, and moves `Locks and restore` to the bottom of the Calendar scroll area; Notes tucks the `+` button equidistantly between cards and the next section; Contact detail Message speech-bubble button drops its solid background; Contact Edit shrinks field-remove `-` icons, tightens label-to-input gaps, and places `+` (Add field) and `-` (Delete contact) together on one compact row.
- Calendar, Home tile blending & Lumiverse image picker: relaxed `applyCalendar()` so natural AI `event:` titles no longer get silently dropped when the exact title isn't a verbatim substring of the prose; swapped Calendar's `Add event` text button to the shared `+` icon button; blended Home screen `--lpt-tint-*` tile backgrounds with `--lpt-theme-fill` (`--lpt-tint-blend: 24%`) to match custom Lumiverse themes; and added a **Link Lumiverse image** picker on Contact Edit listing character avatars, character gallery images (`fullname-galleryimagename`), current persona, and other personas.
- Lumiverse theme & layout polish: mapped phone and sidebar palettes to Lumiverse's active theme variables (`--lumiverse-primary`, `--lumiverse-primary-contrast`, `--lumiverse-secondary`, `--lumiverse-bg`, `--lumiverse-bg-elevated`, `--lumiverse-card-bg`) ahead of legacy fallbacks so the phone follows custom Lumiverse themes; moved `Tracking: On/Off` out of the phone Home top bar into the sidebar; removed the date from the phone top status strip (time only); added a dismiss (`×`) button on the Undo banner; gave Scene `TIME` and `DATE` full card width with single-line `TIME`; tightened Notes section/card/`+` spacing; and added a `⤢` expand modal editor on sidebar wording textareas.
- Stats UI & button polish: fixed the heart marker overlapping `Sheet fields` on `.lpt-stats-fields-section > .lpt-summary`; replaced `+ Track character` with a `+` icon button next to `Characters`; standardized text-bearing buttons to a proportional height-to-font-height ratio (`--lpt-text-btn-line-height: 1.2`, `--lpt-text-btn-pad-y: 0.45em`, `--lpt-text-btn-pad-x: 0.85em`); rewrote the Add/Edit Stat form in plain language (`Stat name`, `Type`, `Lowest number`, `Highest number`, `Starting number`), added a `?` help toggle explaining how stats work, and toggled `required` off when `Text (only you edit)` is selected.
- UI polish: scaled down `+`, edit, and `-` action icons across phone and sidebar (`--lpt-action-icon-pad: 12px`, `--lpt-side-action-icon-pad: 12px` — 20px glyphs inside 44px tap targets); fixed Cancel on delete confirmation (`deleteAction`) restoring the `-` button (`row.replaceWith(b)`); aligned Scene `TIME`/`DATE` locks to top-right to match `LOCATION`/`HERE NOW`/`SEASON`; matched Scene `TIME` value size to `LOCATION` (`.lpt-scene-time`, `--lpt-scene-time-size`); removed the duplicate `Contacts` title on the Contacts list screen; enlarged Weather hero content (`96px` icon, `1.25rem` condition, `2.75rem` temperature, `1rem` description/alert) while keeping the corner badge and `Locks and restore` unchanged and tightening condition-to-temperature spacing.
- Tightened `HOME_IMAGE` (`src/home-icon.ts`) from `89×80` to `61×62` by cropping invisible `alpha <= 5` outer specks so the Home house fills its button identically to Back and Exit; reduced phone icon button glyph sizes via `--lpt-icon-btn-pad: 6px` (32px glyphs inside 44px tap targets) and lock/restore glyphs via `--lpt-lock-icon-pad: 12px` (20px glyphs inside 44px tap targets); shortened the Contact detail `Merge contacts` button label to `Merge` (keeping `aria-label` and `title` as `Merge contacts`); updated `README.md` for `0.22.0`.
- Added dedicated tight-crop pixel icons for Calendar (`96×90`) and Stats (`96×80`) in `src/app-icons.ts` (replacing the Notes placeholder), expanded `tests/icon-crops.test.ts` and `dev/ICON-CROPS.json` to 72 static icons, and added distinct `--lpt-tint-calendar` (mint) and `--lpt-tint-stats` (rose) Home tile variables while keeping `--lpt-calendar-icon-fill` compatible.
- Added optional **Stats** app (off by default, exempted in `validatePreset()`): tracks custom numeric and user-only text sheets for up to 4 existing contacts per chat (`STATS_MAX_FIELDS = 40`, `STATS_MAX_SENT_FIELDS = 16`, `STATS_MAX_LABEL_LENGTH = 24`, `STATS_MAX_DELTA = 2`, `STATS_MAX_CHANGES_PER_CHAR = 5`, `STATS_MAX_NOTICES_PER_REPLY = 3`), with D&D-style starter preset, time-anchored schema/config edits (add, rename with alias preservation, reorder, min/max/start, remove, per-field `Send to AI`), baseline-preserving manual edits with explicit locks and `Restore my version`, Notes-style character cards with 44px `-`/`+` steppers and live per-reply token estimate, and `[Stats]` prompt/wording/continuity, sidebar App Store / What to track, legacy preset/chat compatibility, and `backend-no-macros.js` integration.
- Weather screen layout: moved the `edited by you` `.lpt-marker` badge out of `.lpt-weather-condition` into the top-left corner of `.lpt-weather-card` (`.lpt-weather-corner-badge`, `--lpt-weather-corner-badge-top`, `--lpt-weather-corner-badge-left`), and moved the `Locks and restore` disclosure (`.lpt-weather-controls`) out of the card to the bottom of the Weather scroll area above the bottom nav bar (`--lpt-weather-controls-gap`).
- Normalized interactive icon-only buttons across the phone and sidebar to a shared 44px minimum tap target (`--lpt-icon-btn-size` / `--lpt-icon-btn-pad` and `--lpt-side-icon-btn-size` / `--lpt-side-icon-btn-pad`) with full-bleed `object-fit: contain` and `image-rendering: pixelated`, leaving decorative illustrations unchanged.
- Added per-item `Send to AI` checkboxes on accepted contact extra fields and custom details in the contact edit form (hard cap of 8 items per contact; Main and Player flagged items emitted in-scene only; live NPC token estimate; stored in `contactSendToAI` like `fieldLocks` so toggling never creates a `userVersions` entry or blocks AI updates, and survives rebuild, swipe, delete, rename, merge, and Undo).
- Fixed `~ inferred` marker leaks when leading/trailing whitespace around `~` is omitted; added shared read-time stripping across UI, continuity macros, and Preview without mutating stored data or manual edits, and rendered a small `inferred` badge beside inferred contact values.
- Rendered list-like contact fields (`roles`, `physical`, `mood`, `worn`, `removed`, `appearance`) as wrapped `--lpt-badge-*` pills capped at 4 with a keyboard-accessible 44px `+N` inline expand toggle, and added labeled `Worn` / `Removed` attire groups on contact detail cards.
- Tightened per-turn tag guidance for `roles`, `phys`, and `mood` to `;`-separated soft limits without lowering hard validation limits.
- Added journaled `null`-clear support for contact fields, six accepted extra contact fields (`age`, `pronouns`, `species`, `appearance`, `birthday`, `hometown`) derived strictly from replay and manual edits (AI-writable on NPCs only; user-editable per contact with field locks, Restore my version, and inferred support), a compact `+` Add field dropdown on the contact edit form, and `contactMatch()`-based Notes linking displaying linked contact extras on `People to remember`.
- Integrated the checked v4 sidebar and block-based prompt wording editor. Kept explicit setup connection selection and free input review.
- Corrected Notes wording grouping so disabling Contacts cannot hide Notes instructions. Fixed outdated wording assertions and the contact test's row selection.
- Kept admitted address/alias text tags during retention, cleared pending setup/personal requests on chat switches, excluded Calendar story data from default wording templates, and allowed distinct calls/transactions in one block.
- Rebuilt all three runtime bundles from current source and included the new regression tests/browser checks in packaging.

- Replaced heart glyphs with the supplied pink selected and purple unselected transparent 24px images, embedded unchanged. Expanded Notes sections now display the selected marker; empty states use unselected.

- Linked current time/date/season reads through one Scene-value reader, including Weather, Calendar, top strip and closed display. Historical message/call/bank/event timestamps remain separate.
- Made confirmed contact-book details the common lookup for contact views and continuity, with legacy embedded details as a fallback. Exact phone/email/name/explicit-alias matches link logs; ambiguous addresses/aliases never choose a person.
- Combined in-scene contact status and confirmed details into one continuity record. People notes omit only exact facts already supplied by the linked contact, retaining distinct context and all saved note data. Main contact metadata stays compact.

- Added a live 160-character composer guide without changing the existing hard limit or sending behavior.
- Added Message sent only for a matching newly saved user-authored outgoing text. Drafting, AI-written player text, old history and chat switches do not falsely confirm.
- Kept counter/sent feedback in one compact styleable row.
- Added scoped 1-9 shortcuts and arrow/Enter Home navigation with CSS-styleable badges/focus and geometry-aware custom layouts. Typing/editing, closed-phone, Off-state and modified-key guards preserve normal controls.
- Added optional Calendar: established events, story-time alarms, a due badge, compact pending continuity and manual edit/complete/delete controls. Starts off, keeps completed entries, caps at 30 and respects user edits, locks and Undo. Uses existing Notes artwork temporarily.
- Calendar reads the established Scene clock without polling, device notifications, new host APIs or extra model requests.
- Added a compact closed-phone display using existing artwork, established Scene time and personal new-text/missed-call counts. Keeps Open phone, keyboard/touch opening, protected Reset and documented floating-widget sizing/positioning.
- Empty/off/no-chat values stay hidden. A repeated missed call counts once. Read receipts update the display without new history reads or paid requests. Closed arrivals use the compact counts rather than a full-width notice strip.
- Replaced conversation construction/sorting during badge updates with one shared counting pass; reused one Scene clock reader for Calendar, top strip and closed display. Added no polling, listeners or timers for the display.
- Added browser heap/DOM and backend failure-queue measurements. Local checks found no accumulating DOM or pending queues; real-server memory remains unverified.


## 0.21.2 - Settings profiles and everyday usability

- Added Save changes for existing profiles, an Apply change summary, specific save feedback and clearer not-established text.
- Added one-level editor-scoped Undo for manual edits, deletes, merges and settings, protected by chat revision and current-history validation.
- Kept app/page and scroll positions when reopening during the browser session, with bounded local memory.
- Added personal Always start tracker in new chats, Off by default. Explicit per-chat Off continues to stop tracker macro output without clearing the new-chat preference.
- Kept this work at 0.21.2; documented the rule to reuse an unpublished version until release.

- Settings profiles now remember AI writing for the player and AI changes to user-edited fields, including explicit off values. Apply confirmation lists both permissions.
- Older profiles preserve current permission values because those profiles never stored them. Default and Minimal keep both off. Inference, connection, appearance and story data remain outside profiles.


## 0.21.1 - Lightweight tracking

- Added an operator-selected no-prompt-macros package that skips both native macro and template-interceptor registration at startup.
- Replaced whole-history JSON proof/encoding and document-size serialization with chunked SHA-256 fingerprints and bounded JSON byte counting. Read-only cache reuse avoids journal copies.
- Combined duplicate refreshes through one active follow-up, retained trusted mutation barriers and per-user authorization, and projected UI snapshots before cloning.
- Allowed authorized read-only settings checks to bypass the rebuild queue; saves still enforce revisions.
- Added content-free operation durations, history counts/bytes, replay totals, pending refreshes and snapshot sizes alongside safe error diagnostics.


## 0.21.0 - 2026-11-26

- Replaced the Home label with the supplied house artwork, embedded with a transparent, tightly cropped background; preserved tooltip, accessible label and click target.
- Scene-to-Locations Back navigation now returns to Scene; documented the new styling classes.

- Cross-app navigation across Scene, Locations, Contacts, Notes, Calls, Email, and Messages with smart Back-origin routing.
- Linked `Scene -> HERE NOW` pills to matching Contacts (accessible non-nested buttons with high-contrast pill styling) and `Scene -> LOCATION` to Locations.
- Dedicated Contact Edit view (hides detail rows while editing), filtered edit fields to enabled/populated fields, restored single pixel-art `+` on `Add detail`, and formatted multi-item attire with ` · `.
- Updated Email and Bank cards to the centered icon-on-top Calls card style and aligned Calls action rows and notice margins.
- Fixed Locations heart overlap, Scene form `Save`/`Cancel` overlap, and tightened prompt rules to keep unnamed background NPCs out of Contacts and avoid duplicating Contacts in `People to remember`.
- Consolidated stacked override blocks in `src/styles.css` into one clean Flipphone UI layer.

## 0.20.2 - Compact Calls and Back/Home navigation

- Integrate the supplied Calls card layout with the latest reviewed flipphone layout. Keep the Back/Home soft keys, tracking-status control and all trimmed icon files.
- Put Message, Contact, Edit and Delete on one compact expanded-card row, removing inherited action margins. Default expanded height is about 101px rather than 165px; all expanded actions retain at least 44px interaction targets.
- Shorten only the visible View contact label to Contact while keeping its complete tooltip and accessible name. Preserve call direction/count/time, existing action behavior and story-data rules.
- Add Calls-specific CSS variables and stable class documentation, plus focused desktop/mobile screenshot and action-row checks. No backend, model-request, data or permission changes.


## 0.20.1 - Flipphone UI and tighter icon fitting

- Use the latest supplied flipphone UI (revision 3) and trim fully transparent outer padding across all eight embedded PNG families. 69 images were cropped; the launcher was already tight.
- Preserve every nonzero-alpha pixel, including faint glow, horns, halos, sparkles and the approved sleepy-Z correction. No resizing, recoloring, CSS/control-size changes, remote loading or user-portrait changes are part of the crop.
- Record original/cropped dimensions, bounds, hashes and alpha counts; add a reproducible crop/check script and a 70-image regression. Keep full button targets and object-fit proportions. Decouple test portrait fixtures from runtime app icons, which are now intentionally nonsquare.


## 0.20.0 - Split prompt macros and clearer macro descriptions

- Add phone_state for continuity only and phone_rules for update instructions, including the generating user's selected wording. Existing phone_format remains the all-in-one option; its preset line still works.
- Add optional phone_contacts with enabled in-scene status, confirmed NPC details, marked made-up addresses and brief off-scene Main summaries. Respect the Contacts app and field switches, player restrictions, macro escaping and a bounded output size.
- Give every registered macro a plain description. The macro interceptor now recognizes all registered names, including Calls, Email and Bank, while retaining trusted user/chat checks and dynamic-macro overrides.
- Correct the supplied test fixtures and all-switches-off leak; add coverage for new pull handlers, personal wording, shared interceptor reads, disabled apps, escaped data and enabled Misc continuity.
- Document the one-macro and split setups, their overlap and the real prompt-retention defaults. Preserve the current local compact styling and all previous encoding, refresh, asset-size and conflict fixes.


## 0.19.3 - Lightweight tracking updates

- Reduce the frontend from 7,296,378 to 2,024,318 bytes (72.3%) by embedding proportion-preserving nearest-neighbor PNG derivatives: emoji/contact controls fit 64px, weather 192px. No trimming, recoloring, external loading or font/layout changes. Original source-cell audit and approved sleepy-Z correction remain recorded; the resized pixels are not source-resolution lossless copies.
- Compare accepted-history length and tail first, then canonical entries individually. Earlier message drift remains detectable and no edit protection is removed. Unchanged journals remain linear work, with smaller intermediate JSON allocations.

- Skip repeated PhoneView state/portrait serialization when chat, revision and player are unchanged. Personal read receipts still update; changes to chat/revision/player use the existing full comparison, preserving same-length portrait replacement detection on a new revision.
- Add safe operation/category logging to personal settings, portrait requests, read receipts and appearance handlers. Wrap personal/appearance/receipt storage boundaries, log optional avatar read fallbacks, and catch failed success/error notifications without exposing private exception content.
- Correct three Windows-1252 bytes in source: curly-apostrophe call negations, the x1-x20 count range dash and the dismiss multiplication sign. Normalize the affected files to UTF-8/LF and repair matching test literals. Package checks now reject invalid UTF-8 source instead of silently accepting replacement characters.
- Debounce passive completed-tag, chat-mutation and backend notifications by 75 ms. Generation lifecycle events update busy state only; they no longer request tracker snapshots. Explicit Refresh, chat opening and conflict recovery remain immediate.
- Cancel the passive timer on chat switches, explicit sync and disposal. Preserve the single in-flight request plus follow-up behavior when newer changes arrive. No tracker rules, data scopes, permissions or model calls change.


## 0.19.2 - Preserve edits during conflict recovery

- Distinguish revision mismatches from changed-story conflicts in safe diagnostic categories. Keep revision guards and require an explicit Save to latest; there is no automatic save retry.
- Preserve typed form values after conflicts. Contact and note forms send changed fields; location forms retain untouched values from the refreshed snapshot. Untouched contact phone/email/details are not replaced by stale form values.
- Invalidate saved-view readiness after detected story drift so the next open rebuilds the tracker instead of returning stale state. Applies to normal updates and setup confirmation.
- Refresh snapshots after edit conflicts and show a clear sidebar message. Keep chat-switch checks, shared story data, personal settings and setup-only model requests.
- Clean up the install/readme text and package allowlist. Remove the 29 obsolete historical documents listed in the supplied cleanup package; retain current guides and required emoji asset data.


## 0.19.1 - Safe failure diagnostics

- Replace generic chat-sync and saved-message warnings with safe operation, event, outcome and error-category labels. Distinguish tracker/history reads, writes, persona resolution, unread reads and frontend notification failures. No raw exceptions, story values, keys, headers or user/chat IDs are logged.
- A failed notification after a completed tracker operation no longer reports a failed save. Failed error delivery is caught as well, avoiding an unhandled rejection when a frontend is disconnected.
- No retries, extra history requests, tracking rules, storage changes or model calls added. These diagnostics do not establish the cause of the November 24 failures or server memory pressure.


## 0.19.0 - Saved-message tracking and wizard-only AI

- Replaced blocked frontend UUID calls with the documented ctx.uuid.v4() helper (passed through to the emoji picker) and added a built-bundle guard. Backend IDs are unchanged.
- Removed automatic Helper/Custom connection extraction and its generation subscriptions. The only production model request is explicit Run setup.
- Moved saved-connection selection into Setup wizard. No default connection is guessed; old IDs are preserved for wizard use. Removed Helper wording selection and message-count/source controls while retaining old data for compatibility.
- Added a saved-message append path, duplicate-source checkpoint and cached current-state reads for UI/macros. Ordinary replies and field corrections avoid repeated full-history fetch/replay. Startup, Refresh and source/identity changes retain authoritative rebuilding.
- Kept old Helper facts, edits, locks, read receipts, source-aware call counts, custom styling and chat/user scopes. No old story data is deleted.
- Included the local 0.18.15 interceptor cancellation/fast-path protections. Added replay-equivalence, no-history, restart/persona and wizard-only model-call regressions.


## 0.18.15 - Local prompt-interceptor timeout candidate (not published)

- Return immediately for untagged history and skip full history replay for tracker/email-only cleanup, old text tags and disabled Messages.
- Honor host cancellation/deadline metadata, add a cooperative 1.5-second pass-through budget, and bound outstanding cleanup work without queuing duplicates or retrying automatically.
- Retain existing recent-text admission checks. Late cancelled reads skip subsequent persona/card/replay work. Already-dispatched history reads cannot be forcibly cancelled through the documented API.
- Added targeted failure and no-history regression tests. This does not establish the cause of the real server memory stall.


## 0.18.14 - Per-chat tracking and lighter refreshes

- Added Turn on/Turn off for this chat on Home. Existing tracked chats stay on; new chats start off. Turning off keeps story data, settings and portraits.
- Shared mixed preview/sync batches with a fresh follow-up and mutation barriers, while preserving user authorization and independent results. Removed redundant generation-status refresh notifications.
- Send a typed display-only snapshot to the frontend; replay journals stay on the backend. Transport omits stale read receipts without deleting stored personal history. Contact rename matching stays intact.
- Preserve unchanged phone/sidebar controls and focused inputs. Defer closed-phone rendering, connection loading and portraits until needed. Bound portrait-validation reuse.
- Connection listing and normal profile/wording loading authorize through saved settings without history replay. Main Refresh reads history once. Helper notices update metadata without replay or replacing story data.
- Indexed prompt retention and conversation ordering. Kept artwork, fonts, saved text history and all existing safety checks.
- Added regression tests and a synthetic benchmark. 295 code tests and 40 focused browser checks passed; real-server RAM and multi-user timing still need server testing.

## 0.18.13 - History and generation performance

- Coalesced backend sync/preview bursts and skipped Helper history preparation in Main AI mode.
- Removed repeated replay scans, duplicate parsing and copying of discarded state. Compacted unused prose in the internal accepted journal while preserving saved messages and tracked facts.
- Added one bounded replay memo with full authoritative input validation. Used capability-gated lean history reads where supported, with the original API as fallback.
- Streamed display tag scanning and added a no-tag fast path. Bounded temporary header reuse and corrected Unicode tag offsets.
- Applied the Helper deadline to preparation as well as the provider request.
- Added regression tests, synthetic benchmark scripts and the local investigation report. Includes regression coverage and benchmarks for server testing; real-host RAM behavior still needs verification.


## 0.18.12 - Generation failure cleanup

- Coalesced frontend tracker refreshes into one pending request and at most one follow-up, preventing a burst of completion notifications from queueing a full-chat replay for every event. Pending state and its timer clear on responses, errors, chat switches and shutdown.
- Removed empty backend generation sets after ended/stopped events.
- Failed setup requests release their source text and model messages immediately while preserving the spent-ticket guard.
- Added failure-burst, retention, concurrent setup, chat-switch and restart regression checks. No story data is deleted.


## 0.18.11 - Requested font roles and App Store tiles

- Cherry Bomb One titles and major headings, DynaPuff controls and small UI labels, Sour Gummy body and settings text. Shrikhand is bundled as an optional decorative font only.
- App Store now shows app artwork and names with the supplied plus/minus control centered underneath each tile.
- All four Google Fonts are bundled with their original SIL Open Font Licenses for sandbox-compatible loading.


## 0.18.10 - Google Fonts typography

- Replaced Comic Sans and system body typography with Fredoka headings and Nunito body text in the phone and sidebar.
- Bundled official Google Fonts WOFF2 files and their SIL Open Font Licenses. Embedded font data loads inside the extension sandbox without remote font requests.


## 0.18.9 - Pastel type hierarchy and compact sidebar

- Paired handwritten system headings with a readable body typeface, lighter values and small uppercase field labels. Refined contact and note alignment and action placement.
- Compacted sidebar artwork, tracking chips, accordion headers and form controls while retaining the protected toolbar.
- App Store uses the supplied embedded plus/minus artwork without visible action text. Tooltips and accessible names identify the action and app.


## 0.18.8 - Fit artwork to icon buttons

- Unified icon-only button boxes and their artwork sizing. Icons fill the available square with object-fit containment, keeping their proportions and tap targets.
- Text action buttons size to their content instead of stretching across a container.


## 0.18.7 - Annotated screenshot corrections

- Embedded the supplied Add, Remove/Delete, Edit, Back and Exit icons as icon-only phone controls with accessible names and tooltips.
- Kept the key-bearing Unlock artwork. Enlarged the contact Message icon and aligned it with Merge contacts.
- Added contact padding and a rounded system cursive heading font. Scene locks occupy consistent corners while Date has more text width.
- Notes put each protection control beside its own Detail or Context. Centered thread header content, aligned composer controls and matched Email typography to the phone.


## 0.18.6 - Screenshot layout corrections

- Header buttons use smaller visible circles and preserve their full click targets. Single-line form fields are slimmer.
- Notes display a wrapping title once, with distinct detail/context text and aligned protection controls. Saved note data is unchanged.
- Contact Message artwork is larger with preserved aspect ratio. Home tiles fit their grid cells.
- The Scene location card now contains its value and controls together. Shared field layout keeps actions inside their containers with long values.


## 0.18.5 - Updated unlock artwork

- Replaced the unlock icon with the supplied padlock-and-key image, embedded as a transparent 128px PNG using the existing display size.
- Includes the current local compact layout and readable pastel control styling.


## 0.18.4 - Compact buttons and readable pastel controls

- Corrected inherited text colors overriding dark pastel-button and input text.
- Text actions use 32px desktop heights and 44px touch heights. Notes headings and counters stay compact without splitting Add or counts.


## 0.18.3 - Compact Y2K layout

- Reduced content spacing, contact card padding and portrait sizes while retaining pastel colors and pixel icons.
- Contact details use a label above the value with one action column. Duplicate labels are removed.
- Presence chips are smaller, player markers fit their text, and field icons use lighter button styling with full tap targets.

## 0.18.2 - Name separators and field controls

- Semicolon-separated presence names work with or without a following space. AI contact records containing a name list are skipped during rebuild.
- Braille blank U+2800 is treated as an ordinary space when reading tracker fields, text tags and evidence.
- Field controls stay beside Scene values. Repeated protection controls have visible field labels.

## 0.18.1 - Field action icons

- Lock, Unlock and Restore my version now use embedded 32 px pixel-art icons with their original accessible names.

## 0.18.0 - Weather app rework

- Weather shows a large condition sprite and the stated temperature, with an optional description and chips for alerts and Scene values.
- Condition and Temperature start on. Extras start off. F and C change the displayed label only.
- Old weather text stays saved. The new tracker fields support edits, locks and confirmed alert clearing.
- The preset still uses `{{phone_format}}`. Weather writing lines reflect the enabled fields and reuse Scene for time, date and season.

## 0.17.1 - Clear model errors and remembered wizard choices

- Setup and Custom connection tracking check request failures and finish reasons
  before parsing. Rate limits, billing, credentials, timeouts, network failures
  and other provider errors get distinct plain messages.
- Show the safe provider explanation where available. Copy uses the displayed
  message. Credentials and private headers are filtered before frontend delivery.
- Content filters, cut-off replies, other abnormal stops and empty replies keep
  existing tracker data. No automatic retry.
- Select all and Clear all work within each wizard section. Selections are saved
  per user and chat.
- Confirmed that connection labels already use the ASCII separator ` - `.


## 0.17.0 - Wizard duplicate review and edit controls

- Wizard review now shows known source-character, message and request counts only;
  removed token counting and all wizard price wording.
- Review matching first/full names with Merge or Keep both. Added confirmed contact
  merging, aliases, retained originals and rebuild support for existing duplicates.
- New setup contacts show Added by setup wizard without a user-edit lock. Legacy
  provenance is not guessed; old labels/protections remain.
- Optional local fake 555-01xx/email filling, OFF by default, with editable domain
  and made-up labels. Keeps real/edited values and explicit blanks.
- Optional AI replacement of user-edited fields, OFF by default, with a warning,
  exact newer-story evidence, per-field hard locks and Restore my version.
- Shared chat scopes and trusted-user calls remain; profiles exclude the new safety
  switches/domain. No new APIs, permissions, tabs, macros or tag syntax.


## 0.16.2 - Pass the model to raw generation

- Setup now sends the reviewed model together with the saved connection ID and
  trusted user ID. Raw generation uses the connection for credentials but does not
  inherit its model in the local Lumiverse 1.2.5 implementation.
- Corrected the same missing-model request in background Custom connection tracking.
- Setup request failures now show and log safe categories. Keep saved data, explicit
  Run/Save, no automatic retries, and all user/chat and player protections.
- Mock providers now reject missing models, reproducing the old generic failure.
  No changes to phone layout, macros, tag syntax, permissions or connection settings.


## 0.16.1 - Sidebar setup and connection fix

- Moved Setup wizard from Home to a collapsed sidebar section, outside phone CSS.
- Added field-by-field import switches for nine Contacts fields, five Notes sections
  and Locations; Scene stays excluded. Preview and explicit saving remain required.
- Main AI setup now uses the requesting user's documented default connection,
  rather than requiring an unrelated saved Custom connection. Recheck before Run.
- Connection name/model separator is now ASCII " - ", fixing the mis-encoded dot.
- Keep user edits, player restrictions, trusted user IDs, free token review and
  protected Reset. Macros, permission list and story-tag formats are unchanged.


## 0.16.0 - Contacts pages and setup wizard

- Contacts now use A-Z rows, round portraits and full pages with context-aware Back,
  role chips, confirmed address/details fields and Edit-only confirmed deletion.
- Exact card/persona name matching establishes Main; first-name matches remain
  review hints. User tags lock. Addresses match without guessing duplicates.
- Added compact NPC continuity and protected wording: AI/background tracking cannot
  create or change confirmed contact metadata. Old contacts and read receipts remain.
- Setup wizard reads documented card/persona/lorebooks, reviews token cost for the
  existing connection, then shows a preview. Explicit save keeps edits/tombstones
  and checks the requesting chat/revision; no automatic retries or paid requests.
- Added world_books permission for the optional wizard and seven supplied embedded
  icons (656,860 PNG bytes). Profiles no longer shares Advanced's icon.


## 0.15.0 - Clearer names and CSS file uploads

- Source controls now say Connections / Custom connection; Presets is Settings
  profiles. Existing data, connections, profiles and wording remain compatible.
- Appearance uses separate styles.css and sidebar.css uploads instead of a text
  box, up to 256 KB each, personal across the user's chats.
- Sidebar CSS is confined below the toolbar. Reset clears both uploaded styles
  immediately, retains story data and remains outside hostile styling.
- Added upload validation, scoped-storage and browser recovery tests. No new
  permission or AI/prompt behavior change.


## 0.14.0 - Settings presets and editable prompt wording

- Personal presets in the sidebar: read-only Default/Minimal, save, rename, delete
  and confirmed apply to only the open chat. Story data and excluded settings stay.
- Separate personal Main AI/Helper AI wording selections, with a protected generated
  syntax placeholder, app-scoped prose, locked Helper safety and free exact Preview.
- Limits: 20 presets; 10 custom wordings total; 40-character names; 4,000-character
  wording. Trusted-user storage, safe fallback warnings and stale-chat guards.
- Added scoped mock/browser checks and guides. No new permission or preset macro.


## 0.13.0 - Step E: emoji picker

- Embed 28 lossless full-grid emoji cells in the supplied row order. Preserve original transparency, horns, halo and sparkles; apply the approved sleepy-Z spill correction with five transparent padding rows (three visible plus two faint edge rows). No background added.
- Add a keyboard-accessible, opaque Messages emoji picker. Insert literal :name: at the cursor or over a selection; Add to draft still never sends. Preserve the cursor during incoming updates and reject detached old-chat actions.
- Render known shortcodes as safe static images in phone display text, with sharp pixel scaling. Unknown names, editing values and stored data stay literal. No HTML injection or external images.
- Keep phone_format, all macro code, shorthand parsing and permissions unchanged. Colons inside values remain data; existing pipe rules still apply.
- Added emoji image data: 2,818,584 PNG bytes / 3,758,768 data-URI characters (about 3.6 MiB embedded). Add pixel/alpha integrity, parser and browser regressions; update the guides and built frontend.

## 0.12.0 - Story strip and compact sidebar

- Replace Home's title with a slim read-only story Time/Date strip; show the same saved values on every app, honoring the existing Scene switches and membership. Unknown/disabled values stay blank; no device clock. Scene still edits the same fields.
- Use three protected sidebar icon actions: Open, Refresh, Reset, with 44px targets, keyboard/hover tooltips, narrow text labels and short results that clear after five seconds. Separate scrolling content prevents toolbar overlap. Main Refresh stays free; Helper tooltip and section retain the cost note.
- Add a single-open accordion with decorative icons. App Store starts open, uses a compact nine-app grid and one Add/Remove control per app. Remove the redundant On phone pill.
- Show native checked-state tracking chips only for added apps. Compact Helper controls, collapse the CSS editor inside Appearance, and use two columns for Advanced numbers while retaining both safety hints and OFF defaults. No setting scope or saved data changes.
- Embed the eight supplied 64-square PNGs unchanged: 46,981 raw bytes, 62,828 data-URI characters (about 61.4 KiB encoded). Show toolbar art at 32px and section art at 24px, with smooth scaling and no external loading.
- Use only the documented drawer root and ordinary DOM/CSS. No new API, permission, settings, tab or app. Protected Reset, portraits, drafts, unread state and opaque phone surfaces remain.

## 0.11.0 - Compact story views, text threads and portraits

- Put Scene Time and Date in one compact row; flatten Contact rows with portraits, roles and presence labels, keeping player protections and inline details.
- Replace expanded conversation cards with a newest-first Messages list and a text-thread view: previews, portraits, side-aligned bubbles, explicit group senders, tight consecutive grouping and established story-date separators.
- Dock a growing one-to-four-line composer with Add to draft, never Send. Keep drafts, exact-chat checks, per-conversation reads, player-only recipients and a personal dismissible drafting hint.
- Add optional group tags for explicitly established player group texts. Untagged direct conversations stay separate; never infer membership.
- Add raster-only custom portraits, center-cropped/re-encoded in the browser to 128 square, up to 20 KB each and 512 KB encoded per chat. Keep them shared, editable/removable and outside AI prompts.
- Read main-card and requesting-user persona image bytes only with optional characters/personas/images grants. Use initials without permission, on errors or unmatched names. Ordinary group-member enumeration is not documented; those NPCs use custom portraits or initials.
- Preserve protected Reset and opaque surfaces. The phone top strip, sidebar toolbar/accordion and eight supplied sidebar icons are deferred to the next step.

## 0.10.2 - Only the player's phone texts

- Tell the AI in one short sentence to tag only texts to the player, plus actual player-sent texts when enabled. NPC-to-NPC texts stay in narration without tags.
- Enforce incoming recipients during every rebuild: absent recipient means player; explicit recipient must match a confirmed player name. Reject non-player and ambiguous/group targets without guessing. Preserve sent user replies and player-writing protection.
- Refresh removes old NPC-to-NPC records from Messages; saved source stays unchanged. Incorrect tags remain hidden and produce a deduplicated, value-free server warning. No new screen, setting, permission or CSS change.
- Add code/browser coverage and update install/format/testing guides and built files.

## 0.10.1 - Call sources, repeat counts and supplied default theme

- Keep identical calls from different source messages; rereading one source stays idempotent. Selected swipes and regeneration replace that message's calls. Call edits/deletions are source-scoped.
- Add optional x1 through x20 counts, default 1, with a Repeat count editor. Show Missed x3 once, with one unread record. Reject bad counts independently.
- Require verified source IDs and exact story quotes for new Helper calls. Repeated Helper runs cannot re-log the same source call. Preserve older saved IDs, receipts, corrections and cap admissions on migration.
- Bundle the supplied styles(1).css and sidebar.css as the default theme, with no custom CSS length limit involved. Keep existing behavior, transparent launcher, opaque screens and the protected sidebar Reset. Saved custom CSS still overrides defaults.
- Update format/styling/testing guides and built files. No new permission or model call.

## 0.10.0 - Part 4 only

- Add optional Calls, Email and Bank, off by default in new/existing chats, with built-in Add/Remove, switches, editable records, caps and retained data.
- Add call/bank/transaction shorthand, hidden email tags, personal missed-call/email badges and short macro continuity. Helper extracts calls/bank only; main AI handles email/text tags in both modes.
- Enforce player-writing OFF in code, including record-editor bypass attempts. Bank stores exact stated figures and never computes a balance. User edits and source/swipe changes retain protections.
- Keep all story data, App Store state and tracker switches on the chat. Personal receipts, notices, CSS and dismissals use the trusted user scope; test two authorized users in one chat and separate chats.
- Embed the supplied nine PNG app images unchanged, with no external loading. Preserve the separate launcher and protected sidebar Reset.
- Update format/install/styling/testing guides. No new permission, dialing, email sending, bank connection, owner-only data rule or preset rewrite.

## 0.9.0 - Part 3 only

- Move all settings into the existing Phone sidebar. Open, Refresh and Reset stay at the top with short results. Only App Store starts expanded; each section names its scope.
- Add built-in App Store rows for the six current apps. Removing hides an app and suppresses its AI output/instructions without losing data or field choices; adding restores it. Migrate old membership from existing switches.
- Remove the phone Settings screen. Home shows only added apps, plus the requested persistent dismissible hint and empty state. Story editing, replies, descriptions, opaque screens and launcher behavior stay in the phone.
- Use the documented shared switch where available and host-themed sidebar styles. Guard saves and old controls across chat switches, display the authorized chat name, and retain current storage scopes.
- Add migration, per-user/chat, no-chat, stale-save, narrow-sidebar and recovery regressions. No new permission or optional Calls/Email/Bank features. Native host/mobile/shared-switch rendering and real multi-user behavior still need testing.

## 0.8.1 - Launcher fit only

- Embed the new tight-cropped 88 x 128 PNG unchanged. Default to a square 50px launcher with art touching top/bottom, centered with its original proportions.
- Remove launcher background, border, box shadow and inner padding, including hover. Keep an image-only drop shadow with editable color/blur/offset variables.
- Preserve the minimum tap target, label, activation, drag setup and badge placement. Keep keyboard focus inside the protected clipping bounds. Open phone surfaces remain opaque.
- Document the taller-art CSS option with its 50 x 55 invisible tap target. Test smooth 1x/2x scaling, light/dark backgrounds, focus, badges, custom CSS and sidebar Reset. Real-host mobile/light-theme/drag appearance remains unverified.

## 0.8.0 - Part 2 only

- Refresh tracker replaces Update now in Settings in both modes. Main AI rebuilds from saved messages without a model request; Helper AI makes one explicit update. Streaming disables it.
- Helper failures now name one of seven safe categories in the phone and server log. Old tracker data stays; no retry loop. Missing connections still fall back to Main AI.
- Authorize the chat before listing connections. Retain trusted user IDs on connection, generation and per-user receipt calls; validate the pinned chat/revision before saving a result.
- Accept complete outer code fences and independent valid fields with the common parser. Keep strict text, evidence, player-card and placeholder rules. Bound ignored provider cancellation and close a completed-reply queue race.
- Added two-user/operator-scope, failure-category, timeout, parsing and browser regressions. No new permission, screen or setting. Live second-user/provider behavior remains unverified.

## 0.7.1 - Launcher icon only

- Embedded the supplied flip-phone PNG as a static data URI with smooth scaling.
- Preserved the launcher dimensions, placement, native click/keyboard behavior and existing unread behavior; used the requested Open phone label.
- Documented the artwork class and checked 1x/2x density, custom CSS and badge layering. No new variables, permissions or Part 2 work.

## 0.7.0 - Part 1 only

- Added compact line-based shorthand, exact evidence and inferred suffixes, word limits and independent valid-record acceptance. Old saved JSON blocks and Helper journals still rebuild.
- Main AI and Helper AI now receive the same shorthand rules; texts keep their separate tag.
- Reject placeholders/empty attire, require confirmed presence for new AI contacts, avoid duplicating the current place, and tighten key-item instructions.
- Added parser tests, a same-data token report and a local user-docs review. No new APIs, permissions or UI controls. Part 2 remains pending.

## 0.6.4

- Fixed the actual native preset path, which bypasses macro interceptors. The pull handler reads the host-supplied env.extra.userId and env.chat.id, with agreement checks against top-level IDs. These compatibility fields are verified in host source, not guaranteed by the minimal pull DTO.
- Added a regression that bypasses the macro interceptor and reproduces the v0.6.3 blank before the fix.
- Kept user scoping, safe empty warnings, permissions, UI, stylesheet and tracker format unchanged.

## 0.6.3

- Fixed blank phone macros when the legacy pull handler lacks top-level user/chat context. Uses the documented macro interceptor and its per-evaluation identity/environment; adds the macro_interceptor permission.
- Added fixed, one-line empty-format reasons in the server log. No story text or field values.
- Confirmed fresh Main AI chats emit enabled writing instructions without stored continuity. No active-chat guessing, cross-user cache, new UI or format changes.

## 0.6.2

- Fixed the missing user ID in player-name resolution used by tracker reads, including Helper AI and events.
- Tracker macros return empty when trusted identity/chat is unavailable. Prompt processing failures leave the prompt unchanged; the interceptor is optional.
- Added a strict operator-scoped mock that reproduces the reported error and checks scoped reads, appearance/Reset, read receipts and Helper AI.
- No UI, stylesheet, permissions or tracker-format changes.

## 0.6.1

- Replaced the default stylesheet with the user-supplied CSS: phone notch/home bar, individual app tints, message bubbles and pill switches.
- Kept existing classes, behavior, opaque screens and protected sidebar Reset.
- Rounded the closed-phone notice height up so fractional typography cannot clip it.
- Updated the styling reference and rebuilt the extension; reran browser recovery/opacity checks.

## 0.6.0

- Added optional Helper AI with a saved-connection picker, recent-message count, cost note and Update now. Main AI stays the default.
- Added generation permission for the helper feature. No API keys or external server.
- Added completion-only scheduling, duplicate-attempt protection, pinned results and safe failure notices/logs.
- Helper updates survive restart and rebuild with their source messages; changed/deleted/swiped sources invalidate them.
- Kept user edits, player privacy, all app switches, Messages and protected sidebar Reset.
- Updated the install guide, exact preset line, styling guide and honest test report.

## 0.5.0

- Added real Messages, unread badges, arrival notices and safe Add to draft replies. Added solid theme-based phone backgrounds.

## 0.4.2 / 0.4.1 / 0.4.0

- Fixed invisible zero-height phone mounts; moved Reset into the sidebar. Bundled seven Lucide Home icons. Added phone screens, editing, grouped Settings and custom CSS.

## Steps 1-3

- Added the project, saved-tag capture/hiding, per-chat rebuilding, macros, authorship checks and prompt-history trimming.
