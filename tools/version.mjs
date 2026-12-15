#!/usr/bin/env node
import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync, existsSync} from 'node:fs';

const root = new URL('..', import.meta.url).pathname;
const bump = process.argv.includes('--bump');
const pad = (n) => String(n).padStart(2, '0');
const now = new Date();
const yy = pad(now.getFullYear() % 100);
const mm = pad(now.getMonth() + 1);
const versionPath = `${root}VERSION`;
const manifestPath = `${root}manifest.json`;
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));

let build = 0;
if (existsSync(versionPath)) {
  const saved = /^(\d+)\.(\d+)\.(\d+)/.exec(readFileSync(versionPath, 'utf8').trim());
  if (saved && saved[1] === yy && saved[2] === mm) build = Number(saved[3]);
}
if (!build) {
  const current = /^(\d+)\.(\d+)\.(\d+)$/.exec(manifest.version);
  if (current && current[1] === yy && current[2] === mm) build = Number(current[3]);
}
build = build ? (bump ? build + 1 : build) : 1;

manifest.version = `${yy}.${mm}.${build}`;
writeFileSync(versionPath, `${manifest.version}\n`);
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

const hash = execFileSync('git', ['rev-parse', '--short=7', 'HEAD'], {cwd: root, encoding: 'utf8'}).trim();
console.log(`VERSION ${manifest.version}（对应提交 ${hash}，短哈希只写进 Release 发布说明）`);
