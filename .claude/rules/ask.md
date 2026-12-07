---
paths:
  - 'app/_components/Home/Ask/**'
  - 'lib/ask/**'
  - 'lib/orb/**'
  - 'app/_components/Island/Island.tsx'
---

# Ask

The assistant on the home page: a capsule at the foot of the screen that opens into a
glass bar, then into a conversation.

## Shape

- **`lib/ask/protocol.ts` is the contract with `/api/ask`**: the buttons (`ACTIONS`), the
  steps, the failures (`FAILURES`), the data parts and the message type, defined once.
  The route and the browser both import it; the server never imports the client's
  modules. A new button is one entry there, its description in the prompt, and its
  pill in `Offer`.
- **The folders follow the bar**: `Ask.tsx` is the frame; `Bar/` the capsule, the
  field, the topics and their light; `Conversation/` the log and `useConversation`;
  `Message/` one message and what hangs under an answer (the header, the button, the
  actions, the suggestions: follow-ups, or the choices of a question back, the remedies).
- **`useConversation` is the only seam to the model**: `useChat` on `/api/ask`, with
  `surface` and `locale` in the body. Its messages are the AI SDK's `UIMessage`, typed
  with this assistant's data parts (`AskData`), and like `useChat` the reply appears only
  with its first content: the thinking row is drawn from `isThinking`, never from an
  empty message. A refusal arrives as the response body, `{ "code": … }`, which
  `failureFrom` reads; anything else is `unavailable`. Tests feed it real SDK chunks
  through a fake transport (`test/ask.ts`), and `Ask` through a stubbed `fetch`.
  Beside them it gives `step`, `notices`, `answered`, and `send`, `retry`, `stop`
  (`useChat`'s, keeping what was written) and `reset`. A `step` is a key (`Step`), never text: the server's transient `data-status`
  part names it and `Ask.steps` words it in the visitor's language, shown and announced
  instead of "Thinking…" until the first words.
- **Stop is the send button while an answer is on its way**: it ignores the second click
  of a double click (it lands there just after sending), gives the field its focus back,
  and a question stopped before its first words says so and offers a retry.
- **A refusal is a `Failure`** (`disabled`, `rate-limited`, `unavailable`, `invalid`,
  the codes `/api/ask` answers with), each with its sentence in `Ask.errors`;
  `remediesOf` decides what follows it: a retry only for `unavailable`, a call and an
  email for `unavailable` and `disabled`. An error without a code is `unavailable`.
- **The visitor is told it is an AI** (AI Act, article 50) before the first answer: the
  header reads "AI assistant · knows my work", and the log opens on two short sentences:
  Lény's AI version, answering from what he wrote, can be wrong, and the site keeps no
  conversation. That must stay true: `/api/ask` never stores text. The offer of a call is
  always a call and an email side by side (`ContactButtons`): a visitor picks the way. Because the
  interface says it, the answers never do unless asked: the assistant speaks as Lény.
- **A notice belongs to its question** (`notices`): a refusal or an answer stopped before
  its first words stays under the question it concerns when the next one is asked; only
  the latest offers a retry. The request carries only the last `SENT_MESSAGES`, so a long
  conversation is never refused for its length.
- **The orb says what the assistant is doing**: two spheres while it thinks, four while
  it reads (a step is named), one turning while it writes, one at rest. The step's label
  cross-fades as it changes, and its shimmer starts as its letters land: a short label such
  as "Thinking…" is often gone before the default first pass.
- **Answers are Markdown through Streamdown**, words blurring in as they stream: light
  formatting only (paragraphs, bold, short lists), mapped to the prose styles in
  `MARKDOWN`; headings and code are not asked of the model.
- **A link renders only if `isTrustedLink` accepts it** (`lib/ask/links.ts`): the site and
  its subdomains, the email, the accounts in `LINKS`, the project apps. Anything else,
  invented or injected, becomes plain text. A new project app on another host is added to
  `PROJECT_APPS`; the test over the corpus fails until it is. No icon: the words carry it.
  A link is one unbreakable inline run (`whitespace-nowrap`, not `inline-flex`, which lets
  the following period wrap alone), in the text's colour with a faint underline that
  darkens on hover: without it, a link at rest read as plain text.
- **A finished answer sweeps the rim once** (`Sweep`), in the same white glare as the
  cursor's shine, bottom left to top right, keyed by `answered`, the id of the latest
  answer once its text is written (`answeredIn`), not once its stream closes; not under
  reduced motion.
- **An answer is done when its text is** (`isWritten`, the text part's `done` state),
  not when the stream closes, which may wait for its follow-ups: the bar is busy only
  while the answer is written (`isAnswering`), and the next question, or a retry, aborts
  that wait (once: a second send while it settles is ignored). It holds because an
  answer is one text part (`answerOnly`): a provider streaming several would free the
  bar mid-answer. The follow-ups list under the latest answer only, quiet text behind an
  arrow, and leave with it when the next question is sent. A question back lists its
  choices the same way (`Suggestions`), without the copy and regenerate actions: it is a
  step towards the answer, not one.
- **The thinking label becomes the answer's header** (`Thought`): "Thought for 2 s · 2
  sources", the time until writing starts, folding the sources open, or just "Thought for
  1 s" when nothing was read. The sources rise in one after the other; closing reverses
  them (the last leaves first, sinking, the height folding with them), on the same ease:
  quick to start, soft to land. Opening it releases the log from the bottom, or the log
  would carry it away as it unfolds. The row under the answer holds actions only (copy,
  regenerate), so more can join it.
- **A stacked field scrolls above its buttons**: its bottom padding is the buttons' row,
  and a mask fades the text into that gap and into the top padding, so a long text
  scrolls under soft edges instead of under the buttons. Text that fits never reaches
  either fade.
- **The framed field's radius is a number** (half the bar, then 20px stacked):
  `rounded-full` is an infinite radius, which a transition holds as a capsule then snaps
  at the end.
- **The field measures itself** to decide when to stack: the textarea's own width (the
  bar's is not once the frame's margins apply), in fractional pixels (integer widths
  round the wrong way), without trailing spaces (they hang past the edge without
  wrapping), and half a pixel early (`EDGE`), or the text wraps before the field grows.
- **The topics are centred while they fit** (`justify-center-safe`) and start-aligned when
  they overflow, with a fade growing with what lies beyond each edge (`edgesOf`). A pill is two
  layers: its face (tint, border, text), masked on an eased ramp positioned against the row,
  so the text is gone before the edge, and its blur, masked the same way only while the pill
  reaches a fade (`reachesFade`): Safari drops a backdrop filter under any mask, so a pill
  in full view keeps its blur unmasked, and one fading out loses it there, which its fade
  hides. A mask on the row
  itself would make it the backdrop root and kill every blur. The row pads itself so a
  hovered pill scales without being cut.
- **A sent question fades out of the field** rather than vanishing: a copy of its text
  blurs away over the emptied field.
- **`useWake` decides when the bar is open**: at the top or bottom of the page, under
  reduced motion, while it holds focus, text or an open conversation, when the cursor
  comes near (`lib/ask/zones.ts`: a narrow band wakes it, a wider one keeps it, so it
  does not flicker at the edge), and on a phone while the page scrolls up
  (`lib/ask/travel.ts`, past a threshold so iOS's bounce does not flicker it). Each
  opening replays the entrance, the placeholder written twice and the rim's shine
  sweeping with it, except on a phone after the first: there it reopens already
  written. Its effect cleans up after itself: Strict Mode mounts it twice.
- **A press outside the bar closes it and blurs what it focused**: a press that starts a
  drag (a link, an image) does not move the focus out of the bar by itself.
- **Escape closes one layer**: the conversation first, keeping focus in the field, then
  the field. Closing from the keyboard gives the field back its focus; focusing it from
  outside reopens the conversation it left.
- **Screen readers hear each answer once**: the log is not live (VoiceOver ignores
  `aria-busy` and would read every streamed word); a status line says the step or
  "Thinking…", then the finished answer or the refusal.
- **The orb** is one WebGL context for every orb on the page (`lib/orb/renderer.ts`):
  browsers cap contexts, and a long conversation would open one per answer. The thinking
  glow is a canvas painted from `lib/orb/glow.ts`, inverted in the light theme.

## What the code does not say

- **Only the messages animate their height.** `Fit` measures its content and eases to
  it; the conversation follows its messages without a transition of its own once open.
  Two eased heights in a chain lag each other into a jump.
- **Messages clip with `overflow: clip`, never `clip-path`**: clipped content still
  counts in the log's scroll height under `clip-path`, so the log scrolled mid-arrival
  and the first bubble bounced. `overflow-clip-margin` lets a blurred entrance breathe
  (not in WebKit, which clips it square).
- **The log stays pinned to the bottom** by a `ResizeObserver` on the log and its
  content while sticking; any upward wheel, touch or key releases it, the bottom catches
  it again. "Jump to latest" glides there with Motion: a native smooth scroll is
  overwritten by the next pin.
- **Enter sends unless a composition is open**, and Safari confirms an IME composition
  with an Enter whose `isComposing` is false but whose `keyCode` is 229: both are checked.
- **The placeholder keeps one span per letter at rest**, as while it writes itself:
  Safari does not kern across elements, so a single run at the end tightened the text
  and it jumped left.
- **Dictation records, then transcribes** (`useDictation`, `Recording`, `Waveform`): the
  microphone button spins while the browser asks for access (a refusal is said in the
  island), then the bar becomes cancel, a waveform drawn from the live signal (dots at
  rest, bars scrolling left, faded at both ends), stop-and-insert and stop-and-send. The
  audio goes to `/api/ask/transcribe` once stopped (60 s at most) and comes back cleaned
  up, appended to what was typed, or sent at once. The stop button takes the focus while
  recording, and the transcribing buttons are `aria-disabled`, never `disabled`: a
  disabled button drops its focus, the bar loses it and folds. The field gets the focus
  back after the row has gone, in an effect: a hidden textarea refuses it. Escape cancels,
  while recording and while access is asked. A status line says "Listening", then
  "Transcribing…", filled a task after it mounts so it is read. Only the first stop
  counts; a dictated send while an answer streams lands in the field instead. A refusal
  for rate is said as such, any other failure as one sentence.
  Resizing a canvas clears it, and the bar's width eases on hover: the waveform repaints
  in its `ResizeObserver`, before the frame is shown, or every frame of that ease flashed
  blank.
  Where `MediaRecorder` is missing, there is no microphone.
- **The bar is hidden in production** until it answers for real (`askEnabled`):
  `ASK_ENABLED=true` shows it there, `false` hides it everywhere.
- **`--fade` is registered with a `px` initial value**: a `rem` one is rejected, and an
  unregistered property does not interpolate, so the log's bottom fade snapped.
- **No `mix-blend-mode` over the glass**: it isolates the panel and its backdrop blur
  stops seeing the page.
- **The rim's glow goes out when the bar is no longer lit**, in the effect that drives it:
  the fold's own fade-out was stopped mid-way by that effect's cleanup, leaving a shine on
  the capsule. Closing the conversation with the mouse drops the focus, so the bar folds
  as it does when the visitor clicks elsewhere.
- **The capsule closes on a spring that does not overshoot** (`SETTLE`): the island's
  `MORPH` would crush its 10px into a line.
- **Hover and press change the bar's width by whole pixels**, never `scale`: a scaled
  1px rim lands between pixels and dims.
- **The field is 16px below `sm`**: iOS zooms into a smaller one on focus.
- **On phones the island sits above the bar**: the bar sets `askClearance` (a shared
  motion value, `lib/ask/clearance.ts`), its top plus the hot topics when shown, on every
  frame of its own animation and on every resize, and the island turns it into a
  `translate` of its own. It is measured from the bar's fixed dock, not from
  `innerHeight`: as Safari's toolbar shows or hides at the ends of the page, the two
  disagree for a few frames and the island jumped. A transform on the island alone keeps
  each frame off layout and off a style recalculation of the whole page, which a
  variable on the root cost.
- **The dock's box is `invisible`, the bar inside it `visible`**: while the full-width
  fixed box is visible, Safari 26 on iPhone stops drawing the page under its floating
  toolbar and paints a solid band instead, wherever the box sits and even when it is empty
  or transparent. Hiding the box and showing its child keeps the bar, its taps and its focus
  intact. Checked in the iOS simulator; `PageBlur` stays hidden on iOS, where Safari blurs
  under its toolbar itself.
- **The open bar is `touch-none`** while focused or expanded: a drag that starts on the
  header or the field would otherwise scroll the page behind it, and on iOS move the
  panel with the visual viewport. A scroll container decides its own touches, so the
  one-line field is `touch-none` too, the topics `touch-pan-x`, and the log and the
  stacked field keep scrolling with `overscroll-contain`.
- **The jump to the latest answer keeps the field's focus** (`preventDefault` on pointer
  down). The log is capped only while the field has focus (iOS may shrink the page under
  the keyboard rather than cover it, and then nothing is lifted), and the cap moves only
  by 24px or more (`roomChange`): following every pixel the visual viewport reports while
  Safari settles made the panel shrink and grow several times. When the keyboard closes
  the cap goes and the log grows back over 300ms (`data-growing` on the dock); it never
  eases down under a keyboard that is opening.
- **The conversation is laid out at the bar's final width** while the frame morphs from
  the capsule, centred and clipped: at the growing width its lines wrapped again on
  every frame and the log jumped up and down until the frame settled.
- **The bar rides above the keyboard** (`lib/ask/keyboard.ts`): iOS and Chrome on Android
  cover the page without resizing it, so the dock is translated by what the visual viewport
  hides, and the log is capped to the room left under the status bar. A pinch zoom also
  shrinks the visual viewport, so a zoomed page neither lifts nor caps anything.
- **The capsule's hit area is 44px**, drawn by a pseudo-element only while it is tiny:
  over the open bar it would swallow taps meant for the field.
- **Tests replace `AnimatePresence`**: Motion's exits never finish under fake timers.
