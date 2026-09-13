# APR App 部署到 Cloudflare Pages：纯小白教程

> 适用项目：`D:\xmu\aprapp-clone`
>
> **先不要直接公开上线原版。** 当前工程仍保留原站品牌、客服账号、追踪配置、联系方式和下载地址，仅用于保真验收。请先完成本文第四步的替换。
>
> 想直接按照“每个值怎么填、填在哪里”操作，请打开同目录的 `CONFIG_FILLING_GUIDE.md`，里面按 1–18 项逐字段列出。
>
> 将来改用 VPS：[VPS 下载到上线教程](VPS_DEPLOY_BEGINNER_GUIDE.md)。Node 后端文件不影响本项目现有 Pages 发布目录 `site`；不要将 Pages 构建命令改成 `npm start`，服务器需要另外设置密钥。旧 Release 是快照，不会自动获得新代码。

## 教程总路线

请严格按照这个顺序操作：

```text
从 GitHub 下载源码
→ 解压并用 VS Code 打开
→ 替换原版品牌、账号、联系方式和下载链接
→ 创建 Turnstile
→ 将修改后的源码推回 GitHub
→ Cloudflare Pages 连接 GitHub
→ 填写构建目录 site
→ 添加 Telegram/邮箱/Turnstile Secrets
→ 重新部署
→ 使用 pages.dev 测试
→ 绑定正式域名
→ 做发布前残留检查
```

## 第一步：选择下载方式（推荐先看 Release）

### 方法 A：只想最快部署，下载 Release 成品包

1. 打开 `https://github.com/moyy001/aprapp-clone/releases`。
2. 打开最新版本，在 `Assets` 下下载：
   - `aprapp-cloudflare-direct-v1.0.0-baseline.zip`：Cloudflare 后台直接上传版，ZIP 根目录已有网页和 `_worker.js`，表单后台也已包含。
   - `aprapp-cloudflare-source-v1.0.0-baseline.zip`：完整工程源码版，适合修改后通过 GitHub 或 Wrangler 部署。
3. 教程不塞进源码包；完整教程始终以本仓库这份文档为准。

> “直接部署”表示网页文件和后台程序已齐全。由于验证码、Telegram、邮箱均属于你的私密账号配置，仍必须按后文填写 Site Key 和 Secrets。当前包还是原版保真基线，公开发布前必须替换原站品牌、客服账号、追踪代码、联系方式和下载地址。

### 方法 B：从仓库下载全部内容

项目私有仓库：

```text
https://github.com/moyy001/aprapp-clone
```

只有 GitHub 账号 `moyy001` 和以后被邀请的协作者可以打开这个私有仓库。

#### 完全不会 Git，下载仓库 ZIP

1. 登录 GitHub。
2. 打开 `https://github.com/moyy001/aprapp-clone`。
3. 点击绿色的 `Code` 按钮。
4. 点击 `Download ZIP`。
5. 下载完成后，右键 ZIP 文件，选择“全部解压”。
6. 将解压出来的文件夹放到容易找到的位置，例如：

```text
D:\websites\aprapp-clone
```

7. 确认文件夹里面直接能看到：

```text
README.md
CLOUDFLARE_DEPLOY_BEGINNER_GUIDE.md
site
functions
```

如果最外层还有一个同名文件夹，要进入下一层，直到看见 `site` 和 `functions`。

ZIP 方法适合第一次下载，但以后无法一键把修改推回 GitHub。要长期维护，推荐方法 B。

#### 推荐，使用 GitHub Desktop

1. 安装并打开 GitHub Desktop。
2. 登录 GitHub 账号 `moyy001`。
3. 选择 `File` → `Clone repository`。
4. 在 GitHub.com 列表中找到 `moyy001/aprapp-clone`。
5. Local path 选择你希望保存源码的位置。
6. 点击 `Clone`。
7. 下载完成后点击 `Show in Explorer` 可以打开源码文件夹。

以后修改完成，在 GitHub Desktop 左下角填写本次修改说明，点击 `Commit to main`，再点击顶部 `Push origin`，Cloudflare 才能收到最新代码。

#### 会一点命令行时使用

打开 PowerShell，执行：

```powershell
cd D:\websites
git clone https://github.com/moyy001/aprapp-clone.git
cd aprapp-clone
```

如果提示登录，用 GitHub 浏览器授权。不要输入 GitHub 账号密码，也不要把 Token 写进命令。

### 下载完成后的目录说明

```text
aprapp-clone\
├─ site\                 Cloudflare 实际发布的网站文件
├─ functions\            Cloudflare 表单后台函数
├─ tools\                本地分析和验收工具
├─ REPORTS\              原站分析报告
├─ README.md              仓库首页说明
├─ CLOUDFLARE_DEPLOY_BEGINNER_GUIDE.md
├─ POST_CLONE_CUSTOMIZATION_GUIDE.md
└─ .gitignore             防止密钥和分析证据被上传
```

日常修改主要集中在 `site`。表单服务器代码在 `functions`。真实密钥不在任何源码目录中，而是在 Cloudflare Dashboard 的 Secrets 里。

## 第二步：认识要部署的内容

整个过程只有四件事：

1. 把原站留下的账号和品牌换成你自己的。
2. 把项目上传到一个 **GitHub 私有仓库**。
3. 在 Cloudflare Pages 连接这个 GitHub 仓库。
4. 绑定你的域名并测试。

这个项目是静态 HTML 网站，不需要安装 React、Vue，也不需要运行打包命令。Cloudflare 实际需要发布的目录是：

```text
site
```

不要把整个项目根目录填成发布目录，也不要填写 `RECON`。

## 第三步：先备份

在 Windows 文件资源管理器打开：

```text
D:\xmu\aprapp-clone
```

复制整个文件夹，改名为：

```text
aprapp-clone-backup
```

以后改错时可以从备份恢复。

## 第四步：上线前必须替换的内容

推荐使用 VS Code。打开 VS Code 后选择“文件 → 打开文件夹”，选择：

```text
D:\xmu\aprapp-clone
```

