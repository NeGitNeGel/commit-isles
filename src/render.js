import { buildWorld, hash } from './world.js';
import { LAND, THEMES, mix, shade } from './themes.js';
import { sprites } from './sprites.js';

export { THEMES };

const WIDTH = 960;
const HEIGHT = 420;
// Screen vectors for one week and one day. Shallow angles keep 53 weeks in a banner.
const WEEK = [14.4, 2.5];
const DAY = [-9, 8.2];
const SLAB = 30;
const MARGIN = { left: 1.6, right: 1.6, back: 1.3, front: 3 };

const n = (value) => String(Math.round(value * 10) / 10);
const escape = (text) => String(text).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
const polygon = (points) => `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}z`;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const niceDate = (date) => `${MONTHS[Number(date.slice(5, 7)) - 1]} ${Number(date.slice(8))}`;
const plural = (count, word) => `${count.toLocaleString('en-US')} ${word}${count === 1 ? '' : 's'}`;

function decoration(cell) {
  const { biome, season, seed } = cell;
  const pick = (seed * 97) % 1;
  if (biome === 'sand') return seed < 0.2 ? 'palm' : null;
  if (biome === 'grass') {
    if (seed < 0.2) return `tree-${season}`;
    if (seed < 0.38 && season !== 'winter') return 'flowers';
    return seed > 0.93 ? 'sheep' : null;
  }
  if (biome === 'forest') {
    if (seed > 0.72) return null;
    if (pick < 0.45) return season === 'winter' ? 'pine-winter' : 'pine-summer';
    return `tree-${season}`;
  }
  if (biome === 'rock') return seed < 0.22 ? `pine-${season === 'winter' ? 'winter' : 'summer'}` : null;
  return null;
}

export function describe(user, stats) {
  const parts = [plural(stats.total, 'contribution')];
  if (stats.streak > 1) parts.push(`longest streak ${stats.streak} days`);
  if (stats.best) parts.push(`best day ${niceDate(stats.best.date)} (${stats.best.count.toLocaleString('en-US')})`);
  return { title: `${user}'s isles`, line: parts.join(', ') };
}

/**
 * Draw a year of contributions as an SVG string.
 * @param {{date: string, count: number}[]} days
 * @param {{user?: string, theme?: string, hemisphere?: 'north'|'south', animate?: boolean, tooltips?: boolean}} [options]
 */
