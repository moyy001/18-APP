# APR App 每个配置怎么填、填在哪里

> 这是一份逐字段操作表。当前工程是原站保真基线，正式公开前必须从第 1 项检查到第 18 项。

## 先确认你的目录类型

- 完整源码：最外层有 `site` 和 `functions`，按本文写出的完整路径操作。
- Release 直传包：最外层直接有 `index.html` 和 `_worker.js`，把下文路径开头的 `site/` 去掉。

真实密码、Bot Token、Secret Key、Resend API Key 只填 Cloudflare 的 Secret 输入框；选择 VPS 时填服务器 `/etc/aprapp/aprapp.env`（本地私有 `.env`），绝不能填进网页源码或提交 GitHub。VPS 每个字段的填写和重启步骤见 [VPS 小白教程第 5 节](VPS_DEPLOY_BEGINNER_GUIDE.md#5-每个服务器配置怎么填填在哪里)。

## 1. 品牌名称

- 你要准备：自己的正式品牌名，例如 `星河科技`。
- 填在哪里：用 VS Code 打开项目，按 `Ctrl+Shift+F`，依次搜索 `APRIL`、`April App`、`AprApp`、`APR-Team`。
- 修改文件：`site/index.html`、`site/premium/index.html`、`site/2020-statistics.html`。
- 怎么填：把页面标题、正文、页脚、图片 `alt` 中的原名称逐个改成你的品牌名；不要无脑“全部替换”。
- 怎么检查：三个页面的浏览器标签、菜单、正文、页脚不再显示原品牌。

## 2. 正式域名

- 你要准备：完整网址，例如 `https://example.com`。
- 源码填在哪里：全局搜索 `aprapp.org`，把页面链接换成你的域名。
- Cloudflare 填在哪里：Pages 项目 → Custom domains → Set up a domain。
- Cloudflare 输入框怎么填：根域名填 `example.com`，www 域名填 `www.example.com`；不要带 `https://`、斜杠或页面路径。
- 怎么检查：访问 HTTPS 地址能打开网站，页面链接不再跳往 `aprapp.org`。

## 3. Logo

- 你要准备：自己的 Logo，推荐透明背景 WebP。
- 填在哪里：覆盖 `site/assets/images/logo1.webp`；Premium 的图片还要检查 `site/premium/img/`。
- 怎么填：新图片保持相同文件名，尽量保持原图宽高比。
- 怎么检查：刷新三个页面，Logo 清晰、不拉伸、手机端不超出菜单。

## 4. Favicon 浏览器图标

- 你要准备：正方形 WebP 图标。
- 填在哪里：覆盖 `site/assets/images/favicon.webp`。
- 怎么检查：强制刷新页面，浏览器标签左侧出现你的图标。

## 5. Crisp 在线客服

- 完整原生替换教程：[从当前 iframe 切换到原生 Crisp](CRISP_NATIVE_REPLACEMENT_GUIDE.md)。含模式切换、删除旧接入标签后直接粘贴原生代码两种方法；新代码模板的 ID 留空，必须填写自己的 ID，只能选一种方法。
- 你要准备：Crisp 后台生成的 Website ID，格式类似 UUID。
- 去哪里拿：Crisp → Settings → Website Settings → Setup instructions。
- 当前已填写：`08441863-8c02-4e0a-8c29-ad0b0dc1e03b`。
- 填在哪里：以后更换工作区时，全局搜索上面的当前 ID。
- 修改文件：`site/index.html`、`site/premium/index.html`、`site/2020-statistics.html`。
- 怎么填：只用你的 Website ID 替换原 ID，不要填 Crisp 邮箱或密码。
- 域名填在哪里：Crisp → Settings → Workspace Settings → Information → `Domain`，只填 `aprapp-clone.pages.dev`，不要填写 `https://`、路径或末尾斜杠；没有第二个域名时让 `Additional domains` 保持为空。
- 客服按钮逻辑：`site/assets/js/crisp-embed.js` 默认使用官方 iFrame，接管原有的 `$crisp.push(["do", "chat:open"])` 按钮。三个页面在 body 开头启动客服加载，关闭时保留 iFrame，只用透明度隐藏并禁止鼠标/键盘进入；重新打开不会重建或刷新聊天页面。不要改成 `hidden`、`display:none` 或 `visibility:hidden`。首次网络加载尚未完成时仍可能等待，不能保证任何网络下都秒开。
- 当前域名转圈原因：2026-09-13 实测，Crisp 实时服务器对 `https://aprapp-clone.pages.dev` 的 WebSocket 握手返回 HTTP 451，原站和本地同线路成功；标准 SDK 主线路及备用线路均失败。不是 ID 无效，也不能靠清 Cookie 解决。详细证据和切换原生客服步骤见 `REPORTS/CRISP_LOADING_DIAGNOSIS.md`。
- 将来恢复原生客服：先绑定自己的域名，并确认 Crisp 接受该域名的实时连接；打开 `site/assets/js/crisp-embed.js`，搜索 `var integrationMode = "iframe";`，只将 `iframe` 改为 `native`，提交到 GitHub 等待自动部署。三个 HTML 的 Website ID 不变。不需要填密码、API Key 或手动添加第二段客服脚本。连接失败就改回 `iframe`，不要关闭安全保护、重置会话或反复清 Cookie。
- 上线后注意：不要随意更换 Website ID。改同一工作区的名称、头像、欢迎语或主域名通常不影响身份；换成另一个 ID 会进入另一个客服工作区，旧历史不会迁移，老访客可能在新后台显示为新访客。跨工作区、跨域名或跨设备保持同一实名身份需要登录后台配合 Crisp Identity Verification / Session Continuity，静态匿名页面无法保证。
- 不使用时：删除三个页面中的 `crisp-embed.js` 脚本标签，把调用 `$crisp.push` 的按钮改成你的客服链接；确认不再使用后删除 `site/assets/js/crisp-embed.js`。
- 怎么检查：分别打开首页、套餐页和统计页，点击“咨询详情”、“Buy Now”和“与在线客服聊天！”，看到完整聊天窗口和输入框后，再确认 Crisp 收件箱出现新访客。

## 6. Tawk.to（已经删除，不需要填写）

- 原因：原站 Premium 模板遗留 Tawk.to，后来又接入 Crisp，形成两套客服代码。
- 当前处理：`site/premium/js/scripts.js` 中的 Tawk `livechat()` 调用和加载函数均已删除。
- 你要填写：无。正式版统一使用第 5 项 Crisp。
- 怎么检查：只搜索 `site` 目录中的 `embed.tawk.to`、`Tawk_API` 和原 ID，结果必须为 0。
- 注意：历史报告和教程可能保留“Tawk.to”文字，用来记录原站事实，不会在网页中运行。

## 7. 页面上的 Telegram 联系按钮

- 你要准备：自己的公开用户名，例如 `my_support`。
- 填在哪里：`site/index.html`、`site/2020-statistics.html`。
- 搜索原值：`https://t.me/aprapproot` 和页面文字 `AprAppRoot`。
- 怎么填：链接填 `https://t.me/my_support`，显示文字填你的客服名称。
- 注意：这里不是 Bot Token，也不是 Chat ID。
- 怎么检查：点击按钮打开你的 Telegram 账号。

## 8. 页面上的 LINE 联系按钮

- 你要准备：LINE 分享/加好友功能给出的完整链接。
- 填在哪里：`site/index.html`、`site/2020-statistics.html`。
- 搜索原值：`https://line.me/ti/p/v_NxA7Vzrf`。
- 怎么填：整条替换为你的 LINE 完整链接，同时修改旁边显示名称。
- 怎么检查：点击后进入你的 LINE 加好友页面。

## 9. 页面上的 WhatsApp 联系按钮

- 你要准备：国家代码加手机号。
- 填在哪里：`site/index.html`、`site/2020-statistics.html`。
- 搜索原值：`https://wa.me/14422184631`。
- 怎么填：例如中国大陆号码写成 `https://wa.me/8613812345678`，不带 `+`、空格或短横线。
- 怎么检查：点击后聊天对象是你的号码。

## 10. 页面公开客服邮箱

- 你要准备：能正常收件的客服邮箱，例如 `service@example.com`。
- 填在哪里：`site/index.html`、`site/2020-statistics.html`。
- 搜索原值：`AprAppRoot@gmail.com`。
- 怎么填：`mailto:` 后的地址和访客看见的邮箱文字都要替换。
- 正确结果：`<a href="mailto:service@example.com">service@example.com</a>`。
- 怎么检查：点击后邮件客户端的收件人是你的地址。

## 11. 应用入口、Google Play、App Store、APK

- 填在哪里：重点是 `site/index.html`，并全局搜索 `.apk`、`download`、`Google Play`、`App Store`。
- 搜索原值：`https://app.aprapp.org`。
- 应用入口怎么填：你的登录/应用网址，例如 `https://app.example.com`。
- Google Play 怎么填：商店公开详情页完整链接。
- App Store 怎么填：App Store 公开详情页完整链接。
- APK 怎么填：公网可下载的 HTTPS 文件地址，不能填 `D:\...` 本机路径。
- 怎么检查：逐个点击按钮；不能有任何按钮继续跳到原站。

## 12. 价格、币种、团队和统计数据

- 填在哪里：价格在 `site/index.html`、`site/premium/index.html`；团队与统计页还包括 `site/2020-statistics.html`。
- 搜索原价格：`10880`、`15360`、`20160`。
- 怎么填：替换为你的真实价格，并同步修改货币符号、付款周期、套餐权益。
- 图片填在哪里：团队头像为 `site/assets/images/member1.webp` 至 `member4.webp`；统计图为 `site/assets/images/StatisticalReport_*.webp`。
- 怎么检查：页面文字、图片内文字、套餐内容都属于你的真实业务。

## 13. Cloudflare Web Analytics

- 你要准备：Cloudflare Web Analytics 为你的站点生成的完整脚本。
- 去哪里拿：Cloudflare → Web Analytics → Add a site/Manage site → Setup。
- 填在哪里：三个 HTML 的 `</body>` 前。
- 怎么填：复制 Cloudflare 给出的完整 `<script ... data-cf-beacon=...>`，不要自己编造 Token。
- 不能填什么：Cloudflare API Token、Global API Key、登录密码都不能放网页。
- 怎么检查：Network 中请求你的分析配置，不再使用旧 Token。

## 14. Turnstile Site Key（公开）

- 去哪里创建：Cloudflare → Turnstile → Add widget。
- Widget name 填：`aprapp-contact-forms`，只是方便自己识别。
- Hostname 填：实际域名，例如 `项目名.pages.dev`、`example.com`、`www.example.com`；不带 `https://`。
- Widget Mode 选：`Managed`。
- 创建后复制：`Site Key`。
- 源码填在哪里：全局搜索 `YOUR_TURNSTILE_SITE_KEY`，修改三个 HTML。
- 怎么填：将占位符替换为 Site Key，保留周围引号，例如 `data-sitekey="你的SiteKey"`。
- 注意：Site Key 可以进 GitHub；绝不能在此处填 Secret Key。

## 15. Turnstile Secret Key（秘密）

- 去哪里拿：与上一项同一个 Turnstile Widget 页面中的 Secret Key。
- 填在哪里：Cloudflare → Workers & Pages → 你的项目 → Settings → Variables and Secrets → Add。
- Name 填：`TURNSTILE_SECRET_KEY`。
- Value 填：Turnstile 生成的完整 Secret Key，不带引号和空格。
- Type 选：`Secret` 或 `Encrypt`。
- Environment：正式站至少添加到 Production；需要预览测试时 Preview 也添加。
- 不能填在哪里：不能写进 HTML、JS、`.env`、GitHub 或 Release ZIP。

## 16. Telegram 表单实时通知（秘密）

- Bot name：在 BotFather `/newbot` 流程中填访客可见名称，例如 `网站表单通知`。
- Bot username：填唯一英文用户名，例如 `example_form_notice_bot`，必须以 `bot` 结尾。
- Bot Token：BotFather 返回的完整字符串，通常形似 `数字:字符`。
- Chat ID：先对机器人点击 Start 并发消息，再访问 `https://api.telegram.org/bot<你的Token>/getUpdates`，找到 `chat.id` 的纯数字。
- Cloudflare 填写位置：Pages 项目 → Settings → Variables and Secrets → Add。
- 第一项 Name：`TELEGRAM_BOT_TOKEN`；Value：完整 Bot Token；Type：Secret。
- 第二项 Name：`TELEGRAM_CHAT_ID`；Value：私人数字 ID 或群组负数 ID；Type：Secret。
- 不能填什么：不要把 `@用户名`、机器人显示名或 `https://t.me/...` 填成 Chat ID。

## 17. Resend 邮箱实时通知

- 发件域名：Resend → Domains → Add Domain，填你控制的域名；把 Resend 给出的 DNS 记录逐条添加到 Cloudflare DNS，直到 Verified。
- API Key：Resend → API Keys → Create API Key；Name 可填 `aprapp-cloudflare`，权限选择发送邮件；创建后立即复制。
- Cloudflare 填写位置：Pages 项目 → Settings → Variables and Secrets → Add。
- `RESEND_API_KEY`：Value 填完整 Resend API Key，Type 选 Secret。
- `NOTIFY_EMAIL_TO`：Value 填你接收留言的邮箱，例如 `owner@example.com`。
- `NOTIFY_EMAIL_FROM`：Value 填 `网站通知 <notice@example.com>`；尖括号内域名必须已被 Resend 验证。
- 注意：访客填写的邮箱不是发件人地址，本项目会把它放在通知正文。

Telegram 与邮箱至少选一套：

```text
Telegram：TURNSTILE_SECRET_KEY + TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID
邮箱：TURNSTILE_SECRET_KEY + RESEND_API_KEY + NOTIFY_EMAIL_TO + NOTIFY_EMAIL_FROM
```

## 18. Cloudflare Pages GitHub 部署页面

打开 Cloudflare → Workers & Pages → Create → Pages → Connect to Git，选择 `moyy001/aprapp-clone`：

| 输入框 | 精确填写 |
|---|---|
| Project name | `aprapp-clone`，或你喜欢的可用项目名 |
| Production branch | `main` |
| Framework preset | `None` |
| Build command | `exit 0`；若界面允许也可留空 |
| Build output directory | `site` |
| Root directory | 留空，表示仓库根目录 |

不要把 output directory 填成 `/site`、`site/site`、本机路径或 GitHub 地址。Release 不参与这里的构建，Cloudflare 只读取 `main`。

如果采用 Direct Upload：上传 `aprapp-cloudflare-direct-*.zip`，无需填写分支、构建命令和输出目录；但第 15–17 项的 Secret 仍要在该 Cloudflare 项目设置里填写。

## 填完后的最终搜索

在 VS Code 逐条搜索，下列原值在运行文件中的结果必须为 0：

```text
124d1889-7744-4366-a7e7-ae1eaf961a5a
58127f62c7829d0cd36c88a9
AprAppRoot@gmail.com
aprapproot
v_NxA7Vzrf
14422184631
app.aprapp.org
aprapp.org
YOUR_TURNSTILE_SITE_KEY
```

教程或报告里出现原值属于历史说明；`site`、`functions`、直传包运行文件中不能残留。完成替换后推送 `main`，并重新生成 `customized` Release；不要把 baseline ZIP 当正式版本发布。
