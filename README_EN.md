# Chongqing City Vocational College · Chaoxing Academic Plugin

> An independent academic plugin for the Zhengfang Academic App. It lets students of Chongqing City Vocational College view their timetable, class periods, grades and exams inside the app, and enroll in or drop courses directly.

🌐 **English** | [简体中文](README.md)

## Why it exists

The college runs the **Chaoxing integrated academic system** (`jw.cqcvc.edu.cn`), which is incompatible with the Zhengfang and Kingosoft adapters built into the app. This plugin implements login, queries and course selection as a `kind: independent` plugin: no APK modification, and it can be released and maintained on its own.

## Features

| Feature | Details |
| --- | --- |
| Sign in | Password encrypted with the platform-wide RSA public key, success judged by `302 → /admin`; falls back to the student ID when the identity call fails |
| Terms | Parsed from the grade page's term dropdown and displayed as “2026-2027 第一学期”; `id` keeps the school's raw code `2026-2027-1`, because the app derives the academic year and semester from it with a regex |
| Timetable | 10 periods × 7 days grid with adjacent periods merged; **real week ranges** are rebuilt by unioning per-week `getXsdSykb` calls, so multiple rooms in one cell and mid-term room changes stay aligned |
| Class periods | Period times come from `getZclistByXnxq` (bound to campus + term); falls back to the built-in 10-period table |
| Grades | Pagination, course-nature translation, total credits, GPA |
| Exams | Pagination, exam room and seat number |
| Enrolment | Round → course → teaching class browsing, keyword and teacher filters, conflict filtering and double confirmation |
| Drop | Enrolled-course query (`listYxkc`) → one-tap drop |

## Installation

1. Download the `.eduplugin` from [Releases](https://github.com/Luoning77/cqcvc-eduplugin/releases)
2. Open the app → Plugin Center → “⋯” (top right) → “Import, rollback and developer tools”, then **enable developer mode**
3. On the same page tap “Import adapter package” and pick the file
4. Sign in with your student ID once `jw.cqcvc.edu.cn` is matched

> That menu is mandatory: release packages are built by GitHub Actions without official signing, so the regular “Install from file” path rejects them. The developer-mode footer also warns to use trusted sources only.

## Building from source

Requires Node.js 20+ and the [plugin-starter-v3 development suite](https://plugins.hidisiwa.xyz/developers).

```bash
git clone https://github.com/Luoning77/cqcvc-eduplugin.git
unzip plugin-starter-v3.zip -d plugin-starter-v3
cp -R cqcvc-eduplugin plugin-starter-v3/plugins/cqcvc
cd plugin-starter-v3
npm ci                                   # add --registry=https://registry.npmmirror.com if needed
npm run plugin -- check cqcvc            # manifest schema + strict TypeScript + capability parity
npm run plugin -- test cqcvc             # 32 offline fixtures
npm run plugin -- pack cqcvc             # → dist/local.cqcvc-*.eduplugin
```

## Development

| Command | Purpose |
| --- | --- |
| `npm run plugin -- doctor` | Environment check (Node / QuickJS / SDK integrity) |
| `npm run plugin -- check cqcvc` | Static check and build verification |
| `npm run plugin -- test cqcvc` | Offline fixtures (QuickJS with ordered HTTP mocks) |
| `npm run plugin -- pack cqcvc` | Build the installable package |
| `npm run plugin -- source-zip cqcvc` | Produce the source ZIP for review |
| `node tools/version.mjs` | Write `VERSION` and sync the manifest version; `--bump` increments the release counter |

**Live protocol probe** (read-only; credentials are read from a local file and output is redacted):

```bash
printf 'username=<student-id>\npassword=<password>\n' > credentials.env
node tools/live-probe.mjs ./credentials.env
node tools/live-probe.mjs --analyze ./credentials.env   # inspect the login page encryption only
```

**Versioning**: `VERSION` is the single source of truth in `YY.MM.N` form (year, month, release count within the month) and always equals `manifest.json`'s `version`. Run `node tools/version.mjs` before a build to keep it, and `--bump` to increment (monthly +1, resets to 1 on a new month). The short hash never enters the version string; it is only shown in the GitHub Release notes.

**Release**: merge into `main` with CI green → `node tools/version.mjs --bump` → tag and push (the tag equals the version exactly, e.g. `26.12.3`, no prefix) → publish a GitHub Release; `release.yml` runs check / test / pack and uploads `cqcvc-<version>-android-universal.eduplugin`.

**CI**: `.github/workflows/ci.yml` runs `check` + `test` on pushes to `main` and on pull requests, skipping documentation-only changes.

## API surface

| Capability | Endpoint |
| --- | --- |
| `auth.start` | `GET` + `POST /admin/login` (RSA PKCS1v15) |
| `auth.validate` | `GET /admin/xsd/xsdcjcx/getCurrentXnxq` |
| `study.terms` | `GET /admin/xsd/xsdcjcx/qbcjcx` + `getCurrentXnxq` |
| `study.schedule` | `GET /admin/getCurrentPkZc` + `POST /admin/getXsdSykb` (grid and per-week `zc=1…N`) |
| `study.calendar` | `GET /admin/api/getZclistByXnxq` (+ `getXqList` for the campus id) |
| `study.grades` | `POST /admin/xsd/xsdcjcx/xsdQueryXscjList` + `GET getXspjxfjd` |
| `study.exams` | `POST /admin/xsd/kwglXsdKscx/ajaxXsksList` |
| `selection.catalog` | `POST /admin/xsd/xk/listV2` |
| `selection.courses` | `POST /admin/xsd/xk/listjxbDataV2` |
| `selection.sections` | `POST /admin/xsd/xk/queryChildClassesV2` |
| `selection.enrolled` | `GET /admin/xsd/yxkccx/listYxkc` |
| `selection.select` / `drop` | `POST /admin/xsd/xk/xsdXkV2` / `xsdTkV2` (requires user confirmation) |
| `selection.filters` | `POST /admin/xsd/xk/listV2` (optional, app 97+) |

Network access is limited to `jw.cqcvc.edu.cn` under four prefixes: `/admin/login`, `/admin`, `/frontend`, `/login`.

## Known limitations

- `study.gradeDetails` is not implemented (no sample from the school)
- The timetable only covers the **current term**: the school's `getXsdSykb` has no term parameter and returns an empty list for other terms
- Final submission of enrolment and drop requires device-side confirmation; enrolment is currently closed, so it has no end-to-end device verification
- The scheduling module `/admin/pkgl/xskb/*` returns 400 for student accounts, so week ranges are fetched week by week (one request per week, about 2.3 s for 20 weeks)

## Verification

- Offline fixtures **32/32** (SDK 3.11.1 suite, `check` / `test` / `submit-check` / `pack` all green)
- Live account test on **2026-12-15**: sign-in, terms, 29 timetable entries, class periods, grades, exams; timetable week ranges match the enrolled-course `sksjdd` field 29/29
- **Pending device acceptance**: the 26.12.3 term-id and exam-page display fix

## Security

The plugin only talks to `jw.cqcvc.edu.cn`. Credentials never enter source, fixtures or logs; all offline samples are synthetic and redacted; the probe script is read-only and performs no writes.

## Credits

- [cqcvc-api](https://github.com/Luoning77/cqcvc-api) — reverse-engineered API documentation
- [znjhahaha/zhengfang-apk](https://github.com/znjhahaha/zhengfang-apk) — the app itself and plugin architecture
- [Plugin developer docs](https://plugins.hidisiwa.xyz/developers)

## License

MIT © Luoning77. See [LICENSE](LICENSE). For study and personal use only; follow your school's rules and applicable laws.
