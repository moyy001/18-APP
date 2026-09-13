# APR App 静态站复刻工程

Cloudflare Pages 发布目录：`site`

首次部署和原版账号替换请完整阅读：

- [Cloudflare Pages 纯小白部署教程](CLOUDFLARE_DEPLOY_BEGINNER_GUIDE.md)
- [每个配置怎么填、填在哪里（逐字段手册）](CONFIG_FILLING_GUIDE.md)
- [从 iframe 替换为原生 Crisp（空白 ID 模板、逐页替换和恢复步骤）](CRISP_NATIVE_REPLACEMENT_GUIDE.md)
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