按 `Ctrl + Shift + F` 可以搜索整个项目。修改后按 `Ctrl + S` 保存。

### 4.0 原版保留项总表：每一项在哪里改

| 原版保留内容 | 搜索什么 | 修改文件 | 应该换成什么 |
|---|---|---|---|
| Crisp 客服 | 当前为 `08441863-8c02-4e0a-8c29-ad0b0dc1e03b` | `site/index.html`、`site/premium/index.html`、`site/2020-statistics.html` | 已换成你的 Crisp Website ID；以后换工作区时再替换 |
| Tawk.to 客服 | 原版曾使用 `58127f62c7829d0cd36c88a9/default` | 已从 `site/premium/js/scripts.js` 删除 | 不需要填写；正式版统一使用 Crisp |
| Telegram 联系链接 | `https://t.me/aprapproot` | `site/index.html`、`site/2020-statistics.html` | 你的公开 Telegram 联系链接 |
| LINE 联系链接 | `https://line.me/ti/p/v_NxA7Vzrf` | 同上 | 你的 LINE 链接 |
| WhatsApp 联系链接 | `https://wa.me/14422184631` | 同上 | 你的 WhatsApp 链接 |
| 联系邮箱 | `AprAppRoot@gmail.com` | 同上 | 你的公开客服邮箱 |
| APP/商店入口 | `https://app.aprapp.org` | `site/index.html` | 你的商店或下载地址 |
| 原品牌 | `APRIL`、`AprApp`、`APR-Team` | 三个 HTML 和图片目录 | 你的品牌名、团队名和 Logo |
| 原域名 | `aprapp.org` | 全项目搜索，重点三个 HTML | 你的正式域名 |
| 原价格 | `10880`、`15360`、`20160` | `site/index.html`、`site/premium/index.html` | 你的价格和币种 |
| Turnstile 占位符 | `YOUR_TURNSTILE_SITE_KEY` | 三个 HTML | 你的公开 Turnstile Site Key |

修改时不要使用“全部替换”后直接关闭。逐个查看结果，尤其不要修改报告文件中的历史说明。真正上线使用的是 `site` 和 `functions` 目录。

Turnstile 的脚本由 `site\assets\js\cloudflare-forms.js` 自动按需加载：只要页面里仍是 `YOUR_TURNSTILE_SITE_KEY`，就不会加载无效验证码，也不会产生 `400020` 错误；替换为真实 Site Key 后会自动启用，无需再手工加入脚本标签。

### 4.0.1 小白实际操作：先判断你下载的是哪个包

解压后先看最外层文件：

- 看见 `site`、`functions`：这是**完整工程源码包**。网页内容在 `site`，表单后台在 `functions`。Cloudflare Git 集成部署时输出目录填写 `site`。
- 直接看见 `index.html`、`assets`、`premium`、`_worker.js`：这是**Cloudflare 直接上传包**。所有路径都从当前文件夹开始，不需要再找 `site`。

以下教程统一使用完整工程路径。如果使用直接上传包，只需去掉开头的 `site\`：

```text
完整工程：site\index.html
直接上传包：index.html
完整工程：site\premium\js\scripts.js
直接上传包：premium\js\scripts.js
```

不要直接双击 ZIP 在压缩包预览窗口里修改。正确步骤是：右键 ZIP → “全部解压” → 修改解压后的文件夹 → 测试 → 重新压缩。

### 4.0.2 在 VS Code 中逐项替换

1. 打开 VS Code，点击“文件”→“打开文件夹”，选择解压后的项目文件夹。
2. 按 `Ctrl + Shift + F` 打开全局搜索，粘贴下文给出的原值。
3. 点击每一条结果确认位置，只修改 `site`、`functions`，或直接上传包根目录中的对应运行文件。
4. 修改一项就按 `Ctrl + S` 保存；完成后再次搜索原值。
5. 搜索结果必须为 0，或者确认剩余结果只存在于教程和历史报告中。

建议先填写自己的资料表：

```text
我的品牌名：
我的正式域名：https://
我的客服邮箱：
我的 Telegram 公开链接：https://t.me/
我的 LINE 公开链接：
我的 WhatsApp 公开链接：https://wa.me/
我的 Crisp Website ID（不用就写“不用”）：
我的 Google Play 链接：
我的 App Store 链接：
我的 APK 下载链接：
我的应用后台/登录入口：
我的 Cloudflare Web Analytics Token（不用就写“不用”）：
```

### 4.0.3 我的资料表每一格具体填什么

| 字段 | 填写格式与例子 | 去哪里取得 | 是否能放进源码 |
|---|---|---|---|
| 我的品牌名 | 对外显示的完整名称，例如 `星河科技` | 由你决定；应与营业/品牌资料一致 | 可以 |
| 我的正式域名 | 必须带 `https://`，例如 `https://example.com` | 域名注册商或 Cloudflare 域名列表 | 可以 |
| 我的客服邮箱 | 完整邮箱，例如 `service@example.com` | 你能登录并收信的邮箱 | 可以公开，但密码不可以 |
| Telegram 公开链接 | `https://t.me/用户名`，不是手机号 | Telegram 个人/频道资料中的 Username | 可以 |
| LINE 公开链接 | LINE 提供的完整加好友链接 | LINE 的分享/加好友页面 | 可以 |
| WhatsApp 公开链接 | `https://wa.me/国家代码手机号` | 用自己的 WhatsApp 号码拼接 | 可以 |
| Crisp Website ID | 类似 `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx` | Crisp 网站设置的安装说明 | 可以；它不是登录密码 |
| Google Play 链接 | `https://play.google.com/store/apps/details?id=...` | 应用在 Google Play 的公开页面 | 可以 |
| App Store 链接 | `https://apps.apple.com/.../app/.../id...` | 应用在 App Store 的公开页面 | 可以 |
| APK 下载链接 | 必须是公网 HTTPS 文件地址 | 你的 R2、服务器或可信下载服务 | 可以 |
| 应用后台/登录入口 | 例如 `https://app.example.com` | 你的实际产品地址 | 可以 |
| Web Analytics Token | 只复制 Cloudflare Web Analytics 安装代码里的 token | Cloudflare Web Analytics → Setup | 可以；API Token 不可以 |

