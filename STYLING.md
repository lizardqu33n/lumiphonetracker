# Compact Calls styling

0.20.2 keeps the latest Back/Home footer and cropped artwork. Calls uses one compact expanded action row; the visible Contact action retains the full View contact accessible label and tooltip. All values below are defined on .lpt-root.

| Variable | Default | Purpose |
| --- | --- | --- |
| --lpt-call-gap | half of --lpt-space | Compact gaps and vertical padding. |
| --lpt-call-padding | --lpt-space | Call-row side padding. |
| --lpt-call-target | --lpt-control-size | Expanded action click target, normally 44px. |
| --lpt-call-label-size | --lpt-small-font-size | Compact action label text. |
| --lpt-call-portrait-size | 32px | Portrait size in a call row. |
| --lpt-call-icon-size | 16px | Artwork beside expanded action labels. |

| Class | Purpose |
| --- | --- |
| .lpt-calls-top | Description and Add call control. |
| .lpt-call-summary | Clickable row with portrait, name, direction and time. |
| .lpt-call-info | Caller-name and metadata column. |
| .lpt-call-meta | Direction/count and time line. |
| .lpt-call-time | Stated call time. |
| .lpt-call-edited | Existing user-edit label. |
| .lpt-call-quick | Collapsed-row shortcuts. |
| .lpt-call-quick-btn | One collapsed-row shortcut button. |
| .lpt-call-footer | Expanded action grid. |
| .lpt-call-action | Message or Contact action. |
| .lpt-call-action-label | Compact visible action label. |
| .lpt-call-edit-actions | Inline Edit/Delete group without extra margins. |
| .lpt-call-direction.is-in / .is-out / .is-missed | Direction and repeat-count badge states. |
| .lpt-call[open] | Expanded call card. |

# Current icon fitting

In 0.20.1, all embedded bitmap icon families use tight transparent crops. 69 images were trimmed; the launcher was already tight. Canvas sizes are intentionally no longer uniform squares. Every visible and faint alpha pixel is preserved; no image is stretched or recolored. Existing CSS sizes, object-fit containment, button dimensions, class names and variables are unchanged by the crop. Transparent corners inside an artwork's bounding rectangle remain transparent.

The latest supplied flipphone UI revision is the working layout. The image audit and regeneration details are in dev/ICON-CROPS.json and scripts/trim-icons.py. Crop only the alpha-zero outer margins; do not use a brightness threshold or trim faint effects. User-uploaded portraits are not icon assets and are not cropped by this build step.

# Style your phone

## 0.19.0 sidebar change

The separate Connections/Tracker source section is removed. Setup wizard owns the connection picker. Existing phone styling, classes and opaque surfaces are unchanged.

| Class | Meaning |
| --- | --- |
| `lpt-setup-connection` | Saved-connection picker used only for the setup wizard. |
| `lpt-side-setup` | Existing setup accordion; now includes that picker. |

`lpt-side-source` and the automatic-source selector no longer render. Historical class/section descriptions below may refer to earlier releases. No new theme variables or inline styles were added.


## Per-chat activation

| Class | Purpose |
| --- | --- |
| `lpt-chat-toggle` | Home button to turn tracking on or off for this chat. Uses the existing button fonts/colors and gap variable. |
| `lpt-chat-off` | Short off-state explanation. |

No new color, font or size variables. Existing surfaces and protected sidebar controls are unchanged.


Version 0.12.0 keeps the compact story views and adds the read-only story strip plus a protected icon toolbar and compact sidebar. Existing phone custom CSS still overrides the defaults.

Version 0.10.1 bundles the supplied styles(1).css and sidebar.css as the default look: pastel tiles, plum outlines, heart markers and solid dark story surfaces. This default does not use the custom CSS character limit. Class names, navigation and tracker behavior are unchanged.

Open **sidebar > Phone > Appearance > Upload CSS files**. Choose `styles.css` for the phone and `sidebar.css` for the settings content. Files are UTF-8 CSS, up to 256 KB each, applied live and saved per user. Your saved custom CSS still overrides a new default after an update; it is not deleted automatically. To see the new default alone, use **Reset appearance** at the top of the Phone sidebar tab.

That single Reset and its confirmation stay outside the phone's Shadow DOM. Custom phone CSS cannot style them or escape the protected clipping area. Reset clears only appearance and reopens the phone without a page refresh, even after hostile CSS. It never deletes story data. If saving fails, the current view is restored and the sidebar tells you to try saving again.

All default rules are in [src/styles.css](src/styles.css). All declared --lpt- variables live on the same .lpt-root element. Some small decorative details are fixed CSS values; use the stable class selectors below to change those. There are no inline style attributes, external fonts, icon downloads or CDN requests. The frame, launcher and app content remain separate.

Version 0.8.1 embeds the new tight-cropped 88 x 128 transparent PNG unchanged. The default is **A: a transparent 50 x 50 launcher**, with artwork about 34 x 50, centered and touching top and bottom. It keeps its proportions, with no cropping, stretching or inner padding. Side space is required by the taller artwork's shape. Smooth scaling is used. Only the image has a soft drop shadow; the box has no background, border or box shadow, even on hover. PNG colors stay as drawn; the app PNGs retain their original colors.

The visible box in earlier versions came from `.lpt-launcher` in our stylesheet. Lumiverse's documented [chromeless float widget](https://docs.lumiverse.chat/frontend-api/ui-placement/#spindlefloatwidgetoptions) is already enabled and removes host background/border/shadow. No host-private selector or new API is used. Native desktop window behavior still needs a real-host check.

**B: taller artwork** is also possible with the CSS below. The art is about 38 x 55. Its invisible tap target stays 50 x 55: making the actual target only 38 pixels wide would shrink the existing tap area. There is no extra setting or control.

```css
.lpt-root { --lpt-launcher-size: 50px; }
.lpt-launcher { height: 55px; }
```

`.lpt-launcher-image` is the stable artwork class. The native button keeps the **Open phone** label, keyboard activation and a visible focus ring inside its bounds, so placement clipping cannot cut the ring off. The direct `.lpt-unread-badge` stays above the image and inside the target. Existing dragging and sidebar Reset protection are unchanged. The existing protected placement still clips to its own bounds; a large custom shadow can be cut off at those edges. Increasing shadow blur does not enlarge the tap area. Open phone screens, frame and cards remain opaque.

## Optional apps and PNG artwork (0.10.0)

The nine supplied 128 x 128 app PNGs are embedded in src/app-icons.ts. Home and
App Store use the same images, contained with normal smooth scaling and no
external loading. Home artwork defaults to 44px through --lpt-app-image-size;
sidebar artwork uses its own 22px rule in sidebar.css. PNG colors do not inherit
currentColor; the general accent variable still recolors labels, badges and
other controls. The separate launcher art/fit is unchanged.

Calls, Email and Bank reuse the existing opaque screen/card variables. They have
no separate color theme. Record editors reuse the existing form/edit/delete
classes. Calls has no dialing action; Email has no compose, send or reply action.
All email body/subject content is literal text, including URL-looking text.

| Class | What it is |
| --- | --- |
| `.lpt-app-image` | Embedded app PNG on Home or in App Store. |
| `.lpt-activity` | Shared opaque optional-app screen container. |
| `.lpt-calls` | Calls screen. |
| `.lpt-call` | One call record card. |
| `.lpt-muted` | Optional known time/recipient metadata text in the new apps. |
| `.lpt-call-direction` | Incoming, Outgoing or Missed label. |
| `.lpt-email.lpt-activity` | Email inbox screen. |
| `.lpt-email.lpt-card` | Expandable stored email card. |
| `.lpt-email-summary` | Sender/subject/time row that opens the email. |
| `.lpt-email-from` | Literal sender name or address. |
| `.lpt-email-subject` | Literal subject. |
| `.lpt-email-body` | Plain body text with preserved line breaks and no links/HTML. |
| `.lpt-email-unread` | Personal unread label on one email. |
| `.lpt-bank` | Bank screen. |
| `.lpt-bank-account` | Account and its last stated balance. |
| `.lpt-bank-balance` | Balance or Last stated amount, without calculation. |
| `.lpt-bank-time` | Known as-of time. |
| `.lpt-bank-transaction` | One recent transaction card. |
| `.lpt-transaction-amount` | Literal transaction amount. |

The existing `.lpt-unread-badge` also shows personal missed-call and email counts.
No new navigation tabs or Settings screen are added. New App Store entries start
removed; removed data stays saved. Shared story data/settings and personal
receipts/appearance/dismissals follow [the shared-data workflow](docs/SIMPLE-WORKFLOW.md).

## Sidebar settings (0.12.0)

All settings are now in the existing **Phone** sidebar. Only App Store opens by
default. The scope is visible in each section heading. The phone keeps story
screens, editing, replies and dismissible descriptions, plus `.lpt-home-hint`.
Home has only added apps; it has no Settings or App Store icon.

Sidebar rules live in [src/sidebar.css](src/sidebar.css), outside the phone's
Shadow DOM. The phone CSS editor cannot style the sidebar, its controls or Reset.
Do not put sidebar rules in that editor; it intentionally changes only the phone.
The sidebar follows documented host theme colors. It uses native labeled
checkbox chips with visible checked states. No documented chip component exists
in the checked shared-components contract, so no private shared-switch children
are styled. Only the body below the toolbar/results scrolls. The CSS editor is
collapsed inside Appearance; only one outer section opens at a time.

| Sidebar class | What it is |
| --- | --- |
| `.lpt-sidebar` | Protected sidebar layout root with its own --lpt-side- variables. |
| `.lpt-sidebar-settings` | Chat label and the five collapsible sections. |
| `.lpt-recovery-actions` | Sticky Open / Refresh / Reset area. |
| `.lpt-recovery-action` | Legacy selector, no longer emitted: results are below the shared toolbar. |
| `.lpt-recovery-button` | Top action button. |
| `.lpt-recovery-status` | Short confirmation or recovery explanation. |
| `.lpt-refresh-result` | Refresh result, kept with the top Refresh button. |
| `.lpt-side-chat` | Name of the chat these settings affect, or the no-chat message. |
| `.lpt-side-section` | Collapsible section. |
| `.lpt-side-summary` | Section title and visible scope label. |
| `.lpt-side-apps` | App Store, the only section expanded initially. |
| `.lpt-side-tracking` | Grouped field switches for this chat. |
| `.lpt-side-source` | Main AI / Helper AI controls for this chat. |
| `.lpt-side-appearance` | User-wide live phone CSS editor. |
| `.lpt-side-advanced` | Existing numeric settings and two optional AI switches. |
| `.lpt-store-row` | Built-in app row, identified by data-store-app. |
| `.lpt-store-icon` | Container for the bundled app PNG, with no external loading. |
| `.lpt-store-name` | App's plain name. |
| `.lpt-store-added` | Legacy selector, no longer emitted: redundant pill removed. |
| `.lpt-store-button` | Add or Remove button. |
| `.lpt-side-group` | Group of tracking switches for one app. |
| `.lpt-side-legend` | App name above its switches. |
| `.lpt-side-setting` | One switch or numeric setting, identified by data-setting. |
| `.lpt-side-label` | Label and short explanation. |
| `.lpt-side-title` | Short setting name. |
| `.lpt-side-help` | One-sentence explanation. |
| `.lpt-side-switch` | Legacy selector, no longer emitted: chips use native inputs. |
| `.lpt-side-checkbox` | Native checked-state input for tracking chips and safety settings. |
| `.lpt-side-number` | Existing bounded whole-number input. |
| `.lpt-helper-source` | Moved Main AI / Helper AI picker. |
| `.lpt-helper-connection` | Moved saved-connection picker. |
| `.lpt-sidebar-css` | Moved live phone CSS text area. |
| `.lpt-side-status` | Save result or CSS validation message. |

