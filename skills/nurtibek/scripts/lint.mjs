#!/usr/bin/env node
// Nurtibek lint: запускает движок проверки с теми же аргументами,
// затем проверяет баланс скобок в CSS (незакрытый @media молча проглатывает все правила после него).
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname } from 'node:path';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const r = spawnSync(process.execPath, [join(here, 'engine.mjs'), ...args], { stdio: 'inherit' });
let status = r.status ?? 1;

const skip = new Set(['node_modules', '.git', '.nurtibek', 'dist', 'build']);
const files = [];
const walk = (p) => {
  if (!existsSync(p)) return;
  const st = statSync(p);
  if (st.isDirectory()) { for (const n of readdirSync(p)) if (!skip.has(n)) walk(join(p, n)); }
  else if (['.css', '.html', '.htm'].includes(extname(p).toLowerCase())) files.push(p);
};
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (['--genre', '--scope', '--stage', '--url', '--tier'].includes(a)) { i++; continue; }
  if (!a.startsWith('--')) walk(a);
}
const problems = [];
for (const f of files) {
  let src = readFileSync(f, 'utf8');
  if (!f.toLowerCase().endsWith('.css')) src = [...src.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n');
  src = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '""');
  let depth = 0, line = 1, firstExtra = 0;
  for (const ch of src) {
    if (ch === '\n') line++;
    else if (ch === '{') depth++;
    else if (ch === '}') { depth--; if (depth < 0 && !firstExtra) firstExtra = line; }
  }
  if (depth > 0) problems.push(`${f}\n  FAIL css: ${depth} незакрыт. «{» — правила после этого места попадают внутрь предыдущего блока (часто @media) | fix: закрой блок`);
  else if (firstExtra) problems.push(`${f}\n  FAIL css :${firstExtra} лишняя «}» | fix: убери её`);
}
if (problems.length) { console.log(problems.join('\n')); status = 1; }
process.exit(status);
