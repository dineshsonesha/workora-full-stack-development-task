# Skill Shelf

A course finder: search 250 short courses by words, category and level, sort them, and move through them a page at a time. The search box waits for a pause before it asks, and the address bar keeps the search.

**Live app:** (https://workora-full-stack-development-task-6.onrender.com/)

**Built for:** Workora Full Stack Development, Task 7 (Live Query Filter System)

![Skill Shelf course search, filters and results](screenshot.jpg)

## What it does

- Search by words in the title, summary, teacher and topics; every word must match
- Category checkboxes (several at once) with live counts, a level filter and four sort orders
- Pages of 12 with numbered page buttons, and a link to any page that works
- The search box waits for a pause in typing (debounce) and cancels answers it no longer needs
- Loading, empty and error states, and cards that fit any screen
- Unit tests for the page helpers (npm test) and API checks (npm run check)

## Start it on your computer

1. Install Node.js 22 or newer.
2. In this folder, run `npm install`.
3. Run `npm run dev` and open http://localhost:3000.
4. Run `npm test` for the unit tests, and `npm run check` (with the server running) for the API.
5. `npm run slow` starts the server with slow answers, to see the loading state.

## Deploy to Render

Push the repository to GitHub, then create a Render Web Service from it. In this multi-task repository, set the root directory to `workora-full-stack-development-task-7/starter`; use `npm ci` for the build command and `npm start` for the start command. The app listens on Render's `PORT` environment variable and does not need a database or other secrets. After deploy, replace the Live app line above with the service URL and check it with `node check-api.mjs https://your-service.onrender.com`.

## API

| Method | Address | What it does |
|---|---|---|
| GET | /api/courses | One page of matching courses: `{ items, page, limit, total, totalPages, counts }`. Query: search, category (names joined by commas), level, sort, page, limit. 200 or 400 |
| GET | /api/categories | Every category with its number of courses |

Every error comes back as JSON: `{ "error": "what went wrong" }`.

## How I checked it

- `npm test`: 8 helper tests passed.
- `node check-api.mjs http://localhost:3077`: all 17 API checks passed, including search, category and level filters, sorting and pagination.
- Opened the app in Chrome and checked the course cards, category counts and combined filters render.

## What this project taught me

I learned how to validate query parameters before using them, keep sorting stable across pages, and debounce requests while cancelling outdated fetches. The trickiest part was making counts and multiple filters agree with the displayed results. For a much larger catalogue, I would move the search and filtering work to a database with indexed queries.
