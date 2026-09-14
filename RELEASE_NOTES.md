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
