# Install and use Lumi Phone Tracker

Version 0.21.1 adds lighter rebuilds, combined refreshes, performance counters and an optional no-macros build. It keeps compact Calls cards, trimmed icons and Back/Home soft keys. The Tracking: On/Off control on Home toggles this chat. The sidebar retains its protected Open phone, Refresh tracker and Reset appearance toolbar.

Built files are included—you do not need to compile the extension. Normal tracking uses saved messages written by your main story model, with optional AI extraction only when you explicitly run the setup wizard.

Version 0.20.0 adds optional split macros. Existing presets with only {{phone_format}} keep working.

## Install or update

1. Open Lumiverse > Extensions > Install.
2. Use https://github.com/lizardqu33n/lumiphonetracker . For an existing install, use its update option and check the displayed version.
3. Allow chat access, message processing, prompt interception and floating panels. Normal tracking uses no extra AI connection or API key.
4. Open a chat and the floating phone. New chats start off: choose **Turn on for this chat** on Home. Existing tracked chats remain on. **Turn off for this chat** keeps all saved data and stops tracking macros/updates.
5. Put this one line in the active preset and save:

```text
{{phone_format}}
```

Remove older duplicate tracker-writing instructions/macros. The main story model writes the hidden tags; the extension reads the saved reply. App and field switches determine the instructions and continuity supplied to the model. No separate Helper model is used.

## Sidebar settings

Open the existing **Phone** sidebar tab. Open phone, Refresh tracker and Reset appearance stay protected at the top. **Refresh tracker** rebuilds from saved messages without calling a model.

**App Store** adds/removes built-in apps. Removing one hides it and stops its AI instructions/continuity while keeping its data. **What to track** controls individual fields. **Appearance** accepts your own styles.css and sidebar.css files, up to 256 KB each. Reset appearance clears both and still works if custom CSS hides the phone.

**Settings profiles** save app/field choices, limits, and the two permissions for AI writing as your character and changing your edited fields. Applying shows their on/off state before confirmation. Older profiles leave these permissions unchanged; save a new profile to record them. **Advanced** keeps retention/size limits, the two safety exceptions and editable tracker prompt wording. There is no Tracker source / Connections section or Helper message-count setting now.

Story data, app switches and tracker settings are shared by everyone in that chat. Read/unread state, arrival notices, appearance, profiles, prompt wording and dismissed hints remain personal. Every server action uses the authenticated user and checks chat access.

## Optional setup wizard

1. The operator grants generation, character/persona and lorebook access for setup. Optional avatar access (characters/personas/images) is needed only to use card/persona portraits; initials still work without avatars.
2. Open **Setup wizard** in the Phone sidebar tab. Select **Setup connection** from your own saved Lumiverse connections. Never enter API keys into this extension. Missing/stale connections must be selected again; normal tracking still works.
3. Choose contact fields, Notes sections or Locations. Scene is excluded. Review input to see known characters/messages read and number of requests. This does not call the model.
4. **Run setup** makes the explicit model request using that saved connection. Its provider's normal billing applies. The extension does not claim a known money/token price.
5. Review the results, resolve any duplicate choices, and choose **Save these additions**. Preview never silently saves; existing user edits are protected. Errors or stopped/partial replies save nothing and do not automatically retry. Copy is available on error messages after credential filtering.

The main message workflow, connection selection and Refresh never make model requests. Old Helper settings/journals are retained for compatibility; they do not reactivate automatic requests. Existing selected connection IDs are retained for wizard use, subject to your access.

## Existing behavior kept

Text replies use Add to draft: they enter the Lumiverse input for review and do not send. Outgoing texts appear only after you send them. Texts between other characters are rejected. Calls/Email/Bank are optional apps. Bank records stated figures and never calculates balances.

User edits remain protected. The off-by-default AI-edit exception permits only new stated, quoted facts in unlocked fields; Lock still protects a field, and Restore my version keeps the user's earlier value available. The setup wizard never overwrites user edits.

Make up phone/email (fake) is a separate off-by-default wizard option and a deliberate exception to never invent. Its 555-01xx numbers and configured email addresses are labelled made up. The default lumi.verse domain is not a reserved fake domain. Never assume those addresses belong to a character or real person.

## Performance and troubleshooting

