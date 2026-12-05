import bcrypt from 'bcryptjs';
import { initDb, getDb } from './database.js';

export const DEFAULT_SKILLS = [
  ['React', 'Frontend'],
  ['TypeScript', 'Frontend'],
  ['JavaScript', 'Frontend'],
  ['HTML/CSS', 'Frontend'],
  ['Next.js', 'Frontend'],
  ['Redux', 'Frontend'],
  ['Node.js', 'Backend'],
  ['Express', 'Backend'],
  ['Python', 'Backend'],
  ['FastAPI', 'Backend'],
  ['Java', 'Backend'],
  ['Spring Boot', 'Backend'],
  ['PostgreSQL', 'Database'],
  ['SQL', 'Database'],
  ['REST API', 'Backend'],
  ['Jest', 'Testing'],
  ['Docker', 'DevOps'],
  ['Git', 'Tools'],
  ['Flutter', 'Mobile'],
  ['Dart', 'Mobile'],
  ['Responsive Design', 'Frontend'],
  ['Agile Workflow', 'Tools'],
  ['State Management', 'Frontend'],
  ['Unit Testing (Jest)', 'Testing'],
  ['REST API Pagination', 'Backend'],
  ['Git & GitHub', 'Tools'],
];

const SEED_JOBS = [
  ['Frontend Developer Intern', 'Techlogix', 'Islamabad, Pakistan', 'Hybrid', 'Internship', 'PKR 80k–120k', 'React,JavaScript,Git & GitHub,HTML/CSS,Responsive Design,Agile Workflow,TypeScript,Unit Testing (Jest),REST API Pagination', 'Work alongside senior UI engineers to build accessible React interfaces, integrate paginated REST APIs, and write TypeScript components with unit test coverage.'],
  ['Frontend Engineer Intern', 'Systems Limited', 'Lahore, Pakistan', 'On-site', 'Internship', 'PKR 90k–130k', 'React,TypeScript,JavaScript,HTML/CSS,Git & GitHub,Unit Testing (Jest)', 'Join our enterprise web team to modernize client portals using React, TypeScript, and component-driven design systems.'],
  ['Product Engineering Intern', 'SadaPay', 'Islamabad, Pakistan', 'Remote', 'Internship', 'PKR 100k–150k', 'React,Next.js,TypeScript,JavaScript,REST API,Git & GitHub', 'Build fast customer-facing fintech web tools with Next.js, React, and clean API integrations.'],
  ['React Frontend Developer', 'Arbisoft', 'Lahore, Pakistan', 'Remote', 'Junior', 'PKR 110k–160k', 'React,Redux,JavaScript,TypeScript,HTML/CSS,Git & GitHub,State Management', 'Own feature delivery across EdTech and SaaS web apps using React, Redux Toolkit, and automated testing.'],
  ['Associate Web Developer', 'Devsinc', 'Lahore, Pakistan', 'Hybrid', 'Entry', 'PKR 85k–120k', 'JavaScript,Node.js,Express,React,SQL,Git & GitHub', 'Develop full-stack web modules in JavaScript, Express, and React for global client engagements.'],
  ['Junior Web Engineer', '10Pearls', 'Islamabad, Pakistan', 'On-site', 'Junior', 'PKR 75k–110k', 'HTML/CSS,React,JavaScript,Responsive Design,Git & GitHub,TypeScript,REST API', 'Craft responsive, WCAG-compliant web applications and collaborate in two-week Agile sprints.'],
  ['Full-Stack Intern', 'Systems Limited', 'Islamabad, Pakistan', 'Hybrid', 'Internship', 'PKR 85k–115k', 'React,Node.js,Express,PostgreSQL,Git & GitHub,JavaScript', 'Build end-to-end CRUD features with React frontends and Node.js/PostgreSQL APIs.'],
  ['Software Engineer Intern', 'SadaPay', 'Islamabad, Pakistan', 'Remote', 'Internship', 'PKR 100k–140k', 'JavaScript,TypeScript,Node.js,REST API,SQL,Git & GitHub', 'Ship reliable backend endpoints and internal dashboards for payments operations.'],
  ['Frontend Intern', 'Careem', 'Lahore, Pakistan', 'Hybrid', 'Internship', 'PKR 95k–135k', 'React,JavaScript,HTML/CSS,Responsive Design,TypeScript,State Management', 'Contribute to super-app web experiences with a focus on performance and clean component architecture.'],
  ['UI Engineer Intern', 'Netsol', 'Lahore, Pakistan', 'On-site', 'Internship', 'PKR 70k–100k', 'HTML/CSS,JavaScript,React,Responsive Design,Agile Workflow,TypeScript', 'Translate Figma design tokens into reusable UI libraries for financial leasing platforms.'],
  ['Web Developer', 'Contour', 'Karachi, Pakistan', 'Hybrid', 'Entry', 'PKR 95k–140k', 'JavaScript,React,Node.js,SQL,Git & GitHub,REST API', 'Maintain and extend enterprise web portals with clean REST APIs and relational databases.'],
  ['Frontend Trainee', 'Tkxel', 'Lahore, Pakistan', 'Hybrid', 'Internship', 'PKR 60k–90k', 'React,JavaScript,HTML/CSS,Git & GitHub,State Management,Unit Testing (Jest)', 'Structured 12-week engineering traineeship focused on React, state management, and code reviews.'],
  ['Backend Intern', 'Dubizzle', 'Lahore, Pakistan', 'Hybrid', 'Internship', 'PKR 80k–110k', 'Python,FastAPI,PostgreSQL,Docker,REST API,Git & GitHub', 'Develop high-throughput listing APIs and optimize PostgreSQL queries for classifieds search.'],
  ['React Native Intern', 'Bazaar', 'Karachi, Pakistan', 'Hybrid', 'Internship', 'PKR 85k–120k', 'React,JavaScript,TypeScript,REST API,State Management,Git & GitHub', 'Help build mobile commerce flows for retail merchants across Pakistan.'],
  ['Junior Node.js Developer', 'Folio3', 'Karachi, Pakistan', 'Remote', 'Junior', 'PKR 110k–165k', 'Node.js,Express,PostgreSQL,REST API,Docker,Git & GitHub', 'Architect scalable Express microservices, JWT auth flows, and relational schemas.'],
  ['Associate Python Engineer', 'Afiniti', 'Islamabad, Pakistan', 'Hybrid', 'Entry', 'PKR 130k–190k', 'Python,SQL,PostgreSQL,Docker,Git & GitHub,FastAPI', 'Build data-backed backend services and reliable internal APIs in Python and PostgreSQL.'],
  ['Junior Full-Stack Engineer', 'Motive', 'Islamabad, Pakistan', 'Remote', 'Junior', 'PKR 150k–220k', 'React,TypeScript,Node.js,PostgreSQL,Unit Testing (Jest),REST API', 'Work on fleet management dashboards with strict TypeScript, Jest tests, and REST APIs.'],
  ['Backend Developer (Entry)', 'NayaPay', 'Karachi, Pakistan', 'On-site', 'Entry', 'PKR 110k–155k', 'Java,Spring Boot,PostgreSQL,REST API,Git & GitHub,Docker', 'Build secure ledger and notification services using Spring Boot and relational SQL.'],
  ['Junior Flutter Developer', 'VentureDive', 'Karachi, Pakistan', 'Hybrid', 'Junior', 'PKR 100k–145k', 'Flutter,Dart,REST API,Git & GitHub,State Management', 'Deliver cross-platform mobile apps with smooth state management and REST integrations.'],
  ['Next.js Frontend Developer', 'Emumba', 'Islamabad, Pakistan', 'Remote', 'Junior', 'PKR 120k–175k', 'Next.js,React,TypeScript,HTML/CSS,Responsive Design,REST API', 'Build SEO-friendly SaaS marketing and dashboard applications with Next.js and TypeScript.'],
  ['QA & Testing Intern', '10Pearls', 'Karachi, Pakistan', 'Hybrid', 'Internship', 'PKR 60k–85k', 'JavaScript,Unit Testing (Jest),REST API,Git & GitHub,Agile Workflow,TypeScript', 'Write automated Jest unit and API integration tests for web engineering teams.'],
  ['Associate Backend Engineer', 'Educative', 'Lahore, Pakistan', 'Remote', 'Entry', 'PKR 140k–200k', 'Node.js,Express,Python,PostgreSQL,Docker,REST API', 'Scale interactive learning platform services and API endpoints.'],
  ['Junior React Engineer', 'Tintash', 'Lahore, Pakistan', 'Hybrid', 'Junior', 'PKR 105k–150k', 'React,JavaScript,Redux,HTML/CSS,Unit Testing (Jest),TypeScript', 'Collaborate with US startups to ship polished React frontends with strong test coverage.'],
  ['SQL & Data Engineering Intern', 'Jazz', 'Islamabad, Pakistan', 'On-site', 'Internship', 'PKR 70k–95k', 'SQL,PostgreSQL,Python,Git & GitHub,Docker', 'Write analytical SQL queries, optimize indexes, and automate reporting pipelines.'],
  ['Junior DevOps Engineer', 'Confiz', 'Lahore, Pakistan', 'Hybrid', 'Junior', 'PKR 115k–165k', 'Docker,Git & GitHub,Node.js,Python,PostgreSQL,REST API', 'Containerize web services, streamline build pipelines, and manage staging environments.'],
  ['Entry-Level Java Developer', 'CureMD', 'Lahore, Pakistan', 'On-site', 'Entry', 'PKR 100k–145k', 'Java,Spring Boot,SQL,REST API,Agile Workflow', 'Build healthcare record APIs and maintain high-reliability clinical web services.'],
  ['Frontend Accessibility Intern', 'i2c Inc.', 'Lahore, Pakistan', 'On-site', 'Internship', 'PKR 75k–105k', 'HTML/CSS,JavaScript,React,Responsive Design,TypeScript,Unit Testing (Jest)', 'Audit and upgrade payment portals for WCAG AA contrast and full keyboard navigation.'],
  ['Full-Stack JavaScript Developer', 'NorthBay', 'Lahore, Pakistan', 'Remote', 'Junior', 'PKR 125k–180k', 'React,Node.js,Express,TypeScript,PostgreSQL,REST API', 'Deliver cloud-ready JavaScript web applications from database schema to React UI.'],
  ['Python Backend Intern', 'Techlogix', 'Islamabad, Pakistan', 'Hybrid', 'Internship', 'PKR 75k–110k', 'Python,FastAPI,SQL,REST API,Git & GitHub,Docker', 'Develop FastAPI microservices with structured validation and unit tests.'],
  ['Junior Software Engineer', 'Careem', 'Karachi, Pakistan', 'Remote', 'Junior', 'PKR 145k–210k', 'TypeScript,React,Node.js,PostgreSQL,Docker,Unit Testing (Jest)', 'Build customer and captain portal features across a modern TypeScript stack.'],
];