The old `.lpt-settings`, `.lpt-settings-group`, `.lpt-setting*`, `.lpt-toggle`,
`.lpt-number`, `.lpt-advanced`, `.lpt-custom-css`, `.lpt-css-editor` and
`.lpt-helper-settings` entries below are legacy stylesheet hooks; there is no
phone Settings screen using them. `.lpt-update-now` remains the Refresh button's
compatibility class, now in the sidebar. The standard phone editor, card, form
and button classes still apply to story controls inside the phone.

## Variables

Phone defaults live on `.lpt-root` in src/styles.css. The attached theme uses
explicit pastel/dark colors rather than changing with the host palette. All
story surfaces are opaque; launcher transparency is intentional. A gloss or
checker pattern sits on a solid base. System fonts are named locally, never downloaded.
The optional plain-dark override is included as a comment at the end of styles.css.

| Variable | Default | What it changes |
| --- | --- | --- |
| `--lpt-outline` | `#420642` | Phone outline. |
| `--lpt-lilac-1` | `#dec6f6` | Lilac palette shade 1, used by pastel surfaces. |
| `--lpt-lilac-2` | `#d2aef6` | Lilac palette shade 2, used by pastel surfaces. |
| `--lpt-lilac-3` | `#c696f6` | Lilac palette shade 3, used by pastel surfaces. |
| `--lpt-pink-1` | `#f6a2d2` | Pink palette shade 1, used by buttons and tiles. |
| `--lpt-pink-2` | `#f67ec6` | Pink palette shade 2, used by buttons and tiles. |
| `--lpt-blue` | `#a2d2f6` | Phone blue. |
| `--lpt-yellow` | `#f6de8a` | Phone yellow. |
| `--lpt-hot-pink` | `#c2187f` | Phone hot pink. |
| `--lpt-phone-bg` | `#1f0f2e` | Solid dark outer phone frame. |
| `--lpt-screen-bg` | `#261338` | Opaque Home/app/header/scroll area behind cards. |
| `--lpt-card-bg` | `#2e1743` | Slightly different solid card and section background. |
| `--lpt-elevated-bg` | `#3d2059` | Solid raised surfaces and hover fills. |
| `--lpt-fill` | `var(--lpt-screen-bg)` | Compatibility background token following the screen color. |
| `--lpt-subtle` | `var(--lpt-card-bg)` | Compatibility secondary token following the card color. |
| `--lpt-text` | `#f7ecff` | Main text color. |
| `--lpt-muted` | `#cdb4ee` | Secondary text color. |
| `--lpt-on-pastel` | `#420642` | Phone on pastel. |
| `--lpt-on-pastel-soft` | `#4a1260` | Phone on pastel soft. |
| `--lpt-accent` | `var(--lpt-pink-2)` | Highlights and selected controls. |
| `--lpt-accent-text` | `#420642` | Text on accent-colored buttons. |
| `--lpt-focus-color` | `#f6de8a` | Phone focus color. |
| `--lpt-border` | `#5b3a85` | Normal plum borders. |
| `--lpt-hover-border` | `var(--lpt-lilac-3)` | Lighter hover borders. |
| `--lpt-frame-edge` | `var(--lpt-lilac-1)` | Phone frame edge and inset highlight. |
| `--lpt-card-outline` | `var(--lpt-lilac-2)` | Phone card outline. |
| `--lpt-shadow-hard` | `#4b2478` | Phone shadow hard. |
| `--lpt-gloss` | `linear-gradient(180deg, rgba(255, 255, 255, 0.6) 0, rgba(255, 255, 255, 0.22) 48%, rgba(255, 255, 255, 0) 50%, rgba(255, 255, 255, 0) 100%)` | Phone gloss. |
| `--lpt-notch-bg` | `var(--lpt-outline)` | Top notch pill background. |
| `--lpt-notch-width` | `76px` | Top notch pill width. |
| `--lpt-notch-height` | `18px` | Top notch pill height. |
| `--lpt-home-bar-width` | `112px` | Bottom decorative home bar width. |
| `--lpt-home-bar-height` | `5px` | Bottom decorative home bar thickness. |
| `--lpt-home-bar-color` | `var(--lpt-lilac-3)` | Bottom decorative home bar color. |
| `--lpt-wallpaper-a` | `#261338` | Phone wallpaper a. |
| `--lpt-wallpaper-b` | `#2d1843` | Phone wallpaper b. |
| `--lpt-wallpaper-size` | `28px` | Phone wallpaper size. |
| `--lpt-tint-scene` | `var(--lpt-lilac-2)` | Scene Home icon color and tinted tile fill. |
| `--lpt-tint-weather` | `var(--lpt-blue)` | Weather Home icon color and tinted tile fill. |
| `--lpt-tint-locations` | `var(--lpt-yellow)` | Locations Home icon color and tinted tile fill. |
| `--lpt-tint-notes` | `var(--lpt-pink-1)` | Notes Home icon color and tinted tile fill. |
| `--lpt-tint-contacts` | `var(--lpt-lilac-1)` | Contacts Home icon color and tinted tile fill. |
| `--lpt-tint-messages` | `var(--lpt-blue)` | Messages Home icon color and tinted tile fill. |
| `--lpt-tint-settings` | `var(--lpt-lilac-1)` | Settings Home icon color and tinted tile fill. |
| `--lpt-tint-calls` | `var(--lpt-yellow)` | Phone tint calls. |
| `--lpt-tint-email` | `var(--lpt-pink-1)` | Phone tint email. |
| `--lpt-tint-bank` | `var(--lpt-lilac-2)` | Phone tint bank. |
| `--lpt-btn-bg` | `var(--lpt-lilac-2)` | Phone btn bg. |
| `--lpt-btn-soft-bg` | `var(--lpt-lilac-1)` | Phone btn soft bg. |
| `--lpt-btn-primary-bg` | `var(--lpt-pink-2)` | Phone btn primary bg. |
| `--lpt-btn-text` | `var(--lpt-on-pastel)` | Phone btn text. |
| `--lpt-btn-edge` | `var(--lpt-outline)` | Phone btn edge. |
| `--lpt-btn-hover-mix` | `#ffffff` | Phone btn hover mix. |
| `--lpt-input-bg` | `#f7ecff` | Phone input bg. |
| `--lpt-input-text` | `#420642` | Phone input text. |
| `--lpt-input-placeholder` | `#6a3d85` | Phone input placeholder. |
| `--lpt-input-border` | `var(--lpt-lilac-3)` | Phone input border. |
| `--lpt-pill-bg` | `var(--lpt-blue)` | Phone pill bg. |
| `--lpt-marker-bg` | `var(--lpt-yellow)` | Phone marker bg. |
| `--lpt-pill-text` | `var(--lpt-on-pastel)` | Phone pill text. |
| `--lpt-pill-edge` | `var(--lpt-outline)` | Phone pill edge. |
| `--lpt-badge-bg` | `var(--lpt-hot-pink)` | Phone badge bg. |
| `--lpt-badge-text` | `#ffffff` | Phone badge text. |
| `--lpt-badge-edge` | `var(--lpt-outline)` | Phone badge edge. |
| `--lpt-badge-ring` | `#f7ecff` | Phone badge ring. |
| `--lpt-bubble-in-bg` | `var(--lpt-blue)` | Incoming message bubble background. |
| `--lpt-bubble-in-text` | `var(--lpt-on-pastel)` | Phone bubble in text. |
| `--lpt-bubble-in-border` | `var(--lpt-outline)` | Phone bubble in border. |
| `--lpt-bubble-out-bg` | `var(--lpt-pink-1)` | Outgoing message bubble background. |
| `--lpt-bubble-out-text` | `var(--lpt-on-pastel)` | Phone bubble out text. |
| `--lpt-bubble-out-border` | `var(--lpt-outline)` | Outgoing message bubble border. |
| `--lpt-bubble-muted` | `var(--lpt-on-pastel-soft)` | Phone bubble muted. |
| `--lpt-bubble-radius` | `20px` | Message bubble corner radius; lower sender-side corner is smaller. |
| `--lpt-marker-closed` | Embedded unselected PNG | Closed/unselected heart artwork. |
| `--lpt-marker-open` | Embedded selected PNG | Open/selected heart artwork. |
| `--lpt-sparkle-glyph` | `"✦"` | Phone sparkle glyph. |
| `--lpt-empty-glyph` | `"♡"` | Phone empty glyph. |
| `--lpt-marker-color` | `var(--lpt-pink-1)` | Phone marker color. |
| `--lpt-toggle-width` | `52px` | Pill switch width. |
| `--lpt-toggle-height` | `30px` | Pill switch height and thumb size basis. |
| `--lpt-toggle-thumb` | `#ffffff` | Checked switch thumb color. |
| `--lpt-toggle-off-bg` | `#3d2059` | Phone toggle off bg. |
| `--lpt-toggle-off-thumb` | `var(--lpt-lilac-1)` | Phone toggle off thumb. |
| `--lpt-radius` | `14px` | Small corners, following Lumiverse. |
| `--lpt-card-radius` | `20px` | Cards, forms, notices and section corners. |
| `--lpt-icon-radius` | `22px` | Home icon tile corners. |
| `--lpt-frame-radius` | `44px` | Outer phone/window corners. |
| `--lpt-space` | `8px` | Base spacing unit; other gaps are multiples. |
| `--lpt-font` | `ui-rounded, "SF Pro Rounded", "Hiragino Maru Gothic ProN", "Arial Rounded MT Bold", "Varela Round", system-ui, sans-serif` | Font family, inherited from Lumiverse. |
| `--lpt-font-size` | `14px` | Normal text size. |
| `--lpt-small-font-size` | `12px` | Labels, descriptions and markers. |
| `--lpt-title-size` | `19px` | App heading size. |
| `--lpt-location-size` | `24px` | Large Scene location text. |
| `--lpt-weight` | `500` | Normal text weight. |
| `--lpt-strong-weight` | `750` | Heading and emphasized text weight. |
| `--lpt-line-height` | `1.45` | Line spacing multiplier. |
| `--lpt-width` | `356px` | Preferred open-phone width, clamped to screen. |
| `--lpt-height` | `620px` | Preferred open-phone height, clamped to screen. |
| `--lpt-launcher-size` | `50px` | Square launcher size; image fills its height with contained proportions. |
| `--lpt-launcher-min-size` | `50px` | Minimum width and height, preserving the original tap target. Avoid lowering below 44px. |
| `--lpt-launcher-shadow-color` | `rgba(31, 15, 46, 0.6)` | Soft shadow color behind the PNG only. |
| `--lpt-launcher-shadow-blur` | `3px` | Image shadow softness; large values may be clipped at placement edges. |
| `--lpt-launcher-shadow-y` | `2px` | Image shadow vertical offset. |
| `--lpt-icon-size` | `26px` | Icon artwork size. |
| `--lpt-app-image-size` | `44px` | Contained Home app PNG size; sidebar has an independent 22px host style. |
| `--lpt-app-tile-size` | `66px` | Home icon tile width and height; separate from SVG artwork size. |
| `--lpt-icon-stroke-size` | `2px` | Icon line thickness. |
| `--lpt-control-size` | `44px` | Minimum button/input height. |
| `--lpt-border-size` | `2px` | Normal border thickness. |
| `--lpt-card-border-size` | `3px` | Phone card border size. |
| `--lpt-frame-border-size` | `4px` | Outer frame border thickness. |
| `--lpt-focus-size` | `3px` | Keyboard focus outline thickness and offset. |
| `--lpt-opacity-disabled` | `0.55` | Disabled control opacity. |
| `--lpt-grid-columns` | `3` | Home icon columns. |
| `--lpt-max-label-width` | `17rem` | Legacy phone settings label width; sidebar does not use this token. |
| `--lpt-shadow` | `0 5px 0 0 var(--lpt-shadow-hard), 0 16px 26px -10px rgba(10, 3, 20, 0.6), inset 0 4px 0 0 rgba(255, 255, 255, 0.4), inset 0 -3px 0 0 rgba(66, 6, 66, 0.55)` | Layered outer phone shadow and inset frame highlight; does not affect launcher. |
| `--lpt-icon-fill` | `var(--lpt-lilac-2)` | Fallback tile fill; per-app tint rules take priority on Home. |
| `--lpt-transition` | `140ms cubic-bezier(0.22, 1, 0.36, 1)` | Hover, press and switch animation timing. |

