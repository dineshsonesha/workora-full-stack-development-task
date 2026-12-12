# Quick Notes

A small notes app: an Express API that keeps notes in a JSON file, and a page that lists, adds and deletes them with fetch(), without reloading.

**Live app:** https://workora-full-stack-development-task.onrender.com/

**Built for:** Workora Full Stack Development, Task 1 (Quick Note Application)

![Quick Notes app showing the note editor and saved notes](screenshot.png)

## What it does

- Add a note of up to 500 characters; it appears at the top straight away
- Delete a note
- Clear error messages from the server, shown on the page
- Works on phones and laptops

## Start it on your computer

1. Install Node.js 22 or newer.
2. In this folder, run `npm install`.
3. Run `npm run dev` and open http://localhost:3000.

## API

| Method | Address | What it does |
|---|---|---|
| GET | /api/notes | Every note, newest first |
| POST | /api/notes | Adds a note. Send `{ "text": "..." }`. Answers 201, or 400 with an error |
| DELETE | /api/notes/:id | Deletes a note. Answers 204, or 404 |

Every error comes back as JSON: `{ "error": "what went wrong" }`.

## Checks

- `npm run check` runs `check-api.mjs` against the running server. To check a deployed app, run `node check-api.mjs https://workora-full-stack-development-task.onrender.com/`.
- The local API check passes all 11 checks, including input validation, JSON errors, and deletion.

## What I learned

This project helped me connect an Express API to a page using asynchronous `fetch()` requests. I also practiced validating data on the server and rendering user text safely with `textContent`. For a production version, I would replace the JSON file with a database so notes persist reliably when hosted.

## Deploy on Render

Create a Web Service connected to this repository. Set the root directory to this project folder if the repository contains other files, use `npm install` as the build command and `npm start` as the start command, and choose the free instance type. After deployment, replace the Live app line above with the service URL and run the API check against it.