const SEED_BOUNTIES = [
  ['Add TypeScript strict types', 'The task board app is written in plain JavaScript with loose props. Migrate it to TypeScript with strict mode enabled, introducing clear interfaces for the core entities so future contributors get autocomplete and compile-time safety.', ['Explicit interfaces exist for Task, Column and BoardProps', 'tsc --strict completes with zero errors', 'No any casts or @ts-ignore comments remain', 'README explains how to run the type check'], 'TypeScript', 'TypeScript,React', 'Intermediate', 75, 'Techlogix', 1, 'Active'],
  ['Write Jest unit test suite', 'Add comprehensive Jest unit tests for a shopping cart and form validation module with edge-case coverage.', ['At least 12 unit tests covering happy paths and edge cases', 'All tests pass cleanly via npm test', 'Branch coverage exceeds 80%', 'Mocks isolate external fetch calls'], 'Jest', 'Unit Testing (Jest),Jest', 'Beginner', 50, 'Techlogix', 1, 'Active'],
  ['Build paginated API client', 'Implement a reusable REST API client with cursor/page pagination, loading states, and graceful retry handling.', ['Supports page and limit query parameters', 'Handles empty states and HTTP error codes cleanly', 'Includes debounce for search input', 'Documented usage example in README'], 'REST API', 'REST API Pagination,REST API', 'Intermediate', 60, 'Admin', 1, 'Active'],
  ['Build JWT refresh token API', 'Implement a secure Express/Node authentication flow with short-lived access tokens and refresh rotation.', ['Passwords hashed with bcrypt', 'Protected route rejects invalid or expired JWTs', 'Refresh endpoint issues a new access token', 'Includes integration test script'], 'Node.js', 'Node.js,Express', 'Intermediate', 75, 'Admin', 5, 'Active'],
  ['Optimize PostgreSQL index queries', 'Analyze slow job-search queries with EXPLAIN and add targeted composite indexes to cut latency.', ['Includes before and after EXPLAIN ANALYZE output', 'Adds composite indexes without breaking writes', 'Query execution time reduced by at least 50%', 'Migration SQL file is idempotent'], 'SQL', 'SQL,PostgreSQL', 'Advanced', 100, 'Admin', 13, 'Active'],
  ['Build responsive CSS Grid dashboard', 'Create a mobile-first dashboard layout using semantic HTML5 and CSS Grid with zero horizontal overflow.', ['Adapts cleanly at 375px, 768px, and 1280px', 'Meets WCAG AA 4.5:1 text contrast', 'Includes keyboard focus outlines', 'Zero external CSS frameworks required'], 'HTML/CSS', 'HTML/CSS,Responsive Design', 'Beginner', 25, 'Admin', 6, 'Active'],
  ['Build rate-limited Express middleware', 'Write a clean sliding-window rate limiter middleware for Express APIs with clear 429 JSON responses.', ['Configurable window and max request limit', 'Returns Retry-After header on HTTP 429', 'Unit tests verify reset after window expires', 'Clean modular ES module export'], 'Node.js', 'Node.js,Express', 'Intermediate', 60, 'Admin', 15, 'Active'],
  ['Refactor state to Redux Toolkit', 'Migrate legacy prop-drilling state in a job board to Redux Toolkit slices with typed selectors.', ['Uses createSlice and configureStore', 'Async thunks handle loading and error states', 'Removes unnecessary prop drilling across 3+ levels', 'No direct state mutations outside Immer'], 'Redux', 'Redux,State Management', 'Intermediate', 75, 'Techlogix', 4, 'Active'],
  ['Containerize a FastAPI service', 'Author a multi-stage Dockerfile and docker-compose setup for a FastAPI + PostgreSQL API.', ['Non-root user inside final container image', 'Healthcheck endpoint verified in compose', 'Environment variables loaded from .env.example', 'Image size kept under 250MB'], 'Python', 'Python,FastAPI,Docker', 'Advanced', 100, 'Techlogix', 13, 'Active'],
  ['Create an accessible React modal', 'Build a reusable React dialog component with focus trap, Escape-to-close, and ARIA attributes.', ['Uses role="dialog" and aria-modal="true"', 'Traps Tab focus inside the modal while open', 'Closes on Escape key and backdrop click', 'Restores focus to trigger button on close'], 'React', 'React,JavaScript', 'Beginner', 50, 'Admin', 2, 'Active'],
  ['Add ISR to a Next.js blog page', 'Implement Incremental Static Regeneration on a Next.js article list with on-demand revalidation.', ['Uses revalidate interval on static routes', 'Handles 404 for unknown slugs gracefully', 'Includes fallback loading UI', 'Documents revalidation test steps'], 'Next.js', 'Next.js,TypeScript', 'Intermediate', 60, 'Techlogix', 3, 'Active'],
  ['Write a Python CSV cleaner CLI', 'Build a command-line utility in Python that deduplicates, normalizes dates, and validates CSV rows.', ['Accepts input and output paths via argparse', 'Logs skipped malformed rows with line numbers', 'Includes sample CSV and unit tests', 'Zero third-party dependencies required'], 'Python', 'Python', 'Beginner', 25, 'Admin', null, 'Active'],
  ['Implement GitHub Actions CI pipeline', 'Configure an automated workflow that runs lint, unit tests, and build verification on every pull request.', ['Triggers on push and pull_request to main', 'Caches npm dependencies for faster runs', 'Fails PR when tests fail', 'Badge added to repository README'], 'Git', 'Git & GitHub', 'Beginner', 40, 'Admin', null, 'Active'],
  ['Build Spring Boot CRUD endpoints', 'Create a RESTful resource controller with DTO validation and clean exception handling in Spring Boot.', ['GET, POST, PUT, DELETE endpoints working', 'Validates request bodies with clear 400 errors', 'Persists records to relational DB', 'Includes Postman or curl test examples'], 'Java', 'Java,Spring Boot', 'Intermediate', 75, 'Admin', 18, 'Active'],
  ['Flutter offline task list screen', 'Create a responsive Flutter list screen that caches tasks locally and syncs state cleanly.', ['Clean widget separation and state management', 'Persists items across app restarts', 'Supports add, complete, and delete actions', 'Includes widget test'], 'Flutter', 'Flutter,Dart', 'Beginner', 50, 'Admin', 19, 'Active'],
  ['Design REST schema & ER diagram', 'Draft a normalized 3NF SQL schema for a job portal with foreign keys, constraints, and seed queries.', ['At least 6 normalized tables with foreign keys', 'CHECK constraints on enum statuses', 'Indexes on primary filter columns', 'Seed script runs idempotently'], 'SQL', 'SQL,PostgreSQL', 'Intermediate', 65, 'Admin', null, 'Draft'],
];