Sidebar defaults live on `.lpt-sidebar` in src/sidebar.css. Text, backgrounds
and recovery controls continue to follow the existing host theme sources; pastel
accents have the explicit defaults below. The phone CSS upload cannot reach them.
Upload sidebar.css to change the settings content; the protected toolbar keeps its bundled defaults.

| Variable | Default | What it changes |
| --- | --- | --- |
| `--lpt-side-outline` | `#420642` | Sidebar outline. |
| `--lpt-side-btn-bg` | `#d2aef6` | Fill of Add/Remove buttons and checked chips. |
| `--lpt-side-btn-hover-bg` | `#dec6f6` | Add/Remove button hover fill. |
| `--lpt-side-btn-text` | `#420642` | Text on pastel buttons and checked chips. |
| `--lpt-side-focus` | `var(--lumiverse-accent,#f6de8a)` | Keyboard focus ring, using the host accent. |
| `--lpt-side-bg` | `#19171f` | Opaque sidebar/toolbar background; follows host fill RGB when supported. |
| `--lpt-side-border` | `var(--lumiverse-border,ButtonBorder)` | Sidebar border. |
| `--lpt-side-text` | `var(--lumiverse-text,CanvasText)` | Sidebar text. |
| `--lpt-side-muted` | `var(--lumiverse-text-muted,GrayText)` | Sidebar muted. |
| `--lpt-side-gap` | `6px` | Sidebar gap. |
| `--lpt-side-space` | `10px` | Padding inside the scrolling settings body. |
| `--lpt-side-radius` | `12px` | Sidebar radius. |
| `--lpt-side-font-size` | `12px` | Sidebar font size. |
| `--lpt-side-scope-size` | `10px` | Size of This chat / All my chats scope labels. |
| `--lpt-side-toolbar-icon` | `32px` | Sidebar toolbar icon. |
| `--lpt-side-section-icon` | `24px` | Sidebar section icon. |
| `--lpt-side-app-icon` | `28px` | Sidebar app icon. |
| `--lpt-side-target` | `44px` | Minimum tap-target size. |

## Stable classes

These remain the existing UI hooks, not extra screens or settings. `.lpt-root[data-open="true"]` selects the open phone. Home buttons have `data-app="Scene"` and the other exact app names. Notes sections have `data-section="people"`, `items`, `rules`, `plots` or `misc`. `[open]` selects expanded details. The frame notch and home bar are decorative pseudo-elements, not new controls.

| Class | What it is |
| --- | --- |
| `.lpt-absent` | Legacy selector, no longer emitted; Contacts are flat inline rows. |
| `.lpt-actions` | Inline row of action buttons. |
| `.lpt-add` | Add contact, place or note button. |
| `.lpt-add-draft` | Add to draft button; never sends a message. |
| `.lpt-advanced` | Collapsed Advanced settings. |
| `.lpt-app-button` | A labelled Home app button. |
| `.lpt-app-icon` | Tinted Home tile with currentColor SVG artwork; each app has its own tint variable. |
| `.lpt-app-label` | Text below a Home icon. |
| `.lpt-back` | Back to Home button. |
| `.lpt-button` | General Edit button. |
| `.lpt-cancel` | Cancel an edit or deletion. |
| `.lpt-card` | Shared expandable card frame. |
| `.lpt-card-body` | Expanded card contents. |
| `.lpt-card-subtitle` | Roles, presence or last-seen line. |
| `.lpt-card-title` | Contact or place name. |
| `.lpt-close` | Close phone button. |
| `.lpt-contact` | One character card. |
| `.lpt-contacts` | Contacts app content. |
| `.lpt-content` | Scrollable app area, separate from the outer frame. |
| `.lpt-conversation` | Expandable sender conversation, with data-conversation holding the normalized recipient/sender key. |
| `.lpt-counter` | Notes section count and limit. |
| `.lpt-css-editor` | Retired phone text-editor class; no longer rendered. |
| `.lpt-custom-css` | Retired in-phone Custom CSS section; no longer rendered. |
| `.lpt-delete` | Delete button and its inline confirmation. |
| `.lpt-description` | Dismissible one-line app explanation. |
| `.lpt-description-text` | Explanation text. |
| `.lpt-dismiss` | Dismiss explanation or saved-data notice. |
| `.lpt-empty` | Honest empty/off/no-chat explanation. |
| `.lpt-error` | Save or CSS error line. |
| `.lpt-field` | Tappable Scene, Weather or Contact field. |
| `.lpt-field-label` | Short field label. |
| `.lpt-field-value` | Field contents. |
| `.lpt-form` | Inline add/edit form. |
| `.lpt-frame` | Outer phone frame; ::before draws the notch and ::after draws the home bar. |
| `.lpt-header` | App heading with back and close buttons. |
| `.lpt-heading` | Current app title. |
| `.lpt-help` | Short form/settings help. |
| `.lpt-helper-connection` | Saved-connection picker, shown for Helper AI. |
| `.lpt-helper-settings` | Tracker source group in the existing Settings app. |
| `.lpt-helper-source` | Main AI / Helper AI selector. |
| `.lpt-home-hint` | Persistent dismissible Home hint directing users to the Phone sidebar. |
| `.lpt-home` | Home icon grid. |
| `.lpt-icon` | SVG icon artwork. |
| `.lpt-icon-path` | Line shapes within the SVG icon. |
| `.lpt-incoming` | Left-aligned incoming message bubble. |
| `.lpt-input` | Single-line text input. |
| `.lpt-island` | Protected host-side holder of the shadow root (not custom-styled). |
| `.lpt-label` | Form input label. |
| `.lpt-launcher` | Transparent native launcher button; minimum 50px target, inside focus ring and overlaid badges. |
| `.lpt-launcher-image` | Embedded 88 x 128 PNG; contained proportions, image-only drop shadow, smooth scaling and no pointer interception. |
| `.lpt-location` | Large exact-location field in Scene. |
| `.lpt-locations` | Locations app content. |
| `.lpt-manual-tag` | Read-only escaped tag for manual copy when composer drafting is unsupported. |
| `.lpt-marker` | Edited, inferred, user-added, Updated or Current marker. |
| `.lpt-messages` | Actual Messages app content. |
| `.lpt-note` | One expandable Notes card. |
| `.lpt-note-full` | Full note text after expansion. |
| `.lpt-note-line` | Single terse note summary, ellipsis if needed. |
| `.lpt-note-section` | One of five Notes sections. |
| `.lpt-notes` | Notes app content. |
| `.lpt-notice` | Dismissible capacity notice. |
| `.lpt-notice-text` | Capacity notice contents. |
| `.lpt-number` | Advanced whole-number input. |
| `.lpt-open-texts` | Contact button opening that sender in Messages, with its unread badge. |
| `.lpt-option` | Theme-colored native picker option. |
| `.lpt-outgoing` | Right-aligned outgoing message bubble. |
| `.lpt-place` | One saved Location card. |
| `.lpt-place-description` | Expanded Location description or relation. |
| `.lpt-present-list` | Names-only Here now list, displayed as small name pills. |
| `.lpt-present-name` | One name pill in Here now. |
| `.lpt-recovery-actions` | Protected sidebar row with Open phone and the single Reset appearance button. |
| `.lpt-recovery-button` | Protected Reset/Open button outside custom styling. |
| `.lpt-recovery-panel` | Protected Phone sidebar recovery entry. |
| `.lpt-recovery-status` | Protected reset/load status text. |
| `.lpt-reply` | Inline conversation reply form. |
| `.lpt-reply-input` | Unsent reply text box. |
| `.lpt-reply-status` | Draft success, unavailable or wrong-chat explanation. |
| `.lpt-resolved` | Collapsed resolved plots group. |
| `.lpt-root` | Single customizable root containing all --lpt- defaults. |
| `.lpt-save` | Save edit button. |
| `.lpt-scene` | Scene app content. |
| `.lpt-section` | Shared spacing for a group. |
| `.lpt-section-body` | Expanded Notes section content. |
| `.lpt-section-header` | Notes heading, counter and Add row. |
| `.lpt-section-title` | Group heading text. |
| `.lpt-setting` | One grouped Settings row. |
| `.lpt-setting-description` | One-line switch/number explanation. |
| `.lpt-setting-label` | Short setting name. |
| `.lpt-setting-text` | Setting label and description together. |
| `.lpt-settings` | Settings app content. |
| `.lpt-settings-group` | One app's group of switches. |
| `.lpt-size-probe` | Invisible preferred-size measurement; normally leave alone. |
| `.lpt-speaker` | Original speaker element, kept for compatibility but hidden by this design. |
| `.lpt-status` | Non-blocking save status. |
| `.lpt-summary` | Expandable card or section heading. |
| `.lpt-text-body` | Actual plain text content, with line breaks preserved. |
| `.lpt-text-list` | Chronological messages within a sender conversation. |
| `.lpt-text-message` | One text with sender, body and optional established time. |
| `.lpt-text-notice` | Brief new-text notice, including when the phone is closed. |
| `.lpt-text-sender` | Sender label in group threads only; outgoing says You. |
| `.lpt-text-time` | Story-supplied text timestamp; absent if unknown. |
| `.lpt-textarea` | Multi-line edit field. |
| `.lpt-toggle` | Native checkbox styled as a pill switch; its checked behavior is unchanged. |
| `.lpt-transport` | Protected host layout wrapper (not custom-styled). |
| `.lpt-unread-badge` | Unread number on Messages, each conversation and Contact Open texts. |
| `.lpt-update-now` | Refresh tracker button in both modes; existing class kept, disabled while busy. |
| `.lpt-refresh-result` | Short refresh result: Refreshed or a safe failure category. |
| `.lpt-viewport` | Protected clipping boundary (not custom-styled). |
| `.lpt-weather` | Weather app content. |
| `.lpt-wider` | Wider location or removed-attire secondary line. |

