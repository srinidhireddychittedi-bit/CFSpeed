<div align="center">
  <img src="public/logo.svg" alt="CFSpeed" width="72" height="72" />
  <h1>CFSpeed</h1>
  <p><strong>Speed training for competitive programmers.</strong></p>
  <p>
    Train with adaptive timers calibrated to real Codeforces contest data.<br/>
    Solve faster. Rank higher.
  </p>

  <p>
    <img src="https://img.shields.io/badge/Next.js-16-black?logo=next.js" alt="Next.js" />
    <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Prisma-ORM-2D3748?logo=prisma" alt="Prisma" />
    <img src="https://img.shields.io/badge/PostgreSQL-Neon-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  </p>

  <p>
    <a href="https://cfspeed.vercel.app"><strong>🔗 Live Demo</strong></a>
    &nbsp;·&nbsp;
    <a href="#installation">Quick Start</a>
    &nbsp;·&nbsp;
    <a href="#features">Features</a>
    &nbsp;·&nbsp;
    <a href="https://github.com/srinidhireddychittedi-bit">Author</a>
  </p>
</div>

---

> **Built by [Srinidhi Reddy](https://github.com/srinidhireddychittedi-bit)**
> &nbsp;·&nbsp; srinidhireddychittedi@gmail.com

---

## Overview

CFSpeed is a speed-training platform for competitive programmers. Every problem in the library comes with a **target solve time** derived from real Codeforces submission data — specifically the 95th-percentile solving speed for that problem's difficulty band.

The idea is simple: if you can consistently beat the 95th-percentile time, you will move faster than almost everyone in a real contest.

---

## Features

| Feature | Description |
|---|---|
| **Adaptive Time Limits** | Each problem has a calibrated target time based on real contest data |
| **8 Difficulty Levels** | A–H, mapped to Div2A through Div1E+ contest problems |
| **6 Skill Stages** | Elite · Excellent · Standard · Learning · Basic · Beginner |
| **Virtual Contest Mode** | 5 problems back-to-back under real contest pressure |
| **Codeforces Integration** | Link your CF handle to sync solved problems and skip known problems |
| **Browser Extension Support** | Real-time verdict capture via `postMessage` to auto-advance on solve |
| **Activity Heatmap** | GitHub-style 365-day submission heatmap from your CF submissions |
| **Upcoming Contests** | Live feed of upcoming Codeforces contests |
| **Progress Tracking** | Accuracy, average solve time, and daily streak tracking |
| **11,000+ Problems** | Curated and categorized across all difficulty levels |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | [Next.js 16](https://nextjs.org/) (App Router) |
| Language | TypeScript 5 |
| Styling | Tailwind CSS v4 |
| Authentication | [NextAuth v4](https://next-auth.js.org/) with Google OAuth |
| Database | PostgreSQL via [Prisma ORM](https://www.prisma.io/) |
| Hosting | [Vercel](https://vercel.com/) |
| Animations | Framer Motion |
| UI Notifications | react-hot-toast |
| Progress Indicator | nextjs-toploader |

---

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── auth/[...nextauth]/   # NextAuth route handler
│   │   ├── cf/
│   │   │   ├── link/             # POST — link a CF handle
│   │   │   ├── unlink/           # POST — unlink CF handle
│   │   │   └── sync/             # POST — incremental CF submission sync
│   │   ├── contests/             # GET — upcoming contests (cached 5m)
│   │   ├── extension/sync/       # POST — browser extension verdict sync
│   │   ├── health/               # GET — health check endpoint
│   │   └── problems/
│   │       ├── list/             # GET — paginated problem list
│   │       └── next/             # GET — random unsolved problem
│   ├── contest/                  # Virtual contest page
│   ├── levels/                   # Level selection
│   ├── problems/                 # Problem solver + all-problems browser
│   ├── profile/                  # User profile & CF stats
│   ├── progress/                 # Training analytics
│   ├── globals.css               # Design system & CSS variables
│   ├── layout.tsx                # Root layout
│   └── page.tsx                  # Home (dashboard or landing)
├── components/
│   ├── dashboard/                # Dashboard widgets
│   ├── profile/                  # Profile-specific components
│   ├── AuthGuard.tsx             # Client-side auth protection
│   ├── LandingPage.tsx           # Marketing landing page
│   ├── Navbar.tsx                # Desktop navigation
│   ├── MobileNav.tsx             # Mobile bottom navigation
│   ├── Timer.tsx                 # Circular countdown timer
│   └── ...                       # Other shared components
├── lib/
│   ├── auth.ts                   # NextAuth configuration
│   ├── api-utils.ts              # Fetch wrapper with retry & backoff
│   ├── codeforces.ts             # Codeforces API client
│   ├── constants.ts              # Stages, levels, app constants
│   ├── csrf.ts                   # Origin validation
│   ├── db.ts                     # Prisma singleton
│   ├── problems.ts               # Problem data helpers
│   ├── problemsCache.ts          # In-memory problem cache
│   ├── ratelimit.ts              # In-memory rate limiter
│   └── utils.ts                  # Shared utilities
└── types/
    └── next-auth.d.ts            # NextAuth session type extensions
prisma/
└── schema.prisma                 # Database schema
public/
├── categories/                   # Problem JSON data (6 stage files)
├── levels-summary.json           # Level metadata
└── problem_ratings.json          # Problem rating lookup
```

---

## Installation

### Prerequisites

- Node.js 20+
- A PostgreSQL database (free tier options: [Neon](https://neon.tech), [Supabase](https://supabase.com), [Railway](https://railway.app))
- A Google Cloud project with OAuth 2.0 credentials

### 1. Clone and install

```bash
git clone https://github.com/srinidhireddychittedi-bit/cfspeed.git
cd cfspeed
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env.local
```

Edit `.env.local` with your credentials (see [Environment Variables](#environment-variables) below).

### 3. Initialize the database

```bash
npm run db:push
```

### 4. Start the development server

```bash
npm run dev
```

The app runs at **http://localhost:3001**.

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | ✅ | PostgreSQL connection string (pooled) |
| `DATABASE_URL_UNPOOLED` | ✅ | Direct connection string (for migrations) |
| `NEXTAUTH_SECRET` | ✅ | Random secret — generate with `openssl rand -base64 32` |
| `NEXTAUTH_URL` | ✅ | Canonical URL — `http://localhost:3001` for local dev |
| `GOOGLE_CLIENT_ID` | ✅ | Google OAuth 2.0 client ID |
| `GOOGLE_CLIENT_SECRET` | ✅ | Google OAuth 2.0 client secret |

> **Google OAuth redirect URI**: Add `http://localhost:3001/api/auth/callback/google` (dev) and `https://your-domain.com/api/auth/callback/google` (prod) to your Google Cloud Console.

---

## Available Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start dev server on port 3001 |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run db:push` | Push Prisma schema to the database |
| `npm run db:generate` | Regenerate Prisma client |
| `npm run db:studio` | Open Prisma Studio (database browser) |
| `npm run db:migrate` | Run Prisma migrations |

---

## Deployment

The project is configured for one-click Vercel deployment via `vercel.json`.

1. Push to GitHub
2. Import the repository in the [Vercel dashboard](https://vercel.com/new)
3. Add all environment variables from `.env.example`
4. Deploy

After the first deployment, run `npm run db:push` once to create the database tables.

---

## Screenshots

| Landing Page | Level Selection |
|---|---|
| ![Landing Page](public/home.png) | ![Level Selection](public/levels.png) |

| Problem Solver | Progress |
|---|---|
| ![Problem Solver](public/problems.png) | ![Progress](public/profile.png) |

---

## How It Works

### Problem Calibration

Each problem in the library has a `targetTime` (seconds) derived from the 95th-percentile solve time for that problem across real Codeforces submissions. This means:

- **Elite stage** → problems solved in the top 5% of time
- **Beginner stage** → problems solved in the top 95% of time

The timer counts down from the target time. Beat it and you're training at an elite pace.

### CF Sync

When you link your Codeforces handle, CFSpeed performs an **incremental sync** — it only fetches submissions newer than the last known submission ID. This keeps sync fast and avoids re-processing your entire history on every sync.

### Browser Extension

The browser extension communicates with CFSpeed via `window.postMessage`. When a verdict arrives (`OK`, `WRONG_ANSWER`, etc.), CFSpeed automatically advances to the next problem in contest mode.

---

## Future Improvements

- [ ] Rating-based problem recommendation (adaptive difficulty)
- [ ] Historical solve-time graphs per level
- [ ] Community leaderboards
- [ ] Browser extension published to Chrome/Firefox stores
- [ ] Streak recovery mechanics
- [ ] Custom contest creation (pick specific levels)

---

## License

MIT — built by [Srinidhi Reddy](https://github.com/srinidhireddychittedi-bit).
