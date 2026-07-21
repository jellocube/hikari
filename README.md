# Hikari — Japanese Learning Game

A calm, mobile-friendly Japanese tutor with translation, vocabulary, kana, and
radical quizzes. Progress is stored locally in the browser.

## Start here

- [`index.html`](./index.html) contains the complete game interface, content,
  styles, and interactions.
- `app/` provides the small hosted page shell.
- `worker/` serves the root game file to that shell.
- `tests/` protects the learning content and accessibility features.

Open `index.html` directly for the standalone game, or run the hosted version:

```bash
pnpm install
pnpm dev
```

## Checks

```bash
pnpm test
pnpm lint
```

The production build is generated with `pnpm build`. Hosting settings live in
`.openai/hosting.json`.