如果某项不用，不要把中文“不用”写进 HTML。应删除相应按钮/脚本，或暂时隐藏对应区块。所有示例域名、号码和 ID 都是假例子，不能原样上线。

### 4.0.4 必须分清两类 Telegram 和邮箱配置

项目中有两套完全不同的 Telegram 用途：

1. 页面公开联系按钮 `https://t.me/aprapproot`：访客点击后联系原站账号，必须在 HTML 中换成你的公开 Telegram 链接。
2. 表单后台通知 `TELEGRAM_BOT_TOKEN` 和 `TELEGRAM_CHAT_ID`：访客提交表单后机器人向你发送通知。这两个值不能写进 HTML、JavaScript、GitHub 或 Release ZIP，只能添加到 Cloudflare 的 Variables and Secrets。

同理，页面公开邮箱 `AprAppRoot@gmail.com` 与后台邮件通知的 `NOTIFY_EMAIL_TO`、`NOTIFY_EMAIL_FROM` 不是同一处配置，二者都要检查。

### 4.1 Crisp 客服账号

从当前 iframe 替换为原生的逐页操作，见 [原生 Crisp 详细替换教程](CRISP_NATIVE_REPLACEMENT_GUIDE.md)。教程提供空白 ID 的原生代码，说明三个页面分别删除什么、粘贴在哪里、怎样填写 ID、发布验收及恢复 iframe。默认采用后文的模式开关；如果选择直接粘贴原生代码的方法，必须先删除现有接入标签，不能同时加载两套。

当前源码已经配置的 Crisp Website ID：

```text
08441863-8c02-4e0a-8c29-ad0b0dc1e03b
```

需要修改三个文件：

```text
site\index.html
site\premium\index.html
site\2020-statistics.html
```

以后更换 Crisp 工作区时，在 VS Code 全局搜索上面的当前 ID，把三个结果全部替换成新工作区的 Website ID。不要填写 Crisp 登录邮箱、密码或 API 密钥。

取得自己 ID 的常见位置：登录 Crisp 后台 → 选择网站 → Settings → Website Settings → Setup instructions，复制 Website ID。它通常是类似 UUID 的公开标识，不是密码。

还要在 Crisp 后台填写网站域名：Settings → Workspace Settings → Information → `Domain`。这里只填域名，不要填 `https://`、路径或末尾斜杠。例如 Cloudflare 默认域名应填：

```text
aprapp-clone.pages.dev
```

`Additional domains` 只用于同一个客服同时服务其他域名；没有其他域名就保持为空。如果以后绑定自己的域名，例如 `example.com`，把 `Domain` 改为 `example.com`，并按需要将旧域名临时放到 `Additional domains`。不要把同一个域名同时放在两处。

客服窗口目前使用 Crisp 后台 `Setup & Integrations → iFrame` 官方提供的嵌入地址。按钮仍保留 `$crisp.push(["do", "chat:open"])` 的写法，由 `site\assets\js\crisp-embed.js` 统一接管。三个页面在 body 开头就启动客服加载，关闭时只让容器透明并禁止鼠标/键盘进入，保留内部聊天页面；再次打开不会重建、重新赋值 src 或刷新会话。不要改成 `hidden`、`display:none` 或 `visibility:hidden`。首页和统计页的预加载画面在 DOM 就绪时关闭，不等待 Crisp。首次打开时如果第三方资源尚未完成加载，仍然可能等待；“提前加载”不等于任何网络下都保证秒开。源码不重置会话、不清 Cookie、不自动刷新页面。

#### 为什么当前不用原站的原生悬浮客服？以后在哪里改？

2026-09-13 已做隔离验证：同一个 Website ID、同一份官方标准 SDK，本地能完整打开，当前 Pages 域名只转圈。进一步连接测试发现，Crisp 实时服务器对 Origin `https://aprapp-clone.pages.dev` 返回 HTTP 451，而对原站和本地允许连接。配置文件请求是 200，失败的是第三方实时连接；不是上传网站文件失败，也不是 ID 填错。限制来自 Crisp 或其上游链路的握手响应，具体服务侧规则仍需 Crisp 支持确认。不要通过删除聊天记录、清全部 Cookie 或关闭安全保护来试错。

以后若想恢复原站的原生客服：

1. 先按本教程绑定你自己的域名，并在 Crisp 的 `Domain` 填入该域名；不要把 `pages.dev` 当成你自己的主域名填写。
2. 在源码中打开 `site\assets\js\crisp-embed.js`。记事本或 VS Code 都可以。
3. 按 `Ctrl+F` 搜索 `var integrationMode = "iframe";`。
4. 只把引号里的 `iframe` 改成 `native`，整行变成 `var integrationMode = "native";`。三个 HTML 中的 Website ID 不变。
5. 保存，提交到 GitHub，等 Cloudflare 自动部署成功后，从你自己的域名打开首页、套餐页、统计页，逐个点击客服按钮。应出现完整窗口和输入框；关闭后重开不应重新加载。
6. 如果仍然转圈，改回 `iframe` 并重新提交，保留可用客服；联系 Crisp 支持检查该域名的 WebSocket 连接。自有域名不是已验证的万能修复。

原生模式使用官方异步 `l.js`，自动指定当前域名存储 Cookie，只会加载一个客服实现。**采用模式开关时不要再粘贴另一份 Crisp 代码，也不要重新加 Tawk；直接粘贴法须按专门教程先移除旧接入标签。** Website ID 不是密码；客服 API 密钥、邮箱密码不能放进这些 HTML/JS 文件。完整诊断见 `REPORTS\CRISP_LOADING_DIAGNOSIS.md`。

