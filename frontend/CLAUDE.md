# CLAUDE.md — Frontend

This file defines the code conventions for the project's frontend. It goes inside `frontend/CLAUDE.md`. Any code generated or modified in this folder must follow these rules.

## Stack

React + TypeScript, Vite as the bundler, Tailwind CSS, **pnpm** as the package manager. Mobile-only design. No external state management library (Redux, Zustand, etc.) — the app's state is small enough to be handled with `useState`/`useReducer` and React Context. Don't introduce a global state dependency without a concrete reason for it.

## Folder structure

```
frontend/
├── src/
│   ├── components/
│   │   ├── ChatBubble/
│   │   │   ├── ChatBubble.tsx
│   │   ├── PlanCard/
│   │   │   ├── PlanCard.tsx
│   │   ├── Footer/
│   │   │   ├── Footer.tsx     # global footer, rendered on every screen
│   │   ├── Landing/           # feature folder: the landing page sections
│   │   │   ├── LandingHeader.tsx
│   │   │   ├── Hero.tsx
│   │   │   ├── PhoneMockup.tsx    # internal to Landing, not exported
│   │   │   ├── HowItWorks.tsx
│   │   │   ├── CallToAction.tsx
│   │   │   ├── LandingIcon.tsx    # internal to Landing, not exported
│   │   │   └── index.ts           # re-exports the public sections only
│   │   └── index.ts          # barrel file: re-exports all components
│   ├── pages/
│   │   ├── Landing.tsx        # entry screen
│   │   ├── UnlockScreen.tsx
│   │   └── ChatScreen.tsx
│   ├── hooks/
│   │   ├── useAudioRecorder.ts
│   │   ├── useSession.ts
│   │   └── useFollowUpLimit.ts
│   ├── apiCalls/
│   │   ├── client.ts          # base fetch/axios instance, handles the session token
│   │   ├── session.ts         # POST /api/session/
│   │   ├── queries.ts         # POST /api/queries/
│   │   └── messages.ts        # POST /api/messages/
│   ├── types/
│   │   └── index.ts           # Resource, Plan, ChatMessage, ApiError, etc. Named with Interface at the end for each one
│   ├── helpers/
│   │   ├── constants.ts       # API routes, limits (e.g. MAX_FOLLOW_UP_QUESTIONS = 2), error messages, landing links, APP_VERSION
│   │   └── formatters.ts      # pure utils (time formatting, validation, etc.)
│   ├── assets/
│   ├── App.tsx                # decides which screen is shown (Landing → Unlock → Chat)
│   ├── Layout.tsx
│   ├── main.tsx
│   ├── vite-env.d.ts          # type declarations for Vite globals (e.g. __APP_VERSION__); must be committed
│   └── index.css              # Tailwind entrypoint + shared component classes (.btn-light, .btn-outline-light)
├── public/                    # static files served as-is (favicon, how-to-work.mp4 + thumbnail)
├── .env.example
├── .eslintrc.cjs
├── .prettierrc
├── tailwind.config.ts
├── tsconfig.json
├── vite.config.ts
└── package.json
```

### Organization rules

- **`components/`**: one component per folder, with its `.tsx` file. The root `index.ts` in `components/` re-exports everything, so the rest of the app always imports from `@/components`, never from a deep path.
  - **Feature folders** (e.g. `Landing/`) are the exception: they group the sections of one page, still one component per file. They have their own `index.ts` that exports only the public sections, which the root barrel re-exports with `export * from './Landing';`. Helper pieces used only inside the folder (`PhoneMockup`, `LandingIcon`) are imported with a relative path (`./LandingIcon`) and are not exported.
- **`pages/`**: the screens in the flow: landing, unlock and chat. A page composes components and hooks — it holds no business logic and makes no direct `fetch` calls of its own.
- **`hooks/`**: all logic reused across components or pages. Always prefixed with `use`. A hook should not render JSX.
- **`apiCalls/`**: every HTTP call to the backend lives here, not inside components or hooks directly. Hooks consume the functions in `apiCalls/`, never the other way around.
- **`helpers/`**: constants and pure utilities. **No loose magic strings or numbers inside a component** — every API route, numeric limit, `sessionStorage` key, error message, external link (`LANDING_LINKS`), section anchor id (`LANDING_SECTION_IDS`), asset path (`HOW_IT_WORKS_VIDEO`) or version (`APP_VERSION`) goes as a named constant in `helpers/constants.ts` and gets imported where needed. Static content lists that only one component renders (e.g. the steps in `HowItWorks.tsx`) can live as a typed module-level array in that component's file.
- **`types/`**: shared interfaces and types. If the backend ends up exposing an OpenAPI schema via `drf-spectacular`, this is the place for the generated types, or for hand-written equivalents in the meantime. All the interfaces should be named with the "Interface" at the end for example "ResourceInterface".

## Code conventions

