import { appendFile } from 'node:fs/promises';
import { generate } from './cli.js';

const input = (name) => process.env[`INPUT_${name.toUpperCase()}`]?.trim() ?? '';

try {
  const files = await generate({
    user: input('user'),
    themes: input('themes'),
    out: input('out'),
    hemisphere: input('hemisphere'),
    animate: input('animate') !== 'false',
    token: input('token'),
  });
  console.log(`Wrote ${files.join(', ')}`);
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `out=${input('out').replaceAll(/[\r\n]/g, '')}\n`);
} catch (error) {
  console.log(`::error::commit-isles: ${error.message.replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A')}`);
  process.exitCode = 1;
}
