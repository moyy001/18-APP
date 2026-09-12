# Crisp 打开速度与转圈诊断（2026-09-13）

## 结论

当前 iframe 版本不是原站的原生悬浮 SDK。“原生 SDK 持续转圈”与“iframe 首次打开等待资源”是两类问题。不能以“已经部署”代替实际点击验收，也不能保证任何网络下都秒开。

### 已复现证据

- 同一个用户 Website ID：`08441863-8c02-4e0a-8c29-ad0b0dc1e03b`。
- 不含网站 CSS、Rocket Loader、自定义客服外壳的标准 SDK 隔离页：本地完整显示聊天界面，Pages 正式域名、全新部署预览域名、Chrome 和内置浏览器都复现转圈。
- 显式 `CRISP_COOKIE_DOMAIN = location.hostname` 没有解决线上问题，不应声称旧 Cookie 就是原因。
- 线上 prelude 和 settings 请求均返回 HTTP 200。
- 线上主 WebSocket `wss://client.relay.crisp.chat/w/0fa/` 和备用 `wss://client.relay.rescue.crisp.chat/w/0fa/` 均触发连接错误，关闭码 1006；本地同主线路触发 OPEN。
- 独立连接握手验证主线路（Engine.IO 4，未发送业务消息）：Origin `https://aprapp-clone.pages.dev` 返回 HTTP 451，Origin `http://127.0.0.1:8124`、`https://www.aprapp.org` 均成功建立连接。
- 工作区防机器人级别默认、Total Privacy 未开启，无页面/国家/语言/IP 屏蔽列表；后台有 2 个被拉黑访客，未清除。未修改安全配置。

451 是实时服务器或上游链路对该 Origin 的拒绝响应；不能仅凭此断言具体拦截规则、法律原因或整个 Cloudflare 不支持 Crisp。需要 Crisp 支持确认服务侧规则。iFrame 的官方页面能显示完整聊天界面，不等于正式域名的原生实时链路已修复。本轮未发送客服消息、未提交业务表单、未删除 Cookie 或聊天历史。

## 本次代码修正

- `site/assets/js/crisp-embed.js`：默认保留官方 iframe，关闭时透明而不销毁，禁止关闭窗口中的键盘和鼠标操作；明确 eager 加载。
- 首页、统计页、套餐页 body 开头启动客服，head 预连接 go.crisp.chat 和 client.crisp.chat，不等页面其他底部脚本执行完才发起客服加载。
- 修复全局 section padding 导致的白边；明确 padding:0。
- 修复隐藏关闭按钮被 display:flex 覆盖，关闭时只有一个可见入口。
- 原站 SDK 源码的断点：小视图高度 <720 或宽度 <540；全屏高度 <600 或宽度 <480。默认窗口 360×610；已观察的小视图 320×490。本次匹配这两种窗口和全屏断点。原生 SDK 大屏扩展、未读提示、原生外层动画仍不等同于自定义外壳。
- 开关 `var integrationMode = "iframe";`：验证自有域名实时连接成功后才改为 `native`。原生模式异步加载官方 SDK、保留队列、不重置会话、不清 Cookie、不自动刷新。只加载一种实现。
- 临时隔离测试页从正式源码移除；本报告保留结果。

## 小白后续操作

1. 暂时用 Pages 默认域名：保持 `integrationMode = "iframe"`。不用填写密钥。
2. 绑定自己的域名后：在 Crisp 工作区 Information 的 Domain 填你自己的域名（不带 https://、路径或斜杠）。
3. 用编辑器打开 `site/assets/js/crisp-embed.js`，搜索 `integrationMode`，只将 `iframe` 改为 `native`，保存并提交 GitHub。
4. Cloudflare 自动部署后，从你自己的域名测试三个页面的客服入口、首次点击、关闭后重开、刷新后打开和手机布局。
5. 若转圈：改回 iframe、重新提交；联系 Crisp 支持，提供域名、ID、主/备用实时线路失败和主线路 HTTP 451 的结果。不要把后台密码或 API Key 发到公开渠道。

换 Website ID 等于换工作区，不迁移旧客服历史；只改同一工作区的头像、名称或欢迎语无需换 ID。换域名/集成方式可能改变匿名会话 Cookie 的存储范围，不能保证自动延续旧访客身份。跨域、跨设备保持实名身份需要自有登录后台配合官方 Session Continuity / Identity Verification。

## 参考与发布提醒

- [Crisp Cookie Domain 官方说明](https://docs.crisp.chat/guides/chatbox-sdks/web-sdk/cookie-policies/)
- [Crisp 加载与连接故障排查](https://help.crisp.chat/en/article/how-to-troubleshoot-chatbox-visibility-issues-7v450s/)

正式公开上线前仍需替换原站品牌、追踪配置、Telegram/LINE/WhatsApp、邮箱、应用入口和下载链接；Tawk 已删除，Crisp 已使用你的 ID。修改位置见 `CONFIG_FILLING_GUIDE.md` 和 `POST_CLONE_CUSTOMIZATION_GUIDE.md`。