> 重要：正式上线后不要随意更换 Website ID。修改同一 Crisp 工作区的名称、头像、欢迎语或主域名而保持 Website ID 不变，通常不会改变访客身份；换成另一个 Website ID 等同于换客服工作区，旧工作区历史不会自动迁移，老访客在新工作区可能显示为新访客，少数浏览器还可能暂时保留旧会话。如果业务要求跨工作区、跨域名或跨设备保持同一实名用户，必须有登录后台，并按 Crisp 官方方案接入 Identity Verification / Session Continuity；纯静态匿名站无法保证。

替换后打开三个页面，确认右下角出现你自己的 Crisp 客服入口；分别点击首页“咨询详情”、套餐页“Buy Now”和统计页“与在线客服聊天！”，应看到完整聊天窗口及“输入你的信息…”输入框。最后在你的 Crisp 收件箱确认新访客出现；如果要实际发送测试消息，消息内容应注明“部署测试”。

如果你不使用 Crisp：不要只删除 ID。还要删除三个页面中的 `crisp-embed.js` 脚本标签，并把所有调用 `$crisp.push` 的按钮改成你的客服链接；确认不再需要后，才删除 `site\assets\js\crisp-embed.js`。

### 4.2 Tawk.to 已删除，不需要填写

原站 Premium 模板遗留了 Tawk.to，同时又加载 Crisp，造成两套客服代码共存。现已从 `site\premium\js\scripts.js` 删除 Tawk.to 的 `livechat()` 调用和加载函数。你不需要申请或填写 Tawk.to Property ID/Widget ID。

正式版统一使用 Crisp。检查 `site` 目录时搜索 `embed.tawk.to` 和 `Tawk_API`，结果应为 0；教程和历史分析报告中仍可能出现原值，用于说明原站情况。

### 4.3 Telegram、LINE、WhatsApp 和邮箱

修改两个文件：

```text
site\index.html
site\2020-statistics.html
```

全局搜索并替换：

```text
https://t.me/aprapproot
https://line.me/ti/p/v_NxA7Vzrf
https://wa.me/14422184631
AprAppRoot@gmail.com
```

注意：链接和页面上显示的文字都要修改。例如更换邮箱时，`mailto:` 后面的地址和用户看见的邮箱文字都要换。

正确格式示例：

```html
<a href="https://t.me/你的用户名" target="_blank">你的 Telegram 名称</a>
<a href="你的 LINE 完整链接" target="_blank">你的 LINE 名称</a>
<a href="https://wa.me/国家代码加手机号" target="_blank">你的 WhatsApp 名称</a>
<a href="mailto:service@example.com">service@example.com</a>
```

WhatsApp 地址只写国家代码和号码，不带 `+`、空格或短横线。例如中国大陆号码格式类似 `https://wa.me/8613812345678`。修改后逐个点击，确认打开的是你的账号。

### 4.4 APP、Google Play、App Store 和 APK 链接

主要修改文件：

```text
site\index.html
```

搜索：

```text
https://app.aprapp.org
```

把两个结果分别改成你的 Google Play/App Store 地址。如果暂时没有商店链接，可以改成你的产品介绍页，但不要保留原站地址。

还要全局搜索这些关键词，逐项确认：

```text
Google Play
App Store
.apk
download
下载
```

每个下载按钮都要实际点击测试。APK 如果放在自己的服务器或对象存储，应使用完整 HTTPS 链接，不能填写本机 `D:\...` 路径。文件尚未准备好时可暂时隐藏按钮，但上线页面不能继续把用户送到原站。

- 应用入口：用户登录或使用产品的网址，例如 `https://app.example.com`。
- 商店入口：Google Play 或 App Store 商品页。
- APK 下载：直接下载 Android 安装包的地址。

### 4.5 品牌、域名、标题和文案

重点修改三个页面：

```text
site\index.html
site\premium\index.html
site\2020-statistics.html
```

全局搜索以下原品牌残留：

```text
APRIL
April App
AprApp
APR-Team
aprapp.org
```

需要检查的位置包括：

- 浏览器标签标题 `<title>`。
- 页面描述 `<meta name="description">`。
- 页面正文、按钮、套餐名称和页脚版权。
- 图片的 `alt` 文本。
- 所有绝对链接。

还要检查公司/团队名称、版权年份、服务地区、套餐价格、隐私政策、服务条款、案例、团队头像和统计数字。原站文案不能只替换品牌名后就当作你的真实业务声明。

### 4.6 Logo、favicon 和图片

首页通用图片目录：

```text
site\assets\images\
```

Premium 图片目录：

```text
site\premium\img\
```

最常用文件：

```text
site\assets\images\logo1.webp
site\assets\images\favicon.webp
```

最省事的替换方法：把你的图片转为 WebP，保持原文件名覆盖，并尽量保持原图片宽高比例。覆盖后刷新浏览器；如果图片被拉伸，再调整 HTML 中的 `width` 或对应 CSS。

不要只换 Logo。继续查看两个图片目录中的首页横幅、应用截图、二维码、团队头像、案例图、商店徽章、统计报告、视频封面。图片里画进去的原品牌无法被文本搜索发现，必须人工逐张查看。

### 4.7 价格、团队资料和统计内容

价格和首页内容：

```text
site\index.html
```

Premium 套餐明细：

```text
site\premium\index.html
```

团队头像和统计图片：

```text
site\assets\images\member1.webp
site\assets\images\member2.webp
site\assets\images\member3.webp
site\assets\images\member4.webp
site\assets\images\StatisticalReport_*.webp
```

修改价格时全局搜索：

```text
10880
15360
20160
```

### 4.8 Cloudflare 追踪

当前 HTML 保留原版 Cloudflare Rocket Loader 标记：

```text
site\index.html
site\premium\index.html
site\2020-statistics.html
```

部署到你自己的 Cloudflare Pages 后，Cloudflare 会根据你的账户和域名提供边缘服务。不要复制或手工伪造原域名的 RUM Token。

如果需要 Web Analytics：登录 Cloudflare → Web Analytics → Add a site，复制 Cloudflare 为你的站点生成的脚本，再放到三个 HTML 的 `</body>` 前。只使用你自己的 Token。