| Class | What it is |
| --- | --- |
| `.lpt-side-scope` | Small per-chat or all-my-chats scope label. |

## Compact views and portraits (0.11.0)

The portrait and thread rules are grouped at the end of src/styles.css. All new
colors, sizes and spacing tokens are on `.lpt-root`; no inline styles are added.
Phone CSS cannot reach the protected sidebar Reset. Persona image data is never
stored in styles or shared chat data; custom contact portraits are shared chat data.

| Variable | Default | What it changes |
| --- | --- | --- |
| `--lpt-portrait-size` | `42px` | Portrait diameter in Contacts, rows and thread headers. |
| `--lpt-portrait-radius` | `50%` | Portrait shape; 50% is a circle. |
| `--lpt-bubble-max-width` | `85%` | Maximum bubble width within a thread. |
| `--lpt-composer-font-size` | `16px` | Reply text size; defaults to 16px for mobile readability. |
| `--lpt-portrait-text` | `var(--lpt-on-pastel)` | Initial-letter color. |
| `--lpt-portrait-tone-0` | `var(--lpt-lilac-2)` | Name-derived initial palette shade 0. |
| `--lpt-portrait-tone-1` | `var(--lpt-pink-1)` | Name-derived initial palette shade 1. |
| `--lpt-portrait-tone-2` | `var(--lpt-blue)` | Name-derived initial palette shade 2. |
| `--lpt-portrait-tone-3` | `var(--lpt-yellow)` | Name-derived initial palette shade 3. |
| `--lpt-portrait-tone-4` | `var(--lpt-lilac-1)` | Name-derived initial palette shade 4. |
| `--lpt-thread-gap` | `12px` | Space between separate sender groups. |
| `--lpt-bubble-gap` | `3px` | Small gap between consecutive texts from one sender. |
| `--lpt-thread-row-padding` | `10px` | Padding in compact Contacts and conversation rows. |
| `--lpt-composer-max-lines` | `4` | Reply editor visual line limit. |
| `--lpt-composer-padding` | `8px` | Composer and hint padding. |

| Class | What it is |
| --- | --- |
| `.lpt-scene-when` | One compact row for the existing Time and Date fields. |
| `.lpt-contact-copy` | Name, roles and Here now/Last seen text beside a contact portrait. |
| `.lpt-portrait` | Fixed-size portrait circle with safe initial fallback. |
| `.lpt-portrait-initial` | Name initial displayed when no image is available. |
| `.lpt-portrait-image` | Validated raster image, cropped to fill the portrait. |
| `.lpt-portrait-controls` | Portrait preview, Change portrait and Remove in contact edit. |
| `.lpt-portrait-status` | Small Save-to-apply portrait confirmation in contact edit. |
| `.lpt-portrait-file` | Native raster-only file input opened by Change portrait. |
| `.lpt-change-portrait` | Change portrait button. |
| `.lpt-remove-portrait` | Remove custom portrait button. |
| `.lpt-conversations` | Newest-first conversation list. |
| `.lpt-thread-row` | Portrait, name, preview, known time and badge button. |
| `.lpt-thread-copy` | Flexible name/preview area in a list row. |
| `.lpt-thread-preview` | Single line with ellipsis for the latest message. |
| `.lpt-thread-time` | Known story time beside a conversation preview. |
| `.lpt-thread` | Open text thread, laid out above its docked composer. |
| `.lpt-thread-header` | Back, portrait and thread name. |
| `.lpt-thread-back` | Back to Messages list button. |
| `.lpt-thread-name` | Direct contact or established group name. |
| `.lpt-text-continuation` | Tighter spacing for a consecutive text from the same sender. |
| `.lpt-text-date` | Solid separator for an established story date. |
| `.lpt-draft-hint` | Small personal, dismissible no-send explanation above the composer. |
| `.lpt-reply-label` | Compact accessible reply label and growing input. |
| `.lpt-portrait-tone-0` | Deterministic initial-circle palette choice 0; no inline colors. |
| `.lpt-portrait-tone-1` | Deterministic initial-circle palette choice 1; no inline colors. |
| `.lpt-portrait-tone-2` | Deterministic initial-circle palette choice 2; no inline colors. |
| `.lpt-portrait-tone-3` | Deterministic initial-circle palette choice 3; no inline colors. |
| `.lpt-portrait-tone-4` | Deterministic initial-circle palette choice 4; no inline colors. |

Existing classes keep these roles: `.lpt-conversation` is now a list-row button,
`.lpt-reply` is the docked form, `.lpt-reply-input` grows from one to four lines,
`.lpt-text-list` scrolls independently, `.lpt-incoming` aligns left, and
`.lpt-outgoing` aligns right. `.lpt-text-sender` appears only in explicit group
threads. `.lpt-text-time` is small and absent for unknown times. The old
`.lpt-absent` wrapper is no longer emitted; each Contact expands inline.
`.lpt-content[data-thread="true"]` switches only the open thread into a fixed
flex layout so its composer stays below the scrolling bubbles. The native
rows property controls textarea growth without inline styles.

## Story strip and sidebar toolbar (0.12.0)

The phone strip uses `--lpt-strip-size: 12px` and `--lpt-strip-space: 6px` on
`.lpt-root`, plus existing muted text/screen background tokens. It displays the
same Scene cells and switches, with no second saved clock. Home's old title is
hidden; Close stays. All app headings and existing navigation remain.

| Variable | Default | What it changes |
| --- | --- | --- |
| `--lpt-strip-size` | `12px` | Story time/date text size. |
| `--lpt-strip-space` | `6px` | Strip vertical padding on app screens. |

| Class | What it is |
| --- | --- |
| `.lpt-sidebar-mount` | Class on the documented drawer root; removes root padding without host-private selectors. |
| `.lpt-sidebar-scroll` | The only settings scroll area, below toolbar and results. |
| `.lpt-toolbar-button` | Protected native Open/Refresh/Reset button, at least 44px. |
| `.lpt-toolbar-icon` | Embedded 64px PNG displayed at 32px. |
| `.lpt-toolbar-label` | Short action caption shown in narrow drawers. |
| `.lpt-toolbar-tooltip` | Hover/focus action text, bounded to the sidebar width. |
| `.lpt-toolbar-results` | Normal-flow short result line, cleared after five seconds. |
| `.lpt-side-icon` | Decorative embedded section PNG displayed at 24px. |
| `.lpt-side-heading` | Plain one-line section title. |
| `.lpt-store-grid` | Responsive nine-app grid; three, two or one column according to width. |
| `.lpt-toggle-chip` | One native checked-state field chip for an added app. |
| `.lpt-safety-setting` | Existing safety switch with a visible hint underneath. |
| `.lpt-side-numbers` | Two-column Advanced numeric settings layout. |
| `.lpt-side-css-collapse` | Inner collapsed CSS file uploads inside Appearance. |
| `.lpt-side-css-summary` | Keyboard-accessible Upload CSS files heading. |
| `.lpt-story-strip` | Single read-only story time/date element; hidden when empty. |

The eight sidebar PNGs add 46,981 raw bytes / 62,828 data-URI characters.
They never load externally and use smooth scaling. On/Off is also visible in
native checkbox glyphs, not color alone. The 44px toolbar and native title bar
are separate from the scrolling content; result messages occupy their own line.
At drawer widths below 340px, action captions appear; below 240px the toolbar can
wrap to two columns, keeping targets and labels. The app grid becomes one column
below 220px, so narrow drawers may scroll. The protected Reset never scrolls away.
Phone custom CSS cannot recolor these sidebar elements; change src/sidebar.css
to change the bundled sidebar defaults. No extra appearance settings are added.

## Emoji (0.13.0)

The supplied full-cell artwork is embedded as smaller optimized PNGs with RGBA transparency. Emoji and contact controls fit within 64px; weather is 192px. CSS uses the existing dimensions and sharp pixel scaling. Enlarging these assets far above the defaults reveals less detail than the original high-resolution source cells. No backgrounds, trimming or new CSS variables were added. Only the picker surface
gets a solid existing card background. Inline images use nearest-neighbor pixel
scaling; no external image, background or inline style is introduced. Unknown
shortcodes stay text. Editors/CSS input remain literal, not image-rendered.

| Variable on .lpt-root | Default | What it changes |
| --- | --- | --- |
| `--lpt-emoji-size` | `24px` | Inline emoji display size. |
| `--lpt-emoji-picker-size` | `32px` | Emoji image size inside picker choices. |
| `--lpt-emoji-picker-max` | `260px` | Picker scroll-window maximum height, also bounded by thread space. |
| `--lpt-emoji-gap` | `4px` | Picker/control padding and grid gaps. |

| Class | What it is |
| --- | --- |
| `.lpt-emoji` | Safe static PNG substituted for a known shortcode; transparent, pixelated scaling. |
| `.lpt-emoji-toggle` | Choose emoji button next to Add to draft. |
| `.lpt-emoji-picker` | Opaque nonmodal, scrollable picker above the composer. |
| `.lpt-emoji-header` | Picker title, current name tooltip and Close. |
| `.lpt-emoji-title` | Plain Emoji heading. |
| `.lpt-emoji-close` | Close picker control. |
| `.lpt-emoji-grid` | Responsive grid of minimum 44px choices. |
| `.lpt-emoji-option` | One named emoji button, with data-emoji set to the exact name. |
| `.lpt-emoji-tooltip` | Current hovered/focused name in the picker header; never clipped at cell edges. |

The composer now has input, Emoji and Add to draft columns. The thread is a size
container so the picker can be bounded without inline styles. Its surface uses
--lpt-card-bg and existing border/focus tokens; protected sidebar Reset is unchanged.

## CSS file examples

Change the main accent and the Messages Home tint:

```css
.lpt-root {
  --lpt-accent: #78c6b2;
  --lpt-accent-text: #102521;
  --lpt-tint-messages: #78c6b2;
  --lpt-btn-primary-bg: #78c6b2;
  --lpt-badge-bg: #78c6b2;
}
```

The repeat-count editor reuses `.lpt-form`, `.lpt-label` and `.lpt-input`; the direction/count label reuses `.lpt-call-direction`. No new class is needed for counts.

App tints are independent. Change their --lpt-tint- variables to recolor other Home icons; --lpt-accent controls general accents; buttons and badges have their own color variables. Legacy Lucide geometry remains attributed; current Home/App Store art uses the supplied PNGs. [Icon attribution](THIRD-PARTY-NOTICES.md).

Make the phone bigger:

```css
.lpt-root {
  --lpt-width: 390px;
  --lpt-height: 700px;
}
```

Give it a desktop-window look and hide the decorative hardware:

```css
.lpt-root {
  --lpt-width: 640px;
  --lpt-height: 480px;
  --lpt-frame-radius: 10px;
  --lpt-frame-border-size: 1px;
}
.lpt-frame::before,
.lpt-frame::after { display: none; }
```

Ordinary rules, @media and @supports work. Imports, linked images, font downloads, CSS escape sequences and other at-rules are rejected. An unfinished rule leaves the last working style active and shows a short error. Browsers may silently ignore an unknown property. The protected sidebar Reset stays available if your rules hide the phone.

The protected wrapper receives explicit measured placement bounds independently of the host root's height. Only those numeric bounds are emitted into an instance-scoped rule; appearance defaults stay in styles.css. The original speaker element remains hidden for compatibility. Existing recovery behavior and the zero-height-mount fix are retained. [Recovery details](INSTALL.md).

