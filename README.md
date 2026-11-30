# Task Management — Artefact

An implementation of the requirements in [CHALLENGE.md](./CHALLENGE.md): a task CRUD application built with Next.js 15, React 19, TypeScript, and tRPC 11. Includes a responsive English interface, validation, operation feedback, and incremental loading.

## Run Locally

Requires Node.js 20.9 or later and npm. No database, credentials, or environment variables are needed.

```bash
npm ci
npm run dev
```

Open http://localhost:3000. The list starts empty; select **New task** to add a task.

To run a production build locally:

```bash
npm run build
npm start
```

## Verify

```bash
npm run typecheck
npm test
npm run build
npm run format:check
```

The backend tests exercise the tRPC router with isolated storage: complete CRUD, required titles, field length limits, invalid IDs, missing tasks, and pagination during insertions and deletions.

For browser tests, install Chromium once and use an up-to-date build:

```bash
npx playwright install chromium
npm run build
npm run test:e2e
```

On Linux systems missing the required system libraries, use `npx playwright install --with-deps chromium`. Browser tests use a dedicated server on port 3100 and cover CRUD, validation, server-rendered HTML, pagination, network failures, and missing-task pages on desktop and mobile.

Use `npm run format` to format the code. The transitive PostCSS dependency has an override to a patched version while keeping Next.js on the major version required by the challenge.

## How It Works

- **Listing:** `/` is rendered on the server for each request, using the tRPC caller to preload the first 12 tasks. Additional pages are loaded over HTTP/tRPC using `IntersectionObserver`. A button supports manual loading and retrying failed requests.
- **Forms:** `/tasks/new` creates a task, and `/tasks/[id]/edit` edits an existing task. Functional components and hooks manage fields and submission states. Zod shares validation rules between frontend and backend: the title is required after trimming whitespace and allows up to 120 characters; the description is optional and allows up to 2,000 characters.
- **Feedback:** success and error messages, loading states, deletion confirmation, and error and missing-task pages. Forms include labels, invalid-field indicators, and accessible alerts.
- **API:** `/api/trpc/[trpc]` exposes `tasks.list`, `tasks.get`, `tasks.create`, `tasks.update`, and `tasks.delete`. `list` accepts `limit` (1–50, default 12) and `cursor`, returning `items`, `nextCursor`, and `total`. TypeScript infers the client contract from the router.
- **Model:** UUID `id`, `title`, optional `description`, and an ISO 8601 `createdAt` timestamp. New tasks appear first. An internal sequential cursor allows pagination to continue even when a previously loaded task is deleted.
- **Memory:** a process-wide `Map` stores records, including during local hot reload. State is lost on restart and is not shared between processes or instances. Use a single Node.js instance for testing; serverless hosting may maintain different lists in each instance. This approach satisfies the requested in-memory storage.
- **Language:** UI text, validation messages, source identifiers, routes, test data, and documentation use English. Dates and character counts use the `en-US` locale. Dates are displayed in the `America/Sao_Paulo` time zone.

## Structure

```text
src/app/         Pages, layout, styles, and the tRPC HTTP handler
src/components/  Task list and form
src/lib/         Shared schema and tRPC client
src/server/      tRPC router and in-memory storage
tests/           Backend and browser tests
```

The application uses custom CSS and system fonts, with no external services or personal sample data. `CHALLENGE.md` is the source of truth for requirements. Next.js remains on major version 15 as specified in the challenge context; resolved dependency versions are recorded in `package-lock.json`.

## Submission

Submitted the code through this public GitHub repository. Used only fictional data and kept sensitive information out of the repository. Environment files (`.env*`), build artifacts, and local dependencies are ignored by Git.