全局搜索 `data-cf-beacon`、`cloudflareinsights.com` 和 `token`。旧 Token 必须删除或替换；不要把 Cloudflare API Token 当作网页 Analytics Token。

### 4.9 表单后台

原站存在 PHP 地址，但 Cloudflare Pages **不能直接运行 PHP**：

```text
contact-form/contact.php
mailchimp/process-subscribe.php
```

当前本地页面会做前端验证和提示，但不会可靠地把数据发送到你的邮箱。正式使用时有三种选择：

1. 最简单：Formspree、Web3Forms 等第三方表单。
2. 推荐：Cloudflare Pages Functions/Workers + 邮件服务。
3. 你已有服务器：把表单提交到你自己的 HTTPS API。

需要修改的主要脚本：

```text
site\assets\js\main.js
```

Premium 订阅表单还在：

```text
site\premium\index.html
```

不要把邮件服务私钥、Cloudflare API Token 或数据库密码写进 HTML/JS。私钥必须放在 Cloudflare 项目的 Settings → Variables and Secrets。

### 4.10 本项目已经加入的表单功能

源码已经准备好以下功能：

- 首页联系表单发送通知。
- 首页邮箱订阅发送通知。
- Statistics 页面联系表单和邮箱订阅发送通知。
- Premium 页面邮箱订阅发送通知。
- Telegram 通知，可选。
- Resend 邮箱通知，可选。
- Cloudflare Turnstile 验证码。
- 隐藏蜜罐字段，普通访客看不到，机器人填写后会被静默拦截。
- 服务端再次检查邮箱、姓名和留言，不能只靠浏览器验证。
- 提交成功、验证失败、未配置和通知失败状态。

代码位置：

```text
functions\api\contact.js
site\assets\js\cloudflare-forms.js
site\index.html
site\2020-statistics.html
site\premium\index.html
```

### 4.11 创建 Cloudflare Turnstile 密钥

1. 登录 Cloudflare Dashboard。
2. 左侧找到 `Turnstile`。
3. 点击 `Add widget`（添加小组件）。
4. Widget name 可填写：

```text
aprapp-contact-forms
```

5. Hostname 添加你的正式域名，例如：

```text
example.com
www.example.com
```

6. Widget Mode 选择 `Managed`。
7. 点击 `Create`。
8. 页面会显示两项：`Site Key` 和 `Secret Key`。

Turnstile 创建页面每个输入项这样填：

| Cloudflare 输入项 | 具体填写 | 示例 | 注意事项 |
|---|---|---|---|
| Widget name | 便于自己识别的名称 | `aprapp-contact-forms` | 可任意命名，不会显示给访客 |
| Hostname | 允许显示验证码的网站域名 | `example.com`、`www.example.com` | 不带 `https://`、不带 `/` 路径；一行/一项一个域名 |
| Widget Mode | 选择 `Managed` | `Managed` | 让 Cloudflare 自动决定交互方式 |
| Site Key | 不用自己填写，是创建后生成的 | 类似一长串公开字符 | 写入三个 HTML 的占位符 |
| Secret Key | 不用自己填写，是创建后生成的 | 类似一长串秘密字符 | 只填 Cloudflare Pages Secret |

如果先用 `项目名.pages.dev` 测试，应把实际的 `项目名.pages.dev` 也加入 Hostname；以后绑定 `example.com` 和 `www.example.com` 时，再把这两个域名加进去。

两者用途不同：

```text
Site Key：公开标识，可以写在 HTML 中。
Secret Key：秘密验证密钥，绝对不能写入源码或 GitHub。
```

### 4.12 把 Turnstile Site Key 写进网页

在 VS Code 按 `Ctrl + Shift + F`，全局搜索：

```text
YOUR_TURNSTILE_SITE_KEY
```

把所有搜索结果替换为 Cloudflare 给你的 **Site Key**。涉及文件：

```text
site\index.html
site\2020-statistics.html
site\premium\index.html
```

Site Key 本来就是给浏览器公开使用的，可以提交到 GitHub。不要在这里填写 Secret Key。

判断是否填对：HTML 中应类似 `data-sitekey="Cloudflare给你的SiteKey"`。不要保留尖括号、中文说明、引号外的空格，也不要把 `TURNSTILE_SECRET_KEY` 这个变量名填到 HTML。

### 4.13 把 Turnstile Secret Key 加到 Cloudflare

网站部署完成后：

1. Cloudflare → `Workers & Pages`。
2. 点击你的 Pages 项目。
3. 点击 `Settings`。
4. 点击 `Variables and Secrets`。
5. 点击 `Add`。
6. Variable name 必须准确填写：

```text
TURNSTILE_SECRET_KEY
```

7. Value 粘贴 Turnstile 的 **Secret Key**。
8. 选择 `Encrypt` 或变量类型选择 `Secret`。
9. 点击 `Save`。

变量名不能增加空格、不能改成中文、大小写不能改变。保存以后 Cloudflare 通常不会再次显示完整 Secret，这是正常现象。

Cloudflare 添加变量时各输入框填写：

```text
Type/类型：Secret 或 Encrypt
Variable name/名称：TURNSTILE_SECRET_KEY
Value/值：Cloudflare Turnstile 页面生成的 Secret Key 原文
Environment/环境：Production 和 Preview 都需要测试时，两边都添加
```

不要填写 Site Key、Widget name、域名或 Cloudflare 登录密码。复制密钥时不要带前后空格和引号。

### 4.14 创建 Telegram Bot 通知

1. 在 Telegram 搜索官方账号 `@BotFather`，确认用户名拼写正确。
2. 向 BotFather 发送 `/newbot`。
3. 按提示填写机器人显示名称和以 `bot` 结尾的用户名。
4. BotFather 会返回一段 Bot Token。
5. 不要把 Token 发给其他人，也不要写进 GitHub。
6. 打开你刚创建的机器人，点击 `Start`，随便发送一句话。
7. 获取 Chat ID。最简单的方式是浏览器打开下面地址，把 `<BOT_TOKEN>` 换成你的 Token：