Opening/restarting a chat and Refresh may read history once. Normal new replies are processed from their saved-message event; views/macros read current saved state. Regeneration, swipes, deletion, merges and complex edited histories may need a full rebuild to preserve the correct selected sources. Long stored journals still have a cost. The update does not prove that every server lag or memory-pressure issue is fixed.

If an update appears stale, use Refresh tracker. Keep the preset line above. If generation fails, record the exact server error and time; an interceptor timeout and a model/provider failure are different paths. See dev/TESTING.md and docs/SIMPLE-WORKFLOW.md for the limits of local verification.

## Optional split placement

Keep {{phone_format}} alone for the simplest setup. To separate context from writing instructions, use {{phone_state}} near story context and {{phone_rules}} near the bottom of the preset instead. Do not also add {{phone_format}}, which repeats both parts. The rules macro uses your selected personal prompt wording. The optional {{phone_contacts}} provides contact status; the older {{phone_scene}} already includes contact continuity, so combining them overlaps. See README.md for all macro names.

## Optional: no prompt macros (testing branch)

The normal `main` branch keeps phone macros. For the no-macros version, use the same GitHub repository and select the **testing** branch in Lumiverse's branch selector. The server operator makes this choice for the extension installation, so it applies to all its users. Reload or disable/re-enable the extension after changing builds; do not uninstall, because uninstall removes storage. Keep the selected branch on `testing` when updating if you want this mode.

The phone and saved-tag tracking remain available, but remove phone macros from presets and use literal writing instructions instead. The built package named `-no-prompt-macros.tar.gz` is also available for operator-managed local installation. See [performance and mode details](docs/PERFORMANCE.md). Other extensions can still affect which Lumiverse prompt path runs.

## Everyday controls

- Settings profiles: select one of your saved profiles and use **Save changes** to update it in place. Default and Minimal stay read-only. Apply shows a short change summary and both AI permissions before confirmation.
- **Undo** restores the last manual change you made in this chat, including a deleted note, merged contacts or changed settings. It is available only while that change is still the latest revision and the saved story is unchanged. Another user's changes or newer story messages make it unavailable. One backup is kept, capped at 256 KiB of changed manual metadata; large changes may have no Undo. Story history is never copied into it. Setup wizard saves and personal profile/library changes are not included.
- Closing and reopening keeps the last app/page and scroll position during this browser session. Up to 32 chat/app choices and 256 scroll positions are kept in the page, not on the server or in prompts.
- Empty fields say when information is not established; disabled tracking has a separate off explanation. Save results name the affected item.

## Start new chats automatically

In Advanced, **Always start tracker in new chats · All my chats** is a personal preference, Off by default. It applies when the tracker first accesses a chat created after you enabled it, using the host's chat creation time. It does not turn on older chats. A saved per-chat Off state always wins: turning off one chat stops phone macro output and saved-tag updates there, without clearing the preference for future chats. Existing shared-chat state is respected; everyone sees the same stored On/Off choice. Settings profiles do not include this preference.

There is no documented extension CHAT_CREATED event in the current developer docs, so this uses documented chat reads rather than guessing an event API. Creation timestamps have one-second resolution in the inspected host. In the no-prompt-macros testing build, phone macros remain unavailable; literal instructions that you independently pasted into a preset remain under your control.

## 0.22.0 step 1: reply counter

Messages shows a live `0/160 characters` guide. Going over 160 adds “over target” but does not truncate or block your reply; the existing 3,000-character input limit remains. The count uses visible Unicode characters where supported. Typed emoji names such as `:smile:` count as the characters you typed.

Add to draft still never sends. “Message sent” appears only when a matching new user-authored outgoing text is saved in the same chat. It confirms the saved story message, not delivery to a real device or completion of the AI's reply. Editing the draft's text in Lumiverse may prevent the match; the saved text still appears in Messages normally. Changing chats, turning off tracking, or an unavailable player identity clears/prevents pending confirmation.

Number-key navigation, Alarm/Calendar and the outer screen remain future steps, with a pause for testing between each.

## 0.22.0 step 2: keyboard menu

Open and focus the phone. Keys **1-9** open added apps in the order indicated by their number badges, including from other app screens while you are not editing. Removing an app in App Store renumbers the remaining apps. **Arrow keys** move focus through Home; **Enter** opens the focused app. Edges do not wrap. Tab and mouse/touch controls keep working.

