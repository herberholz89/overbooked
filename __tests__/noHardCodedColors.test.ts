import { readdirSync, readFileSync, statSync } from 'fs';
import { join, relative } from 'path';

const SRC = join(__dirname, '../src');

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return path === join(SRC, 'theme') ? [] : tsxFiles(path);
    return path.endsWith('.tsx') ? [path] : [];
  });
}

// Colors come from the room's tokens (src/theme), so a new room recolors everything.
test('no screen or component hard-codes a color', () => {
  const offenders = tsxFiles(SRC).filter((file) => {
    const code = readFileSync(file, 'utf8');
    return /['"`]#[0-9a-fA-F]{3,8}\b|['"](white|black)['"]/.test(code);
  });
  expect(offenders.map((f) => relative(SRC, f))).toEqual([]);
});
