# PasteShare — Pastebin Web Application

A lightweight Pastebin-like web application built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **PostgreSQL (Neon)**, deployed on **Vercel**. Users can store text snippets, generate shareable links, and optionally configure expiration by **time (TTL)** or **maximum number of views**.

- **Live Demo**: https://pasteshare-psi.vercel.app
- **Repository**: https://github.com/raju084/PasteShare-Secure-Text-Sharing-Platform

---

## Features

- **Create & Share Pastes**: Submit any text snippet and receive a short, URL-safe shareable link (`/p/<id>`).
- **Time-Based Expiration (`ttl_seconds`)**: Choose preset durations (1 minute, 10 minutes, 1 hour, 1 day) or a custom duration in seconds.
- **View-Count Expiration (`max_views`)**: Limit how many times a paste can be viewed before it becomes unavailable.
- **Atomic Expiration Enforcement**: Views are counted and validated atomically in PostgreSQL so concurrent requests cannot exceed `max_views` or read expired pastes.
- **Clean UI & Copy Support**: One-click copy for both the shareable URL and paste content, plus a clear `404` unavailable page once expired.

---

## Tech Stack

- **Framework**: Next.js 16 (App Router) + React 19 + TypeScript
- **Styling**: Tailwind CSS
- **Database**: PostgreSQL (`pg`) hosted on **Neon** (with an automatic in-memory fallback when `DATABASE_URL` is not configured)
- **Hosting**: **Vercel**

---

## Design Decisions & Notes

1. **Atomic View Counting (`src/lib/db.ts`)**:
   Instead of reading a paste and updating `view_count` in two separate queries (which creates a race condition under concurrent requests), `consumePaste(id)` executes a single atomic SQL statement:
   ```sql
   UPDATE pastes
   SET view_count = view_count + 1
   WHERE id = $1
     AND (expires_at IS NULL OR expires_at > NOW())
     AND (max_views IS NULL OR view_count < max_views)
   RETURNING id, content, created_at, expires_at, max_views, view_count;
   ```
   If no row is updated (missing, expired by time, or view limit reached), the paste is treated as unavailable (`404`).

2. **Preventing Double View Counting on `/p/[id]`**:
   `src/app/p/[id]/page.tsx` is a dynamic Server Component (`export const instant = false`) that calls `consumePaste(id)` directly on the server once per page load instead of fetching from `/api/pastes/[id]` on the client, ensuring each browser visit consumes exactly 1 view.

3. **Security**:
   - All PostgreSQL queries use parameterized placeholders (`$1`, `$2`, ...) to prevent SQL injection.
   - Paste content is rendered inside React JSX (`<code>{paste.content}</code>`), escaping HTML automatically to prevent XSS.
   - Short random IDs are generated with Node's `crypto.randomBytes` (`base64url`).

4. **Schema Auto-Initialization**:
   `ensureSchema()` automatically runs `CREATE TABLE IF NOT EXISTS pastes (...)` once per cold start so deployments work immediately against a fresh Neon database.

---

## API Reference

### `GET /api/health`
Checks application and database connectivity.
- **Response (`200 OK`)**: `{ "ok": true }`

### `POST /api/pastes`
Creates a new paste.
- **Request Body**:
  ```json
  {
    "content": "Hello, world!",
    "ttl_seconds": 3600,
    "max_views": 5
  }
  ```
  (`ttl_seconds` and `max_views` are optional positive integers `>= 1`.)
- **Response (`201 Created`)**:
  ```json
  {
    "id": "aS-D7eqt",
    "url": "https://pasteshare-psi.vercel.app/p/aS-D7eqt",
    "expires_at": "2026-12-09T16:00:00.000Z",
    "max_views": 5
  }
  ```

### `GET /api/pastes/:id`
Fetches a paste and atomically increments its view count.
- **Response (`200 OK`)**:
  ```json
  {
    "id": "aS-D7eqt",
    "content": "Hello, world!",
    "remaining_views": 4,
    "expires_at": "2026-12-09T16:00:00.000Z",
    "created_at": "2026-12-09T15:00:00.000Z"
  }
  ```
- **Response (`404 Not Found`)**: `{ "error": "Paste not found or expired" }` when the paste does not exist, has expired by TTL, or has reached `max_views`.

---

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. (Optional) Configure PostgreSQL in `.env.local` (see `.env.example`):
   ```env
   DATABASE_URL=postgresql://user:password@host/db?sslmode=require
   ```
   If `DATABASE_URL` is omitted, the app uses an in-memory store for local development.
3. Run the development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).