```text
https://api.telegram.org/bot<BOT_TOKEN>/getUpdates
```

8. 在返回内容中找到类似：

```json
"chat":{"id":123456789}
```

数字 `123456789` 就是私人 Chat ID。群组 Chat ID 通常是负数。

BotFather 要求填写的两项：

| Telegram 提示 | 填什么 | 示例 |
|---|---|---|
| Bot name | 用户看得见的机器人名称，可含中文和空格 | `网站表单通知` |
| Bot username | 唯一用户名，只能用英文、数字、下划线，并以 `bot` 结尾 | `example_form_notice_bot` |

Bot Token 常见形态类似 `123456789:AA...`，整段都要复制。Chat ID 只填写数字；私人聊天通常为正数，群组常以 `-100` 开头。不要把 `@用户名`、机器人名称或 Telegram 链接当成 Chat ID。

如果 `getUpdates` 返回空的 `result:[]`，先进入机器人聊天点击 Start，再发送一条普通消息，然后刷新 `getUpdates`。用于群组时，要先把机器人加入群组并在群里发送消息，再从返回结果的 `chat.id` 读取群组 ID。

然后在 Cloudflare Pages → Settings → Variables and Secrets 中添加两个 Secret：

```text
TELEGRAM_BOT_TOKEN = BotFather 给你的 Token
TELEGRAM_CHAT_ID = 你的 Chat ID
```

两项都选择 `Encrypt/Secret`。如果只配置其中一项，Telegram 通知不会工作。

准确填写示例（示例值不可使用）：

```text
名称：TELEGRAM_BOT_TOKEN
类型：Secret
值：BotFather 返回的完整 Token

名称：TELEGRAM_CHAT_ID
类型：Secret
值：123456789 或 -100xxxxxxxxxx
```

### 4.15 创建邮箱通知（Resend）

邮箱通知采用 Resend API。步骤：

1. 注册并登录 Resend。
2. 在 Resend → Domains → Add Domain，填写你控制的发件域名，例如 `mail.example.com`。
3. Resend 会给出 DNS 记录；逐条到 Cloudflare DNS 中添加，Name、Type、Content/Value 必须照抄，然后等待 Resend 显示 Verified。
4. 在 Resend → API Keys → Create API Key，名称可填 `aprapp-cloudflare`，权限选择只发送邮件所需的权限。
5. 创建后立即复制 API Key；关闭页面后通常不能再次查看完整值。
6. 不要把 API Key 写进源码或 GitHub。
7. 在 Cloudflare Pages → Settings → Variables and Secrets 添加：

```text
RESEND_API_KEY = Resend 创建的 API Key
NOTIFY_EMAIL_TO = 你接收通知的邮箱
NOTIFY_EMAIL_FROM = 网站通知 <notice@你已验证的域名>
```

建议设置：

- `RESEND_API_KEY`：选择 Secret/Encrypt。
- `NOTIFY_EMAIL_TO`：可以选择普通 Variable；如果不想公开配置，也可选择 Secret。
- `NOTIFY_EMAIL_FROM`：普通 Variable 即可。

`NOTIFY_EMAIL_FROM` 的域名必须已在 Resend 验证，否则邮件会发送失败。例如：

```text
网站通知 <notice@example.com>
```

三个字段逐项解释：

- `RESEND_API_KEY`：Resend 创建后显示的完整密钥，通常以 `re_` 开头；类型选 Secret。
- `NOTIFY_EMAIL_TO`：谁接收网站留言，例如你自己的 `owner@example.com`。这是收件人，不需要与发件域名相同。
- `NOTIFY_EMAIL_FROM`：访客看到的发件人，格式为 `显示名称 <邮箱地址>`。尖括号中的域名必须已在 Resend 验证，例如验证了 `example.com` 后可用 `notice@example.com`。

不要把访客在表单里填写的邮箱当作 `NOTIFY_EMAIL_FROM`，否则容易因未验证发件人而失败。本项目会把访客邮箱写进通知正文。

### 4.16 Cloudflare 最终变量清单

至少必须配置 Turnstile Secret，再选择 Telegram或邮箱中的一种通知方式：

| 变量名 | 填什么 | 是否加密 | 是否必需 |
|---|---|---|---|
| `TURNSTILE_SECRET_KEY` | Turnstile Secret Key | 是 | 必需 |
| `TELEGRAM_BOT_TOKEN` | Telegram Bot Token | 是 | Telegram 通知需要 |
| `TELEGRAM_CHAT_ID` | Telegram Chat ID | 是 | Telegram 通知需要 |
| `RESEND_API_KEY` | Resend API Key | 是 | 邮箱通知需要 |
| `NOTIFY_EMAIL_TO` | 接收通知的邮箱 | 推荐 | 邮箱通知需要 |
| `NOTIFY_EMAIL_FROM` | 已验证域名的发件地址 | 否 | 邮箱通知需要 |

如果 Telegram 和邮箱全部配置，访客提交一次，你会同时收到 Telegram 和邮件。

最小可用组合只有两种，任选其一：

```text
组合 A（Telegram）：TURNSTILE_SECRET_KEY + TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID
组合 B（邮箱）：TURNSTILE_SECRET_KEY + RESEND_API_KEY + NOTIFY_EMAIL_TO + NOTIFY_EMAIL_FROM
```

只填 `TURNSTILE_SECRET_KEY` 不能收到通知；只填 Telegram Token 不填 Chat ID 也不能工作。变量应添加到实际部署使用的环境，通常至少是 Production。

### 4.17 保存密钥后重新部署

变量保存后：

1. 进入 Pages 项目的 `Deployments`。
2. 找到最新一次成功部署。
3. 点击重新部署 `Retry deployment`，或者向 GitHub 推送一次新提交。
4. 等部署状态变成 `Success`。

旧部署在创建时可能没有读取到新变量，因此添加 Secret 后一定要重新部署再测试。

### 4.18 配置频率限制

