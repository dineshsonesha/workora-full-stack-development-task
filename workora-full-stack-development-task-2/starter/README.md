# Profile Cards

A form-based profile card generator built with Node.js, Express, and HTML/CSS/JavaScript. The browser shows a live preview, while the server validates and tidies the submitted details, saves each profile, and renders a safe, shareable HTML page.

**Live app:** https://workora-full-stack-development-task-2.onrender.com/

## Screenshots

The maker page includes the form and live preview:

![Profile Cards form and live preview](screenshot.png)

A saved profile is rendered as its own shareable page:

![Server-rendered profile card](generated-card.png)

## Features

- Live card preview for name, bio, skills, and social links.
- Server-side validation with all field errors shown together.
- Duplicate skills removed without changing the first spelling.
- A unique shareable page for each saved profile.
- User text escaped in server-rendered HTML; external links restricted to HTTP or HTTPS.
- Responsive layout for desktop and mobile screens.

## Run locally

Install Node.js 22 or newer. From this folder, run:

```sh
npm install
npm run dev
```

Open <http://localhost:3000>. Keep the server terminal open while using the app.

## API

| Method | Endpoint | Behavior |
| --- | --- | --- |
| GET | `/api/profiles` | Returns the 12 most recent profiles. |
| POST | `/api/profiles` | Creates a profile; returns 201 with the profile and its URL, or 400 with field errors. |
| GET | `/p/:slug` | Returns the server-rendered profile card or a 404 page. |

Validation errors use `{ "error": "Please fix the marked fields.", "fields": { "name": "..." } }`.

## Check the API

With the local app running, use a second terminal in this folder:

```sh
npm run check
```

To check a deployment, run `node check-api.mjs https://your-app-url`. The provided checker covers validation, skill cleanup, link safety, card rendering, and unknown routes.

## Deploy

**Render:** Create a Node Web Service from this repository. Set the root directory to `starter` if it is nested in the repository; otherwise leave the root blank. Use `npm install` as the build command and `npm start` as the start command. The JSON store may be cleared when the service restarts or deploys; use a database for durable storage.

**Vercel:** Import the repository and set the project root to `starter` if needed. The app uses the function's temporary directory because the deployment bundle is read-only. Profiles may not persist between restarts or function instances; use a database for durable storage.

## What I learned

This project demonstrates how to validate and normalize form data on the server, then safely render a shareable HTML page. A key lesson is to escape every user-provided value in HTML and only allow safe URL protocols for links.