Shortcuts do not run while the phone is closed, tracking is Off, an edit form is open, or you type in a reply, input, select, editable text or emoji picker. Modified keys and IME composition are left alone. Keyboard handling never watches the whole Lumiverse page.

Custom CSS can change badge colors, font, size, shape, visibility and focus styling. Arrows follow custom grid layouts. See STYLING.md for variables and examples. Alarm/Calendar and the outer screen are not started yet.


## Calendar and story-time alarms (0.22.0)

Add **Calendar** from the sidebar App Store. It starts off in new and existing chats, and uses the existing Notes artwork for now. Removing it hides the app and its prompt output; adding it again restores its events.

Calendar lists established plans with an optional story date/day, time and alarm. Use Add event, Edit, Mark done/Mark pending or Delete. Completed entries remain until deleted and count toward the 30-entry limit. A full list drops new AI entries and keeps old ones. Locks, Restore my version and Undo work as in the other apps. Events are shared chat data.

An alarm follows the same Scene date/time as the top strip. Its Home badge counts events due in the story, not unread messages. Opening Calendar does not clear it: complete, edit or delete the event. No device-time alarms, background polling or system notifications are created. Alarms need both a date/day and a time. Explicit AM/PM or 24-hour times can be compared on the same stated day; matching time labels and valid ISO dates are also supported. Ambiguous values wait for clearer story time. Scene switches still control which clock values are available.

Keep `{{phone_format}}` as before. While Calendar is added and tracked, it gains compact event syntax and up to five pending events for continuity. No second AI is used. With all ten apps added, only the first nine have number shortcuts; Calendar still opens by click/tap or arrow keys and Enter.


## Closed-phone display (0.22.0)

Close the phone to see a small external display beside the existing phone artwork. It shows established Scene time, an envelope with your new-message count, and missed calls you have not read. A call recorded as x3 is one unread notice. Reading a conversation or opening Calls clears your corresponding count; other users keep their own counts.

Time follows the Scene Time switch and appears only when established. Removing Messages/Calls or switching their tracking off hides the corresponding count. Turning tracking off for the chat hides all external story information; no chat shows no story information. When there is nothing to show, the original compact launcher remains. Closed arrival notices use these counts instead of expanding a full phone-width strip.

Click/tap the display, or focus it and press Enter/Space, to open the phone as before. It has the same Open phone accessible label and uses the existing documented floating widget, including host dragging where supported. The protected sidebar toolbar and Reset are unchanged. Appearance CSS can style the external display; see STYLING.md. It does not use a device clock, polling, additional history fetches, new permissions or model calls.


## Linked story information (0.22.0)

Edit current Time, Date or Season in Scene. Weather, Calendar's current-story line, the top strip and closed display read those same saved fields, subject to their switches. A text's sent time, a past call time, a bank balance's as-of time and an appointment's scheduled time remain their own historical facts. Changing the current time never rewrites them.

Contacts use the confirmed contact book for phone/email, relationship and custom details. Calls, texts and emails match that contact by exact phone/email or full name, with explicit saved aliases supported. Duplicate addresses or aliases do not choose a contact, and first names are not guessed. Legacy embedded contact details still have a read fallback.

`{{phone_format}}` stays the preset line. In-scene contact status and confirmed details are now combined into one record instead of repeating the same person in separate status and detail lines. Main contacts do not send a full character card. A People note can omit an exact repeated fact from AI continuity while keeping its distinct context; the saved note and phone display stay intact. Separate macros still expand independently: use the all-in-one macro once, or the documented split pair, to avoid deliberately repeating sections in a preset.


## Prompt wording editor (0.22.0 v4)

In Advanced, open Prompt wording. **Blocks** groups editable prose by app; **Full prompt** shows the whole wording. Copy Default, name the copy, edit a block, then save. Both views edit the same wording. Preview shows the final generated text with protected syntax and safety rules. Existing 4,000-character total and ten-custom-wording limits still apply. Off app sections are not sent.

Setup still uses the saved connection you explicitly choose in its section. Selecting a connection and Review input are free; only Run setup makes the model request. Notes wording stays available when Contacts is removed.
