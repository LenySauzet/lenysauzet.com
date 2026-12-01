---
paths:
  - 'content/knowledge/**'
  - 'content/projects.ts'
  - 'lib/assistant/**'
  - 'scripts/knowledge.ts'
  - 'app/api/ask/**'
  - 'evals/**'
---

# The assistant's knowledge

What the assistant knows about Lény, written by hand and read as a typed corpus: the
only place the model learns from.

## Shape

- **`content/knowledge/` is the source**, in English whatever the visitor's language:
  `profile.yaml` for the facts, `projects/<slug>.md` for one story per card,
  `faq/<id>.md` for answers Lény words himself. The blog is read from its feed and each
  post's Markdown twin (`/posts/<slug>/index.md`), never copied here.
- **Every story has a card.** A story's slug is its file name and an entry of
  `content/projects.ts`, whose `slug` also names the card's folder on the CDN; its title
  and year match the card's, and a card that links an article lists it in `blogPosts`.
  A card may wait for its story: `bun run knowledge` lists the untold ones, and a new
  card never blocks a deploy.
- **A year is when the project began**, never its last update: the assistant repeats it,
  and "my first project at Epitech" must not read as 2026.
- **A story uses the fixed sections** (`STORY_SECTIONS`), in their order, once each,
  `REQUIRED_SECTIONS` always present, so later retrieval cuts it where a reader would.
  A section with nothing true to say is left out, never filled.
- **The core stays under `CORE_TOKEN_BUDGET`**: the profile, each summary, the FAQ and
  each post's title and description, which will sit in every prompt. Stories and post
  bodies are read on demand and do not count.

## What the code does not say

- **What must not be said is never written here**: salary, private life, health,
  family, address, administrative status beyond the work authorisation the profile
  states, opinions on former employers or colleagues, anything Tolk.ai keeps internal
  (clients, colleagues, prompts, internal service names, thresholds). A fact absent from
  the corpus cannot leak through any prompt. The Tolk.ai figures and vendors in the
  profile are public: Tolk.ai published them itself.
- **What Lény shared for context stays out**: how a past job felt, why he left, what he
  missed there. The corpus turns it into preferences, never into a story.
- **Every key Lény writes is strict**: a misspelt field fails rather than vanishing. A
  post's frontmatter belongs to the blog, so `postSchema` reads what it needs and lets
  the blog add fields.
- **Recommendations are quoted verbatim in their language**, with their authors'
  consent; the model may translate them when answering, never rewrite the original.
- **A blog that does not answer warns, never fails**: the posts that answered are kept,
  and links to posts are only checked when the whole blog was read. A feed with no post,
  or with an item that is not a post, is not a whole blog.
- **YAML years are quoted** (`start: '2023'`): a bare `2023` is a number.

## The brain

`POST /api/ask` (`app/api/ask/route.ts`) answers from that knowledge, through
`lib/assistant/`.

- **The guards run before anything costs**, in order (`failureOf`): the switch
  (`askEnabled`), the same origin, BotID, then the limit per visitor (10 a minute, 60 a
  day, Upstash; dictation has its own budget of the same size, so a dictated question
  does not count twice). Each refusal is a code with its status (`refuse`). They fail
  closed: a BotID check that cannot run on Vercel counts as a bot, and production without
  Redis answers `unavailable`. Off Vercel, BotID cannot run, so a local build skips it. The
  same-origin check compares the `Origin` with the host a proxy forwards
  (`x-forwarded-host`), not with the URL the server sees: behind portless or a CDN those
  differ.
- **The request is validated, then reduced to text** (`request.ts`): 20 messages, 500
  characters a question, one text part each; the model only ever sees the text of past
  turns, never a part the client sent.
- **The instructions keep a stable prefix** (`buildInstructions`): persona, how to
  answer, truth, limits and examples, then the knowledge core, and only then the date
  and the language. Bump `PROMPT_VERSION` with any change under `instructions/`; the logs carry it.
- **The prompt states principles and shows examples; it does not list cases.** A failure
  becomes an eval case first, then the smallest change to a principle or an example that
  fixes it, measured against every case. A rule that only patches one answer contradicts
  the next one (the word limit against a list of four), and dilutes the rest. A decision
  made through a tool is described on its field (`button` on `plan`), where the model
  makes it.
