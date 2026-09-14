# 从当前 iframe 客服替换为原生 Crisp：小白操作教程

> 最新切换（2026-09-14）：用户明确要求使用原生客服和自己的 ID。当前三页已改用官方 `https://client.crisp.chat/l.js`，ID 为 `08441863-8c02-4e0a-8c29-ad0b0dc1e03b`；`crisp-embed.js` 已移除 iframe 外壳和模式开关。下文 iframe 状态与切换开关说明为历史记录，不能代表当前实现；历史 pages.dev 连接限制也不能视为已经解除。


本文只教你以后怎样替换，不代表当前线上已经切换。当前源码默认仍是 `iframe`。

**当前决定（2026-09-14）：** 你目前没有自有域名，已确认暂时继续使用现有 Pages 网站和 iframe 客服。不需要现在购买域名，也不要直接按下文切换原生。以后取得自有域名并决定用于本项目，再从第 3.1 节继续。桌面 iframe 按钮检查已通过；原生实时连接、手机端完整验收尚未通过，不代表全部测试成功。

所有新代码模板的 Website ID 都故意留空：`""`。使用前必须在两个英文双引号中间粘贴你自己的 ID，不能留空上线。Website ID 是公开标识，不是 Crisp 登录邮箱、密码或 API 密钥。

原生接入需要实际访问域名能够连接 Crisp 实时服务。换接入代码不能保证消除服务端限制，也不能保证所有网络下秒开。先测试，确认成功再正式使用，不要为了切换清聊天历史、批量清 Cookie 或关闭安全保护。

2026-09-14，Crisp 官方客服在原支持会话更新解释：共享 `*.pages.dev` 主机名被其平台层限制，不能按单个工作区解除；支持的方式是为 Pages 绑定自有域名，再使用同一个官方 SDK 和 Website ID。此前“未发现通用限制”只是初步回复。当前尚未完成自有域名测试，不代表已经恢复；不要仅因为读完教程就直接切换模式。

正式公开前，仍必须替换原站品牌、Logo、追踪配置、Telegram/LINE/WhatsApp、邮箱、应用入口和下载地址，详见 [逐字段配置教程](CONFIG_FILLING_GUIDE.md)。

## 1. 先找到文件并备份

