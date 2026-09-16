# v1.0.4-native-crisp-docs

部署教程已经与当前原生 Crisp 实现同步：删除旧 iframe、模式开关和恢复步骤，明确此前打不开是共享 `*.pages.dev` 主机名对应的实时链路限制，不是 Website ID 或原生代码错误。Cloudflare Pages 可先用 `pages.dev` 检查网页和表单，原生 Crisp 应在自定义域名上完成正式验收。

## 下载

- `aprapp-cloudflare-source-v1.0.4-native-crisp-docs.zip`：完整源码，包含最新 Cloudflare、VPS、配置与 Crisp 排错教程。
- `aprapp-cloudflare-direct-v1.0.4-native-crisp-docs.zip`：Cloudflare Pages 直接上传包，保持 v1.0.3 的原生 Crisp 和表单修复。
- `SHA256SUMS.txt`：两个 ZIP 的 SHA-256 校验值。

## 验证

- 文档内旧 iframe 模式开关、恢复 iframe 和旧 Release 文件名已经清除。
- Markdown 差异检查通过，教程内部引用文件均存在。
- 打包脚本验证 Cloudflare Worker 与源文件同步后生成 ZIP。

代码功能与 `v1.0.3-native-crisp` 相同，本次主要同步教程和发布包说明。

---

# v1.0.3-native-crisp

客服改为 Crisp 官方原生 SDK，使用用户工作区 ID `08441863-8c02-4e0a-8c29-ad0b0dc1e03b`。移除自定义 iframe 和悬浮按钮外壳，首页、套餐页和统计页的咨询入口统一调用原生客服。

留言与订阅删除本地假成功逻辑，只有后端确认通知成功才清空输入；新增验证码独立重置、重复提交保护、超时和错误处理。Cloudflare 后端按实际请求体大小限制提交，直接上传 Worker 从同一份源码生成并校验同步。

## 下载

- `aprapp-cloudflare-source-v1.0.3-native-crisp.zip`：完整源码，包含 VPS 适配器、文档、测试、依赖锁文件。Node.js 22+ 执行 `npm start` 可本地运行。
- `aprapp-cloudflare-direct-v1.0.3-native-crisp.zip`：Cloudflare Pages 直接上传包，ZIP 根目录包含 `index.html` 和 `_worker.js`。
- `SHA256SUMS.txt`：两个 ZIP 的 SHA-256 校验值。

## 验证

- 本地逻辑与 HTTP 集成测试：53 项通过。
- 本地浏览器回归：65 项通过，覆盖三个页面及 1440/768/390 三种宽度；第三方服务模拟，原生客服以脚本、ID 和按钮命令队列检查。
- 独立真实浏览器验收：本地三页原生客服显示欢迎内容与输入框，首页右下角入口可关闭并重新打开；未发送测试消息。

表单上线仍需配置自有 Turnstile Site Key/Secret，以及 Telegram 或 Resend 通知渠道。本地原生客服验证不代表 `pages.dev` 的历史服务侧限制已经解除；域名部署结果需在实际环境验证。更多详情见 `REPORTS/CRISP_NATIVE_LOCAL_2026-09-14.md` 和 `REPORTS/REPAIR_2026-09-14.md`。
