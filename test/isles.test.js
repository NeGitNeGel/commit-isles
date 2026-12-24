import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { promisify } from 'node:util';
import { checkUser, fetchDays } from '../src/fetch.js';
import { THEMES, render } from '../src/render.js';
import { buildWorld, seasonOf } from '../src/world.js';

const run = promisify(execFile);
const year = (countFor, start = '2025-01-05', length = 365) => Array.from({ length }, (_, i) => ({
  date: new Date(Date.parse(`${start}T00:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10),
  count: countFor(i),
}));
const landmarks = (days) => Object.fromEntries(buildWorld(days).grid.flat().filter((c) => c?.landmark).map((c) => [c.landmark, c.date]));

/** Fails on unbalanced tags, bad numbers, dangling references and repeated ids. */
function assertValidSvg(svg) {
  const stack = [];
  for (const [, close, name, selfClosed] of svg.matchAll(/<(\/?)([a-zA-Z]+)[^>]*?(\/?)>/g)) {
    if (close) assert.equal(stack.pop(), name);
    else if (!selfClosed) stack.push(name);
  }
  assert.deepEqual(stack, []);
  assert.doesNotMatch(svg, /NaN|undefined|Infinity|null/);
  const ids = [...svg.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, 'ids are unique');
  for (const [, ref] of svg.matchAll(/(?:href="|url\()#([\w-]+)/g)) assert.ok(ids.includes(ref), `#${ref} is defined`);
}

test('aligns days to Sunday-first weeks and leaves missing days empty', () => {
  const { grid, weeks } = buildWorld([{ date: '2025-01-01', count: 1 }, { date: '2025-01-06', count: 2 }]);
  assert.equal(weeks, 2);
  assert.equal(grid[0][3].date, '2025-01-01');
  assert.equal(grid[1][1].date, '2025-01-06');
  assert.equal(grid[0][0], null);
});

test('keeps at most 53 weeks and counts only what it draws', () => {
  const { weeks, stats, grid } = buildWorld(year(() => 1, '2024-01-01', 500));
  assert.equal(weeks, 53);
  assert.equal(stats.total, grid.flat().filter(Boolean).length);
});

test('finds streak, best day and longest break', () => {
  const days = year((i) => (i < 10 ? 2 : i === 60 ? 40 : 0), '2025-01-05', 100);
  const { stats } = buildWorld(days);
  assert.deepEqual([stats.streak, stats.best.count, stats.drought], [10, 40, 50]);
  const marks = landmarks(days);
  assert.equal(marks.lighthouse, days[9].date);
  assert.equal(marks.flag, days[60].date);
  assert.equal(marks.whale, days[35].date);
  assert.equal(marks.buoy, days[99].date);
});

test('a missing date breaks a streak', () => {
  const days = year(() => 1, '2025-01-05', 9).filter((_, i) => i !== 4);
  assert.equal(buildWorld(days).stats.streak, 4);
});

test('builds one house per seven days in a row', () => {
  const houses = buildWorld(year((i) => (i < 22 ? 1 : 0), '2025-01-05', 40)).grid.flat().filter((c) => c?.house);
  assert.equal(houses.length, 3);
});

test('more contributions never lower the ground', () => {
  const cells = buildWorld(year((i) => i, '2025-01-05', 60)).grid.flat().filter(Boolean);
  for (let i = 1; i < cells.length; i++) assert.ok(cells[i].height >= cells[i - 1].height);
});

test('a quiet year stays low instead of turning into peaks', () => {
  const biomes = new Set(buildWorld(year(() => 1)).grid.flat().filter(Boolean).map((c) => c.biome));
  assert.deepEqual([...biomes], ['grass']);
});

test('seasons flip in the southern hemisphere', () => {
  assert.equal(seasonOf('2025-01-10'), 'winter');
  assert.equal(seasonOf('2025-01-10', 'south'), 'summer');
  assert.equal(seasonOf('2025-04-10', 'south'), 'autumn');
});

test('rejects bad input', () => {
  assert.throws(() => buildWorld([]), /No contribution days/);
  assert.throws(() => buildWorld([{ date: '2025-13-40', count: 1 }]), /Invalid date/);
  assert.throws(() => buildWorld([{ date: '2025-01-01', count: -1 }]), /Invalid count/);
  assert.throws(() => render(year(() => 1), { theme: 'constructor' }), /Unknown theme/);
  assert.throws(() => render(year(() => 1), { hemisphere: 'east' }), /Unknown hemisphere/);
});

const shapes = {
  empty: year(() => 0),
  busy: year((i) => (i * 7919) % 50),
  sparse: year((i) => (i % 9 ? 0 : 3)),
  'single day': year(() => 5, '2025-06-01', 1),
  'one huge day': year((i) => (i === 100 ? 100_000 : 1)),
};
for (const [name, days] of Object.entries(shapes)) {
  test(`draws valid SVG for a year that is ${name}`, () => {
    for (const theme of Object.keys(THEMES)) {
      for (const hemisphere of ['north', 'south']) assertValidSvg(render(days, { theme, hemisphere, tooltips: hemisphere === 'south' }));
    }
  });
}

test('same input gives the same picture', () => {
  assert.equal(render(shapes.busy), render(shapes.busy));
});

test('escapes the name, contains no script, and stays small', () => {
  const svg = render(shapes.busy, { user: '<script>"&' });
  assert.doesNotMatch(svg, /<script/);
  assert.ok(Buffer.byteLength(svg) < 250_000, `${Buffer.byteLength(svg)} bytes`);
});

test('still pictures carry no animation, moving ones respect reduced motion', () => {
  assert.doesNotMatch(render(shapes.busy, { animate: false }), /@keyframes|animation:/);
  assert.match(render(shapes.busy), /prefers-reduced-motion:no-preference/);
});

test('validates usernames before any request', async () => {
  assert.equal(checkUser('NeGitNeGel'), 'NeGitNeGel');
  for (const bad of ['', '../x', 'a b', '-a', 'a'.repeat(40), undefined]) assert.throws(() => checkUser(bad), /not a valid/);
  await assert.rejects(fetchDays('a/b', { fetch: () => assert.fail('must not fetch') }), /not a valid/);
});

test('asks for a token instead of making a request without one', async () => {
  await assert.rejects(fetchDays('octocat', { fetch: () => assert.fail('must not fetch') }), /GITHUB_TOKEN/);
});

test('reads contributions through the official API', async () => {
  const api = { data: { user: { contributionsCollection: { contributionCalendar: { weeks: [{ contributionDays: [{ date: '2025-01-05', contributionCount: 4 }] }] } } } } };
  const days = await fetchDays('octocat', { token: 't', fetch: async (url, init) => {
    assert.equal(url, 'https://api.github.com/graphql');
    assert.equal(init.headers.authorization, 'Bearer t');
    return Response.json(api);
  } });
  assert.deepEqual(days, [{ date: '2025-01-05', count: 4 }]);
});

test('reports unknown users', async () => {
  await assert.rejects(fetchDays('nobody', { token: 't', fetch: async () => new Response('', { status: 401 }) }), /answered 401/);
  await assert.rejects(fetchDays('nobody', { token: 't', fetch: async () => Response.json({ data: { user: null }, errors: [{ message: 'Could not resolve' }] }) }), /Could not resolve/);
});

test('CLI prints help, and fails clearly on bad input', async () => {
  const { stdout } = await run(process.execPath, ['src/cli.js', '--help']);
  assert.match(stdout, /Usage: commit-isles/);
  await assert.rejects(run(process.execPath, ['src/cli.js']), { code: 2 });
  await assert.rejects(run(process.execPath, ['src/cli.js', 'octocat', '-t', 'noon']), /Unknown theme "noon"/);
});

test('action.yml inputs match what the action reads', async () => {
  const [yaml, code] = await Promise.all(['action.yml', 'src/action.js'].map((f) => readFile(f, 'utf8')));
  const declared = [...yaml.split('outputs:')[0].matchAll(/^ {2}(\w+):$/gm)].map((m) => m[1]);
  const read = [...new Set([...code.matchAll(/input\('(\w+)'\)/g)].map((m) => m[1]))];
  assert.deepEqual(read.sort(), declared.sort());
});

test('the first animation frame already shows the land', () => {
  assert.match(render(shapes.busy), /@keyframes rise\{from\{transform:[^;}]+\}\}/);
});
