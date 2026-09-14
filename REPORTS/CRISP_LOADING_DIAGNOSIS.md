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

451 是实时服务器或上游链路对该 Origin 的拒绝响应；不能仅凭此断言具体拦截规则、法律原因或整个 Cloudflare 不支持 Crisp。需要 Crisp 支持确认服务侧规则。iFrame 的官方页面能显示完整聊天界面，不等于正式域名的原生实时链路已修复。上述隔离验收未向网站的业务客服发送测试消息、未提交业务表单、未删除 Cookie 或聊天历史。

### 官方支持跟进（同日追加）

- 再次核对后台：主域名正确，域名锁定明确关闭，防机器人默认；没有可直接解除 451 的后台开关。未更改安全设置。
- 再次独立握手仍返回 451，响应没有原因正文，因此具体服务侧规则尚未确认。
- 用户明确授权向 Crisp 官方支持发送公开站点地址、Website ID、451 诊断结果，并允许当前登录邮箱接收本次回复通知。未发送密码、API 密钥、访客聊天历史。
- 后台 Get help 提交后未出现回执，未将其视为成功；换用 Chrome 官方帮助中心 https://help.crisp.chat/en/，消息已确认出现在支持聊天会话中，并请求真人技术支持。
- 官方自动回复表示客服当前离线，恢复后答复。没有收到根因说明或解除限制确认，问题**仍未解决**。
- 官方会话已保留并填写获授权的回复通知邮箱；Codex 当前线程已设置每 30 分钟跟进。保持登录，等待服务侧回复后继续；不要反复改 ID 或把提交支持请求当成修复完成。
- 只有连接恢复、切回原生模式并完成线上实际点击验收后，才能报告原生客服恢复正常。等待期间保留可用 iframe，不伪造 Origin、不代理绕过限制、不关闭安全保护。

## 本次代码修正

### 2026-09-14 官方回复与复测准备

- 已在 Chrome 官方支持原会话中读到 Angelique 的回复，没有新建支持请求。对方表示：451 不是工作区域名不匹配的预期响应，域名锁与默认防机器人设置不应拒绝握手，未发现 `pages.dev` 的通用限制；怀疑拒绝发生在 relay 边缘/WAF 层。这是官方的初步判断，不是已经确认的根因。
- 官方表示正在转交技术人员，要求失败时间/时区、HAR 或请求响应截图、可能的关联 ID。只发送获授权的公开站点、Website ID 和脱敏诊断；不上传完整 HAR、Cookie、认证头、API 密钥或聊天历史。
- 新增无站点 CSS/iframe 的标准 SDK 独立诊断页 `site/crisp-native-diagnostic/index.html`，只在真实页面来源运行官方 `l.js`，记录 UTC 加载时间。该页不代理、不伪造 Origin、不发送业务聊天消息，未改变正式页面的 `integrationMode = "iframe"`。
- **本阶段原生连接和正式按钮验收尚未通过**。诊断页发布或显示窗口均不能视为修复成功；收到可执行回复并确认原生实时连接恢复后，才切换正式模式并逐项验收。

- `site/assets/js/crisp-embed.js`：默认保留官方 iframe，关闭时透明而不销毁，禁止关闭窗口中的键盘和鼠标操作；明确 eager 加载。
- 首页、统计页、套餐页 body 开头启动客服，head 预连接 go.crisp.chat 和 client.crisp.chat，不等页面其他底部脚本执行完才发起客服加载。
- 修复全局 section padding 导致的白边；明确 padding:0。
- 修复隐藏关闭按钮被 display:flex 覆盖，关闭时只有一个可见入口。
- 原站 SDK 源码的断点：小视图高度 <720 或宽度 <540；全屏高度 <600 或宽度 <480。默认窗口 360×610；已观察的小视图 320×490。本次匹配这两种窗口和全屏断点。原生 SDK 大屏扩展、未读提示、原生外层动画仍不等同于自定义外壳。
- 开关 `var integrationMode = "iframe";`：验证自有域名实时连接成功后才改为 `native`。原生模式异步加载官方 SDK、保留队列、不重置会话、不清 Cookie、不自动刷新。只加载一种实现。
- 临时隔离测试页从正式源码移除；本报告保留结果。

## 小白后续操作

### 本轮实际验收范围

- 本地：关闭状态下能读取 iframe 内的完整聊天文案；首页咨询按钮打开完整窗口，关闭后只有一个入口，iframe 数量仍为 1、src 不变，再打开保留完整内容。
- 同一桌面视口的实测小窗口：原站与修正版矩形均为 x=1064.34、y=126.11、宽=320、高=490（小数为浏览器缩放产生）。截图确认无 section padding 白边。
- 线上：首页“咨询详情”、套餐三个“Buy Now”、统计页联系区“与在线客服聊天！”均实际点击并显示完整窗口及输入框；套餐按钮间关闭/重新打开保留内容。
- 手机：内置浏览器设定 390×844 视口，实测容器覆盖可用视口、padding=0；但该浏览器 iframe 内容仍为空，**不能判定手机聊天完整通过**。Chrome 桌面 iframe 成功不等于手机网络和内置浏览器已全部验收。
- 未将工具耗时当作客服加载计时，未进行技能正式评分基准；iframe 极早首次点击仍可能等待第三方资源。原生 SDK 链路的 HTTP 451 未解除。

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