## 0.14.0: personal presets and prompt wording

These controls are in `src/sidebar.css`, outside the phone's custom-CSS island.
They reuse the documented `--lpt-side-*` defaults; no phone variable was added.
Presets reuses the embedded Advanced icon. All new buttons retain visible focus
and the sidebar's tap-target size. Long Preview text wraps and scrolls inside its box.

| Stable class | What it styles |
| --- | --- |
| `lpt-side-presets` | Collapsed Presets section, alongside the existing sections. |
| `lpt-personal-presets` | Personal preset dropdown and actions. |
| `lpt-personal-row` | Wrapping action row for narrow sidebars. |
| `lpt-personal-button` | Apply, save, rename, delete, copy, reset and Preview buttons. |
| `lpt-personal-label` | Plain label above a name input. |
| `lpt-personal-input` | Preset or wording name input. |
| `lpt-personal-select` | Preset, AI target or wording dropdown. |
| `lpt-preset-confirm` | Inline Apply confirmation, in normal flow. |
| `lpt-personal-status` | Short saved/error result, plain text. |
| `lpt-wording` | Nested collapsed Prompt wording section in Advanced. |
| `lpt-wording-editor` | Plain-text wording editor, read-only for Default. |
| `lpt-wording-warning` | Missing/extra syntax or fallback explanation. |
| `lpt-wording-count` | Character count and labelled rough token estimate. |
| `lpt-wording-preview` | Exact rendered prompt text; no HTML or emoji replacement. |

Custom phone CSS cannot reach these controls or the protected toolbar Reset.
The phone screens and all existing opaque surfaces are unchanged.

## 0.15.0: CSS file uploads and labels

Save one of the phone examples above in a UTF-8 `.css` file and upload it under
Phone styles. `sidebar.css` may be uploaded independently under Sidebar styles.
The former text box is gone. The old 32,000-character limit is replaced by a 256 KB
file limit. Previously saved phone CSS is retained. No class or saved profile ID
was renamed; only visible labels now say Connections, Custom connection and Settings profiles.

Phone CSS stays inside its Shadow DOM. Sidebar CSS uses native CSS `@scope` around
`.lpt-sidebar-settings`, with an extension-owned paint/layout boundary outside the
scope. It cannot style Lumiverse, the toolbar or the toolbar's result line. Even
fixed, oversized or hidden settings content is clipped below Reset. Uploads containing
external loads, imports, fonts, unsupported global rules or broken braces are rejected.
Ordinary rules, nested selectors, @media, @supports and @container are supported.
A browser without CSS scope support keeps the default sidebar and reports the limit.

Full default stylesheet files can be uploaded. In sidebar uploads, root selectors
`.lpt-sidebar`, `:root` and plain `:host` map to the settings root for custom properties
and visual rules (colors, fonts, borders); their outer-frame layout rules are ignored.
The protected toolbar and drawer placement keep their defaults. Explicit settings
selectors style the content normally. Reset clears both files in the same session,
even if a save fails; a failed save must be retried to persist the reset.

| Stable class | What it styles |
| --- | --- |
| `.lpt-sidebar-style-boundary` | Protected parent that clips uploaded sidebar styling; outside its scope. |
| `.lpt-style-upload` | File-picker label and layout. |
| `.lpt-css-file` | Both native CSS file inputs. |
| `.lpt-phone-css-file` | Phone stylesheet file input. |
| `.lpt-sidebar-css-file` | Sidebar stylesheet file input. |
| `.lpt-sidebar-css` | Retained alias on the phone file input; now a file input, not a text box. |
| `.lpt-style-file-status` | Using saved/default styles line for each upload. |

The new controls reuse existing --lpt-side-* variables. There are no new phone
variables, external assets or permissions. Custom CSS changes appearance only;
source, tracking data, prompt wording and settings profiles are unaffected.

## 0.16.0: Contacts and setup wizard (Argon/custom CSS)

Existing class names stay available. Contacts rows now use buttons and full pages;
selectors tied specifically to `details.lpt-contact` should target `.lpt-contact-row`
or `.lpt-contact-page` instead. None of this changes the protected sidebar toolbar,
Reset, uploaded CSS boundaries or opaque default phone surfaces. All new phone
values below are declared on `.lpt-root` in src/styles.css. The sidebar wizard uses
existing `--lpt-side-*` tokens in src/sidebar.css instead.

| Variable | Default | What it changes |
| --- | --- | --- |
| `--lpt-contact-bg` | `var(--lpt-screen-bg,#19171f)` | Opaque Contacts screen background. |
| `--lpt-contact-surface` | `var(--lpt-card-bg,#24212d)` | Rows, chips and preview cards. |
| `--lpt-contact-text` | `var(--lpt-text,#eee)` | Contact text. |
| `--lpt-contact-muted` | `var(--lpt-muted,#aaa)` | Review hints and status text. |
| `--lpt-contact-border` | `var(--lpt-outline,#420642)` | Chip/divider/preview borders. |
| `--lpt-contact-radius` | `16px` | Rows/pages/preview card corners. |
| `--lpt-contact-gap` | `8px` | Gaps and short margins. |
| `--lpt-contact-padding` | `12px` | Page/card/field spacing. |
| `--lpt-contact-font` | `var(--lpt-font,system-ui)` | Contact font family. |
| `--lpt-contact-font-size` | `14px` | Contact text size. |
| `--lpt-contact-portrait-size` | `40px` | Round list portrait size. |
| `--lpt-contact-hero-portrait-size` | `88px` | Large contact-page portrait size. |
| `--lpt-contact-chip-radius` | `999px` | Role chip rounding. |
| `--lpt-contact-action-size` | `24px` | Supplied action/wizard icon size. |
| `--lpt-contact-target` | `44px` | Minimum contact Add control height. |
| `--lpt-contact-line-width` | `1px` | Divider and border width. |

| Stable class | What it styles |
| --- | --- |
| `.lpt-contact-list-header` | Alphabetical list header. |
| `.lpt-contact-list-title` | List title. |
| `.lpt-contact-add` | Small labelled + button. |
| `.lpt-contact-letter` | Letter heading. |
| `.lpt-contact-row` | Full-width row that opens a page. |
| `.lpt-contact-page` | Full contact page with an opaque background. |
| `.lpt-contact-nav` | Back/Edit row. |
| `.lpt-contact-back` | Return to list or originating Messages. |
| `.lpt-contact-edit` | Open the contact edit form. |
| `.lpt-contact-hero` | Large portrait, name and chips. |
| `.lpt-contact-name` | Name below the portrait; retains lpt-card-title too. |
| `.lpt-contact-chips` | Wrapping role chips. |
| `.lpt-contact-chip` | Main/NPC or a free role label. |
| `.lpt-contact-match-hint` | First-name-only review hint. |
| `.lpt-contact-duplicate-warning` | Duplicate address warning. |
| `.lpt-contact-info-row` | A nonempty labelled value. |
| `.lpt-contact-info-label` | Read-only field label. |
| `.lpt-contact-info-value` | Read-only field text. |
| `.lpt-contact-phone-row` | Phone value and Message action. |
| `.lpt-contact-email-row` | Email value and inbox action. |
| `.lpt-contact-relationship-row` | Relationship type row. |
| `.lpt-contact-detail-row` | Custom label/value row. |
| `.lpt-contact-link` | Message or Email button. |
| `.lpt-contact-extra` | Established story details after confirmed fields. |
| `.lpt-contact-action-icon` | Static supplied action PNG. |
| `.lpt-contact-detail-editor` | Custom detail inputs in Edit. |
| `.lpt-contact-detail-edit-row` | One editable custom detail. |
| `.lpt-contact-detail-label` | Custom label input. |
| `.lpt-contact-detail-value` | Custom value input. |
| `.lpt-contact-detail-remove` | Remove one custom detail. |
| `.lpt-contact-detail-add` | Add detail button. |
| `.lpt-contact-edit-field` | All built-in contact edit labels. |
| `.lpt-contact-input` | All built-in contact edit inputs/selects. |
| `.lpt-thread-contact` | Open a contact from a non-group text thread. |
| `.lpt-contact-edit-name` | Name field label in Edit. |
| `.lpt-contact-input-name` | Name input/select in Edit. |
| `.lpt-contact-edit-kind` | Kind field label in Edit. |
| `.lpt-contact-input-kind` | Kind input/select in Edit. |
| `.lpt-contact-edit-phone` | Phone field label in Edit. |
| `.lpt-contact-input-phone` | Phone input/select in Edit. |
| `.lpt-contact-edit-email` | Email field label in Edit. |
| `.lpt-contact-input-email` | Email input/select in Edit. |
| `.lpt-contact-edit-relationship` | Relationship field label in Edit. |
| `.lpt-contact-input-relationship` | Relationship input/select in Edit. |
| `.lpt-contact-edit-roles` | Roles field label in Edit. |
| `.lpt-contact-input-roles` | Roles input/select in Edit. |
| `.lpt-contact-edit-physical` | Physical field label in Edit. |
| `.lpt-contact-input-physical` | Physical input/select in Edit. |
| `.lpt-contact-edit-mood` | Mood field label in Edit. |
| `.lpt-contact-input-mood` | Mood input/select in Edit. |
| `.lpt-contact-edit-position` | Position field label in Edit. |
| `.lpt-contact-input-position` | Position input/select in Edit. |
| `.lpt-contact-edit-thoughts` | Thoughts field label in Edit. |
| `.lpt-contact-input-thoughts` | Thoughts input/select in Edit. |
| `.lpt-contact-edit-worn` | Worn field label in Edit. |
| `.lpt-contact-input-worn` | Worn input/select in Edit. |
| `.lpt-contact-edit-removed` | Removed field label in Edit. |
| `.lpt-contact-input-removed` | Removed input/select in Edit. |
| `.lpt-setup` | Opaque sidebar wizard surface; styled in sidebar.css. |
| `.lpt-setup-button` | Wizard action buttons. |
| `.lpt-setup-question` | What do you want to add? |
| `.lpt-setup-choice` | One field toggle chip. |
| `.lpt-setup-checkbox` | Field switch input. |
| `.lpt-setup-choice-label` | Visible field name. |
| `.lpt-setup-hint` | Sources, cost or confirmation explanation. |
| `.lpt-setup-cost` | Token count and requested output limit. |
| `.lpt-setup-preview` | Unsaved preview container. |
| `.lpt-setup-group-title` | Contacts/Notes/Locations preview heading. |
| `.lpt-setup-record` | One proposed record. |
| `.lpt-setup-record-name` | Proposed name. |
| `.lpt-setup-record-value` | A proposed plain-text value. |
| `.lpt-setup-empty` | No new supported records message. |
| `.lpt-setup-status` | Working, failure or saved confirmation. |

| State class | Meaning |
| --- | --- |
| `.is-main` | Contact row/page currently tagged Main. |
| `.is-npc` | Contact row/page currently tagged NPC. |
| `.is-empty` | Empty Contacts, empty edit field or empty setup preview. |
| `.is-open` | Mounted full contact page or wizard surface. |