1. 如果还没有源码，登录 GitHub，打开你的仓库，点击 `Code` → `Download ZIP`，下载后右键“全部解压”。长期维护也可以用 GitHub Desktop 克隆仓库，见 [部署教程第一步](CLOUDFLARE_DEPLOY_BEGINNER_GUIDE.md#第一步选择下载方式推荐先看-release)。
2. 用 VS Code 的“文件”→“打开文件夹”打开解压后的项目。
3. 复制整个项目文件夹，另存一份，例如 `aprapp-clone-before-native`。不要覆盖旧备份。
4. 根据你下载的包类型找到文件：

| 文件用途 | 完整工程源码 | Release 直接上传包 |
|---|---|---|
| 首页 | `site/index.html` | `index.html` |
| 套餐页 | `site/premium/index.html` | `premium/index.html` |
| 统计页 | `site/2020-statistics.html` | `2020-statistics.html` |
| 当前客服接入文件 | `site/assets/js/crisp-embed.js` | `assets/js/crisp-embed.js` |

下面以完整工程为例；直接上传包去掉路径开头的 `site/` 即可。

## 2. 取得你的 ID，填写 Crisp 网站域名

1. 登录 Crisp，选中你要接收消息的工作区。
2. 进入 `Settings` → `Workspace Settings` → `Setup & Integrations`，打开聊天框安装说明/HTML 安装代码。后台文字可能随语言不同略有变化。
3. 在代码中找到 `window.CRISP_WEBSITE_ID`，只复制引号中间的那串 ID。不要复制引号，不要在前后留空格。
4. 如果继续使用同一个工作区，沿用当前工作区的 ID，不必为了切换原生申请新 ID；换 ID 不会自动搬迁旧聊天记录。
5. 在 `Settings` → `Workspace Settings` → `Information` 的 `Domain` 填实际访问域名。例如访问 `https://www.example.com/`，这里填 `www.example.com`，不要带 `https://`、路径、端口或尾部斜杠。
6. 确实需要同一个工作区服务其他域名时，按后台规则填写 `Additional domains`。不要填写你没有控制权的域名。

本教程的空白写法是：

```js
window.CRISP_WEBSITE_ID = "";
```

鼠标点在 `""` 中间，再粘贴从 Crisp 复制的 ID。最终英文引号必须保留。三个 HTML 文件填写同一个工作区 ID。

## 3. 选择一种方法，不要混用

### 3.1 当前受限域名：先绑定自己选定的域名

1. 先确定你控制且允许用于本项目的完整域名/子域名，例如 `www.example.com`（仅示意，不要照填）。不代选账户中其他站点的域名，不自动购买或覆盖旧 DNS 记录。
2. Cloudflare → `Workers 和 Pages` → 原项目 `aprapp-clone` → `自定义域` → `设置自定义域`。输入选定的主机名，不带 `https://`、路径或斜杠，按页面继续。
3. 先在 Pages 关联域名，再按页面完成 DNS。外部 DNS 的子域名需 CNAME 指向 `aprapp-clone.pages.dev`；记录名按 DNS 服务商格式填写，不能替换其他网站正在使用的记录。根域名需由该 Cloudflare 账户管理并按官方要求配置 nameservers。具体以 [Cloudflare 官方域名说明](https://developers.cloudflare.com/pages/configuration/custom-domains/) 为准。
4. 等域名和 HTTPS 正常后，访问 `https://你选定的主机名/crisp-native-diagnostic/`，按第 7.1 节测试标准 SDK。正式三个页面暂保留 iframe。
5. 在 Crisp 的 `Information` → `Domain` 填同一个实际主机名，保持已有安全保护；不要为了测试开启或关闭域名锁。如果已有域名锁限制，先核对官方允许的 additional domains，不私自降低保护。
6. 确认真实原生实时连接恢复后才选择下面的方法 A 或 B，再逐项验收。域名绑定成功或 `l.js` 返回 200 均不是验收成功。

### 3.2 连接恢复后，选择一种接入方式

| 方法 | 适合谁 | 要修改什么 |
|---|---|---|
| A：使用源码已有的原生模式 | 想少改代码，保留现有切换开关 | 三个 HTML 的 ID，以及 `crisp-embed.js` 中的一行模式配置 |
| B：直接粘贴官方原生脚本 | 想使用“复制原生代码放进 HTML”的接入方式 | 三个 HTML 删除现有两个接入标签，各添加一段原生脚本 |

两种方法最终都加载官方 `https://client.crisp.chat/l.js`。只能选一种：不能一边保留接入文件，一边再粘贴第二份原生脚本。

## 4. 方法 A：用已有开关切换原生

### 4.1 检查三个 HTML 的 ID

依次打开 `site/index.html`、`site/premium/index.html`、`site/2020-statistics.html`，按 `Ctrl+F` 搜索 `CRISP_WEBSITE_ID`。

只把这一行引号中的值改成你自己的 ID。以下模板故意空白，必须填好再保存发布：

```html
<script data-cfasync="false">window.CRISP_WEBSITE_ID = "";</script>
```

紧接着的 `crisp-embed.js` 标签保留不动。首页和统计页路径是 `assets/js/crisp-embed.js`，套餐页是 `../assets/js/crisp-embed.js`，不要改成同一路径。

如果沿用当前 ID，无需先删掉再填写，确认三个页面一致即可。

### 4.2 修改模式

1. 打开 `site/assets/js/crisp-embed.js`。
2. 按 `Ctrl+F` 搜索下面这一行：

```js
var integrationMode = "iframe";
```

3. 只把 `iframe` 改成 `native`：

```js
var integrationMode = "native";
```

4. 按 `Ctrl+S` 保存。不要改下方的聊天地址、CSS、按钮或其他函数。

原生分支会初始化官方命令队列、指定当前主机名作为 Cookie 域、异步加载官方 SDK，然后直接退出；后面的自定义外框和 iframe 不会创建。这种方法不需要你在 HTML 额外粘贴原生代码。

## 5. 方法 B：完整删除旧接入标签，粘贴原生代码

### 5.1 首页要删什么

打开 `site/index.html`，找到 `<body ...>` 后面、靠近 `preloader` 的两个客服脚本标签：一个包含 `CRISP_WEBSITE_ID`，另一个加载 `assets/js/crisp-embed.js`。

将这两个完整标签删除。下面用空白 ID 示意它们的结构；你的文件中 ID 通常已经有值，不要只按空白整行搜索：

```html
<script data-cfasync="false">window.CRISP_WEBSITE_ID = "";</script>
<script src="assets/js/crisp-embed.js" data-cfasync="false"></script>
```

不要删除 `<body>`、`preloader`、正文、其他脚本或客服按钮。

### 5.2 套餐页要删什么

打开 `site/premium/index.html`，在 `<body>` 后找到两个客服脚本，删除包含 `CRISP_WEBSITE_ID` 的标签和下面这条标签：

```html
<script src="../assets/js/crisp-embed.js" data-cfasync="false"></script>
```

注意套餐页多了 `../`。不要删除三个 `Buy Now` 按钮。

### 5.3 统计页要删什么

打开 `site/2020-statistics.html`，与首页一样，删除包含 `CRISP_WEBSITE_ID` 的标签和加载 `assets/js/crisp-embed.js` 的标签。

### 5.4 三个页面分别添加原生代码

在每个 HTML 文件中按 `Ctrl+F` 搜索 `</head>`，把下面整段代码粘贴在 `</head>` 的上一行。每个页面各粘贴一次，不要放在另一个 `<script>` 标签里面。

```html
<script type="text/javascript" data-cfasync="false">
  window.$crisp = window.$crisp || [];
  window.CRISP_WEBSITE_ID = "";

  (function () {
    if (!window.CRISP_WEBSITE_ID.trim()) {
      console.error("请先填写 Crisp Website ID，再发布原生客服。");
      return;
    }
    var d = document;
    var s = d.createElement("script");
    s.src = "https://client.crisp.chat/l.js";
    s.async = true;
    s.setAttribute("data-cfasync", "false");
    d.getElementsByTagName("head")[0].appendChild(s);
  })();
</script>
```

这段代码使用官方原生 SDK，额外加入了空 ID 提示和 `data-cfasync="false"`（避免被 Cloudflare Rocket Loader 延后执行），没有 iframe 或自定义聊天外框。它不使用方法 A 中显式指定 Cookie 域的配置，Cookie 行为由官方 SDK 默认处理。

你只需要填写 `window.CRISP_WEBSITE_ID = "";` 两个引号中间的 ID。三个页面都要填写，不能只改首页。空白保护仅阻止空 ID 请求，不会帮你检查工作区是否正确，也不会解除服务端限制。

保留 `site/assets/js/crisp-embed.js` 文件作为备份即可，关键是三个 HTML 不再加载它；不必删除文件，也不必再改它的 `integrationMode`。

### 5.5 客服按钮不用重写

当前首页“咨询详情”、联系区按钮、套餐页三个 `Buy Now` 等入口已经使用：

```js
window.$crisp = window.$crisp || [];
window.$crisp.push(["do", "chat:open"]);
```

保留这些调用，官方 SDK 会接收它们。不要把按钮改成打开 `go.crisp.chat`，不要再添加自定义 `openCrispChat()`；原生窗口由官方管理。

`go.crisp.chat` 的 `preconnect` 提示可以保留，它本身不会创建客服或发送聊天消息；若想清理无用提示，可以删除三个 HTML 中指向该域名的那条 `<link rel="preconnect">`。不要误删其他资源。

## 6. 修改后怎样重新发布

### 6.1 Cloudflare 已绑定 GitHub

1. 保存修改过的文件，查看 GitHub Desktop 的 `Changes`。
2. 方法 A 应包括模式配置文件，以及确实改过 ID 的 HTML；方法 B 应包括三个 HTML。确认没有密码或密钥。
3. 在 `Summary` 填 `Switch Crisp to native`，点击 `Commit to main`，再点击 `Push origin`。
4. 登录 Cloudflare → `Workers & Pages` → 你的 Pages 项目 → `Deployments`。
5. 等最新提交显示成功，确认部署对应刚才的提交，而不是只看旧的成功记录。
6. 从你实际使用的域名打开网站并按下一节验收。仅保存本地文件，不会自动更新线上。

### 6.2 使用 Release 直接上传包

1. 保存解压目录中的修改，把包含 `index.html`、`assets`、`premium`、`_worker.js` 的发布内容重新打包；ZIP 根目录应直接看到这些文件，不能多套一层项目文件夹。
2. 在原有 Direct Upload Pages 项目中上传新的部署，等待成功。
3. 如果你目前的项目是 GitHub 集成，不要改走直传：继续按上一节推送 GitHub。

旧 Release ZIP 不会跟随 GitHub `main` 自动变化。想分发新版下载包，需要另外生成和发布新 Release；本教程不会自动改旧 ZIP。

## 7. 怎样确认真的切换成功

### 7.1 先用独立诊断页确认原生连接

当前工程另有 `site/crisp-native-diagnostic/index.html`，用于在真实部署域名测试官方原生 `l.js`，不改变三个正式页面的 iframe 模式。部署后访问 `https://你的实际域名/crisp-native-diagnostic/`，点击“打开原生客服诊断窗口”。不要填写原站或别人的域名，也不要发送业务聊天消息。

如果以后换工作区 ID，该诊断页也必须修改：用编辑器打开它，按 `Ctrl+F` 搜索 `window.CRISP_WEBSITE_ID`，只替换英文引号中间的值。填写位置的空白模板是：

```js
window.CRISP_WEBSITE_ID = "";
```

这里填同一个自己的 Website ID，不填邮箱、密码、API Key。该页只含公开标识；`noindex` 是搜索引擎提示，不是访问权限保护。

页面会显示 UTC 加载时间和真实来源，便于向官方提供准确故障时间。若持续转圈，不要先切换正式模式；按 `F12` → `Network` 找到实时 WebSocket 请求，记录真实状态及非敏感响应头。不要发送含 Cookie、Authorization、会话查询参数的完整 HAR 或未脱敏截图。只看到 `l.js` 返回 200、窗口或欢迎语仍不足以证明实时连接成功。

2026-09-14 的 `aprapp-clone.pages.dev` 独立测试仍转圈，当前不能宣称已经修复。官方客服最新解释是共享 `pages.dev` 主机名的平台层限制，建议自有域名；自有域名尚未实际验证。最新真实记录见 [Crisp 诊断报告](REPORTS/CRISP_LOADING_DIAGNOSIS.md)。

### 7.2 正式页面逐项验收

先确认原生窗口能完整打开，再测试功能。测试时不要给原站客服发送消息。

- [ ] 首页、套餐页、统计页都只有一套 Crisp，没有 Tawk 或第二个客服窗口。
- [ ] 首页“咨询详情”、联系区客服按钮都能打开聊天窗口。
- [ ] 套餐页三个 `Buy Now` 和“立刻联系我们”分别测试通过。
- [ ] 统计页“与在线客服聊天！”能打开聊天窗口。
- [ ] 窗口显示完整欢迎信息、输入框，不是只有悬浮按钮或持续转圈。
- [ ] 关闭后重开正常；重新访问另一个页面时，会话按实际浏览器条件正常保持。
- [ ] 电脑和真实手机都测试：键盘弹出、输入、关闭、滚动没有遮挡。
- [ ] 给你自己的工作区发送一条“部署测试”消息，在 Crisp Inbox 确认收到，再由后台回复，确认前台收到回复。
- [ ] 表情、上传文件或语音等你确实需要的功能分别测试；不要把窗口能打开当作全部功能通过。

想核对加载方式：在 Chrome 按 `F12` → `Network`，刷新页面，搜索 `l.js`，应能看到 `https://client.crisp.chat/l.js`。看到脚本不等于实时连接成功，还需要完成上面的收发测试。

也可在开发者工具 `Elements` 中搜索 `aprapp-crisp-frame`：原生方式不应创建这个自定义 iframe 节点。官方 SDK 自己可能使用 iframe 实现部分内部功能，不要以“网页中任何 iframe 都不存在”作为判断标准。

## 8. 如果切换后不能用，怎样恢复

**方法 A 的恢复：** 把 `site/assets/js/crisp-embed.js` 中的 `var integrationMode = "native";` 改回 `var integrationMode = "iframe";`，保存、提交、推送、等 Cloudflare 部署成功。保留原来正确的 Website ID。

**方法 B 的恢复：** 使用第一节备份恢复三个 HTML 中的客服接入部分：删除刚新增的整段原生 `<script>`，恢复 body 开头的 ID 标签及 `crisp-embed.js` 标签。首页/统计页路径用 `assets/js/crisp-embed.js`，套餐页用 `../assets/js/crisp-embed.js`。同时确认接入文件里的模式为 `iframe`。只恢复这次改过的部分，不要覆盖其他新修改。

无论哪种方法，发布后再次测试三个页面。不要同时加载两种方式作为“保险”，也不要在代码里反复刷新客服或重置访客身份。

常见错误检查：ID 是否留空、三个页面是否一致、是否多粘贴了一段脚本、是否只改了本地未发布、是否仍加载旧接入文件、后台是否授权实际域名、浏览器控制台是否有网络/策略错误。若是实时服务端拒绝连接，反复复制同一段代码不能修复。

## 9. 官方参考

安装位置、每页安装一次及消息收发验证参考 [Crisp 官方自定义网站安装指南](https://help.crisp.chat/en/article/how-to-install-crisp-live-chat-software-on-a-custom-website-10wcj3l/)。

本文的代码模板 ID 按要求留空；只有填写自己的真实 ID 并完成部署验收后，才能作为正式配置使用。
