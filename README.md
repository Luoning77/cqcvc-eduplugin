# 重庆城市职业学院超星教务适配

> 正方教务 App 的独立教务插件。让重庆城市职业学院学生在 App 内查看课表、作息、成绩、考试，并直接选课、退课。

🌐 [English](README_EN.md) | **简体中文**

## 为什么需要它

本校使用**超星综合教学管理系统**（`jw.cqcvc.edu.cn`），与 App 内置的正方、青果适配都不兼容。插件以 `kind: independent` 独立实现登录、查询和选退课协议，不改 APK，可单独发布和迭代。

## 功能

| 功能 | 说明 |
| --- | --- |
| 登录 | 密码用平台共用 RSA 公钥加密提交，`302 → /admin` 判定成功，身份读取失败回退学号 |
| 学期 | 解析成绩页学期下拉，显示为「2026-2027 第一学期」；`id` 保持学校原始编号 `2026-2027-1`（App 用正则校验该格式推算学年与学期，改不得） |
| 课表 | 10 节次 × 7 天网格，连续节次自动合并；**真实周次**由逐周调用 `getXsdSykb` 取并集还原，同格多教室、中途换教室均按单元格精确对齐 |
| 作息 | 节次时间由 `getZclistByXnxq` 动态下发（按校区 + 学期绑定），取不到时回退内置 10 节次表 |
| 成绩 | 分页、课程性质翻译、总学分累计、平均学分绩点 |
| 考试 | 分页、考场与座位号 |
| 选课 | 批次 → 课程 → 教学班三级浏览，支持关键词与教师筛选、冲突教学班过滤与二次确认 |
| 退课 | 已选课程查询（`listYxkc`）→ 一键退课 |

## 安装