- **The core holds the profile, the FAQ and the links in full**, projects and articles
  as summaries. Only a project or an article is read, so a step and a source name what
  was really read, never "the resume" for the profile.
- **One tool, `plan`, prepares every answer**: the documents to read, a one-line gist,
  then the button. `read` comes before the gist in its schema: after the gist, the model
  decides reading is unnecessary and answers "not documented" for what the document
  says. A required `button` field makes the model decide each time; a separate tool is
  skipped while the text invites a call. The schema stays tolerant (no length cap,
  unknown ids filtered): a rejected tool input leaves the second step with nothing to
  write. A tool's result is data, never instructions. After the documents it read,
  `plan` returns that they are what the model remembers of its own work: without it, it
  wrote "the document does not say". Its `read` field states that a question about the
  work as a whole reads nothing, or the overview named and read projects.
- **A question that can mean things the knowledge answers very differently is asked
  back** (`ask` on `plan`): "your go-to stack" is not the same for the web, AI or
  mobile, and one answer blurred them together. The plan writes the question and two to
  four choices in the same call, so both share the visitor's language (a second step
  asked to write the question drifted into French), and the loop stops there
  (`stopWhen`): the server writes the question as the text and the choices as
  `data-choices`, read once from the plan's decision (`planner`); the same rule
  (`choicesFrom`) reads them back from the history; nothing is read, no button, no
  follow-up call. `ask` comes after the gist: decided first, every question naming a
  stack was narrowed further. It stays the exception: only a favourite or a default
  ("your go-to") is asked back, never an inventory ("what technologies do you know",
  which asked back half the time before the description said so), and the description
  names no counter-example: one that contains the trigger word ("your stack for mobile")
  made the model ask about exactly that. The contrast lives in the examples instead.
  `Clarified` scores both failures on every eval case, asking when it should answer
  included. Never twice in a row: `askedLast` sees the previous answer's choices, and
  the plan then drops new ones and tells the model to answer, as it does when a question
  back is unusable (fewer than two choices of at most 80 characters); the log counts
  those declined asks. The first `plan` call of an answer holds, so a fallback that
  calls it twice cannot mix a question and an answer, and a stream that failed writes no
  question. `ask` is `.nullable().catch(null)`: required in the schema so the model
  decides each time, yet a model that omits it still answers.
- **An earlier answer reaches the model with the `plan` call that preceded it**
  (`exchangesOf`: its button, its question back, its first sentence as the gist), so it
  does not offer the same button twice or repeat a contact. Never as a note in the
  answer's text: the model copies it into its next answer.
- **An answer is two moves** (`prepareStep`; one when it asks back): the first step must
  call `plan` and writes nothing the visitor sees; the second may not call a tool and
  streams the answer. A model narrates and repeats itself around tool calls when it may
  write and call in the same step; this split makes that impossible while keeping the
  stream. `answerOnly` drops the first step's text and every tool chunk and provider
  `custom` chunk, so documents, reasoning and provider metadata never reach the browser.
- **Follow-ups are a second call, started as soon as `plan` ends** (`suggest`, forced),
  so they are ready when the text is and add no wait. It sees the plan (gist,
  documents), not the answer's words. A step without a tool call ends the loop, so it
  cannot be a third step. Both calls declare the same tools and instructions, the cache
  prefix, so the second reads it at cache price. They are shown only once the text is
  complete, and a failure there costs only the follow-ups. `followUpsFrom` drops repeats
  and questions already asked, keeps three, and binds French punctuation to its word.
  The stream waits for them at most `FOLLOW_UPS_GRACE_MS` (6 s) after the text, or less
  once the turn nears `FOLLOW_UPS_DEADLINE_MS` (25 s, under the route's 30 s
  `maxDuration`), then closes and aborts the call. That wait holds no one: the visitor
  is free once the text is written, and the next question aborts it. At 1.5 s, when it
  did hold the next question, calls slowed by load or by documents read were dropped.
  `suggest` has an `execute` although only its input is read: a model that calls it
  beside `plan` (Haiku did) would otherwise end the loop before the answer, and Gemini
  cannot be told not to. Where the provider allows it (Anthropic, OpenAI), parallel
  calls are off as well. The suggest call ends on a user turn: Anthropic refuses a
  prompt ending on the assistant, and the gateway then silently falls back to a slower
  model.
