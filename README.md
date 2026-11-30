# Lumi Phone Tracker

A floating flip-phone story tracker for [Lumiverse](https://docs.lumiverse.chat/) that keeps track of **Scene**, **Weather**, **Locations**, **Notes**, **Contacts**, and **Messages**—plus optional **Calls**, **Email**, **Bank**, **Calendar**, and **Stats** apps.

Version **0.22.0**. Built files (`dist/`) are included, so you don't need to compile anything to install it.

<!-- Screenshot slot: Hero image — floating phone open on the Home screen beside a Lumiverse chat

\-->

## Why use this instead of a preset tracker?

Most preset trackers tell the AI to print a full status block at the end of **every single reply**. That means the same character list, outfits, weather, and notes get repeated over and over inside your chat history—eating up context tokens, cluttering your story, and making it easy for the model to drift or copy stale details from older messages.

**Lumi Phone Tracker flips that around:**

* **State lives in the prompt, not in every message:** Your current phone state is injected **once** into the prompt so the AI always sees one clean, up-to-date snapshot.

* **Replies only emit tiny change lines:** Instead of reprinting the whole tracker, the model writes compact hidden update tags only for what actually changed in that reply—and those hidden tracker blocks are stripped from outgoing history by default (`Keep tracker blocks = 0`) while remaining saved on the message for rebuilding.

* **Automatically stays in sync when you swipe, edit, or delete:** Because the phone rebuilds from saved message updates, swiping a reply, editing an earlier scene, or deleting messages keeps your tracker aligned with the actual timeline—no manual cleanup of old status boxes.

* **An interactive UI you can edit anytime:** Fix a detail, update an outfit, send an in-story text, check off a calendar alarm, or tweak a character stat right on the phone. Your manual edits stay protected from AI overwrites by default, with per-field locks, **Restore my version**, and Undo.

* **No hidden background AI calls:** Your main story model writes the hidden update tags during its normal reply—there is no background Helper AI burning extra requests. (A saved Lumiverse connection is only used if you explicitly open the optional **Setup wizard** and click **Run setup**.)

* **Per-chat, per-field token control:** Turn whole apps on or off per chat, toggle individual tracked fields, pick which contact details, Misc notes, and Stat fields are marked **Send to AI**, and check the live Preview before sending.

## Features at a glance

### Floating phone & closed-phone widget

* **Draggable floating flip-phone** with a compact closed-phone display showing established story time and your unread text and missed-call counts (with no polling or extra model requests).

* **Fast navigation:** Smart Back/Home routing across linked apps (for example, tapping a person in **Scene → Here Now** opens their Contact card, and tapping the location opens **Locations**), plus `1–9` and arrow/Enter keyboard shortcuts on the Home screen.

<!-- Screenshot slot: Closed-phone widget showing time and unread/missed badges

\-->

### Core apps (included by default)

* **Scene:** Tracks story time, date, season, current location, and who is currently in the scene.

* **Weather:** Tracks current condition, temperature (`°F` or `°C`), description, active alerts, and optional weather extras.

* **Locations:** Keeps a list of your current place and recently established story locations.

* **Notes:** Organizes story logs, active plots, people to remember (linked to Contacts), and Misc notes (with an optional **Send to AI** toggle per note).

* **Contacts:** Tracks full in-scene status (attire worn/removed, physical state, mood, roles, optional thoughts) and confirmed profile details (phone, email, age, pronouns, species, appearance, birthday, hometown, and custom details). Supports per-item **Send to AI** toggles, `inferred` badges for guessed details, and compact off-screen summaries for `Main` contacts while omitting minor off-screen NPCs to save tokens.

* **Messages:** Interactive in-story SMS threads with unread tracking, a live 160-character composer guide, and sent confirmation for your outgoing texts.

<!-- Screenshot slot: Core apps (Scene, Contacts, Messages, or Weather side-by-side)

\-->

### Optional apps (turn on per chat in the App Store)

All optional apps start **off** by default so unused apps add zero prompt tokens.

* **Calls:** Logs incoming, outgoing, and missed phone calls with timestamps and repeat counts.

* **Email:** Tracks unread and read in-story emails.

* **Bank:** Tracks last stated account balances and recent transactions.

* **Calendar:** Story-time events and alarms tied to the established Scene clock, with due badges and manual edit/complete/delete controls.

* **Stats:** Custom per-chat character sheets for up to **4 tracked contacts** (up to 40 fields per sheet, with a **D&D-style** starter preset or an empty sheet). Supports clamped numeric deltas from the AI, user-only text fields, per-field **Send to AI** toggles (up to 16 sent fields), a live per-reply token estimate, and time-anchored sheet edits that never rewrite earlier chat history.

<!-- Screenshot slot: Optional apps (Stats character sheet + Calendar or Calls/Email/Bank)

\-->

### Sidebar, profiles & custom styling

Open the **Phone** tab in the Lumiverse sidebar to configure everything:

* **Always-protected toolbar:** Open phone, **Refresh tracker** (rebuilds from saved messages with no model call), and **Reset appearance** (clears custom CSS even if broken styles hide the phone).

* **App Store & What to track:** Add/remove optional apps and toggle individual tracked fields per chat.

* **Setup wizard (optional):** Pick a saved connection, choose fields to scan, preview results, and confirm before saving.

* **Settings profiles:** Save and reapply reusable personal presets (apps, tracked fields, and permission toggles) with a clear change summary before applying.

* **Custom wording & live Preview:** Edit prompt instructions block-by-block and preview the exact text sent to the model.

* **Appearance:** Upload custom `styles.css` or `sidebar.css` (up to 256 KB each) using documented `--lpt-*` CSS variables.

<!-- Screenshot slot: Sidebar Phone tab showing App Store, What to track, or Wording Preview

\-->

## Quick start

1. In Lumiverse, go to **Extensions → Install** and enter `https://github.com/lizardqu33n/lumiphonetracker`.

2. Grant the requested permissions (chat access, message processing, prompt interception, and floating panels).

3. Open a chat, open the floating phone, and select **Turn on for this chat**.

   * New chats start with tracking **off** by default (you can turn on **Always start tracker in new chats** in the sidebar if you prefer). Existing tracked chats stay on.

   * Turning tracking off keeps all saved data.

4. Add `{{phone_format}}` to your active preset (or split the macros—see **Prompt macros** below) and save.

## Prompt macros (where to put them)

The model writes hidden update tags at the end of its reply. They stay in saved messages for rebuilding, are hidden from the displayed story, and tracker blocks are removed from outgoing history by default (`Keep tracker blocks = 0`). Recent text tags follow a separate retention setting (defaulting to the last 3 chat messages). Macros supply current phone information and writing instructions.

Pick whichever setup fits your preset:

### Option 1: Simplest (1 macro)

Drop this at the bottom of your preset (post-history / instructions):

```
{{phone_format}}

```

This inserts **both** your current phone info (for all enabled apps, including Calendar and Stats when turned on) and the AI update instructions together.

Use only one setup below. Combining `{{phone_format}}` with state/rules/app macros repeats their content.

### Option 2: Clean split (2 macros)

If you want story context near the top of your preset and formatting rules at the bottom:

* Put **`{{phone_state}}`** near the top (system prompt / story context) — inserts all enabled phone info (including Calendar and Stats when enabled) without update rules.

* Put **`{{phone_rules}}`** at the bottom (post-history / instructions) — tells the AI how to write hidden phone updates.

### Option 3: Custom placement (mix and match)

Place individual app macros wherever you want them in your preset, and put **`{{phone_rules}}`** at the bottom:

| Macro | What it inserts | Suggested spot | 
| ----- | ----- | ----- | 
| `{{phone_format}}` | **All-in-one:** current phone info + AI update instructions. | Bottom of preset (alone) | 
| `{{phone_state}}` | All enabled phone info (including Calendar and Stats when on) without update instructions. | Top / story context | 
| `{{phone_rules}}` | AI update instructions only (respects custom wording). | Bottom / post-history | 
| `{{phone_scene}}` | Scene fields plus legacy contact continuity. It overlaps `phone_contacts`; use both only if you want that repetition. | Story context | 
| `{{phone_contacts}}` | Full status for characters in the scene; compact summary for off-screen `Main` contacts (minor off-screen NPCs are omitted to save tokens). | Character / story context | 
| `{{phone_weather}}` | Current weather, temperature, description, and active alerts. Scene carries season. | Story context | 
| `{{phone_locations}}` | Current place and recently established story locations. | World / story context | 
| `{{phone_notes}}` | Enabled notes and plots, including Misc notes marked Send to AI. | Story context / memory | 
| `{{phone_messages}}` | Recent text messages sent in the story. | Near recent history | 
| `{{phone_calls}}` | Recent phone calls established in the story. | Story context | 
| `{{phone_email}}` | Recent unread emails established in the story. | Story context | 
| `{{phone_bank}}` | Last stated account balances and recent transactions. | Story context | 

*(Prefer not to register prompt macros? An operator-selected no-macros build is also available—see [docs/PERFORMANCE.md](https://www.google.com/search?q=docs/PERFORMANCE.md).)*

## How it works

* **Shared vs. personal data:**

  * **Shared on the chat:** Story data, app toggles, and tracker settings.

  * **Personal to you:** Unread/read state, arrival notices, custom CSS appearance, settings profiles, prompt wording, new-chat auto-start preference, and dismissed hints.

* **Protected edits:** Your manual edits on Scene, Weather, Locations, Notes, Contacts, and Calendar stay protected from AI overwrites unless you explicitly opt in under **Advanced** (and individual fields can still be locked). For **Stats**, manual edits set a new baseline that AI deltas continue from, and explicit field locks block AI changes.

## Documentation

* [Install & usage guide](INSTALL.md)

* [Hidden tag format](https://www.google.com/search?q=docs/BLOCK-FORMAT.md)

* [Saved-message workflow & performance limits](https://www.google.com/search?q=docs/SIMPLE-WORKFLOW.md)

* [Performance & no-macros build](https://www.google.com/search?q=docs/PERFORMANCE.md)

* [Prompt interceptor timeout safeguards](https://www.google.com/search?q=docs/INTERCEPTOR-TIMEOUT.md)

* [Architecture overview](https://www.google.com/search?q=docs/ARCHITECTURE.md)

* [Custom CSS & styling reference](STYLING.md)

* [Changelog](CHANGELOG.md)

* [Testing & verification log](https://www.google.com/search?q=dev/TESTING.md)

* [0.22.0 roadmap](https://www.google.com/search?q=docs/ROADMAP.md)

* [Third-party asset notices](THIRD-PARTY-NOTICES.md)

## Development

Requires [Bun](https://bun.sh) and the pinned dev dependencies:

```
npm ci --ignore-scripts
bun run typecheck
bun test
bun run build
bun run check:dist
bun run check
bun run package

```

Focused browser UI checks run against Microsoft Edge on Windows with a mock host:

```
bun scripts/test-ui.ts --screenshots-only

```