# Lumi Phone Tracker roadmap

## 0.22.0 goals

Status: implementation staged at 0.22.0. Work stops for review after each step. Steps 1-4 are implemented and tested locally. The release is staged for review and has not been pushed.

### 1. Composer counter and sent confirmation

- Add a 160-character counter to the Messages reply composer.
- Treat 160 as an informational target, not a new truncation or hard limit, unless the user requests that later.
- Add to draft still only puts an escaped text tag into Lumiverse's input for review. It never sends.
- Show “Message sent” only after the matching outgoing message has actually been saved through Lumiverse in the correct chat. Adding a draft, cancelling generation, or switching chats must not produce a false confirmation or file an unsent text.

### 2. Number-key menu and D-pad navigation

- While the open phone has keyboard focus, keys 1–9 open the corresponding visible Home apps.
- Arrow keys move focus through the app grid; Enter opens the focused app.
- Make the number-to-app mapping clear and preserve accessible names and visible focus.
- Do not capture shortcuts while the user types in a reply, form, custom wording, or another editable control, or while focus is outside the phone.

### 3. Alarm / Calendar

- Add a minimal story alarm and event list tied to the same established story date/time used by the top strip.
- Keep upcoming commitments such as “meeting at 7” available for continuity.
- Record established events without inventing dates, attendees, or times. Do not maintain a second competing story clock.
- Calendar is optional and starts off in the App Store. Events and alarms share one list, capped at 30. Completed entries stay until deleted. The pending continuity includes at most five events.
- Alarms show a due status and Home badge from established Scene date/time. No device clock, polling or notifications. Ambiguous dates/times wait rather than being guessed. Existing Notes artwork is used temporarily.
- Check documented Lumiverse APIs before deciding any integration; do not invent APIs or require a separate model for normal tracking.

### 4. Closed-phone outer screen

- Implemented: a small external display beside the supplied phone artwork, within the same Open phone button. No new assets or host API calls.
- Shows established story time, a supplied message-envelope icon with text such as “1 new message,” and personal missed-call count. Empty/off/no-chat values are hidden; with no values it collapses to the original launcher.
- Respect Scene time tracking and personal unread/read state; do not show a device clock, fabricated time, or another user's counts.
- Keep opening the phone, its usable click/tap target, and existing dragging behavior where supported. Keep the protected sidebar toolbar and Reset reachable.

### Release checks

- Test keyboard focus and shortcut exclusions, app-grid navigation, outer-screen count isolation, story-time handling, draft-versus-sent confirmation and chat switching.
- Preserve trimmed supplied artwork, opaque phone surfaces, theme/CSS styling, player-writing protections, lightweight saved-message tracking, and the no-prompt-macros testing branch.
- Verify any real-host or mobile behavior separately and state what the mock host could not prove.
