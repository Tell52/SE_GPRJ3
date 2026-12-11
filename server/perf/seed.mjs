import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';

export function perfDatabaseUrl(env) {
  const password = env.POSTGRES_PASSWORD;
  if (!password) throw new Error('Set POSTGRES_PASSWORD in the root .env.');
  const url = new URL('postgresql://event_planner@127.0.0.1:55435/event_planner_perf');
  url.password = password;
  if (env.DATABASE_URL && env.DATABASE_URL !== url.href) {
    throw new Error('Refusing DATABASE_URL: the benchmark requires its dedicated local database.');
  }
  return url.href;
}

export async function seed(db, password) {
  const passwordHash = await bcrypt.hash(password, 12);
  const users = [];
  for (const [group, size] of [['organizer', 10], ['seed', 2000], ['bench', 50], ['warmup', 1]]) {
    for (let i = 0; i < size; i++) {
      users.push({ email: group + i + '@perf.example', name: group + i, passwordHash,
        role: group === 'organizer' ? 'ORGANIZER' : 'PARTICIPANT' });
    }
  }
  const now = Date.now();
  const events = Array.from({ length: 1000 }, (_, i) => {
    const start = now + (2 + i % 59) * 86400000;
    return { title: 'Perf event ' + i, organizerId: 1 + i % 10, location: 'Local',
      startsAt: new Date(start), endsAt: new Date(start + 7200000), capacity: 50,
      status: 'PUBLISHED', publishedAt: new Date(now) };
  });
  return db.$transaction(async tx => {
    const [target] = await tx.$queryRaw`SELECT current_database() AS name`;
    assert.equal(target.name, 'event_planner_perf');
    await tx.$executeRaw`TRUNCATE "Registration", "Session", "Event", "User" RESTART IDENTITY`;
    await tx.user.createMany({ data: users });
    await tx.event.createMany({ data: events });
    // Users 1–10 own the events. Each successive block of 100 participants fills one seat per event.
    await tx.$executeRaw`INSERT INTO "Registration" ("eventId", "participantId")
      SELECT 1 + (p * 10 + seat) % 1000, 11 + p
      FROM generate_series(0,1999) AS p CROSS JOIN generate_series(0,9) AS seat`;
    const counts = {};
    for (const group of ['organizer', 'seed', 'bench', 'warmup']) {
      counts[group] = await tx.user.count({ where: { email: { startsWith: group } } });
    }
    counts.events = await tx.event.count();
    counts.active = await tx.registration.count({ where: { status: 'ACTIVE' } });
    assert.deepEqual(counts, { organizer: 10, seed: 2000, bench: 50, warmup: 1, events: 1000, active: 20000 });
    return counts;
  }, { timeout: 60000 });
}
