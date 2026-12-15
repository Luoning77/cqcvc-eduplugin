#!/usr/bin/env node
/**
 * 版本号生成：唯一来源是 VERSION（YY.MM.GitHash）。
 * 平台的 manifest.version 只接受三段数字（^[0-9]+\.[0-9]+\.[0-9]+$），
 * 因此由本脚本从 VERSION 的 YY.MM 同步生成 YY.MM.N，N 为同月发布序号。
 * 构建/发布前运行：node tools/version.mjs
 */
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