Portrait children retain `.lpt-portrait`, `.lpt-portrait-image` and
`.lpt-portrait-initial`. Forms/deletion retain `.lpt-form`, `.lpt-label`, `.lpt-input`,
`.lpt-textarea`, `.lpt-actions`, `.lpt-delete` and `.lpt-cancel`. All new elements
have stable classes; there are no authored inline styles. Profiles retains
`.lpt-side-presets` and `.lpt-side-icon` but now uses its own supplied PNG.

Example for a phone CSS upload:

```css
.lpt-root {
  --lpt-contact-portrait-size: 48px;
  --lpt-contact-hero-portrait-size: 112px;
  --lpt-contact-gap: 10px;
}
.lpt-contact-page.is-main .lpt-contact-chip { font-weight: bold; }
```

### 0.16.1 sidebar setup classes

Wizard styling is now in src/sidebar.css. Phone styles.css uploads cannot reach it.
Use sidebar.css to style it within the existing settings boundary; the protected
Reset/toolbar remain outside that scope. No new variables were needed: use existing
--lpt-side-bg, text, muted, gap, space, font-size, target, radius, border, btn-bg and
btn-text tokens. The obsolete Home entry/header/title elements have been removed.

| Class | Purpose |
| --- | --- |
| `.lpt-side-setup` | Setup accordion section, collapsed initially. |
| `.lpt-setup-fields` | Contacts/Notes/Locations field group; also uses lpt-side-group. |
| `.lpt-setup-source` | Main AI/default or Custom connection explanation. |
| `.lpt-setup-choice.lpt-toggle-chip` | A field choice; checked state includes a check mark. |
| `.lpt-setup-checkbox.lpt-side-checkbox` | Keyboard-operable switch; data-field identifies its stable field ID. |

All other lpt-setup-* preview/action/status classes listed above remain. No change
to Contacts classes or phone opacity. Sidebar setup shares the existing accordion.


## 0.17.0: wizard review, merging and protected fields

Existing classes are not renamed. The setup section stays in the sidebar settings
boundary, outside phone CSS. The protected toolbar/Reset are unchanged. No new color
variables are needed: phone controls use the existing --lpt-contact-* color, border,
radius, padding, gap and font tokens; sidebar controls use --lpt-side-* equivalents.
All surfaces keep their existing opaque defaults. No inline styles are used.

| Class | Purpose |
| --- | --- |
| `.lpt-field-unit` | Holds one field button and its sibling protection controls; Time/Date remain two compact units. |
| `.lpt-field-controls` | Wrapping row of Lock/Unlock and, when available, Restore my version. |
| `.lpt-field-controls.is-locked` | An explicitly locked field. |
| `.lpt-field-lock` | Lock/Unlock button with field-specific accessible label and aria-pressed. |
| `.lpt-field-restore` | Restores this field's last user-entered value. |
| `.lpt-field-control-label` | Visible field name beside protection icons in repeated rows. |
| `.lpt-field-action-icon` | Decorative Lock, Unlock or Restore image. |

Set `--lpt-field-action-icon-size` on `.lpt-root` to resize the three images. The default is 32 px. Buttons use `--lpt-contact-target` for the minimum tap area.
| `.lpt-merge-open` | Merge contacts action on a contact page. |
| `.lpt-merge-confirm` | Inline confirmed-merge form on that same page. |
| `.lpt-merge-label` | Label for the contact to keep. |
| `.lpt-merge-target` | Existing-contact choice; starts with a placeholder, no implicit choice. |
| `.lpt-merge-option` | An option in that choice. |
| `.lpt-merge-help` | Explains retained values and saved originals. |
| `.lpt-merge-save` | Confirm merge; disabled until a contact is chosen. |
| `.lpt-merge-cancel` | Dismisses the inline merge form. |
| `.lpt-setup-origin` | Added by setup wizard marker on new wizard-created contacts. |
| `.lpt-made-up` | Made-up address marker on the contact page. |
| `.lpt-setup-cost` | Retained class; now shows known character/message/request counts, not prices or tokens. |
| `.lpt-setup-match` | Already exists / Maybe the same person preview label. |
| `.lpt-setup-duplicates` | Inline duplicate-choice controls. |
| `.lpt-setup-merge-target` | Which matched preview/existing name to merge into. |
| `.lpt-setup-target` | An option for that merge target. |
| `.lpt-setup-keep-name` | Name for the separate contact when Keep both is selected. |
| `.lpt-setup-merge` | Merge choice; aria-pressed reports selection. |
| `.lpt-setup-keep` | Keep both choice; aria-pressed reports selection. |
| `.lpt-fake-domain-label` | Domain-setting label beside the optional fake-address switch. |
| `.lpt-fake-domain` | Editable plain domain; visible only when fake filling is on. |
| `.lpt-edit-warning` | Visible warning while AI replacement of user edits is enabled. |

These additions inherit the established font, focus, tap-target and button styles.
The `.lpt-setup-checkbox` field IDs remain unchanged; new switches use stable
`data-setting="fakeAddresses"` and `data-setting="allowAIUserEdits"` attributes.
The original phone frame, launcher and app class names remain unchanged.

## 0.17.1 model errors and wizard choices

| Class | Purpose |
| --- | --- |
| `.lpt-setup-group-actions` | Select all and Clear all buttons for one wizard section. |
| `.lpt-model-error` | Model request error notice on the phone. |
| `.lpt-model-error-message` | Selectable plain error text on the phone or sidebar. |
| `.lpt-copy-error` | Copies the displayed error message. |

The sidebar error uses the existing `.lpt-refresh-result` area beneath the toolbar.

## Weather screen

The Weather card uses the Contact page colors and spacing by default. Define these variables on `.lpt-root`. Keep the screen, card and chip colors opaque.

| Variable | What it changes |
| --- | --- |
| `--lpt-weather-bg` | App screen background. |
| `--lpt-weather-card-bg` | Main card background. |
| `--lpt-weather-chip-bg` | Chip background. |
| `--lpt-weather-text` | Primary text. |
| `--lpt-weather-muted` | Secondary text. |
| `--lpt-weather-alert-color` | Active alert text and border. |
| `--lpt-weather-gap` | Space between rows and chips. |
| `--lpt-weather-padding` | Card padding. |
| `--lpt-weather-radius` | Card corner radius. |
| `--lpt-weather-chip-radius` | Chip corner radius. |
| `--lpt-weather-border` | Card and chip border color. |
| `--lpt-weather-border-width` | Border width. |
| `--lpt-weather-icon-size` | Condition icon width, 108px by default. |
| `--lpt-weather-temperature-size` | Large temperature text size. |
| `--lpt-weather-condition-size` | Condition label text size. |
| `--lpt-weather-small-size` | Description, chip and controls text size. |
| `--lpt-weather-font` | Weather font family. |
| `--lpt-weather-target` | Minimum height of editable values. |
| `--lpt-weather-corner-badge-top` | Top offset of the Weather card's corner `edited by you` badge (`6px` default). |
| `--lpt-weather-corner-badge-left` | Left offset of the Weather card's corner `edited by you` badge (`6px` default). |
| `--lpt-weather-controls-gap` | Top spacing above the Weather `Locks and restore` disclosure (`var(--lpt-weather-gap, 10px)` default). |

| Class | Part of the screen |
| --- | --- |
| `.lpt-weather` | Weather app screen. |
| `.lpt-weather-card` | Condition, temperature and extras card. |
| `.lpt-weather-corner-badge` | Top-left corner tag placement for the Weather card's `.lpt-marker` badge (`edited by you`). |
| `.lpt-weather-hero` | Centered condition, temperature and description group. |
| `.lpt-weather-condition` | Editable condition control. |
| `.lpt-weather-icon` | Embedded pixel art sprite. |
| `.lpt-weather-condition-label` | Written condition below the sprite. |
| `.lpt-weather-temperature` | Editable temperature control. |
| `.lpt-weather-description` | Editable one-line description. |
| `.lpt-weather-chips` | Wrapping row for optional details. |
| `.lpt-weather-chip` | Scene detail chip. |
| `.lpt-weather-time`, `.lpt-weather-date`, `.lpt-weather-season` | Individual Scene detail chips. |
| `.lpt-weather-alert` | Editable alert chip or Add alert control. |
| `.lpt-weather-controls` | Collapsible field locks and saved versions. |
| `.lpt-weather-controls-title` | Locks and restore heading. |
| `.lpt-weather-control-row` | A field's protection controls. |
| `.lpt-weather-control-label` | Field name next to its controls. |
| `.lpt-weather-unit-label`, `.lpt-weather-unit` | Unit picker label and select in the sidebar stylesheet. |

Condition states on the card are `.is-sunny`, `.is-clear-night`, `.is-partly-cloudy`, `.is-cloudy`, `.is-rain`, `.is-storm`, `.is-snow`, `.is-fog`, `.is-windy` and `.is-other`. The card or an editable control uses `.is-empty` when it has no value. The card and alert chip use `.is-alert` while an alert is active. The unit picker lives outside phone custom CSS.

## Compact layout in 0.18.3

The existing spacing variables now default to 6px for --lpt-space and --lpt-contact-gap, with 8px contact padding. Contact list portraits default to 32px and detail portraits to 64px. Cards retain their opaque pastel theme surfaces. Existing class names remain usable. Contact detail labels and values share the first column, with field controls in the second. Contact list role summaries show up to two lines, with full roles on the contact page. Action icons remain 32px with 44px tap targets.

## Action controls in 0.18.4

--lpt-action-height defaults to 32px, --lpt-action-padding to 8px and --lpt-action-radius to 12px. Touch pointers retain --lpt-control-size. Buttons explicitly use --lpt-btn-text and input fields use --lpt-input-text to override inherited light text. Existing phone custom CSS can override these variables.

## Screenshot corrections in 0.18.6

The root variables --lpt-header-button-size, --lpt-form-field-height and --lpt-contact-message-icon-size default to 32px. Header circles use a decorative pseudo-element inside the existing full-size button target. The shared .lpt-field-unit owns the location card border and lays out the value with its controls. Existing classes remain in place. Notes use .lpt-note-line for a wrapping title and .lpt-note-full for the detail and context, without repeating the title. Home artwork and contact action images use object-fit: contain to preserve their source proportions.

## Annotated corrections in 0.18.7

The supplied five action icons use .lpt-action-image inside .lpt-image-action. Visible image size comes from --lpt-action-image-size, default 32px. Targets keep --lpt-control-size. Artwork preserves the supplied transparent glow. The five embedded PNGs total 94,276 bytes. No external images are loaded.

--lpt-heading-font uses Comic Sans MS, Chalkboard SE and the system cursive fallback. Contact detail text uses --lpt-contact-font-size, default 13px, and --lpt-contact-message-icon-size defaults to 40px. .lpt-contact-actions aligns Merge contacts and Message. .lpt-note-part, .lpt-note-part-label and .lpt-note-part-value group each displayed note field with its own control. Shared field units reserve room for corner controls. All prior class names remain available.

## Button fitting in 0.18.8

--lpt-image-button-size controls image-only phone buttons and defaults to --lpt-control-size (44px). Their child image fills the button content box with object-fit: contain and centered positioning. Source transparency remains visible, and the source aspect ratio is preserved. This shared rule replaces independent artwork sizes for these controls. Text action buttons use fit-content widths. Launcher and Home app tiles keep their separate sizing rules.

## Pastel hierarchy and sidebar compaction in 0.18.9