export function render(days, options = {}) {
  const { user = 'octocat', theme: themeName = 'day', hemisphere = 'north', animate = true, tooltips = false } = options;
  if (!Object.hasOwn(THEMES, themeName)) throw new Error(`Unknown theme "${themeName}". Choose from: ${Object.keys(THEMES).join(', ')}`);
  if (hemisphere !== 'north' && hemisphere !== 'south') throw new Error(`Unknown hemisphere "${hemisphere}". Choose north or south`);

  const theme = THEMES[themeName];
  const night = themeName === 'night';
  const c = (hex) => (theme.tint ? mix(hex, ...theme.tint) : hex);
  const { grid, weeks, stats } = buildWorld(days, { hemisphere });

  // Centre the slab, then seat it so the tallest landmark clears the top edge.
  const slabWidth = (weeks + MARGIN.left + MARGIN.right) * WEEK[0] + (7 + MARGIN.back + MARGIN.front) * -DAY[0];
  const originX = (WIDTH - slabWidth) / 2 + MARGIN.left * WEEK[0] + (7 + MARGIN.front) * -DAY[0];
  const originY = 90 + ((53 - weeks) * WEEK[1]) / 2;
  const at = (w, d, h = 0) => [originX + w * WEEK[0] + d * DAY[0], originY + w * WEEK[1] + d * DAY[1] - h];
  const tile = (w, d, grow) => polygon([at(w - grow, d - grow), at(w + 1 + grow, d - grow), at(w + 1 + grow, d + 1 + grow), at(w - grow, d + 1 + grow)]);
  const heightAt = (w, d) => grid[w]?.[d]?.height ?? 0;

  const classes = new Map();
  const fill = (hex) => {
    if (!classes.has(hex)) classes.set(hex, `c${classes.size.toString(36)}`);
    return classes.get(hex);
  };
  const used = new Set();
  const stand = (id, x, y, extra = '') => {
    used.add(id);
    return `<use href="#${id}" x="${n(x)}" y="${n(y)}"${extra}/>`;
  };

  const cells = grid.flat().filter(Boolean);
  const land = cells.filter((cell) => cell.count);
  const shallow = land.map((cell) => tile(cell.week, cell.day, 0.55)).join('');
  const foam = land.map((cell) => tile(cell.week, cell.day, 0.17)).join('');

  // Weeks run towards the viewer, so painting week by week is already back to front.
  const islands = grid.map((column, w) => {
    let out = '';
    column.forEach((cell, d) => {
      if (!cell) return;
      const h = cell.height;
      const [cx, cy] = at(w + 0.5, d + 0.5, h);
      let body = '';
      if (cell.count) {
        const colours = LAND[cell.biome];
        const top = c(colours[cell.season] ?? colours.top);
        const side = c(colours.side);
        const lip = Math.min(2.6, h);
        const front = heightAt(w, d + 1);
        const right = heightAt(w + 1, d);
        const wall = (from, to, floor, brightness) => {
          if (h <= floor) return;
          const a = (level) => at(...from, level);
          const b = (level) => at(...to, level);
          const seam = Math.max(floor, h - lip);
          if (seam > floor) body += `<path class="${fill(shade(side, brightness))}" d="${polygon([a(seam), b(seam), b(floor), a(floor)])}"/>`;
          body += `<path class="${fill(shade(top, brightness))}" d="${polygon([a(h), b(h), b(seam), a(seam)])}"/>`;
        };
        wall([w, d + 1], [w + 1, d + 1], front, 0.86);
        wall([w + 1, d + 1], [w + 1, d], right, 0.7);
        body += `<path class="${fill(top)}" d="${polygon([at(w, d, h), at(w + 1, d, h), at(w + 1, d + 1, h), at(w, d + 1, h)])}"/>`;
      }
      const mark = cell.landmark;
      if (mark === 'lighthouse' || mark === 'lighthouse-flag') {
        if (night) body += `<g transform="translate(${n(cx)} ${n(cy - 27)})"><g class="beam"><path fill="url(#beam)" d="M0 0L120-17V17z"/><path fill="url(#beam)" transform="scale(-1 1)" d="M0 0L120-17V17z"/></g></g>`;
        body += stand('lighthouse', cx, cy);
        if (mark === 'lighthouse-flag') body += stand('flag', cx + 6, cy);
      } else if (mark === 'whale' || mark === 'buoy') {
        body += `<g class="bob">${stand(mark, cx, cy + 2)}</g>`;
      } else if (mark) {
        body += stand(mark, cx, cy);
      } else if (cell.house) {
        body += stand('house', cx, cy + 1);
      } else if (cell.count) {
        const id = decoration(cell);
        if (id) body += stand(id, cx, cy + 1);
      }
      if (tooltips) {
        const label = `<title>${plural(cell.count, 'contribution')} on ${niceDate(cell.date)}</title>`;
        body = `<g>${label}${body || `<path fill="transparent" d="${tile(w, d, 0)}"/>`}</g>`;
      }
      out += body;
    });
    return out && `<g class="rise" style="animation-delay:${n(w * 0.025)}s">${out}</g>`;
  }).join('');

  const [L, R, B, F] = [-MARGIN.left, weeks + MARGIN.right, -MARGIN.back, 7 + MARGIN.front];
  const corner = { back: at(L, B), right: at(R, B), front: at(R, F), left: at(L, F) };
  const down = ([x, y], by = SLAB) => [x, y + by];

  // Month names sit on the front wall of the slab, sheared to match it.
  const slope = WEEK[1] / WEEK[0];
  let months = '';
  let lastLabel = -3;
  grid.forEach((column, w) => {
    const first = column.find((cell) => cell && Number(cell.date.slice(8)) <= 7);
    if (!first || column.indexOf(first) !== column.findIndex(Boolean) || w - lastLabel < 3 || w > weeks - 2) return;
    lastLabel = w;
    const [x, y] = at(w, F);
    months += `<text transform="matrix(1 ${slope.toFixed(3)} 0 1 ${n(x)} ${n(y + 19)})">${MONTHS[Number(first.date.slice(5, 7)) - 1]}</text>`;
  });

  let ripples = '';
  for (let i = 0; i < 46; i++) {
    const w = L + 0.6 + hash(`rw${i}`) * (R - L - 2.2);
    const d = B + 0.5 + hash(`rd${i}`) * (F - B - 1);
    if (heightAt(Math.floor(w), Math.floor(d)) || heightAt(Math.floor(w + 1), Math.floor(d))) continue;
    const [x, y] = at(w, d);
    ripples += `<path class="ripple" style="animation-delay:-${n(hash(`rt${i}`) * 5)}s" d="M${n(x)} ${n(y)}q2.500-1.800 5 0t5 0"/>`;
  }

  let sky = '';
  if (night) {
    for (let i = 0; i < 70; i++) {
      sky += `<circle class="${i % 4 ? 'star' : 'star twinkle'}" style="animation-delay:-${n(hash(`st${i}`) * 4)}s" cx="${n(hash(`sx${i}`) * WIDTH)}" cy="${n(hash(`sy${i}`) * 250)}" r="${n(0.5 + hash(`sr${i}`) * 0.9)}"/>`;
    }
    sky += '<circle cx="872" cy="62" r="24" fill="#f6efcf"/><circle cx="862" cy="56" r="21" fill="#101c3e"/>';
  } else {
    sky += `<circle cx="872" cy="66" r="40" fill="#fff6c9" opacity=".45"/><circle cx="872" cy="66" r="26" fill="${themeName === 'sunset' ? '#fff0b8' : '#ffdc5e'}"/>`;
  }
  const cloud = (x, y, scale, seconds) => `<g class="drift" style="animation-duration:${seconds}s"><path transform="translate(${x} ${y}) scale(${scale})" fill="${theme.cloud}" opacity=".85" d="M0 0h62a11 11 0 0 0 0-22 17 17 0 0 0-31-9 14 14 0 0 0-22 9A11 11 0 0 0 0 0z"/></g>`;
  sky += cloud(560, 70, 1, 38) + cloud(730, 118, 0.62, 29) + cloud(400, 42, 0.55, 46);

  const boatFrom = at(L + 1.5, F - 1);
  const boatTravel = [WEEK[0] * (R - L - 3), WEEK[1] * (R - L - 3)];
  const boat = `<g class="sail"><g class="bob">${stand('boat', ...boatFrom)}</g></g>`;

  const text = describe(user, stats);
  const catalogue = sprites(c, night);
  const defs = [...used].map((id) => `<g id="${id}">${catalogue[id]}</g>`).join('');
  const colours = [...classes].map(([hex, name]) => `.${name}{fill:${hex}}`).join('');
  const motion = animate
    ? `@media (prefers-reduced-motion:no-preference){.rise{animation:rise .7s cubic-bezier(.2,.9,.3,1.2) backwards}.bob{animation:bob 3.600s ease-in-out infinite alternate}.sail{animation:sail 48s ease-in-out infinite alternate}.drift{animation:drift 40s ease-in-out infinite alternate}.ripple{animation:ripple 5s ease-in-out infinite}.twinkle{animation:twinkle 4s ease-in-out infinite}.beam{animation:beam 7s linear infinite}.wave{animation:wave 1.800s ease-in-out infinite alternate}.spout{animation:spout 5s ease-in-out infinite}}`
      + `@keyframes rise{from{transform:translateY(12px)}}@keyframes bob{to{transform:translateY(-2px)}}@keyframes sail{to{transform:translate(${n(boatTravel[0])}px,${n(boatTravel[1])}px)}}@keyframes drift{to{transform:translateX(70px)}}@keyframes ripple{0%,100%{opacity:0}50%{opacity:.7}}@keyframes twinkle{50%{opacity:.15}}@keyframes beam{0%,100%{transform:scaleX(1)}50%{transform:scaleX(-1)}}@keyframes wave{to{transform:skewY(7deg)}}@keyframes spout{0%,55%,100%{opacity:0}70%,85%{opacity:1}}`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" width="${WIDTH}" height="${HEIGHT}" role="img" aria-labelledby="isle-title isle-desc">`
    + `<title id="isle-title">${escape(text.title)}</title><desc id="isle-desc">${escape(`${text.line}, ${stats.from} to ${stats.to}. Each tile is one day; higher ground means more contributions.`)}</desc>`
    + `<style>text{font-family:ui-rounded,"SF Pro Rounded","Segoe UI",system-ui,sans-serif}.ripple{fill:none;stroke:${theme.foam};stroke-width:1.100;stroke-linecap:round;opacity:.55}.star{fill:#fff;opacity:.85}.m text{fill:${theme.label};font-size:12px;font-weight:600}${colours}${motion}</style>`
    + `<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${theme.sky[0]}"/><stop offset="1" stop-color="${theme.sky[1]}"/></linearGradient><linearGradient id="sea"><stop stop-color="${theme.sea[0]}"/><stop offset="1" stop-color="${theme.sea[1]}"/></linearGradient>${night ? '<linearGradient id="beam"><stop stop-color="#ffe9a0" stop-opacity=".75"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/></linearGradient>' : ''}${defs}</defs>`
    + `<rect width="${WIDTH}" height="${HEIGHT}" rx="14" fill="url(#sky)"/>${sky}`
    + `<path fill="${theme.depth[0]}" d="${polygon([corner.left, corner.front, down(corner.front), down(corner.left)])}"/><path fill="${theme.depth[1]}" d="${polygon([corner.front, corner.right, down(corner.right), down(corner.front)])}"/>`
    + `<path fill="url(#sea)" d="${polygon([corner.back, corner.right, corner.front, corner.left])}"/>`
    + `<path fill="${theme.shallow}" d="${shallow}"/><path fill="${theme.foam}" d="${foam}"/>${ripples}`
    + `${islands}${boat}<g class="m">${months}</g>`
    + `<text x="32" y="${HEIGHT - 52}" fill="${theme.ink}" font-size="25" font-weight="700">${escape(text.title)}</text><text x="32" y="${HEIGHT - 28}" fill="${theme.muted}" font-size="14">${escape(text.line)}</text>`
    + '</svg>\n';
}
