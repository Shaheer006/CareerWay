# CareerWay

CareerWay is a web application for university students and early-career developers to find jobs, check how well their skills match each role, complete GitHub-based coding bounties for verified badges, generate tailored PDF resumes, and track their applications.

This repository is our CS344 Web Engineering Assignment 3 implementation, built on top of our Assignment 1 proposal/SRS and Assignment 2 Figma design system.

## Live Deployment

- **URL:** https://careerway-production-95485a6e.up.railway.app

## Team

- Muhammad Talha (502137)
- Shaheer Ahmed Qaiser (501053)
- Shehroz Shoukat Ali (511297)

## Tech Stack

- **Frontend:** React 19, Vite, React Router, `lucide-react`, and modular CSS (`client/`)
- **Backend:** Node.js, Express, `cors`, `dotenv`, and `compression` REST API (`server/`)
- **Database:** SQLite using Node's built-in `node:sqlite` module (`server/db/schema.sql`)
- **Auth and PDF:** `bcryptjs` password hashing, `jsonwebtoken` (JWT) for role-based auth, and `pdfkit` for generating ATS-friendly PDF resumes

## Project Structure

```text
CareerWay/
  client/          React frontend (pages, components, contexts, styles)
  server/          Express backend (routes, middleware, services, db, tests)
  docs/            Assignment 1 and Assignment 2 documents
  package.json     Helper scripts for installing, running, and testing
```

## Setup and Run Instructions

Make sure you have **Node.js 22.5 or newer** installed (tested on Node v24.14.1). No external database server is needed because SQLite runs locally inside `server/data/careerway.db`.

### 1. Install dependencies

```bash
npm run install:all
```

### 2. Seed the database

The server automatically creates and seeds the SQLite database on first startup, or you can run the seed script manually:

```bash
npm run seed
```

To reset the database back to the default demo data at any time:

```bash
node server/db/seed.js --reset
```

### 3. Run the application

**Single-server mode (quickest way to run):**

```bash
npm run build
npm --prefix server start
```

Open **http://localhost:5000** in your browser.

**Development mode (with hot reload in two terminals):**

- Terminal 1: `npm run server` (runs the API on `http://localhost:5000`)
- Terminal 2: `npm run client` (runs Vite on `http://localhost:5173` and proxies `/api` to port 5000)

## Demo Accounts

All seeded demo accounts use the password **`DemoPass123!`** (and are also available via the Quick demo access links on the Login page):

- **Candidate:** `shaheer.qaiser@nust.edu.pk` (Shaheer Ahmed Qaiser, NUST Islamabad)
- **Recruiter:** `recruiter@careerway.demo` (Zara Mansoor, Techlogix)
- **Admin:** `admin@careerway.demo` (Admin, CareerWay)

You can also register a brand-new candidate account from the Sign Up tab on `/auth`.

## Main Features

- **Public pages:** Landing page (`/`), Login and Sign Up (`/auth`), and filterable Talent Leaderboard (`/leaderboard`)
- **Candidate workspace:** Dashboard (`/dashboard`), Profile editor (`/profile`), Job Feed with manual job description import (`/jobs`), Match Analyzer (`/jobs/:id/match`), Bounty Directory (`/bounties`), Submission Portal with 48-hour claim timer (`/bounties/:id`), Tailored PDF Resume Workspace (`/resume`), and drag-and-drop Kanban Application Tracker (`/tracker`)
- **Recruiter and Admin tools:** Recruiter Review Queue with 1-5 rubric scoring and job/bounty posting (`/review`), and Admin Panel for bounty templates, skill taxonomy, users, and seed controls (`/admin`)

## Running Tests

To run the backend API integration tests (uses an isolated temporary SQLite file so it does not touch your main database):

```bash
npm run test:api
```