Phone body text uses --lpt-font (Trebuchet MS, Verdana, sans-serif). --lpt-heading-font retains the system handwritten stack. --lpt-contact-label-size defaults to 11px and --lpt-contact-hero-name-size to 20px. Note titles and section headings share the handwritten stack. Existing colors are preserved.

The sidebar defines --lpt-side-font and --lpt-side-heading-font using the same two font families. Toolbar, section and app artwork defaults to 24px, 18px and 20px. --lpt-side-store-action-size defaults to 28px. .lpt-store-action-image contains the supplied plus/minus artwork in each existing .lpt-store-button. App names remain visible, actions have tooltips and accessible names. Desktop tracking chips use 26px minimum height with roomier touch controls. The App Store uses two compact columns and one column below 220px. The protected toolbar retains 44px targets.

## Google Fonts in 0.18.10

Current heading variables use LPT Fredoka and body variables use LPT Nunito. These are CSS aliases for the official Google Fonts families, bundled as WOFF2 data in src/fonts.css. Font registration uses the existing documented DOM addStyle helper at document scope so the phone Shadow DOM and sidebar both see the faces. The local Lumiverse sandbox permits data fonts and restricts remote font loading. Earlier system-font defaults described above are superseded. Fonts add 180,676 bytes before base64 encoding. Their original licenses are in licenses/FREDOKA-OFL.txt and licenses/NUNITO-OFL.txt. Custom CSS can still override the family variables.

## Requested fonts and app tiles in 0.18.11

Current font roles supersede the earlier defaults. --lpt-heading-font uses LPT Cherry Bomb One for titles and major headings. --lpt-ui-font uses LPT DynaPuff for buttons, badges, chips, counters and small UI labels. --lpt-font uses LPT Sour Gummy for body text, field values and descriptions. --lpt-decorative-font exposes LPT Shrikhand for optional custom accents and is not applied to normal UI. Sidebar equivalents are --lpt-side-heading-font, --lpt-side-ui-font, --lpt-side-font and --lpt-side-decorative-font. Font binaries total 470,212 bytes before base64 encoding.

The existing .lpt-store-row is an app tile with artwork, visible app name and action in three stacked grid rows. .lpt-store-button and .lpt-store-action-image remain the same classes. The tile grid uses three columns, or two below 230px. Action icons keep tooltips and accessible names. No app data or setting scopes change.

Home artwork: `.lpt-home-image` is the embedded house image inside `.lpt-softkey-home`. `--lpt-home-icon-size` defaults to `32px`; the button retains at least a 44px target. The house image has a transparent background, cropped tightly to its nonzero-alpha bounds without stretching.

### 0.21 cross-app and card styling

| Class | Purpose |
| --- | --- |
| `.lpt-cross-link` | Link to a related app. |
| `.lpt-present-field` | Here now field container. |
| `.lpt-present-edit` | Edit the Here now list. |
| `.lpt-present-empty` | Empty Here now edit prompt. |
| `.lpt-present-item` | One person in Here now. |
| `.lpt-present-link` | Person button opening Contacts. |
| `.lpt-contact-delete-wrap` | Contact delete control container. |
| `.lpt-activity-top` | App description and Add control row. |
| `.lpt-email-avatar` | Email sender initial circle. |
| `.lpt-email-card-body` | Expanded email content. |
| `.lpt-email-meta` | Email time and unread status row. |
| `.lpt-email-pill` | Outgoing email label. |
| `.lpt-email-time` | Stated email time. |
| `.lpt-email-to` | Email recipient text. |
| `.lpt-bank-avatar` | Account icon container. |
| `.lpt-bank-hero` | Account name and stated balance. |
| `.lpt-bank-tx-head` | Recent transactions heading and Add control. |
| `.lpt-tx-avatar` | Transaction decorative badge. |
| `.lpt-tx-hero` | Transaction description and amount. |
| `.lpt-tx-time` | Stated transaction time. |

### Usability controls

| Class | Purpose |
| --- | --- |
| `.lpt-undo` | Compact last-change Undo row above scrolling app content. Uses existing spacing, card-background and radius variables. |
| `.lpt-undo-button` | Undo action; follows existing button styling. |
| `.lpt-personal-defaults` | Personal new-chat defaults inside Advanced. |
| `.lpt-personal-auto-start` | Off-by-default checkbox for starting tracking in new chats. |

Profile change summaries and permission states use the existing `.lpt-preset-confirm` and `.lpt-side-help` classes.

### 0.22.0 composer counter

| Variable / class | Purpose |
| --- | --- |
| `--lpt-reply-counter-size` | Counter text size; defaults to the small UI font size. |
| `--lpt-reply-counter-color` | Normal counter text; defaults to muted phone text. |
| `--lpt-reply-counter-over-color` | Over-target text; defaults to normal phone text. |
| `.lpt-reply-feedback` | Compact row for draft/sent feedback and character count. |
| `.lpt-reply-counter` | Live 160-character guide, described to the reply input. |
| `.lpt-reply-counter.is-over` | More than 160 visible characters; also says “over target.” |

The counter and existing `.lpt-reply-status` share a row below the composer controls, keeping the input, emoji button and Add to draft aligned. Existing opaque phone surfaces remain in place.

### 0.22.0 step 2: keyboard menu

| Variable | Default / purpose |
| --- | --- |
| `--lpt-key-display` | `inline-grid`; use `none` to hide badges without disabling shortcuts. |
| `--lpt-key-size` | `16px`; badge minimum width and height. |
| `--lpt-key-font-size` | Small UI font size; digit size. |
| `--lpt-key-font` | UI font; badge typeface. |
| `--lpt-key-bg` | Pill background; badge fill. |
| `--lpt-key-color` | Pill text color; badge digit. |
| `--lpt-key-radius` | Existing radius; badge corner shape. |
| `--lpt-key-gap` | Half existing spacing; space between badge and app label. |
| `--lpt-key-focus-color` | Existing focus color; focused app outline. |
| `--lpt-key-focus-width` | Existing focus width; outline thickness. |
| `--lpt-key-focus-offset` | `2px`; outline offset. |

| Class / attribute | Purpose |
| --- | --- |
| `.lpt-app-key` | Decorative number badge beside the existing text label. |
| `.lpt-app-button.is-key-focused` | Keyboard-focused app tile; native `:focus-visible` is also supported. |
| `.lpt-app-button[data-key="1"]` | App assigned key 1; equivalent attributes cover keys 1-9. |
| `.lpt-app-button[aria-keyshortcuts]` | Accessible shortcut declaration. App accessible names stay unchanged. |

Existing Home, button, icon and label classes remain. Arrows follow visible tiles' physical positions, including custom column counts and CSS order. Number assignments follow added-app order; CSS reordering or hiding does not rebind them. Remove an app through App Store to remove and renumber its shortcut. Phone styles and keyboard handling stay separate from the protected sidebar toolbar and Reset.

Square pastel badges and a pink focus outline:

```css
.lpt-root {
  --lpt-key-bg: #fff0aa;
  --lpt-key-color: #220033;
  --lpt-key-radius: 3px;
  --lpt-key-focus-color: #ff77cc;
  --lpt-key-focus-width: 3px;
}
```

Two-column Home menu:

```css
.lpt-home { grid-template-columns: repeat(2, minmax(0, 1fr)); }
```

Hide printed numbers but keep keyboard access:

```css
.lpt-root { --lpt-key-display: none; }
```


## Calendar (0.22.0)

Calendar reuses the existing tightly cropped Notes artwork and opaque screen/card surfaces. No existing class was renamed.

| Variable on `.lpt-root` | Controls |
| --- | --- |
| `--lpt-calendar-gap` | Space between Calendar rows and actions. |
| `--lpt-calendar-padding` | Inner padding on event cards. |
| `--lpt-calendar-radius` | Event card corner radius. |
| `--lpt-calendar-bg` | Solid event card background. |
| `--lpt-calendar-border` | Event card border color. |
| `--lpt-calendar-due-color` | Due-event border color. |
| `--lpt-calendar-muted` | Story clock and date/time text color. |
| `--lpt-calendar-title-size` | Event title font size. |
| `--lpt-calendar-text-size` | Calendar date/time and clock font size. |
| `--lpt-calendar-icon-fill` | Calendar Home icon tile color. |

| Class | Element |
| --- | --- |
| `.lpt-calendar` | Calendar screen section. |
| `.lpt-calendar-clock` | Read-only established Scene date/time line. |
| `.lpt-calendar-header` | Title, capacity counter and Add row. |
| `.lpt-calendar-add` | Add event icon button. |
| `.lpt-calendar-list` | Event card list. |
| `.lpt-calendar-item` | One event card. |
| `.lpt-calendar-item.is-completed` | Completed event. |
| `.lpt-calendar-item.is-alarm` | Event with an alarm enabled. |
| `.lpt-calendar-item.is-due` | Alarm due at established story time. |
| `.lpt-calendar-title` | Event name. |
| `.lpt-calendar-when` | Date/time row. |
| `.lpt-calendar-date`, `.lpt-calendar-time` | Stated event date/day and time. |
| `.lpt-calendar-date.is-empty`, `.lpt-calendar-time.is-empty` | Missing event date/time. |
| `.lpt-calendar-status` | Event, alarm or completion status label. |
| `.lpt-calendar-protection` | Collapsible field locks and restore controls. |
| `.lpt-calendar-protection-title` | Locks and restore summary. |
| `.lpt-calendar-actions` | Complete, Edit and Delete row. |
| `.lpt-calendar-complete` | Mark done/pending button. |
| `.lpt-calendar-edit` | Edit event icon button. |

Forms use the existing `.lpt-form` classes. Calendar Home tiles use `[data-app="Calendar"]`; the derived due badge uses `[data-unread-for="@calendar"]` and existing badge classes. All ten apps remain reachable when added; the number badges stop at nine.


## Closed-phone display (0.22.0)

The launcher remains the single Open phone button. The old launcher variables still control the original artwork-only state; the following variables control the state with established time or counts. Keep a solid screen background and at least a 44px click/tap target.

| Variable on `.lpt-root` | Controls |
| --- | --- |
| `--lpt-outer-width` | Whole closed display/button width (174px). |
| `--lpt-outer-height` | Whole closed display/button height (80px). |
| `--lpt-outer-art-width` | Width reserved for the supplied phone art (34px). |
| `--lpt-outer-gap` | Space between art and external screen (6px). |
| `--lpt-outer-padding` | External screen inner padding (6px). |
| `--lpt-outer-bg` | Solid screen background, from card background. |
| `--lpt-outer-color` | External text color. |
| `--lpt-outer-border` | External screen border color. |
| `--lpt-outer-radius` | External screen corner radius (12px). |
| `--lpt-outer-font-size` | Count text size (12px). |
| `--lpt-outer-time-size` | Established time size (13px). |
| `--lpt-outer-icon-size` | Envelope/missed-call artwork size (16px). |

| Class | Element |
| --- | --- |
| `.lpt-launcher.has-outer-display` | One Open phone button with visible external data. |
| `.lpt-outer-screen` | Opaque external display, hidden when no values exist. |
| `.lpt-outer-time` | Established Scene time, never a device clock. |
| `.lpt-outer-row` | Icon and count row. |
| `.lpt-outer-messages` | Personal unread-text row. |
| `.lpt-outer-calls` | Personal unread-missed-call row. |
| `.lpt-outer-label` | Plain count label, with ellipsis for a narrow custom width. |
| `.lpt-outer-icon` | Existing supplied Messages/Calls image, contained without stretching. |

