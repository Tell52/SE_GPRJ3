// Run from the repository root after building the app. See README under SYS-PERF.
import { execFileSync, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { perfDatabaseUrl, seed } from './seed.mjs';

const databaseUrl = perfDatabaseUrl(process.env);
const password = process.env.SEED_PASSWORD || randomBytes(24).toString('hex');
const env = { ...process.env, DATABASE_URL: databaseUrl, NODE_ENV: 'production', HOST: '127.0.0.1', PORT: '0' };
const { PrismaClient } = await import('@prisma/client');
const db = new PrismaClient({ datasourceUrl: databaseUrl });
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const commit = git('rev-parse', 'HEAD');
const short = git('rev-parse', '--short', 'HEAD');
const report = { commit, date: new Date().toISOString(), os: os.type() + ' ' + os.release(),
  cpu: os.cpus()[0].model, ramBytes: os.totalmem(), node: process.version, concurrency: 10,
  environment: 'Production build on loopback, local PostgreSQL in Docker',
  workingTree: git('status', '--short', '--', 'server', 'client', 'compose.perf.yaml') };
let server;
let origin;

async function login(account) {
  const response = await fetch(origin + '/api/auth/login', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: account + '@perf.example', password }),
  });
  if (!response.ok) throw new Error('Login failed for ' + account + ': ' + response.status);
  const { csrfToken } = await response.json();
  return { cookie: response.headers.getSetCookie()[0].split(';')[0], 'x-csrf-token': csrfToken };
}

async function measure(count, request, list) {
  const durations = [];
  const statuses = {};
  let valid = 0;
  let next = 0;
  async function worker() {
    while (next < count) {
      const index = next++;
      const start = performance.now();
      let status = 'networkError';
      let body;
      try {
        const response = await request(index);
        body = await response.text();
        status = response.status;
      } catch { /* Include failed requests in both latency and outcome counts. */ }
      durations.push(performance.now() - start);
      statuses[status] = (statuses[status] || 0) + 1;
      if (list && status === 200) {
        try { if (JSON.parse(body).items?.length === 1000) valid++; } catch { /* Invalid body. */ }
      } else if (!list && status === 201) valid++;
    }
  }
  await Promise.all(Array.from({ length: 10 }, worker));
  durations.sort((a, b) => a - b);
  const rank = fraction => durations[Math.ceil(fraction * count) - 1];
  return { count, statuses, valid, minMs: durations[0], p50Ms: rank(0.5), p95Ms: rank(0.95),
    p99Ms: rank(0.99), maxMs: durations.at(-1) };
}

try {
  const require = createRequire(import.meta.url);
  const prismaBin = path.resolve(path.dirname(require.resolve('prisma/package.json')), require('prisma/package.json').bin.prisma);
  execFileSync(process.execPath, [prismaBin, 'migrate', 'deploy', '--schema', 'server/prisma/schema.prisma'],
    { env, stdio: 'inherit' });
  report.seed = await seed(db, password);
  console.log('Seed counts:', report.seed);
  const [pg] = await db.$queryRaw`SHOW server_version`;
  report.postgres = pg.server_version;
  server = spawn(process.execPath, ['dist/src/index.js'], { cwd: 'server', env, stdio: ['ignore', 'pipe', 'inherit'] });
  for await (const line of createInterface({ input: server.stdout })) {
    const match = line.match(/^API listening on (http:\/\/127\.0\.0\.1:\d+)$/);
    if (match) { origin = match[1]; break; }
  }
  if (!origin) throw new Error('Production API did not start.');
  const participant = await login('seed0');
  const warmup = await login('warmup0');
  const bench = [];
  for (let i = 0; i < 50; i++) bench.push(await login('bench' + i));
  const list = () => fetch(origin + '/api/events', { headers: participant, signal: AbortSignal.timeout(30000) });
  const register = (event, headers) => fetch(origin + '/api/events/' + event + '/registrations',
    { method: 'POST', headers, signal: AbortSignal.timeout(30000) });
  report.listWarmup = await measure(20, list, true);
  report.T43 = await measure(500, list, true);
  report.registrationWarmup = await measure(10, i => register(i + 1, warmup), false);
  report.T44 = await measure(500, i => register(i + 1, bench[Math.floor(i / 10)]), false);
  report.activeAfter = await db.registration.count({ where: { status: 'ACTIVE' } });
  const [capacity] = await db.$queryRaw`SELECT count(*)::int AS violations FROM (
    SELECT e.id FROM "Event" e JOIN "Registration" r ON r."eventId" = e.id
    WHERE r.status = 'ACTIVE' GROUP BY e.id HAVING count(*) > e.capacity) overfull`;
  report.overCapacity = capacity.violations;
  report.T43.pass = report.listWarmup.valid === 20 && report.T43.valid === 500 && report.T43.p95Ms <= 500;
  report.T44.pass = report.registrationWarmup.valid === 10 && report.T44.valid === 500 &&
    report.T44.p95Ms <= 500 && report.activeAfter === 20510 && report.overCapacity === 0;
  if (!report.T43.pass || !report.T44.pass) process.exitCode = 1;
} catch (error) {
  report.error = error.message.replaceAll(databaseUrl, '[local perf database]');
  process.exitCode = 1;
} finally {
  server?.kill();
  await db.$disconnect();
  const directory = 'docs/evidence/sprint-3';
  await mkdir(directory, { recursive: true });
  const filename = directory + '/perf-' + short;
  const json = JSON.stringify(report, null, 2) + '\n';
  try { await writeFile(filename + '.json', json, { flag: 'wx' }); }
  catch (error) {
    if (error.code !== 'EEXIST') throw error;
    await writeFile(filename + '-' + Date.now() + '.json', json, { flag: 'wx' });
  }
  console.log(json);
}
