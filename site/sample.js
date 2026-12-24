// An invented year for the example picture, so the page draws before any request.
import { hash } from './src/world.js';

export function sampleYear(end = '2026-12-24') {
  const last = Date.parse(`${end}T00:00:00Z`);
  return Array.from({ length: 365 }, (_, i) => {
    const date = new Date(last - (364 - i) * 86_400_000).toISOString().slice(0, 10);
    const mood = Math.sin(i / 17) + Math.sin(i / 41 + 2) * 0.9;
    const roll = hash(`isle${i}`);
    const busy = mood > 0.95;
    const count = mood < -0.35 || (!busy && roll < 0.3) ? 0 : Math.round(1 + (mood + 0.5) ** 2 * 5 * roll);
    return { date, count };
  });
}