The artwork keeps smooth scaling; the two small supplied pixel-art app images keep pixel rendering. Existing phone classes and artwork are unchanged. External text uses the body font. `.lpt-text-notice` remains available while open; closed arrivals use the external counts. Hover/focus tooltip and accessible description provide full values if custom CSS makes the display narrow. CSS cannot affect the protected sidebar toolbar or Reset.

Shared-value linking in 0.22.0 adds no classes or variables. Weather, Calendar current-story text, strip, outer display and Contacts keep their existing styling hooks.

Heart markers now use the supplied transparent 24px PNGs unchanged: pink selected for expanded items, purple unselected for collapsed items and empty-state decoration. `--lpt-heart-size` defaults to `24px`; existing marker/empty-glyph overrides and the neutral theme remain available. Pixel rendering keeps the artwork sharp. No new classes or external files.


## Sidebar wording blocks (0.22.0 v4)

These keep existing sidebar color/font variables and add no new settings or phone screens.

| Class | Purpose |
| --- | --- |
| `.lpt-personal-check` | Personal new-chat checkbox row. |
| `.lpt-personal-select-row` | Profile/wording selector and main action row. |
| `.lpt-personal-button.is-subtle` | Secondary profile/wording action. |
| `.lpt-wording-mode` | Blocks/Full prompt view selector. |
| `.lpt-wording-tab`, `.lpt-wording-tab.is-active` | Editor view button and selected state. |
| `.lpt-wording-blocks` | App wording block list. |
| `.lpt-wording-block`, `.lpt-wording-block.is-open`, `.lpt-wording-block.is-off` | Block card, expanded card and removed-app state. |
| `.lpt-wording-block-head` | Block title, summary and Edit row. |
| `.lpt-wording-block-info` | Title and summary wrapper. |
| `.lpt-wording-block-title-row` | Title and Off badge row. |
| `.lpt-wording-block-title` | App section title. |
| `.lpt-wording-block-badge` | Removed-app Off label. |
| `.lpt-wording-block-preview` | Compact prose summary. |
| `.lpt-wording-block-edit` | Edit/Done block button. |
| `.lpt-wording-block-drawer` | Expanded inline editor area. |
| `.lpt-wording-block-editor` | Block prose textarea. |
| `.lpt-wording-block-reset` | Reset section action. |
| `.lpt-setup-group-head` | Setup field-group heading/actions row. |
| `.lpt-setup-link` | Compact Select all/Clear all action. |

# Inferred marker badge

| Class | Purpose |
| --- | --- |
| `.lpt-inferred-badge` | Small badge rendered beside inferred contact field values instead of inline `~ inferred` text. |

# Contact badges and attire groups

| Variable | Default | Purpose |
| --- | --- | --- |
| `--lpt-badge-bg` | `--lpt-contact-surface` / `--lpt-card-bg` | Base badge background. |
| `--lpt-badge-text` | `--lpt-contact-text` / `--lpt-text` | Badge text color. |
| `--lpt-badge-border` | `--lpt-pixel-border` / `--lpt-border` | Badge border color. |
| `--lpt-badge-radius` | `5px` | Badge corner radius. |
| `--lpt-badge-max-width` | `100%` | Maximum badge width so long phrases or tokens wrap without overflowing. |
| `--lpt-badge-toggle-size` | `44px` | Minimum tap target for the `+N` / `Show less` inline toggle button. |
| `--lpt-badge-roles` | Tint derived from `--lpt-tint-contacts` | Background tint for role badges. |
| `--lpt-badge-physical` | Tint derived from `--lpt-tint-notes` | Background tint for physical status badges. |
| `--lpt-badge-mood` | Tint derived from `--lpt-tint-weather` | Background tint for mood badges. |
| `--lpt-badge-worn` | Tint derived from `--lpt-tint-scene` | Background tint for worn attire badges. |
| `--lpt-badge-removed` | Tint derived from `--lpt-tint-locations` | Background tint for removed attire badges (dashed border). |
| `--lpt-badge-appearance` | Tint derived from `--lpt-tint-messages` | Background tint for appearance extra-field badges. |
| `--lpt-tint-calendar` | `color-mix(in srgb, var(--lpt-theme-accent) 30%, #9ee3cf 70%)` | Calendar Home icon color and tinted tile fill (`--lpt-calendar-icon-fill` defaults to this variable). |
| `--lpt-tint-stats` | `color-mix(in srgb, var(--lpt-theme-accent) 28%, #f4a4c0 72%)` | Stats Home icon color and tinted rose tile fill. |

| Class | Purpose |
| --- | --- |
| `.lpt-badge-list` | Wrapping flex container for contact field badges. |
| `.lpt-badge` | Individual badge pill (`.lpt-badge-roles`, `.lpt-badge-physical`, `.lpt-badge-mood`, `.lpt-badge-worn`, `.lpt-badge-removed`). |
| `.lpt-badge-more` | Keyboard-accessible `+N` / `Show less` inline expand button. |
| `.lpt-attire-groups` / `.lpt-attire-group` / `.lpt-attire-group-label` | Labeled `Worn` and `Removed` attire badge groups on contact detail cards. |

# Contact edit Add field dropdown

| Class | Purpose |
| --- | --- |
| `.lpt-contact-dynamic-fields` / `.lpt-contact-field-head` / `.lpt-contact-field-remove` | Dynamic populated contact field rows with per-field Remove buttons. |
| `.lpt-add-field-wrap` / `.lpt-add-field-menu` / `.lpt-add-field-option` / `.lpt-add-field-divider` | Dropdown menu opened by the `+` button on the contact edit form. |
| `.lpt-note-contact-extras` / `.lpt-note-extra-row` / `.lpt-note-extra-value` | Display-only linked contact extra fields shown inside `People to remember` notes. |

# Contact per-item Send to AI controls

| Variable | Default | Purpose |
| --- | --- | --- |
| `--lpt-send-ai-target` | `44px` | Minimum tap target height for the `Send to AI` checkbox label in the contact edit form. |

| Class | Purpose |
| --- | --- |
| `.lpt-send-ai-toggle` / `.lpt-send-ai-check` / `.lpt-send-ai-label` | Native `Send to AI` checkbox row control on accepted extra fields and custom details. |
| `.lpt-send-ai-note` | Small live token estimate note (`Send to AI adds about N tokens`) shown for NPCs when any item is flagged. |
| `.lpt-sr-only` | Visually hidden accessible description (`Include this in what the AI sees.`). |

# Interactive icon button sizing

| Variable | Default | Purpose |
| --- | --- | --- |
| `--lpt-icon-btn-size` | `44px` | Minimum width and height of interactive icon-only buttons in the phone UI (bottom nav, action icons, locks, contact/call shortcuts, floating launcher). |
| `--lpt-icon-btn-pad` | `6px` | Inner padding of interactive icon-only buttons in the phone UI (renders 32px glyphs inside the 44px tap target); child `<img>` fills the remaining box with `object-fit: contain` and `image-rendering: pixelated`. |
| `--lpt-action-icon-pad` | `12px` | Inner padding of `+`, edit, `-`, and quick-action icon buttons in the phone UI (renders 20px glyphs inside the 44px tap target). |
| `--lpt-lock-icon-pad` | `12px` | Inner padding of field lock and restore icon buttons (`.lpt-field-lock`, `.lpt-field-restore`), rendering a smaller 20px glyph inside the 44px tap target. |
| `--lpt-side-action-icon-pad` | `12px` | Inner padding of `+` and `-` App Store buttons (`.lpt-store-button`) in the sidebar (renders 20px glyphs inside the 44px tap target). |
| `--lpt-scene-time-size` | `var(--lpt-location-size)` | Font size of the Scene time value (`.lpt-scene-time .lpt-field-value`), matching the Scene location value size. |
| `--lpt-weather-desc-size` | `1rem` | Font size of the Weather description and alert text (leaves `.lpt-weather-corner-badge` and `.lpt-weather-controls` unchanged). |
| `--lpt-weather-hero-gap` | `0px` | Vertical gap between the Weather condition block and temperature display inside `.lpt-weather-hero`. |
| `--lpt-text-btn-line-height` | `1.2` | Line height for text-bearing buttons so button height scales consistently with font size. |
| `--lpt-text-btn-pad-y` | `0.45em` | Vertical padding for text-bearing buttons (consistent height-to-font-height ratio). |
| `--lpt-text-btn-pad-x` | `0.85em` | Horizontal padding for text-bearing buttons. |
| `--lpt-theme-secondary` | `var(--lumiverse-secondary, ...)` | Secondary theme color following Lumiverse's active theme. |
| `--lpt-scene-date-size` | `15px` | Font size of the Scene date value (`.lpt-scene-date .lpt-field-value`). |
| `--lpt-tint-blend` | `24%` | Percentage of `--lpt-theme-fill` mixed into Home screen `--lpt-tint-*` app tiles so they harmonize with custom Lumiverse themes. |
| `--lpt-action-btn-size` | `24px` | Width and height of inline/card icon action and lock buttons in the phone UI. |
| `--lpt-action-btn-pad` | `2px` | Inner padding of inline/card icon action and lock buttons (at least 1px). |
| `--lpt-nav-btn-size` | `36px` | Width and height of bottom navigation icon buttons (Back, Exit, Home). |
| `--lpt-nav-btn-pad` | `4px` | Inner padding of bottom navigation icon buttons. |
| `--lpt-side-icon-btn-size` | `44px` | Minimum width and height of interactive icon buttons in the sidebar (toolbar buttons, `?` help toggle, App Store add/remove buttons). |
| `--lpt-side-icon-btn-pad` | `0px` | Inner padding of interactive icon buttons in the sidebar. |

# Stats screen

| Variable | Default | Purpose |
| --- | --- | --- |
| `--lpt-stats-gap` | `8px` | Vertical and horizontal spacing between Stats cards, rows, and controls. |
| `--lpt-stats-step-size` | `44px` | Minimum tap target width and height for `-`/`+` steppers, numeric value buttons, and field reorder controls. |

| Class | Purpose |
| --- | --- |
| `.lpt-stats` / `.lpt-stats-head` / `.lpt-stats-token-note` | Stats app screen wrapper and live per-reply token estimate note. |
| `.lpt-stats-starter` / `.lpt-stats-starter-actions` / `.lpt-stats-starter-btn` | Empty-sheet D&D starter / custom field prompt card. |
| `.lpt-stats-chars` / `.lpt-stats-char` / `.lpt-stats-char-summary` / `.lpt-stats-body` | Expandable character stat sheet cards (Notes card pattern). |
| `.lpt-stats-row` / `.lpt-stats-label-wrap` / `.lpt-stats-label` / `.lpt-stats-local-badge` | Individual stat row with label, `Updated` badge, and optional `user only` tag. |
| `.lpt-stats-stepper` / `.lpt-stats-step` / `.lpt-stats-val` / `.lpt-stats-text-val` | Number `-`/`+` steppers, tap-to-type value control, and inline text value control. |
| `.lpt-stats-fields-section` / `.lpt-stats-field-row` / `.lpt-stats-field-controls` / `.lpt-stats-move` | Collapsible sheet field manager with per-field `.lpt-send-ai-toggle` checkbox, reorder, edit, and remove controls. |
