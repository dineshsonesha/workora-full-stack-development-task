# Quick Notes

A small full-stack note-taking app built with Node.js, Express, and a responsive HTML/CSS/JavaScript frontend. It uses a JSON file for local storage and `fetch()` so notes can be created and deleted without reloading the page.

**Live app:** Add your Vercel deployment URL here before submitting.

![Quick Notes app showing the note editor and saved notes](screenshot.png)

## Features

- Create notes up to 500 characters and view them newest first.
- Delete notes without reloading the page.
- Show validation and connection errors in the interface.
- Render note content as plain text and preserve line breaks.
- Adapt the layout for phones and laptops.

## Run locally

Install Node.js 22 or newer. From this folder, run:

```sh
npm install
npm run dev
```

Then open <http://localhost:3000>. Leave the terminal running while using the app.

## API

| Method | Endpoint | Behavior |
| --- | --- | --- |
| GET | `/api/notes` | Returns all notes, newest first. |
| POST | `/api/notes` | Adds `{ "text": "..." }`; returns 201, or 400 with a JSON error. |
| DELETE | `/api/notes/:id` | Deletes a note; returns 204, or 404 if it does not exist. |

Errors use the JSON shape `{ "error": "what went wrong" }`.

## Check the API

With the local server running, open another terminal in this folder and run:

```sh
npm run check
```

To check a deployment, run `node check-api.mjs https://your-app-url`. The local API check passes all 11 provided checks.

## Deploy

**Vercel:** Import this repository. Set the project root to `starter` if this folder is nested in the repository; leave the root setting blank if the repository contains these project files directly. Vercel detects the Express app automatically. The JSON store uses temporary function storage on Vercel, so notes are not guaranteed to survive restarts or separate function instances. Use a database for persistent data.

**Render:** Create a Node Web Service connected to this repository. Set the root directory to `starter` if needed, use `npm install` as the build command, and `npm start` as the start command. Render's default filesystem is temporary, so use a database if notes need to persist across restarts or deployments.

## What I learned

This project helped me connect an Express API to a browser interface with asynchronous `fetch()` requests. I also practiced validating input on the server and safely displaying user content with `textContent`. A next step would be moving notes into a database for persistent storage.
