#!/usr/bin/env node
// Zero-dependency documentation checks. Node 20+.
//
// 1. Every relative markdown link resolves to a file, and any #anchor to a heading in it.
// 2. Every docs/patterns/*.md has the required headings.
// 3. Every mermaid block is non-empty and starts with a known diagram keyword.
// 4. No text matches a secret or real-identifier pattern.
// 5. Every file under docs/ and templates/ carries a "Last reviewed:" date.
//
// It checks the documents are internally consistent. It does not check that they are right.

import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, dirname, relative, resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SKIP_DIRS = new Set(['.git', 'node_modules', 'scratch', 'temp']);
const TEXT_EXT = new Set(['', '.md', '.mjs', '.js', '.json', '.yml', '.yaml', '.txt']);

const REQUIRED_PATTERN_HEADINGS = ['## Problem', '## Solution', '## Trade-offs', '## Used in'];
const MERMAID_KEYWORDS = [
  'flowchart',
  'graph',
  'sequenceDiagram',
  'erDiagram',
  'stateDiagram-v2',
  'classDiagram',
  'journey',
];

// Built from parts so this file does not trip its own scan.
const ZERO_GUID = ['00000000', '0000', '0000', '0000', '000000000000'].join('-');
const SECRET_PATTERNS = [
  { name: 'GUID', re: /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, allow: (m) => m === ZERO_GUID },
  { name: 'storage account key', re: new RegExp('Account' + 'Key=', 'g') },
  { name: 'SAS signature', re: new RegExp('\\bsi' + 'g=', 'g') },
  { name: 'PEM block', re: new RegExp('-----' + 'BEGIN', 'g') },
];

const failures = [];
const fail = (file, line, msg) => failures.push(`${rel(file)}${line ? `:${line}` : ''}  ${msg}`);
const rel = (p) => relative(root, p).split(sep).join('/');

function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(join(dir, entry.name), out);
    } else if (entry.isFile()) {
      out.push(join(dir, entry.name));
    }
  }
  return out;
}

const read = (file) => readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const lineOf = (text, index) => text.slice(0, index).split('\n').length;

// Replace fenced code blocks with blank lines, keeping line numbers stable.
function stripFences(text) {
  return text.replace(/^(```|~~~)[^\n]*\n[\s\S]*?^\1[ \t]*$/gm, (m) => m.replace(/[^\n]/g, ''));
}

function slugify(heading) {
  return heading
    .trim()
    .toLowerCase()
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[`*_~]/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s/g, '-');
}

const anchorCache = new Map();
function anchorsFor(file) {
  if (anchorCache.has(file)) return anchorCache.get(file);
  const text = stripFences(read(file));
  const seen = new Map();
  const anchors = new Set();
  for (const m of text.matchAll(/^#{1,6}[ \t]+(.+?)[ \t#]*$/gm)) {
    const base = slugify(m[1]);
    const n = seen.get(base) ?? 0;
    anchors.add(n === 0 ? base : `${base}-${n}`);
    seen.set(base, n + 1);
  }
  anchorCache.set(file, anchors);
  return anchors;
}

function checkLinks(file, text) {
  const body = stripFences(text).replace(/`[^`\n]*`/g, (m) => ' '.repeat(m.length));
  const linkRe = /\[[^\]\n]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  let count = 0;
  for (const m of body.matchAll(linkRe)) {
    const target = m[1];
    if (/^(https?:|mailto:)/i.test(target)) continue;
    count++;
    const line = lineOf(body, m.index);
    const [pathPart, anchor] = target.split('#');
    const resolved = pathPart
      ? resolve(pathPart.startsWith('/') ? root : dirname(file), decodeURIComponent(pathPart.replace(/^\//, '')))
      : file;
    if (!existsSync(resolved)) {
      fail(file, line, `broken link: ${target}`);
      continue;
    }
    if (anchor && extname(resolved) === '.md' && statSync(resolved).isFile()) {
      if (!anchorsFor(resolved).has(anchor.toLowerCase())) {
        fail(file, line, `missing anchor: ${target}`);
      }
    }
  }
  return count;
}

function checkMermaid(file, text) {
  let count = 0;
  const fenceRe = /^```mermaid[ \t]*\n([\s\S]*?)^```[ \t]*$/gm;
  for (const m of text.matchAll(fenceRe)) {
    count++;
    const line = lineOf(text, m.index);
    const firstLine = m[1].split('\n').map((l) => l.trim()).find((l) => l && !l.startsWith('%%'));
    if (!firstLine) {
      fail(file, line, 'empty mermaid block');
      continue;
    }
    const keyword = firstLine.split(/\s+/)[0];
    if (!MERMAID_KEYWORDS.includes(keyword)) {
      fail(file, line, `mermaid block starts with unknown keyword "${keyword}"`);
    }
  }
  const opens = (text.match(/^```/gm) ?? []).length;
  if (opens % 2 !== 0) fail(file, 0, 'unbalanced code fences');
  return count;
}

function checkPatternHeadings(file, text) {
  const body = stripFences(text);
  for (const heading of REQUIRED_PATTERN_HEADINGS) {
    const re = new RegExp(`^${heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[ \\t]*$`, 'm');
    if (!re.test(body)) fail(file, 0, `missing required heading "${heading}"`);
  }
}

function checkSecrets(file, text) {
  for (const { name, re, allow } of SECRET_PATTERNS) {
    for (const m of text.matchAll(re)) {
      if (allow && allow(m[0])) continue;
      fail(file, lineOf(text, m.index), `matches ${name} pattern`);
    }
  }
}

function checkReviewed(file, text) {
  if (!/Last reviewed: [A-Z][a-z]+ \d{4}/.test(text)) fail(file, 0, 'missing "Last reviewed: <Month> <Year>"');
}

const files = walk(root).filter((f) => TEXT_EXT.has(extname(f)));
const markdown = files.filter((f) => extname(f) === '.md');
let links = 0;
let diagrams = 0;
let patterns = 0;

for (const file of files) {
  checkSecrets(file, read(file));
}

for (const file of markdown) {
  const text = read(file);
  const path = rel(file);
  links += checkLinks(file, text);
  diagrams += checkMermaid(file, text);
  if (path.startsWith('docs/patterns/')) {
    patterns++;
    checkPatternHeadings(file, text);
  }
  if (path.startsWith('docs/') || path.startsWith('templates/')) checkReviewed(file, text);
}

if (patterns === 0) fail(join(root, 'docs', 'patterns'), 0, 'no pattern files found');

console.log(
  `Checked ${files.length} files: ${markdown.length} markdown, ${links} relative links, ` +
    `${diagrams} mermaid blocks, ${patterns} patterns.`,
);

if (failures.length) {
  console.error(`\n${failures.length} problem(s):`);
  for (const f of failures) console.error(`  ${f}`);
  process.exit(1);
}

console.log('All checks passed.');
