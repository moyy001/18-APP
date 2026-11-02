# APR App 静态站复刻工程

Cloudflare Pages 发布目录：`site`

## Cloudflare 部署：从这里开始

- [详细部署教程：GitHub 自动部署、ZIP 上传、域名、验证码、通知及排错](CLOUDFLARE_DEPLOY_BEGINNER_GUIDE.md)。
- [v1.0.5 发布与下载](https://github.com/moyy001/18-APP/releases/tag/v1.0.5)。
- 教程按当前代码核对；页面布局、文字和图片不因文档更新而改变。

## 当前修复版（2026-09-14）

本地原生客服已实测打开与关闭，当前预览 `http://127.0.0.1:8137/`；见 [原生客服本地验收](REPORTS/CRISP_NATIVE_LOCAL_2026-09-14.md)。

保持原站页面布局和内容。客服按最新要求切换为官方原生 Crisp SDK，使用用户 ID `08441863-8c02-4e0a-8c29-ad0b0dc1e03b`，已删除自定义 iframe 外壳。留言与订阅仅在 `/api/contact` 确认通知成功后显示成功；配置未完成时会提示联系在线客服，输入内容不会被清空。

运行：`npm start`（默认 `http://127.0.0.1:8125/`）。后端及表单逻辑回归：`npm test`，无需安装第三方依赖。

浏览器回归：先执行 `npm ci`、`npx playwright install chromium`，再运行 `npm run test:e2e`。测试会自动启动本地临时服务，覆盖三个页面、1440/768/390 三种宽度；验证码和表单响应模拟，Crisp SDK 在回归中省略以检查原生命令队列，不发送真实消息。结果和截图写入 `RECON/`，不能当作真实验证码、通知渠道或原生 Crisp 的上线验收。

表单启用需要替换 HTML 中两处 `YOUR_TURNSTILE_SITE_KEY`（主页、统计页各一处），并配置 `TURNSTILE_SECRET_KEY` 和至少一个通知渠道；无需改动客服 ID。未提供真实配置时不会填入测试密钥或绕过验证码。

`functions/api/contact.js` 是各部署方式的唯一后端源码。修改后运行 `npm run build:worker` 更新直接上传版，`npm test` 和打包脚本会检查生成文件是否同步。

旧 `CLONE_REPORT.md`、`DETAIL_AUDIT.md` 中的像素评分和 31/31 属于历史基线；当前修改与验收范围见 [修复记录](REPORTS/REPAIR_2026-09-14.md)。

首次部署和原版账号替换请完整阅读：

- [Cloudflare Pages 纯小白部署教程](CLOUDFLARE_DEPLOY_BEGINNER_GUIDE.md)
- [每个配置怎么填、填在哪里（逐字段手册）](CONFIG_FILLING_GUIDE.md)
- [Crisp 原生客服部署与故障排查（ID、更换域名、Cloudflare 说明和验收步骤）](CRISP_NATIVE_REPLACEMENT_GUIDE.md)
- [复刻后重点修改教程](POST_CLONE_CUSTOMIZATION_GUIDE.md)
- [细节复核报告](DETAIL_AUDIT.md)
- [VPS 本地兼容性检查：已发现问题及迁移限制](REPORTS/VPS_LOCAL_COMPATIBILITY.md)
- [VPS 小白部署：下载源码、Node/Nginx/HTTPS、每个密钥怎么填](VPS_DEPLOY_BEGINNER_GUIDE.md)
- [本机工具安装记录与调用方式](TOOLS_SETUP.md)

> 当前仓库内容是原版保真基线。替换原站品牌、客服、追踪、联系方式、表单与下载链接，并确认素材授权前，请保持仓库私有，不要公开发布。

## Cloudflare 表单

- 服务端：`functions/api/contact.js`
- 浏览器提交逻辑：`site/assets/js/cloudflare-forms.js`
- 支持：Turnstile、蜜罐、Telegram 通知、Resend 邮箱通知。
- 密钥配置：见部署教程的 4.10–4.19，真实 Secret 不得提交到 GitHub。

## VPS 可选运行方式

Node.js ≥22，无第三方 npm 依赖：`node vps/server.mjs`，打开 `http://127.0.0.1:8125/`。生产使用 Nginx + systemd，按 VPS 教程配置服务器环境变量；这不是会员/支付后台，也不会继承 Cloudflare Secrets。

本地后端测试：`node --test tools/test-vps-server.mjs`。资源检查（先启动 8125）：`node tools/test-vps-compatibility.mjs`。测试通知服务均模拟；真实部署仍需账号、HTTPS 和目标环境验收。