function futureIso(hoursFromNow) {
  const d = new Date(Date.now() + hoursFromNow * 3600 * 1000);
  return d.toISOString().replace('T', ' ').slice(0, 19);
}

function pastDaysIso(daysAgo) {
  const d = new Date(Date.now() - daysAgo * 24 * 3600 * 1000);
  return d.toISOString().replace('T', ' ').slice(0, 19);
}

function pastHoursIso(hoursAgo) {
  const d = new Date(Date.now() - hoursAgo * 3600 * 1000);
  return d.toISOString().replace('T', ' ').slice(0, 19);
}

export function seedDatabase({ reset = false } = {}) {
  const db = initDb();

  if (reset) {
    db.exec(`
      PRAGMA foreign_keys = OFF;
      DELETE FROM applications;
      DELETE FROM resumes;
      DELETE FROM claims;
      DELETE FROM bounties;
      DELETE FROM jobs;
      DELETE FROM profiles;
      DELETE FROM users;
      DELETE FROM skill_taxonomy;
      DELETE FROM sqlite_sequence;
      PRAGMA foreign_keys = ON;
    `);
  }

  const userCount = db.prepare('SELECT COUNT(*) AS cnt FROM users').get().cnt;
  if (userCount > 0 && !reset) {
    return { seeded: false, message: 'Database already seeded.' };
  }

  // Skill taxonomy
  const insertSkill = db.prepare('INSERT OR IGNORE INTO skill_taxonomy (name, category) VALUES (?, ?)');
  for (const [name, category] of DEFAULT_SKILLS) {
    insertSkill.run(name, category);
  }

  // Seed job listings
  const insertJob = db.prepare(`
    INSERT INTO jobs (title, company, location, work_mode, experience_level, salary, skills, description, source)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Seeded')
  `);
  for (const job of SEED_JOBS) {
    insertJob.run(...job);
  }

  // Seed bounties
  const insertBounty = db.prepare(`
    INSERT INTO bounties (title, description, acceptance_criteria_json, technology, skills, difficulty, points, posted_by, job_id, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const b of SEED_BOUNTIES) {
    insertBounty.run(b[0], b[1], JSON.stringify(b[2]), b[3], b[4], b[5], b[6], b[7], b[8], b[9]);
  }

  // Demo accounts and sample candidates
  const demoHash = bcrypt.hashSync('DemoPass123!', 10);
  const insertUser = db.prepare(`
    INSERT INTO users (name, email, password_hash, role, university) VALUES (?, ?, ?, ?, ?)
  `);
  const insertProfile = db.prepare(`
    INSERT INTO profiles (user_id, headline, education, skills, projects_json, experience_json, country, city, preferred_roles, salary_range, work_mode_pref, github, linkedin, about)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // Main candidate demo account
  const shaheerId = Number(
    insertUser.run('Shaheer Ahmed Qaiser', 'shaheer.qaiser@nust.edu.pk', demoHash, 'candidate', 'NUST Islamabad').lastInsertRowid
  );
  insertProfile.run(
    shaheerId,
    'Frontend-focused BS Software Engineering student at NUST Islamabad',
    'BS Software Engineering · NUST Islamabad (2023 – 2027)',
    'React,JavaScript,Git & GitHub,HTML/CSS,Responsive Design,Agile Workflow,Python',
    JSON.stringify([
      { name: 'CareerWay UI — React component library for a career platform', url: 'https://github.com/shaheer-qaiser/careerway-ui', bullets: ['Built 24 reusable components with documented props and responsive layouts.'] },
      { name: 'Algo Viz — JavaScript sorting and pathfinding visualizer', url: 'https://github.com/shaheer-qaiser/algo-viz', bullets: ['Animated 6 algorithms with adjustable speed and step-by-step playback.'] },
      { name: 'Campus Connect — NUST student collaboration portal', url: 'https://github.com/shaheer-qaiser/campus-connect', bullets: ['Implemented responsive event boards and structured Git workflow.'] },
    ]),
    JSON.stringify([
      { role: 'Web Development Intern', company: 'SEECS Digital Lab, NUST', period: 'Summer 2025', summary: 'Built responsive student portal components in React and CSS Grid.' },
    ]),
    'Pakistan',
    'Islamabad',
    'Frontend Developer, Full-Stack Intern',
    'PKR 80,000 - 150,000',
    'Hybrid',
    'https://github.com/shaheer-qaiser',
    'https://linkedin.com/in/shaheer-qaiser',
    'Frontend-focused BS Software Engineering student at NUST Islamabad with GitHub-verified React, JavaScript and Git skills. Seeking frontend and full-stack internships to build accessible, well-structured interfaces.'
  );

  // Recruiter and admin demo accounts
  insertUser.run('Zara Mansoor · Techlogix', 'recruiter@careerway.demo', demoHash, 'recruiter', 'Techlogix');
  insertUser.run('Admin · CareerWay', 'admin@careerway.demo', demoHash, 'admin', 'CareerWay');

  // Extra candidates for the leaderboard (mix of recent and older approvals)
  // [name, email, university, skills, [[bountyId, daysAgo], ...]]
  const extraCandidates = [
    ['Ayesha Malik', 'ayesha.malik@careerway.demo', 'NUST Islamabad', 'React,Node.js,JavaScript,Express,TypeScript', [[5, 3], [9, 8], [1, 14], [4, 19], [8, 25], [10, 42], [7, 51], [3, 60]]],
    ['Hamza Raza', 'hamza.raza@careerway.demo', 'NUST Islamabad', 'Python,FastAPI,SQL,Docker', [[9, 2], [5, 11], [4, 17], [7, 24], [12, 48], [13, 55]]],
    ['Sara Iqbal', 'sara.iqbal@careerway.demo', 'LUMS', 'TypeScript,PostgreSQL,React,Next.js', [[5, 4], [1, 12], [11, 20], [10, 45], [3, 58]]],
    ['Bilal Ahmed', 'bilal.ahmed@careerway.demo', 'UET Lahore', 'Java,Spring Boot,SQL,REST API', [[14, 5], [5, 15], [3, 26], [4, 50], [13, 62]]],
    ['Zainab Tariq', 'zainab.tariq@careerway.demo', 'COMSATS Islamabad', 'React,Redux,JavaScript,HTML/CSS', [[8, 6], [10, 16], [2, 22], [6, 44], [11, 56]]],
    ['Usman Farooq', 'usman.farooq@careerway.demo', 'GIKI', 'Node.js,Express,PostgreSQL,Docker', [[4, 3], [7, 18], [3, 27], [13, 49]]],
    ['Hira Nadeem', 'hira.nadeem@careerway.demo', 'IBA Karachi', 'SQL,Python,PostgreSQL,FastAPI', [[5, 1], [12, 13], [13, 47], [6, 59]]],
    ['Ali Hassan', 'ali.hassan@careerway.demo', 'FAST-NUCES', 'TypeScript,Git & GitHub,React,Jest', [[1, 5], [13, 21], [2, 46]]],
    ['Mariam Khan', 'mariam.khan@careerway.demo', 'NED Karachi', 'Flutter,Dart,REST API,Git & GitHub', [[15, 4], [6, 23], [13, 53]]],
  ];

  const insertClaim = db.prepare(`
    INSERT INTO claims (bounty_id, user_id, status, claimed_at, expires_at, github_url, notes, score, feedback, status_log_json, reviewed_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const extraIds = {};
  for (const [name, email, uni, skills, approvedEntries] of extraCandidates) {
    const uid = Number(insertUser.run(name, email, demoHash, 'candidate', uni).lastInsertRowid);
    extraIds[name] = uid;
    insertProfile.run(uid, `Software Engineering student at ${uni}`, `BS Computer Science · ${uni}`, skills, '[]', '[]', 'Pakistan', 'Islamabad', 'Software Engineer Intern', 'PKR 80,000 - 140,000', 'Hybrid', `https://github.com/${name.toLowerCase().replace(/\s+/g, '-')}`, '', '');
    approvedEntries.forEach(([bountyId, daysAgo], idx) => {
      const slug = name.toLowerCase().replace(/\s+/g, '-');
      insertClaim.run(
        bountyId,
        uid,
        'approved',
        pastDaysIso(daysAgo + 2),
        pastDaysIso(daysAgo),
        `https://github.com/${slug}/bounty-${bountyId}/pull/1`,
        'Implemented all acceptance criteria with tests and documentation.',
        idx % 2 === 0 ? 5 : 4,
        'Clean implementation and solid verification.',
        JSON.stringify([{ time: `${daysAgo}d ago`, label: 'Approved by recruiter' }]),
        pastDaysIso(daysAgo)
      );
    });
  }

  // Approved claims for main candidate
  const shaheerApproved = [
    [10, 9, 'https://github.com/shaheer-qaiser/careerway-ui/pull/8', 'Built accessible React dialog with focus trap and keyboard support.', 5, 'Excellent ARIA and keyboard focus management.'],
    [13, 18, 'https://github.com/shaheer-qaiser/campus-connect/pull/3', 'Configured GitHub Actions CI workflow with npm caching.', 5, 'Fast, clean workflow setup.'],
    [6, 46, 'https://github.com/shaheer-qaiser/careerway-ui/pull/12', 'Built responsive CSS Grid dashboard meeting WCAG AA contrast.', 4, 'Crisp layout across desktop and mobile.'],
  ];
  for (const [bid, daysAgo, url, notes, score, fb] of shaheerApproved) {
    insertClaim.run(
      bid,
      shaheerId,
      'approved',
      pastDaysIso(daysAgo + 2),
      pastDaysIso(daysAgo),
      url,
      notes,
      score,
      fb,
      JSON.stringify([{ time: `${daysAgo}d ago`, label: 'Approved by recruiter' }]),
      pastDaysIso(daysAgo)
    );
  }

  // Active and pending claims for main candidate
  insertClaim.run(
    1,
    shaheerId,
    'submitted',
    pastHoursIso(17),
    futureIso(31),
    'https://github.com/shaheer-qaiser/react-task-board/pull/14',
    'Added strict interfaces for Task, Column, and BoardProps; zero tsc errors.',
    null,
    '',
    JSON.stringify([
      { time: 'Today · 09:30', label: 'Moved to under review' },
      { time: 'Today · 09:12', label: 'Submitted pull request #14' },
      { time: 'Yesterday · 18:40', label: 'Claimed bounty' },
    ]),
    null
  );
  insertClaim.run(
    7,
    shaheerId,
    'claimed',
    pastHoursIso(29),
    futureIso(19),
    '',
    '',
    null,
    '',
    JSON.stringify([{ time: 'Yesterday · 07:00', label: 'Claimed bounty' }]),
    null
  );
  insertClaim.run(
    3,
    shaheerId,
    'under_review',
    pastHoursIso(20),
    futureIso(28),
    'https://github.com/shaheer-qaiser/paginated-client/pull/2',
    'Implemented cursor pagination with debounce and retry logic.',
    null,
    '',
    JSON.stringify([
      { time: 'Today · 08:15', label: 'Moved to under review' },
      { time: 'Yesterday · 20:00', label: 'Submitted pull request #2' },
    ]),
    null
  );

  // Pending submissions for recruiter review queue
  insertClaim.run(4, extraIds['Ayesha Malik'], 'submitted', pastHoursIso(6), futureIso(42), 'https://github.com/ayesha-malik/jwt-refresh-api/pull/7', 'Added JWT refresh rotation and bcrypt password verification.', null, '', JSON.stringify([{ time: '4h ago', label: 'Submitted pull request #7' }]), null);
  insertClaim.run(3, extraIds['Zainab Tariq'], 'changes_requested', pastHoursIso(30), futureIso(18), 'https://github.com/zainab-tariq/paginated-hook/pull/4', 'Implemented paginated search hook.', 3, 'Good start — please add error state handling for network timeouts.', JSON.stringify([{ time: '1d ago', label: 'Changes requested by recruiter' }]), pastHoursIso(20));
  insertClaim.run(7, extraIds['Usman Farooq'], 'submitted', pastHoursIso(26), futureIso(22), 'https://github.com/usman-farooq/express-limiter/pull/3', 'Sliding-window rate limiter with Retry-After header and unit tests.', null, '', JSON.stringify([{ time: '1d ago', label: 'Submitted pull request #3' }]), null);

  // Sample saved resume versions
  const insertResume = db.prepare(`
    INSERT INTO resumes (user_id, job_id, version_label, template, config_json, filename, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const defaultCfg = JSON.stringify({
    sections: { summary: true, skills: true, projects: true, experience: true, education: true },
    includeProof: true,
  });
  const r1 = Number(insertResume.run(shaheerId, 2, 'v1', 'Clean Technical (ATS)', defaultCfg, 'v1_SystemsLimited_Frontend.pdf', pastDaysIso(5)).lastInsertRowid);
  const r2 = Number(insertResume.run(shaheerId, 4, 'v2', 'Clean Technical (ATS)', defaultCfg, 'v2_Arbisoft_React.pdf', pastDaysIso(3)).lastInsertRowid);
  const r3 = Number(insertResume.run(shaheerId, 1, 'v3', 'Clean Technical (ATS)', defaultCfg, 'v3_Techlogix_Frontend.pdf', pastHoursIso(4)).lastInsertRowid);

  // Sample tracker applications
  const insertApp = db.prepare(`
    INSERT INTO applications (user_id, job_id, resume_id, status, notes, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const shaheerApps = [
    [1, r3, 'Saved', 'Top priority internship — finishing TypeScript bounty first.', pastHoursIso(2)],
    [8, r1, 'Saved', 'Strong React/Node match.', pastDaysIso(5)],
    [9, r1, 'Saved', 'Hybrid role.', pastDaysIso(4)],
    [4, r2, 'Applied', 'Submitted tailored v2 resume.', pastDaysIso(1)],
    [5, r1, 'Applied', 'Applied via portal.', pastHoursIso(36)],
    [10, r1, 'Applied', 'UI Engineer track.', pastDaysIso(2)],
    [11, r1, 'Applied', 'Web developer role.', pastDaysIso(3)],
    [6, r2, 'Interview', 'Technical interview scheduled this week.', pastHoursIso(6)],
    [12, r1, 'Interview', 'Frontend trainee screening call.', pastHoursIso(18)],
    [7, r1, 'Offer', 'Received internship offer!', pastDaysIso(3)],
    [13, r1, 'Rejected', 'Backend-heavy Python/Docker role.', pastDaysIso(6)],
    [14, r1, 'Rejected', 'Mobile-focused role.', pastDaysIso(7)],
  ];
  for (const [jid, rid, status, notes, updated] of shaheerApps) {
    insertApp.run(shaheerId, jid, rid, status, notes, updated);
  }

  return { seeded: true, message: 'CareerWay demo database seeded successfully.' };
}

if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  const reset = process.argv.includes('--reset');
  const result = seedDatabase({ reset });
  console.log(result.message);
  console.log('Demo accounts (password: DemoPass123!):');
  console.log('  Candidate : shaheer.qaiser@nust.edu.pk');
  console.log('  Recruiter : recruiter@careerway.demo');
  console.log('  Admin     : admin@careerway.demo');
}
