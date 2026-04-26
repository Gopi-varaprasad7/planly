# Personal Daily Progress & DSA Tracker

A clean, dark-mode dashboard for tracking daily habits and DSA practice. Single-user, no login. Frontend-only build now — data persists in browser local storage with a clean data layer that can later be swapped for your Express/Mongo backend.

## Pages & layout

**Single-page dashboard** with a top nav and three main sections:
- Header: app title, current date, dark/light toggle (defaults to dark).
- Sidebar nav (collapses on mobile): Dashboard · DSA Log · Stats.

## Section 1 — Daily Checklist

- **Recurring template**: a settings panel where you define recurring tasks (e.g., "Read 30 min", "Workout"). These auto-appear every day with fresh checkboxes.
- **Ad-hoc tasks**: an input on today's list to add one-off items just for today.
- Checking a task marks it complete with a timestamp; completion state resets at midnight (history retained).
- Daily completion percentage shown as a progress ring at the top.
- 7-day streak strip showing % completed each of the last 7 days.

## Section 2 — DSA Practice Log

Form fields:
- Problem Name (required)
- Topic Tag (multi-select chips: Arrays, Strings, Graphs, DP, Trees, Greedy, Binary Search, etc. — plus custom)
- Difficulty (Easy / Medium / Hard)
- Confidence Score (1–5 selector)
- **Notes** (free text)
- **Problem URL** (e.g., LeetCode link)
- Date (defaults to today)

List view:
- Sortable, filterable table (by topic, difficulty, confidence, date).
- Search by problem name.
- Edit / delete actions per row.
- Click a row to expand notes inline.

## Section 3 — Stats Dashboard

- **Problems solved per topic** — horizontal bar chart.
- **Difficulty breakdown** — donut chart.
- **Confidence trend over time** — line chart of weekly avg confidence.
- **Activity heatmap** — GitHub-style calendar of problems solved per day.
- KPIs: total problems, this week, current streak, avg confidence.

## Data persistence

- All data saved to browser **localStorage** via a typed data layer (`dailyTasksRepo`, `dsaProblemsRepo`).
- Repo layer uses an interface so swapping to your Express/Mongo backend later is a one-file change.

## Backend reference (for your future Express/Mongo implementation)

A `BACKEND.md` file will be included documenting:

**MongoDB schemas**
- `RecurringTask`: `{ _id, title, order, createdAt, archivedAt }`
- `DailyCompletion`: `{ _id, date (YYYY-MM-DD), taskId | adHocTitle, completedAt }`
- `AdHocTask`: `{ _id, date, title, completed, completedAt }`
- `DsaProblem`: `{ _id, name, topics: [String], difficulty, confidence (1-5), notes, url, solvedAt }`

**REST endpoints**
- `GET/POST/PATCH/DELETE /api/recurring-tasks`
- `GET /api/daily/:date` · `POST /api/daily/:date/toggle` · `POST /api/daily/:date/adhoc`
- `GET/POST/PATCH/DELETE /api/dsa-problems` (filters: `?topic=&difficulty=&from=&to=`)
- `GET /api/stats/summary` · `GET /api/stats/heatmap`

## Design

- Dark mode default, toggleable. Deep slate background, soft surface cards, indigo/cyan accent, color-coded difficulty (green/amber/rose).
- Generous spacing, rounded cards, subtle borders, smooth micro-interactions on check/uncheck.
- Fully responsive (mobile-first).

## Out of scope (ask if you want them)

- Authentication / multi-user
- Cloud sync (until you wire up your Express backend)
- Export/import of data
- Reminders / notifications