- Functional components only, no class components.
- One component per file. File name and component name in `PascalCase`.
- Hooks, helpers, and API files in `camelCase`.
- Props always typed with an `interface` (`interface ChatBubbleProps { ... }`), never `any`.
- Named exports for components (not `export default`), so the `components/index.ts` barrel file works consistently.
- No business logic or network calls inside a presentational component — that lives in `hooks/` or `apiCalls/`.
- Accessibility: every icon-only button (record, send, cancel) needs an `aria-label`. Since the app relies on a single large audio button as its main interaction, pay special attention to focus states and touch target sizes.
  - Touch targets at least 44px tall (`min-h-11`), with a visible `focus-visible:` outline on every button and link.
  - Use `<button type="button">` for actions (changing state) and `<a>` for navigation (anchors, external links), even when they look the same. A non-submit button inside a `<form>` must have `type="button"`.
  - Decorative SVG icons get `aria-hidden="true"`. Static illustrations of the UI (e.g. `PhoneMockup`) are a single `role="img"` with an `aria-label`, and contain no real inputs or buttons.
  - `<video>` without an audio track uses `muted` (satisfies `jsx-a11y/media-has-caption`); a video with speech needs a captions `<track>`.
- Centralized error handling: the error messages shown to the user should be mapped from `helpers/constants.ts`, not written inline in the component that displays them.
- All UI text is in **English** (`<html lang="en">` in `index.html`). Only add a `lang` attribute to a subtree if its text is in a different language.

## Screen flow

- There is no router. `App.tsx` picks the screen with plain state: if a session token exists → `ChatScreen`; else if the user clicked a "try the demo" button (`hasStartedDemo`) → `UnlockScreen`; otherwise → `LandingPage` (the default entry screen).
- Pages don't change screens themselves: they receive callbacks as props (`onTryDemo`, `onBack`, `onUnlock`, `onSessionExpired`) and `App` decides what happens. Keep this pattern for new screens; consider a router only if the flow needs real URLs or browser back/forward support.

## Layout and styling

- Mobile-first: write the base classes for phones and add `sm:` / `md:` / `lg:` for larger screens. Nothing may cause horizontal scroll at ~375px.
- `Layout.tsx` has no max width, so backgrounds can span the full screen. Each screen uses two layers: an outer element that paints the background at full width, and an inner column `mx-auto w-full max-w-*` that limits the content (`max-w-md` for the unlock form, `max-w-2xl` for the chat, `max-w-6xl` for landing sections). Don't put `max-w-*` on every child.
- Shared button styles live in `index.css` under `@layer components` (`.btn-light`, `.btn-outline-light`) because they're used on both `<button>` and `<a>`. Reuse them instead of copying the utility classes.
- Brand palette (Tailwind): `blue-800` header/CTA bands, `blue-700 → blue-600 → blue-300` gradients, `blue-950` dark accents, headings and footer, `gray-100` light sections.

## TypeScript

- `strict: true` in `tsconfig.json`, no exceptions.
- Path aliases configured in both `tsconfig.json` and `vite.config.ts`: `@/components`, `@/pages`, `@/hooks`, `@/api`, `@/types`, `@/helpers`. No long relative imports like `../../../components`.

## ESLint and Prettier

- ESLint with `@typescript-eslint/recommended`, `eslint-plugin-react-hooks` (hooks rules), and `eslint-plugin-jsx-a11y` (accessibility).
- Prettier for formatting, integrated with `eslint-config-prettier` so the two tools' style rules don't clash.
- Suggested base config for `.prettierrc`: single quotes, semicolons, `trailingComma: "all"`, `printWidth: 100`.
- Optional but recommended for this project: `husky` + `lint-staged`, running `eslint --fix` and `prettier --write` on staged files at pre-commit.

## package.json — expected configuration

```json
{
  "name": "community-resources-frontend",
  "private": true,
  "version": "1.1.0",
  "type": "module",
  "packageManager": "pnpm@9",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "lint": "eslint . --ext ts,tsx",
    "lint:fix": "eslint . --ext ts,tsx --fix",
    "format": "prettier --write .",
    "type-check": "tsc --noEmit"
  }
}
```

Main dependencies: `react`, `react-dom`.
Main dev dependencies: `typescript`, `vite`, `@vitejs/plugin-react`, `tailwindcss`, `postcss`, `autoprefixer`, `eslint` plus the plugins listed above, `prettier`, `eslint-config-prettier`.

## Versioning

- `package.json` `"version"` is the single source of truth for the frontend version. `vite.config.ts` reads it and injects it with `define` as `__APP_VERSION__` (declared in `src/vite-env.d.ts`); `helpers/constants.ts` exposes it as `APP_VERSION`, which the footer displays. To release, bump only `package.json` — never hardcode the version in a component.
- Keep the backend API version (`SPECTACULAR_SETTINGS["VERSION"]` in `backend/config/settings.py`) in sync by hand when releasing.

## Environment variables

- Any variable exposed to the frontend must be prefixed with `VITE_` (Vite's requirement to expose it to the client).
- `.env` is never committed. Keep `.env.example` up to date with the required keys (e.g. `VITE_API_BASE_URL`) without real values.
- Never put an OpenAI or Anthropic API key in a frontend environment variable — those calls live exclusively in the backend.

## Testing

Vitest + React Testing Library, focused on the hooks (`useAudioRecorder`, `useFollowUpLimit`).
