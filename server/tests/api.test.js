import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { setDbPath, closeDb } from '../db/database.js';
import { seedDatabase } from '../db/seed.js';
import { createApp } from '../index.js';

let server;
let baseUrl;
let tempDir;

async function req(urlPath, { method = 'GET', token = '', body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await res.json()
    : contentType.includes('application/pdf')
      ? Buffer.from(await res.arrayBuffer())
      : await res.text();
  return { status: res.status, data, headers: res.headers };
}

before(async () => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'careerway-test-'));
  setDbPath(path.join(tempDir, 'test.db'));
  const app = createApp({ autoSeed: false });
  seedDatabase({ reset: true });
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  closeDb();
  fs.rmSync(tempDir, { recursive: true, force: true });
});

test('Health check and seeded jobs count (30 unique jobs)', async () => {
  const health = await req('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.status, 'ok');

  const jobs = await req('/api/jobs');
  assert.equal(jobs.status, 200);
  assert.equal(jobs.data.total, 30);
});

test('Candidate registration, profile update, private job import, match, Kanban CRUD, and PDF resume', async () => {
  // Register new candidate
  const reg = await req('/api/auth/register', {
    method: 'POST',
    body: { name: 'Test Student', email: 'student@test.pk', password: 'Password123!', university: 'FAST-NUCES' },
  });
  assert.equal(reg.status, 201);
  const token = reg.data.token;
  assert.ok(token);

  // Duplicate email rejected
  const dup = await req('/api/auth/register', {
    method: 'POST',
    body: { name: 'Test Student', email: 'student@test.pk', password: 'Password123!' },
  });
  assert.equal(dup.status, 409);

  // Update profile
  const prof = await req('/api/profile', {
    method: 'PUT',
    token,
    body: {
      education: 'BS Software Engineering',
      skills: 'React,JavaScript,TypeScript,Git & GitHub',
      city: 'Lahore',
      preferred_roles: 'Frontend Intern',
      github: 'https://github.com/test-student',
    },
  });
  assert.equal(prof.status, 200);
  assert.ok(prof.data.profile_strength > 0);

  // Private manual job import should NOT leak to unauthenticated users
  const imp = await req('/api/jobs/import', {
    method: 'POST',
    token,
    body: {
      title: 'Private React Role',
      company: 'Secret Labs',
      location: 'Remote',
      work_mode: 'Remote',
      description: 'Looking for React, TypeScript, and Jest skills.',
    },
  });
  assert.equal(imp.status, 201);
  const jobId = imp.data.id;

  const publicJobs = await req('/api/jobs');
  assert.equal(publicJobs.data.jobs.some((j) => j.id === jobId), false);

  const match = await req(`/api/jobs/${jobId}/match`, { token });
  assert.equal(match.status, 200);
  assert.ok(match.data.analysis.score >= 50);

  // Kanban application CRUD
  const savedApp = await req('/api/applications', {
    method: 'POST',
    token,
    body: { job_id: jobId, status: 'Saved' },
  });
  assert.equal(savedApp.status, 201);
  const appId = savedApp.data.application.id;

  const moved = await req(`/api/applications/${appId}`, {
    method: 'PATCH',
    token,
    body: { status: 'Interview', notes: 'Technical round' },
  });
  assert.equal(moved.status, 200);
  assert.equal(moved.data.application.status, 'Interview');

  // Tailored PDF resume generation + single-page check + history re-download + preserve_status attach
  const pdf = await req('/api/resumes/generate', {
    method: 'POST',
    token,
    body: { job_id: jobId, template: 'Clean Technical (ATS)' },
  });
  assert.equal(pdf.status, 200);
  assert.ok(Buffer.isBuffer(pdf.data));
  assert.equal(pdf.data.subarray(0, 5).toString(), '%PDF-');
  const pageCount = (pdf.data.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length;
  assert.equal(pageCount, 1, `Expected 1-page PDF with no blank trailing page, got ${pageCount}`);

  const history = await req('/api/resumes', { token });
  assert.equal(history.data.resumes.length, 1);
  const redownload = await req(`/api/resumes/${history.data.resumes[0].id}/download`, { token });
  assert.equal(redownload.status, 200);
  assert.equal(redownload.data.subarray(0, 5).toString(), '%PDF-');

  // Attaching resume with preserve_status must NOT reset Interview back to Saved
  const attachRes = await req('/api/applications', {
    method: 'POST',
    token,
    body: { job_id: jobId, resume_id: history.data.resumes[0].id, status: 'Saved', preserve_status: true },
  });
  assert.equal(attachRes.status, 201);
  assert.equal(attachRes.data.application.status, 'Interview');

  const del = await req(`/api/applications/${appId}`, { method: 'DELETE', token });
  assert.equal(del.status, 204);
});

test('Bounty claim, GitHub submission, Recruiter approval, verified badge & Leaderboard, and Admin CRUD', async () => {
  // Login as candidate, recruiter, admin
  const candLogin = await req('/api/auth/login', {
    method: 'POST',
    body: { email: 'student@test.pk', password: 'Password123!' },
  });
  const candToken = candLogin.data.token;

  const recLogin = await req('/api/auth/login', {
    method: 'POST',
    body: { email: 'recruiter@careerway.demo', password: 'DemoPass123!' },
  });
  assert.equal(recLogin.status, 200);
  const recToken = recLogin.data.token;

  const adminLogin = await req('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@careerway.demo', password: 'DemoPass123!' },
  });
  assert.equal(adminLogin.status, 200);
  const adminToken = adminLogin.data.token;

  // Candidate cannot access recruiter or admin routes
  assert.equal((await req('/api/review/queue', { token: candToken })).status, 403);
  assert.equal((await req('/api/admin/stats', { token: candToken })).status, 403);

  // Claim & submit bounty #1
  const claim = await req('/api/bounties/1/claim', { method: 'POST', token: candToken });
  assert.equal(claim.status, 201);
  const claimId = claim.data.claim.id;

  const submit = await req(`/api/bounties/claims/${claimId}/submit`, {
    method: 'POST',
    token: candToken,
    body: { github_url: 'https://github.com/test-student/ts-board/pull/1', notes: 'Strict TS enabled.' },
  });
  assert.equal(submit.status, 200);

  // Recruiter reviews and approves
  const review = await req(`/api/review/${claimId}`, {
    method: 'POST',
    token: recToken,
    body: { score: 5, decision: 'approved', feedback: 'Zero tsc errors, great work.' },
  });
  assert.equal(review.status, 200);

  // Verified badge & leaderboard updated
  const verified = await req('/api/profile/verified-skills', { token: candToken });
  assert.ok(verified.data.points >= 75);
  assert.ok(verified.data.badges.includes('TypeScript'));

  const lb = await req('/api/leaderboard?technology=TypeScript');
  assert.equal(lb.status, 200);
  assert.ok(lb.data.leaderboard.some((r) => r.name === 'Test Student'));

  // Admin CRUD on bounty template and skill taxonomy
  const newBounty = await req('/api/admin/bounties', {
    method: 'POST',
    token: adminToken,
    body: { title: 'Test Admin Bounty', technology: 'Docker', difficulty: 'Beginner', points: 45 },
  });
  assert.equal(newBounty.status, 201);
  const delBounty = await req(`/api/admin/bounties/${newBounty.data.bounty.id}`, { method: 'DELETE', token: adminToken });
  assert.equal(delBounty.status, 204);

  const newSkill = await req('/api/admin/skills', {
    method: 'POST',
    token: adminToken,
    body: { name: 'GraphQL', category: 'Backend' },
  });
  assert.equal(newSkill.status, 201);
  const delSkill = await req(`/api/admin/skills/${newSkill.data.skill.id}`, { method: 'DELETE', token: adminToken });
  assert.equal(delSkill.status, 204);
});
