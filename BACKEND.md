# Backend Reference — Express + MongoDB

The frontend currently persists to `localStorage` via the repos in `src/lib/storage.ts`. To swap to a real backend, implement these endpoints and replace the function bodies in `storage.ts` with `fetch` calls to your API. Types in `src/lib/types.ts` already match the schema below.

---

## MongoDB schemas (Mongoose)

```js
// models/RecurringTask.js
const RecurringTaskSchema = new Schema({
  title: { type: String, required: true, trim: true },
  order: { type: Number, default: 0 },
  archivedAt: { type: Date, default: null },
}, { timestamps: true });

// models/AdHocTask.js
const AdHocTaskSchema = new Schema({
  date: { type: String, required: true, index: true },   // YYYY-MM-DD
  title: { type: String, required: true },
  completed: { type: Boolean, default: false },
  completedAt: { type: Date },
}, { timestamps: true });

// models/DailyCompletion.js
const DailyCompletionSchema = new Schema({
  date: { type: String, required: true, index: true },   // YYYY-MM-DD
  recurringTaskId: { type: Schema.Types.ObjectId, ref: "RecurringTask", required: true },
  completedAt: { type: Date, default: Date.now },
});
DailyCompletionSchema.index({ date: 1, recurringTaskId: 1 }, { unique: true });

// models/DsaProblem.js
const DsaProblemSchema = new Schema({
  name: { type: String, required: true, trim: true },
  topics: [{ type: String }],
  difficulty: { type: String, enum: ["Easy", "Medium", "Hard"], required: true },
  confidence: { type: Number, min: 1, max: 5, required: true },
  notes: { type: String },
  url: { type: String },
  solvedAt: { type: Date, default: Date.now, index: true },
}, { timestamps: true });
```

If you prefer **PostgreSQL**, the equivalent tables are:

```sql
CREATE TABLE recurring_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  "order" INT DEFAULT 0,
  archived_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE adhoc_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL,
  title TEXT NOT NULL,
  completed BOOLEAN DEFAULT false,
  completed_at TIMESTAMPTZ
);

CREATE TABLE daily_completions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL,
  recurring_task_id UUID NOT NULL REFERENCES recurring_tasks(id) ON DELETE CASCADE,
  completed_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(date, recurring_task_id)
);

CREATE TYPE difficulty AS ENUM ('Easy','Medium','Hard');

CREATE TABLE dsa_problems (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  topics TEXT[] NOT NULL DEFAULT '{}',
  difficulty difficulty NOT NULL,
  confidence SMALLINT NOT NULL CHECK (confidence BETWEEN 1 AND 5),
  notes TEXT,
  url TEXT,
  solved_at TIMESTAMPTZ DEFAULT now()
);
```

---

## REST endpoints

### Recurring tasks
| Method | Path | Body | Notes |
|---|---|---|---|
| GET | `/api/recurring-tasks` | — | Returns active (non-archived) by `order`. |
| POST | `/api/recurring-tasks` | `{ title }` | Append at end. |
| PATCH | `/api/recurring-tasks/:id` | `{ title?, order? }` | |
| DELETE | `/api/recurring-tasks/:id` | — | Hard delete or soft (set `archivedAt`). |

### Daily checklist (per date)
| Method | Path | Body | Notes |
|---|---|---|---|
| GET | `/api/daily/:date` | — | `{ recurring: [...], completions: [...], adhoc: [...] }` |
| POST | `/api/daily/:date/toggle` | `{ recurringTaskId }` | Idempotent toggle. |
| POST | `/api/daily/:date/adhoc` | `{ title }` | Create ad-hoc. |
| PATCH | `/api/adhoc/:id` | `{ completed?, title? }` | |
| DELETE | `/api/adhoc/:id` | — | |

### DSA problems
| Method | Path | Body / Query | Notes |
|---|---|---|---|
| GET | `/api/dsa-problems` | `?topic=&difficulty=&from=&to=&q=` | Newest first by default. |
| POST | `/api/dsa-problems` | `{ name, topics, difficulty, confidence, notes?, url?, solvedAt? }` | |
| PATCH | `/api/dsa-problems/:id` | partial fields | |
| DELETE | `/api/dsa-problems/:id` | — | |

### Stats
| Method | Path | Returns |
|---|---|---|
| GET | `/api/stats/summary` | `{ total, thisWeek, streak, avgConfidence }` |
| GET | `/api/stats/by-topic` | `[{ topic, count }]` |
| GET | `/api/stats/by-difficulty` | `[{ difficulty, count }]` |
| GET | `/api/stats/heatmap?days=120` | `[{ date, count }]` |
| GET | `/api/stats/confidence-trend` | `[{ week, avg }]` |

---

## Express skeleton

```js
import express from "express";
import mongoose from "mongoose";
const app = express();
app.use(express.json());

await mongoose.connect(process.env.MONGO_URL);

app.get("/api/dsa-problems", async (req, res) => {
  const { topic, difficulty, from, to, q } = req.query;
  const filter = {};
  if (topic) filter.topics = topic;
  if (difficulty) filter.difficulty = difficulty;
  if (q) filter.name = { $regex: q, $options: "i" };
  if (from || to) filter.solvedAt = {
    ...(from && { $gte: new Date(from) }),
    ...(to && { $lte: new Date(to) }),
  };
  res.json(await DsaProblem.find(filter).sort({ solvedAt: -1 }));
});

app.post("/api/dsa-problems", async (req, res) => {
  const created = await DsaProblem.create(req.body);
  res.status(201).json(created);
});

app.listen(process.env.PORT || 3001);
```

---

## Wiring into the frontend

Each repo in `src/lib/storage.ts` has the same shape as the API. To switch to a backend:

1. Replace `read/write` helpers with `fetch` calls to your endpoints.
2. Convert `_id` ↔ `id` if you keep Mongo's default.
3. Keep emitting the `tracker:change` event so `useTrackerStore` re-renders after mutations.