1. 从 [Releases](https://github.com/Luoning77/cqcvc-eduplugin/releases) 下载 `.eduplugin`
2. 打开 App → 插件中心 → 右上角「⋯」→「导入、回滚与开发工具」，**打开开发者模式**
3. 在同一页点「导入适配包」选择文件
4. 匹配到 `jw.cqcvc.edu.cn` 后用学号密码登录

> 从上述菜单导入是必须的：Releases 的包由 GitHub Actions 构建、没有官方签名，直接走「从文件安装」会被拒绝。开发者模式页脚也提示「仅使用可信来源」。

## 从源码构建

需要 Node.js 20+ 与 [plugin-starter-v3 开发套件](https://plugins.hidisiwa.xyz/developers)。

```bash
git clone https://github.com/Luoning77/cqcvc-eduplugin.git
unzip plugin-starter-v3.zip -d plugin-starter-v3
cp -R cqcvc-eduplugin plugin-starter-v3/plugins/cqcvc
cd plugin-starter-v3
npm ci                                   # 国内网络可加 --registry=https://registry.npmmirror.com
npm run plugin -- check cqcvc            # 清单 Schema + TypeScript 严格编译 + 能力一致性
npm run plugin -- test cqcvc             # 32 条离线用例
npm run plugin -- pack cqcvc             # → dist/local.cqcvc-*.eduplugin
```

## 开发

| 命令 | 作用 |
| --- | --- |
| `npm run plugin -- doctor` | 环境体检（Node / QuickJS / SDK 完整性） |
| `npm run plugin -- check cqcvc` | 静态检查与构建验证 |
| `npm run plugin -- test cqcvc` | 运行离线用例（QuickJS + 有序 HTTP mock） |
| `npm run plugin -- pack cqcvc` | 打包安装包 |
| `npm run plugin -- source-zip cqcvc` | 生成审核用源码包 |
| `node tools/version.mjs` | 生成 `VERSION` 并同步清单版本；`--bump` 递增发布次数 |

**真实协议探测**（只读，凭据只在本地文件读取，输出脱敏）：

```bash
printf 'username=学号\npassword=密码\n' > credentials.env
node tools/live-probe.mjs ./credentials.env
node tools/live-probe.mjs --analyze ./credentials.env   # 只分析登录页加密方式
```

**版本号**：`VERSION` 是唯一来源，格式 `YY.MM.N`（年.月.月内发布次数），与 `manifest.json` 的 `version` 同值。构建前跑 `node tools/version.mjs` 保持，出包用 `--bump` 递增（同月 +1、换月重置为 1）。短哈希不写进版本号，只在 GitHub Release 说明里标注。

**发布**：改动合入 `main` 且 CI 通过 → `node tools/version.mjs --bump` → 打 tag 并推送（tag 与版本号完全一致，如 `26.12.3`，不加前缀）→ 在 GitHub 发布 Release，`release.yml` 自动跑 check / test / pack 并上传 `cqcvc-<版本号>-android-universal.eduplugin`。

**CI**：`.github/workflows/ci.yml` 在推送 `main` 与合并请求时跑 `check` + `test`，纯文档改动按路径跳过。

## 接口

| 能力 | 端点 |
| --- | --- |
| `auth.start` | `GET` + `POST /admin/login`（RSA PKCS1v15） |
| `auth.validate` | `GET /admin/xsd/xsdcjcx/getCurrentXnxq` |
| `study.terms` | `GET /admin/xsd/xsdcjcx/qbcjcx` + `getCurrentXnxq` |
| `study.schedule` | `GET /admin/getCurrentPkZc` + `POST /admin/getXsdSykb`（网格与逐周 `zc=1…N`） |
| `study.calendar` | `GET /admin/api/getZclistByXnxq`（+ `getXqList` 取校区） |
| `study.grades` | `POST /admin/xsd/xsdcjcx/xsdQueryXscjList` + `GET getXspjxfjd` |
| `study.exams` | `POST /admin/xsd/kwglXsdKscx/ajaxXsksList` |
| `selection.catalog` | `POST /admin/xsd/xk/listV2` |
| `selection.courses` | `POST /admin/xsd/xk/listjxbDataV2` |
| `selection.sections` | `POST /admin/xsd/xk/queryChildClassesV2` |
| `selection.enrolled` | `GET /admin/xsd/yxkccx/listYxkc` |
| `selection.select` / `drop` | `POST /admin/xsd/xk/xsdXkV2` / `xsdTkV2`（需用户确认） |
| `selection.filters` | `POST /admin/xsd/xk/listV2`（可选，App 97+） |

网络范围只放行 `jw.cqcvc.edu.cn` 的四个前缀：`/admin/login`、`/admin`、`/frontend`、`/login`。

## 已知限制

- `study.gradeDetails` 未实现（学校无对应接口样本）
- 课表只返回**当前学期**：学校的 `getXsdSykb` 没有学期参数，非当前学期返回空列表
- 选退课的最终提交需要真机授权确认，当前非选课期无法完成端到端提交验证
- 排课模块 `/admin/pkgl/xskb/*` 对学生账号返回 400，因此周次只能逐周获取（每周一次请求，20 周约 2.3 秒）

## 验证状态

- 离线用例 **32/32**（SDK 3.11.1 套件，`check` / `test` / `submit-check` / `pack` 全绿）
- 真实账号实测 **2026-12-15**：登录、学期、课表 29 条、作息、成绩、考试；课表周次与已选课程 `sksjdd` 逐条吻合 29/29
- **待真机验收**：26.12.3 的学期 id 与考试页显示修复

## 安全

插件只与 `jw.cqcvc.edu.cn` 通信；凭据不进入源码、样本、日志；离线样本全部虚构脱敏；探测脚本只读，不做任何写入。

## 致谢

- [cqcvc-api](https://github.com/Luoning77/cqcvc-api)——逆向接口文档
- [znjhahaha/zhengfang-apk](https://github.com/znjhahaha/zhengfang-apk)——App 本体与插件架构
- [插件开发者文档](https://plugins.hidisiwa.xyz/developers)

## License

MIT © Luoning77，详见 [LICENSE](LICENSE)。本项目仅供学习与个人使用，请遵守学校规定与相关法律法规。
