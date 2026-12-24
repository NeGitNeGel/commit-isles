// Turns a list of { date, count } into a terrain grid. Pure: no I/O, no clock.

const DAY = 86_400_000;
const MAX_WEEKS = 53;

/** Stable 0..1 number for a string, so a given date always grows the same tree. */
export function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function parseDay({ date, count }) {
  const time = Date.parse(`${date}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(time)) throw new Error(`Invalid date: ${date}`);
  if (!Number.isInteger(count) || count < 0) throw new Error(`Invalid count for ${date}: ${count}`);
  return { date, count, time };
}

const BIOMES = [
  [0.3, 'sand'],
  [0.56, 'grass'],
  [0.8, 'forest'],
  [0.97, 'rock'],
  [Infinity, 'snow'],
];

export function seasonOf(date, hemisphere = 'north') {
  const month = Number(date.slice(5, 7)) - 1 + (hemisphere === 'south' ? 6 : 0);
  return ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'][month % 12];
}

export function buildWorld(input, { hemisphere = 'north' } = {}) {
  if (!Array.isArray(input) || input.length === 0) throw new Error('No contribution days to draw');
  let days = input.map(parseDay).sort((a, b) => a.time - b.time);

  // Keep the last 53 calendar weeks, aligned to Sunday like GitHub's own graph.
  const last = days.at(-1);
  const lastSunday = last.time - new Date(last.time).getUTCDay() * DAY;
  const firstSunday = Math.max(
    lastSunday - (MAX_WEEKS - 1) * 7 * DAY,
    days[0].time - new Date(days[0].time).getUTCDay() * DAY,
  );
  days = days.filter((d) => d.time >= firstSunday);
  const weeks = Math.round((lastSunday - firstSunday) / (7 * DAY)) + 1;

  // Scale against the 95th percentile so one huge day does not flatten the rest.
  // The floor of 6 keeps a quiet year low and sandy instead of all peaks.
  const active = days.map((d) => d.count).filter(Boolean).sort((a, b) => a - b);
  const reference = Math.max(6, active[Math.floor((active.length - 1) * 0.95)] ?? 0);

  const grid = Array.from({ length: weeks }, () => Array(7).fill(null));
  let run = [];
  let gap = [];
  let streak = [];
  let drought = [];
  let best = null;
  let previous = null;

  for (const day of days) {
    const offset = Math.round((day.time - firstSunday) / DAY);
    const t = day.count ? Math.min(1, Math.log1p(day.count) / Math.log1p(reference)) : 0;
    const cell = {
      date: day.date,
      count: day.count,
      week: Math.floor(offset / 7),
      day: offset % 7,
      season: seasonOf(day.date, hemisphere),
      biome: day.count ? BIOMES.find(([limit]) => t < limit)[1] : 'sea',
      height: day.count ? 3 + 33 * t ** 1.9 : 0,
      seed: hash(day.date),
      landmark: null,
      house: false,
    };
    grid[cell.week][cell.day] = cell;

    const consecutive = previous !== null && day.time - previous === DAY;
    previous = day.time;
    if (!consecutive) { run = []; gap = []; }
    if (cell.count) {
      gap = [];
      run.push(cell);
      if (run.length % 7 === 0) cell.house = true;
      if (run.length >= streak.length) streak = [...run];
      if (!best || cell.count > best.count) best = cell;
    } else {
      run = [];
      gap.push(cell);
      if (gap.length > drought.length) drought = [...gap];
    }
  }

  const today = grid[weeks - 1].findLast(Boolean);
  // Later assignments win, so the rarest landmark is set last.
  today.landmark = today.count ? 'camp' : 'buoy';
  if (drought.length >= 7) drought[Math.floor(drought.length / 2)].landmark = 'whale';
  if (streak.length >= 3) streak.at(-1).landmark = 'lighthouse';
  if (best) best.landmark = best.landmark === 'lighthouse' ? 'lighthouse-flag' : 'flag';

  return {
    grid,
    weeks,
    stats: {
      total: days.reduce((sum, d) => sum + d.count, 0),
      activeDays: active.length,
      streak: streak.length,
      drought: drought.length,
      best: best && { date: best.date, count: best.count },
      from: days[0].date,
      to: last.date,
    },
  };
}
