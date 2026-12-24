import { render } from './src/render.js';
import { checkUser } from './src/fetch.js';
import { sampleYear } from './sample.js';

const $ = (selector) => document.querySelector(selector);
const state = { user: 'example', days: sampleYear(), theme: 'day', hemisphere: 'north', animate: true, real: false };

const workflow = `name: Isles
on:
  schedule:
    - cron: '17 3 * * *'
  workflow_dispatch:
permissions:
  contents: write
jobs:
  draw:
    runs-on: ubuntu-latest
    steps:
      - uses: NeGitNeGel/commit-isles@v1
        with:
          hemisphere: HEMISPHERE
      - name: Publish to the isles branch
        working-directory: isles
        env:
          TOKEN: \${{ github.token }}
        run: |
          git init -q -b isles
          git add .
          git -c user.name=github-actions[bot] -c user.email=41898282+github-actions[bot]@users.noreply.github.com commit -qm "Redraw isles"
          git push -qf "https://x-access-token:$TOKEN@github.com/$GITHUB_REPOSITORY" isles
`;

const markdown = (user) => {
  const base = `https://raw.githubusercontent.com/${user}/${user}/isles`;
  return `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="${base}/night.svg">
  <img alt="My GitHub contributions drawn as islands" src="${base}/day.svg">
</picture>`;
};

function draw() {
  const { user, days, theme, hemisphere, animate } = state;
  $('#picture').innerHTML = render(days, { user, theme, hemisphere, animate, tooltips: true });
  document.body.dataset.theme = theme;
  $('#workflow').textContent = workflow.replace('HEMISPHERE', hemisphere);
  $('#markdown').textContent = markdown(state.real ? user : 'YOUR_USERNAME');
}

async function load(name) {
  const status = $('#status');
  const button = $('#form button');
  let user;
  try {
    user = checkUser(name.trim().replace(/^@/, ''));
  } catch (error) {
    status.textContent = `${error.message}. Use letters, numbers and hyphens.`;
    $('#user').focus();
    return;
  }
  button.disabled = true;
  status.textContent = `Reading ${user}'s public contributions...`;
  try {
    const response = await fetch(`https://github-contributions-api.jogruber.de/v4/${user}?y=last`, { signal: AbortSignal.timeout(20_000) });
    if (response.status === 404) throw new Error(`There is no GitHub user called ${user}. Check the spelling.`);
    if (response.status === 429) throw new Error('Too many requests right now. Wait a minute and try again.');
    if (!response.ok) throw new Error(`The contributions service answered ${response.status}. Try again later.`);
    const { contributions } = await response.json();
    Object.assign(state, { user, days: contributions, real: true });
    draw();
    const total = contributions.reduce((sum, day) => sum + day.count, 0);
    status.textContent = total ? `Here are ${user}'s isles. With a mouse, hover a tile to see its day.` : `${user} has no public contributions in the last year, so this is open sea.`;
    history.replaceState(null, '', `?user=${user}`);
  } catch (error) {
    status.textContent = ['TypeError', 'TimeoutError'].includes(error.name) ? 'The contributions service could not be reached. Check your connection and try again.' : error.message;
  } finally {
    button.disabled = false;
  }
}

$('#form').addEventListener('submit', (event) => {
  event.preventDefault();
  load($('#user').value);
});
for (const radio of document.querySelectorAll('input[type="radio"]')) {
  radio.addEventListener('change', () => { state[radio.name] = radio.value; draw(); });
}
$('#motion').addEventListener('click', (event) => {
  state.animate = !state.animate;
  event.currentTarget.textContent = state.animate ? 'Pause motion' : 'Play motion';
  draw();
});
$('#download').addEventListener('click', () => {
  const { user, days, theme, hemisphere, animate } = state;
  const url = URL.createObjectURL(new Blob([render(days, { user, theme, hemisphere, animate })], { type: 'image/svg+xml' }));
  Object.assign(document.createElement('a'), { href: url, download: `${user}-${theme}.svg` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
for (const button of document.querySelectorAll('[data-copy]')) {
  const label = button.textContent;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(document.getElementById(button.dataset.copy).textContent);
      button.textContent = 'Copied';
    } catch {
      button.textContent = 'Copy failed, select the text below';
    }
    setTimeout(() => { button.textContent = label; }, 2000);
  });
}

draw();
const asked = new URLSearchParams(location.search).get('user');
if (asked) { $('#user').value = asked; load(asked); }