Turnstile 和蜜罐已经能过滤大量机器人。如果你的 Cloudflare 套餐提供 Rate limiting rules，再增加一层：

1. Cloudflare 选择你的正式域名。
2. 进入 `Security` → `Security rules`。
3. 点击 `Create rule` → `Rate limiting rules`。
4. Rule name 填写 `Protect contact form`。
5. 匹配条件选择 URI Path equals：

```text
/api/contact
```

6. 建议从每个 IP 每分钟 5 次开始。
7. 超过后选择 `Block`，持续 10 分钟。
8. 点击 `Deploy`。

不同 Cloudflare 套餐可用次数和界面可能不同。如果你的账户没有该功能，Turnstile + 蜜罐仍然可以使用。

限速表单中的字段可照下面填写：

```text
Rule name：Protect contact form
Field：URI Path
Operator：equals
Value：/api/contact
Requests：5
Period：1 minute
Action：Block
Duration：10 minutes
```

先用这个保守值观察；如果真实客户经常连续提交，可适度提高次数。不要把 Value 写成完整域名，也不要漏掉开头的 `/`。

### 4.19 怎样测试表单是否成功

1. 使用正式 `pages.dev` 或自定义域名打开网站，不能双击本地 HTML 文件测试 Turnstile。
2. 填写真实测试邮箱和留言。
3. 完成 Turnstile 验证。
4. 点击提交。
5. 页面应该显示“提交成功，我们会尽快联系您”。
6. 检查 Telegram 和接收邮箱。

常见错误：

```text
管理员尚未配置验证码密钥：TURNSTILE_SECRET_KEY 没有保存或没有重新部署。
验证码未通过：Site Key 与 Secret Key 不是同一小组件，或正式域名未加入 Turnstile Hostname。
管理员尚未配置通知渠道：Telegram 和 Resend 都没有完整配置。
通知发送失败：Bot Token、Chat ID、Resend API Key 或发件域名错误。
```

不要把真实密钥发在聊天截图、教程截图或 GitHub Issue 中。需要我代为配置时，也应通过 Cloudflare 的 Secret 输入流程，不要写进源码文件。

## 第五步：修改完成后的本地检查

项目当前预览地址：

```text
http://127.0.0.1:8124/
```

逐页打开：

```text
http://127.0.0.1:8124/
http://127.0.0.1:8124/premium/index.html
http://127.0.0.1:8124/2020-statistics.html
```

至少检查：电脑宽屏、浏览器缩窄后的手机布局、菜单、轮播、FAQ、视频、客服按钮、表单提示、全部联系方式和下载按钮。

最后在 VS Code 全局搜索原版残留，确保结果为 0 或每一处都经过确认：

```text
124d1889-7744-4366-a7e7-ae1eaf961a5a
58127f62c7829d0cd36c88a9
AprAppRoot@gmail.com
aprapproot
v_NxA7Vzrf
14422184631
app.aprapp.org
aprapp.org
```

### 第五步补充：文本搜索之后还要肉眼检查

- 打开每一张 Logo、二维码、团队头像、应用截图，确认图片本身没有原站名称或联系方式。
- 点击每个客服、邮箱、社交平台、应用入口、商店和下载按钮。
- 打开浏览器开发者工具的 Network，刷新页面，确认没有继续请求原站 Crisp/Tawk、旧分析服务或 `aprapp.org`。
- 提交一次正确表单和一次错误表单，分别确认成功、验证码失败、网络失败提示。
- 用手机宽度检查悬浮客服按钮、菜单、表单和下载按钮没有重叠。

### 第五步补充：修改后如何更新 GitHub 与 Release

两种发布渠道不会互相覆盖，但需要分别更新：

1. **Cloudflare 绑定 GitHub**：把修改提交并推送到 `main`，Cloudflare 自动部署最新代码。
2. **GitHub Release 下载包**：旧 ZIP 是固定快照，不会随 `main` 更新。修改完成后运行 `tools\package-release.ps1` 重新打包，并发布新版本，例如 `v1.0.1-customized`。不要继续把 baseline ZIP 当正式版本分发。

Release 直传包由打包脚本从 `site` 复制生成，所以应先修改完整工程的 `site`，再运行脚本，不要只改已经生成的 ZIP。

## 第六步：把修改后的源码上传到 GitHub

### 推荐方式：私有仓库

因为当前源码包含原站设计、文字、图片、字体、视频和账号字符串，替换与授权确认完成前必须使用私有仓库。

1. 登录 GitHub。
2. 点击右上角 `+` → `New repository`。
3. Repository name 填写 `aprapp-clone`。
4. Visibility 选择 **Private**。
5. 不要勾选自动创建 README、`.gitignore` 或 License。
6. 点击 `Create repository`。

如果使用 Git 命令，在 PowerShell 中依次执行：

```powershell
cd D:\xmu\aprapp-clone
git init
git add .
git commit -m "Initial private baseline and Cloudflare guide"
git branch -M main
git remote add origin https://github.com/你的GitHub用户名/aprapp-clone.git
git push -u origin main
```

不要把密码粘贴到命令里。GitHub 要求登录时，使用浏览器授权或 GitHub Personal Access Token。

以后每次更新只需要：

```powershell
cd D:\xmu\aprapp-clone
git add .
git commit -m "Update website"
git push
```

## 第七步：在 Cloudflare Pages 连接 GitHub

1. 登录 Cloudflare Dashboard。
2. 左侧进入 `Workers & Pages`。
3. 点击 `Create application`。
4. 选择 `Pages`，再选择 `Connect to Git` 或 `Import an existing Git repository`。
5. 选择 GitHub，并授权 Cloudflare 访问刚才的私有仓库。
6. 选择 `aprapp-clone`。
7. Production branch 填写：

```text
main
```

8. Framework preset 选择：

```text
None
```

9. Build command 填写：

```text
exit 0
```

10. Build output directory 填写：

```text
site
```

11. Root directory 保持仓库根目录，不要改成 `site`。因为 Build output directory 已经填写了 `site`。
12. 点击 `Save and Deploy`。