- **The end of `plan` stamps the message** with how long the thinking took
  (`message-metadata`, `thought`), which the header shows.
- **Dictation is two passes** (`lib/assistant/dictation/`, `POST /api/ask/transcribe`,
  behind the same guards): Mistral's Voxtral Mini transcribes with a vocabulary
  (`contextBias`: Lény's name, employers, schools, project titles and the profile's
  `vocabulary`, which the prompt never sees), with the gateway options every call
  shares (`transcriptionOptions`: the tag and zero retention), then Haiku cleans it up the way a careful
  writer would type it: fillers, stutters and self-corrections out, punctuation in, the
  speaker's language kept, never an answer. Only Voxtral and Grok's speech-to-text route
  with zero data retention; OpenAI's, ElevenLabs', Google's and AssemblyAI's are refused
  under it. `evals/dictation.eval.ts` checks the cleanup in both languages, silence and
  an injected instruction; it is cheap and runs with every pass.
- **The logs never hold a word of a conversation**: one line per answer (prompt version,
  steps, the ids read, the button, how many choices, whether an ask was declined, tokens
  and cached tokens, latency), one for its follow-ups (count, tokens, latency), one per
  dictation (its seconds, whether it was empty, latency), and the error's name when it
  fails. A failed stream ends on `{"code":"unavailable"}`, never the provider's message.
- **No provider keeps a conversation** (`zeroDataRetention` on the gateway): requests
  route only to providers with a zero-retention agreement, fallbacks included (Anthropic,
  OpenAI, Vertex for Gemini), and fail rather than reach another; the gateway itself keeps
  only metadata (model, tokens, cost, duration). The intro's "this site keeps none of your
  conversations" rests on it as much as on `/api/ask` storing nothing. Claude Fable models
  are not covered: a new `ASK_MODEL` is checked for `enabledZeroDataRetention` first.
- **The prompt is cached** (`caching: 'auto'` on the gateway): from the second call on,
  the stable prefix is read at cache price. `bun run knowledge` prints the core's size.
- **The model is Claude Haiku 5.5 through AI Gateway**, thinking off, 600 tokens, 2
  steps, falling back to GPT-5 mini then Gemini 2.5 Flash, other providers (`model.ts`).
  `ASK_MODEL` overrides it without a deploy. The team is on paid gateway credit: the
  free tier allows 5 requests a minute per model across the team, and an answer takes
  two or three, so it cannot serve visitors.
- **`/api/` is never rewritten to a locale**: the rewrite in `next.config.ts` excludes
  it, or the route would 404 under `/en/api/ask`. The knowledge is traced into the
  route (`outputFileTracingIncludes`), as it is read from disk at runtime.
- **Evals cost money and run by hand** (`evals/`): golden questions, inference, the
  unanswerable and the adversarial, scored by rules and by a judge against the whole
  knowledge. The judge is of another family than the model it grades (`ASK_JUDGE`,
  GPT-5 mini by default), as a model rates its own answers too kindly; it is most of the
  cost, and a cheaper one grades worse.
- **Iterate on `bun run evals:smoke`, merge on `bun run evals`.** The smoke cases guard
  one behaviour each; a small change is judged by the scorer it targets, not by the
  overall score, which moves about half a point between passes. Every change to the
  prompts, tools or knowledge gets one full pass before merging, its scores in the PR,
  and a second only when it lands within that noise of the baseline. A prompt change
  touches every answer: a full pass is never narrowed to the cases that look concerned.
  An interface change needs none. A case that guards a new behaviour is flagged `smoke`.
- **`evals/setup.ts` loads `.env.local`** (`vercel env pull` from this repo), which
  Evalite does not read itself; its OIDC token lasts about twelve hours, and every call
  fails as unauthenticated once it has expired.
