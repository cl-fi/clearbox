# Repository Guidelines

## Project Structure & Module Organization
`clearbox` is a pnpm workspace with three TypeScript apps and one Move package. `frontend/src/` contains the React + Vite UI, organized into `pages/`, `layouts/`, and reusable `components/`. `backend/src/` serves the REST API and Sui integration, while `judging-service/src/` handles README fetching, Gemini scoring, and Ed25519 signing. Smart contracts live in `contracts/sources/` with `clearbox.move` and `clearbox_tests.move`. Deployment helpers live in `scripts/`.

## Build, Test, and Development Commands
Install dependencies once with `pnpm install`.

- `pnpm dev`: runs frontend, backend, and judging service together.
- `pnpm build`: builds all workspace packages.
- `pnpm --filter frontend build`: type-checks and bundles the SPA only.
- `pnpm --filter backend dev`: runs the API against `../.env`.
- `pnpm --filter judging-service dev`: runs the judging service against `../.env`.
- `cd contracts && sui move build`: builds the Move package.
- `cd contracts && sui move test`: runs Move unit tests.
- `./scripts/deploy.sh`: publishes the Move package to Sui Testnet.

## Coding Style & Naming Conventions
Use TypeScript with ES modules and 2-space indentation, matching the existing codebase. Prefer `PascalCase` for React components and page files (`CreateCompetition.tsx`), `camelCase` for functions and variables, and short, descriptive filenames for backend modules (`store.ts`, `sui.ts`). Keep imports explicit and preserve the current `.js` import suffixes in TypeScript source. There is no configured ESLint or Prettier setup yet, so keep changes consistent with nearby files.

## Testing Guidelines
Automated tests currently exist only for the Move package in [`contracts/sources/clearbox_tests.move`](/Users/dylan/Desktop/clearbox/contracts/sources/clearbox_tests.move). Run `sui move test` before changing contract behavior. For frontend and Node services, rely on `pnpm build` plus focused manual checks through `pnpm dev` until a JS test runner is introduced. When adding tests, keep them close to the module they validate and use filenames that mirror the feature under test.

## Commit & Pull Request Guidelines
Recent history follows Conventional Commit prefixes such as `feat:`, `feat(frontend):`, and `docs:`. Keep commit messages imperative and scoped when helpful. PRs should describe the user-visible change, note any contract or environment impact, link the related issue, and include screenshots for UI changes. If `.env` or chain configuration is affected, call that out explicitly in the PR body.

## Security & Configuration Tips
Never commit real secrets. Use `.env.example` as the template for local setup, especially `SUI_PRIVATE_KEY` and `PACKAGE_ID`. Treat Gemini API keys as session input only, not stored configuration.
