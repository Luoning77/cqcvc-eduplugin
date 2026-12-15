#!/usr/bin/env node
import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';

const root = new URL('..', import.meta.url).pathname;
const git = (...args) => execFileSync('git', args, {cwd: root, encoding: 'utf8'}).trim();
const pad = (n) => String(n).padStart(2, '0');

const hash = git('rev-parse', '--short=7', 'HEAD');
const now = new Date();
const yy = pad(now.getFullYear() % 100);
const mm = pad(now.getMonth() + 1);
const version = `${yy}.${mm}.${hash}`;

const manifestPath = `${root}manifest.json`;
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const current = /^(\d+)\.(\d+)\.(\d+)$/.exec(manifest.version);
const build = current && current[1] === yy && current[2] === mm ? Number(current[3]) : 1;
manifest.version = `${yy}.${mm}.${build}`;

writeFileSync(`${root}VERSION`, `${version}\n`);
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`VERSION ${version} · manifest.version ${manifest.version}`);