这一页每个项目具体填写如下：

| 页面字段 | 填写值 | 含义/不要怎么填 |
|---|---|---|
| Project name | 例如 `aprapp-clone` | 决定默认 `pages.dev` 地址；只能使用 Cloudflare 接受的字符 |
| Production branch | `main` | 正式上线分支，不是 Release 标签 |
| Framework preset | `None` | 本项目是静态 HTML，不选 React/Next/Vue |
| Build command | `exit 0` 或按界面允许留空 | 本项目不需要编译；不要填 `npm run build` |
| Build output directory | `site` | GitHub 完整工程的网页目录；不要填 `/site`、`D:\...` 或仓库网址 |
| Root directory | 留空/仓库根目录 | 不要再填 `site`，否则可能寻找 `site/site` |
| Environment variables | 先可留空，部署后按 4.13–4.16 添加 | 密钥必须用 Secret/Encrypt |

如果使用 Release 的直接上传 ZIP，则不填写 Production branch、Build command 或 output directory；应在 Direct Upload 页面上传 ZIP，ZIP 根目录必须直接包含 `index.html` 和 `_worker.js`。

部署完成后会得到类似地址：

```text
https://aprapp-clone.pages.dev
```

如果首页 404，第一件事是确认 Build output directory 为 `site`，并确认仓库里存在 `site/index.html`。

## 第八步：绑定自己的域名

1. 打开 Cloudflare → Workers & Pages → 你的项目。
2. 点击 `Custom domains`。
3. 点击 `Set up a domain`。
4. 输入你的域名，例如 `www.example.com`。
5. 按提示确认 DNS 记录。

如果绑定根域名 `example.com`，域名的 Nameserver 通常需要托管到 Cloudflare。绑定完成后等待证书状态变成 Active，再访问 HTTPS 地址。

不要删除还在使用的旧 DNS 记录。正式切换前先用 `pages.dev` 地址完整测试。

域名输入框只填写域名本身，例如 `www.example.com`，不要填写 `https://`、路径 `/index.html` 或端口。根域名填写 `example.com`，子域名填写 `www.example.com`；两者要同时使用时分别添加。

## 第九步：以后每次修改如何自动上线

GitHub 集成成功后，每次执行 `git push`，Cloudflare Pages 都会自动重新部署。流程是：

```text
修改文件 → 本地测试 → git add → git commit → git push → 等待 Cloudflare 部署完成
```

不要直接在 Cloudflare 线上临时改文件，否则 GitHub 源码和线上版本可能不一致。

## 第十步：常见问题

### 页面只有文字，没有样式

确认发布目录是 `site`，并检查 `site/assets`、`site/premium/css` 是否已经上传。

### 首页正常，Premium 或统计页 404

确认以下文件存在：

```text
site\premium\index.html
site\2020-statistics.html
```

文件名大小写必须一致。Cloudflare/Linux 对大小写比 Windows 严格。

### 表单没有收到邮件

这是预期现象：Cloudflare Pages 不运行 PHP。需要接入第三方表单、Pages Functions 或你自己的 API。

### 客服按钮没反应

按下面顺序检查：

1. 查看三个 HTML 文件中的 Website ID 是否完全一致，不能多空格或少字符。
2. Crisp → Settings → Workspace Settings → Information → `Domain` 应只填写实际访问域名，例如 `aprapp-clone.pages.dev`，不要带 `https://`。
3. Crisp → Chatbox Settings → Security 中确认没有把聊天框锁到其他域名。
4. Crisp → Chatbox Settings → Restrictions 中确认没有隐藏当前页面、国家、语言或 IP。
5. 强制刷新页面，再点击页面内的“咨询详情”，等待 Crisp 加载并打开聊天窗口。
6. 仍无反应时，用无痕窗口访问网站。如果无痕窗口正常，说明只是切换 Website ID 前遗留在这个浏览器里的旧会话；不要在网站代码中自动重置所有访客，也不要随意清空 Crisp 的全部封禁规则。只对受影响的测试浏览器单独清理站点数据即可。

### 视频打不开

确认文件存在：

```text
site\assets\mp4\aprapp-video.mp4
```

### GitHub 更新了，Cloudflare 没更新

进入 Cloudflare 项目的 Deployments，查看最新提交是否构建失败。确认生产分支仍为 `main`。

## 第十一步：正式发布前最后确认

- [ ] GitHub 仓库目前为 Private。
- [ ] 原版 Crisp 和联系方式全部替换，Tawk.to 运行代码保持已删除。
- [ ] 原品牌、域名、团队资料和价格全部替换。
- [ ] 下载链接全部属于你。
- [ ] 表单已连接你的服务并测试成功/失败状态。
- [ ] 手机、平板、电脑布局都已检查。
- [ ] 图片、字体、视频和文案具有使用授权。
- [ ] 隐私政策说明了客服、分析和表单数据用途。
- [ ] `pages.dev` 地址验收通过后才绑定正式域名。
- [ ] 页面公开 Telegram 与后台 `TELEGRAM_BOT_TOKEN`/`TELEGRAM_CHAT_ID` 已分别配置。
- [ ] 页面公开邮箱与后台 Resend 收发邮箱已分别配置。
- [ ] Network 中不再请求原站域名、原 Crisp/Tawk 或原追踪标识。
- [ ] 已生成新的 customized Release，不再把 baseline ZIP 当正式版本分发。

## 第十二步：官方参考

- Cloudflare Pages 静态 HTML：https://developers.cloudflare.com/pages/framework-guides/deploy-anything/
- GitHub 集成：https://developers.cloudflare.com/pages/get-started/git-integration/
- 自定义域名：https://developers.cloudflare.com/pages/configuration/custom-domains/
- 直接上传：https://developers.cloudflare.com/pages/get-started/direct-upload/
- 自定义响应头：https://developers.cloudflare.com/pages/configuration/headers/

如果你只记住一句话：**先替换所有原版账号和品牌，再把 GitHub 私有仓库连接到 Cloudflare，构建目录填写 `site`。**
