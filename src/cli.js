#!/usr/bin/env node
import { execFile } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs, promisify } from 'node:util';
import { fetchDays } from './fetch.js';
import { THEMES, render } from './render.js';

const HELP = `Usage: commit-isles <github-username> [options]

Draws the last year of public contributions as islands, one SVG per theme.

  -t, --theme <list>   ${Object.keys(THEMES).join(', ')} or all (default: all)
  -o, --out <folder>   where to write the SVG files (default: .)
      --south          southern hemisphere seasons
      --still          no animation
  -h, --help           show this help

Reads through the GitHub API with GITHUB_TOKEN, or with your GitHub CLI login.`;

/** The token from the environment, else the one the GitHub CLI already holds. */
async function findToken() {
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN;
  try {
    return (await promisify(execFile)('gh', ['auth', 'token'])).stdout.trim();
  } catch {
    return undefined;
  }
}

/** Shared by the CLI and the GitHub Action. Returns the paths it wrote. */
export async function generate({ user, themes, out, hemisphere = 'north', animate = true, token }) {
  const names = themes === 'all' ? Object.keys(THEMES) : themes.split(',').map((name) => name.trim()).filter(Boolean);
  const unknown = names.find((name) => !Object.hasOwn(THEMES, name));
  if (unknown || names.length === 0) throw new Error(`Unknown theme "${unknown ?? ''}". Choose from: ${Object.keys(THEMES).join(', ')}, all`);
  const days = await fetchDays(user, { token });
  await mkdir(out, { recursive: true });
  return Promise.all(names.map(async (theme) => {
    const file = join(out, `${theme}.svg`);
    await writeFile(file, render(days, { user, theme, hemisphere, animate }));
    return file;
  }));
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      theme: { type: 'string', short: 't', default: 'all' },
      out: { type: 'string', short: 'o', default: '.' },
      south: { type: 'boolean', default: false },
      still: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });
  if (values.help || positionals.length !== 1) {
    console[values.help ? 'log' : 'error'](HELP);
    process.exitCode = values.help ? 0 : 2;
    return;
  }
  const files = await generate({
    user: positionals[0],
    themes: values.theme,
    out: values.out,
    hemisphere: values.south ? 'south' : 'north',
    animate: !values.still,
    token: await findToken(),
  });
  files.forEach((file) => console.log(file));
}

if (import.meta.main) {
  main().catch((error) => {
    console.error(`commit-isles: ${error.message}`);
    process.exitCode = 1;
  });
}
