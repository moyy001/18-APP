# APR App：Cloudflare Pages 详细部署教程

适用仓库：[moyy001/18-APP](https://github.com/moyy001/18-APP)  
适用版本：`v1.0.5` 及保持相同目录结构的后续版本。  
教程更新：2026-11-02。文件位置、表单数量和配置名均按当前项目核对。

**推荐选择 GitHub 自动部署。** 以后将修改推送到 `main`，Cloudflare 即可自动发布。只想先上传一次，也可选择 direct ZIP。两条路线都写在下面，选一条完成即可。

本文不要求重新设计网站，也不需要改现有页面文字、图片或价格。

## 目录

1. [先认识项目和两种部署方式](#before)
2. [准备账号和资料](#prepare)
3. [下载哪个包，解压后应是什么结构](#download)
4. [方法一：GitHub 自动部署，推荐](#git)
5. [方法二：直接上传 ZIP](#upload)
6. [首次部署后先检查网页](#first-check)
7. [创建 Turnstile 验证码](#turnstile)
8. [把 Site Key 填进网页，当前只有两处](#site-key)
9. [添加 Cloudflare 后台密钥](#secrets)
10. [配置 Telegram 留言通知](#telegram)
11. [配置 Resend 邮件通知](#resend)
12. [重新部署并验证留言真正送达](#form-check)
13. [绑定自己的域名和 HTTPS](#domain)
14. [检查 Crisp 在线客服](#crisp)
15. [以后如何更新网站](#update)
16. [更新出问题如何回退](#rollback)
17. [常见问题和排错表](#troubleshoot)
18. [验收清单、可选命令和官方资料](#acceptance)

<a id="before"></a>
## 1. 先认识项目和两种部署方式

### 1.1 你部署的是什么

这是网站前台和留言通知接口。主要入口：

| 地址 | 内容 |
|---|---|
| `/` | 首页 |
| `/premium/` | 套餐和服务详情 |
| `/2020-statistics` | 统计报告 |
| `/api/contact` | 留言接口，只接受 POST |

部署这个仓库不会自动创建 APP 会员后台、支付商户、订单系统或视频存储。展示站和这些业务后台不是一回事。

### 1.2 选 Pages，不要建成空白 Worker

进入 Cloudflare **Workers & Pages** 后，要创建 **Pages 项目**。不要误选空白 Worker，也不要把网页 HTML 粘贴到 Worker 编辑器。

本项目已经提供后台：

- 源码 / Git 部署：`functions/api/contact.js`。
- Release direct 包：根目录的 `_worker.js`。

不用再手写一套接口。

### 1.3 两种方式怎么选

| 对比 | GitHub 自动部署 | direct ZIP 上传 |
|---|---|---|
| 适用情况 | 经常修改、长期维护 | 快速部署固定版本 |
| 部署来源 | 本 GitHub 仓库 | Release 的 direct ZIP |
| 第一次要授权 GitHub | 需要 | 不需要 |
| 发布目录 | `site` | ZIP 根目录 |
| 留言后台 | `functions/api/contact.js` | `_worker.js` |
| 后续更新 | 推送 `main`，等待自动部署 | 手动创建新部署并上传整包 |
| 需要自己买 VPS | 不需要 | 不需要 |

**创建项目前选定方式。** Direct Upload 项目不能原地改成 Git 集成；要自动部署需另建项目。Git 集成项目也不能改用后台拖拽上传入口；有经验的用户可按官方流程用 Wrangler 手工发布。第一次不要混用两条路线。[官方 Git 集成](https://developers.cloudflare.com/pages/get-started/git-integration/)、[直接上传](https://developers.cloudflare.com/pages/get-started/direct-upload/)。

<a id="prepare"></a>
## 2. 准备账号和资料

### 必需

- Cloudflare 账号。
- 有权限访问 `moyy001/18-APP` 的 GitHub 账号。
- 浏览器；需要本机改文件时可使用 VS Code。
- 启用留言时：Turnstile，加 Telegram 或 Resend 至少一种通知渠道。

### 可以稍后准备

- 正式域名：没有也能先用 Cloudflare 分配的 Pages 域名验收。
- Crisp 工作区：需要自己的在线客服时核对。

### 私下记好这些信息

| 信息 | 用途 |
|---|---|
| `HOST_PROJECT` | 你实际创建的 Pages 项目名 |
| `HOST` | Pages 分配的完整主机名，或你的正式域名 |
| Turnstile Site Key | 公开标识，填 HTML |
| Turnstile Secret Key | 后台验证码密钥，只填 Cloudflare |
| Telegram Bot Token、Chat ID | 选择 Telegram 通知时使用 |
| Resend API Key、FROM、TO | 选择邮件通知时使用 |
| Crisp Website ID | 公开客服标识，不是客服账号密码 |

GitHub 密码、Cloudflare API Token、机器人 Token、验证码 Secret 和邮件 API Key，不得写入网页、公开截图或 Release ZIP。

**只看网页可以先不配置留言。要留言真正送达，必须完成第 7–12 节。**

<a id="download"></a>
## 3. 下载哪个包，解压后应是什么结构

### 3.1 下载位置

打开 [v1.0.5 Releases](https://github.com/moyy001/18-APP/releases/tag/v1.0.5)，展开附件区。仓库是私有的，下载时保持有权限的 GitHub 账号登录。

| 文件名 | 用途 |
|---|---|
| `aprapp-cloudflare-direct-v1.0.5.zip` | Cloudflare 后台直接上传 |
| `aprapp-cloudflare-source-v1.0.5.zip` | 完整源码、部署工具和原有文档 |
| `SHA256SUMS.txt` | 校对两个 ZIP 是否下载完整 |

GitHub 自动提供的 “Source code” ZIP/TAR 是仓库快照，**不等于 direct 上传包**。Git 自动部署则可以直接连接仓库，不必先下载 ZIP。

### 3.2 完整源码的结构

```text
18-APP/
├─ site/
│  ├─ index.html
│  ├─ 2020-statistics.html
│  ├─ premium/
│  └─ assets/
├─ functions/
│  └─ api/contact.js
├─ tools/
├─ vps/
├─ package.json
├─ README.md
└─ CLOUDFLARE_DEPLOY_BEGINNER_GUIDE.md
```

网页发布目录是 `site`，但 Git 项目的根目录保持仓库根目录，因为旁边的 `functions` 也需要部署。

### 3.3 direct 包的结构

右键 ZIP，选择“全部解压”，进入解压目录应直接看到：

```text
index.html
2020-statistics.html
_worker.js
assets/
premium/
cdn-cgi/
crisp-native-diagnostic/
部署前必读.txt
```

这里没有外层 `site`。重新压缩时，应选中**目录里的文件和子目录**，不要再套一层文件夹。

编辑时先完整解压，用编辑器保存，然后重新压缩；不要直接在 ZIP 预览窗口中编辑。

<a id="git"></a>
## 4. 方法一：GitHub 自动部署，推荐

### 4.1 创建并授权

1. 登录 [Cloudflare 控制台](https://dash.cloudflare.com/)。
2. 多个账户时，先选你准备部署的账户。
3. 打开 **Workers & Pages**。
4. 创建应用，进入 **Pages**，选择连接 Git 的入口。
5. 选择 GitHub。
6. 跳到 GitHub 后，确认当前账号可以访问本仓库。
7. 安装/授权 Cloudflare Pages 的 GitHub 应用；支持仅授权部分仓库时，勾选 `18-APP`。
8. 回到 Cloudflare，选择 `moyy001/18-APP`，继续设置。

找不到仓库时先检查 GitHub 账号和授权，不要随便选择另一个项目。Cloudflare 支持从有权限的私有仓库部署。[官方操作](https://developers.cloudflare.com/pages/get-started/git-integration/)。

### 4.2 构建设置直接照表填

| 后台字段 | 本项目填写 |
|---|---|
| 项目名 | 自己选择的合法、未占用的小写名称，即 `HOST_PROJECT` |
| 生产分支 | `main` |
| 框架预设 | `None`，不使用框架 |
| 构建命令 | 留空；界面要求必填时用 `exit 0` |
| 构建输出目录 | `site`，全部小写 |
| 根目录 / Root directory | 留空，保持仓库根目录 |

**不要填 `npm start`、`npm run build`、`dist`、`public` 或电脑上的 Windows 路径。**

网页已经是 HTML/CSS/JavaScript，不需要启动 Node 服务生成网页。`npm start` 属于另一套 VPS 运行方式，不是 Pages 的构建命令。[官方构建配置](https://developers.cloudflare.com/pages/configuration/build-configuration/)。

若日志以后提示 Node 版本不兼容，可在构建环境将 `NODE_VERSION` 设为 `22` 或项目要求的兼容版本；它不是留言密钥。不要为排查构建而随意改页面。[官方构建环境](https://developers.cloudflare.com/pages/configuration/build-image/)。

### 4.3 第一次发布

1. 检查分支和目录后，保存并开始部署。
2. 打开构建日志，核对取得的是本仓库 `main`。
3. 等待部署成功，不要把“开始构建”当成完成。
4. 打开控制台给出的 Pages 地址，实际主机名以控制台为准。
5. 按第 6 节检查三个网页。
6. 再继续配置验证码和通知。

没有填写通知密钥时，网页可显示，但留言不能发送。不要因此重新建一个不同类型的项目。

### 4.4 本机修改如何推回仓库

推荐 GitHub Desktop：

1. 克隆 `https://github.com/moyy001/18-APP.git`。
2. 用编辑器打开克隆目录。
3. 只需要改网页时，文件主要在 `site`。
4. 保存后在 GitHub Desktop 查看差异。
5. 写修改说明，提交到 `main`。
6. 点击推送。
7. 返回 Cloudflare，确认出现对应提交的新部署。

仅保存到电脑，不会自动出现在 GitHub；仅提交但未推送，也不会触发远程自动部署。

<a id="upload"></a>
## 5. 方法二：直接上传 ZIP

完成 Git 路线的人不必再做这一节。

### 5.1 上传步骤

1. 下载 `aprapp-cloudflare-direct-v1.0.5.zip`。
2. 需要先改公开配置时，解压、修改、保存，再按第 3 节重新压缩。
3. 登录 Cloudflare，进入 **Workers & Pages**。
4. 创建 **Pages** 项目，选上传预构建资源的入口，不选连接 Git。
5. 填自己的项目名。
6. 拖入 direct ZIP；也可选择解压后的资源目录。
7. 确认没有文件上传失败，再确认部署。
8. 等成功后打开 Pages 地址，执行第 6 节检查。

此路线不需要填框架、构建命令或本机服务地址。

### 5.2 不要漏掉后台

后台拖拽上传不能替你编译源码中的 `functions` 目录，但支持已生成的 `_worker.js`。本项目 direct 包已包含它。

**不要把源码包的 `site` 单独拖上去，然后以为留言后台也会自动跟上。** 要么上传 direct 包，要么用 Git 集成部署完整仓库。

`_worker.js` 会接管请求并转发静态资源，现有实现已经处理好，不需要你再手工重写。[上传与 Functions](https://developers.cloudflare.com/pages/get-started/direct-upload/#functions)、[高级模式](https://developers.cloudflare.com/pages/functions/advanced-mode/)。

### 5.3 上传限制

后台显示红色文件失败标记时不能忽略。官方当前列出的拖拽限制为最多 1,000 个文件、单文件最多 25 MiB；以后以官方现行限制为准。本版 direct 包有 127 个文件。[官方限制](https://developers.cloudflare.com/pages/get-started/direct-upload/#limits)。

<a id="first-check"></a>
## 6. 首次部署后先检查网页

将 `HOST` 换成控制台实际分配的域名，打开：

```text
https://HOST/
https://HOST/premium/
https://HOST/2020-statistics
```

检查：

- 首页不是 404、目录列表或源码文本。
- 套餐页没有错误地变成首页。
- 统计图片、CSS、JS 正常加载。
- 缩小窗口或手机访问时，没有整页横向溢出。
- 导航、折叠内容和咨询入口能操作。
- 浏览器 Network 中没有大量本地资源 404。

再在地址栏打开 `https://HOST/api/contact`。这会发送 GET，正常应返回 **405** 和“仅支持 POST 请求。”，说明接口路由存在；它不是实际发送留言的验收。

若返回 404 或整张 HTML 首页，先检查发布方式和后台文件，不要先乱换 Secret。

<a id="turnstile"></a>
## 7. 创建 Turnstile 验证码

### 7.1 创建控件

1. 在 Cloudflare 找到 **Turnstile**。
2. 新增一个控件，起便于识别的名称。
3. 添加自己网站允许使用的主机名。
4. 模式先选择托管模式，其他配置先用默认值。
5. 创建后分别保存 **Site Key** 和 **Secret Key**。

Site Key 是公开标识；Secret Key 只供后台验证，不能放 HTML。两者填反会失败。[官方创建步骤](https://developers.cloudflare.com/turnstile/get-started/widget-management/dashboard/)。

### 7.2 主机名具体填什么

只填域名，不带协议、端口或路径：

| 使用场景 | 添加的主机名 |
|---|---|
| Pages 生产地址 | 你实际的 `HOST_PROJECT.pages.dev` |
| 正式主域名 | 自己控制的域名，如 `example.com` |
| 只允许特定子域名 | 对应完整子域名，如 `www.example.com` |

`example.com` 只是格式示例，不是让你原样填写。

这里不接受 `https://example.com`、`example.com/path` 或 `*.example.com`。添加主机名会允许该主机名下面的子域名，不能添加自己不控制的公共父域名。[官方主机名规则](https://developers.cloudflare.com/turnstile/additional-configuration/hostname-management/)。

以后换正式域名，需要回到控件设置里更新允许主机名；只改 DNS 不会替你完成这一步。

<a id="site-key"></a>
## 8. 把 Site Key 填进网页，当前只有两处

### 8.1 当前准确位置

当前实际 HTML 中，`YOUR_TURNSTILE_SITE_KEY` **总共 2 处**：

| Git / 源码包 | direct 包 | 数量 |
|---|---|---|
| `site/index.html` | `index.html` | 1 |
| `site/2020-statistics.html` | `2020-statistics.html` | 1 |

当前套餐页没有留言表单，不要在 premium 页面额外新建验证码。

### 8.2 一步步修改

1. 用编辑器打开解压目录，或 Git 克隆目录。
2. 全局搜索 `YOUR_TURNSTILE_SITE_KEY`。
3. 只替换上述两处的属性值为自己的 **Site Key**。
4. 保留原来的引号、标签和其他属性。
5. 保存后再搜一次，当前网页文件内的占位符应为 0。
6. Git 路线提交并推送；direct 路线重新压缩整包上传。

只替换值，格式示意如下；`SITE_KEY` 需改成真实公开 Site Key：

```html
<div class="cf-turnstile" data-sitekey="SITE_KEY"></div>
```

**不要填 Secret Key。**

已有 `assets/js/cloudflare-forms.js` 会按需加载验证脚本并处理表单。不要重复安装验证码脚本，也不要删除后台验证来“绕过测试”。

### 8.3 为什么只加环境变量不行

当前网页是静态 HTML，没有自动替换模板。在 Cloudflare 新增一个 Site Key 环境变量，不会自动改掉 HTML 占位符。公开标识按本节改文件；后台 Secret 按下一节配置。

<a id="secrets"></a>
## 9. 添加 Cloudflare 后台密钥

### 9.1 最小配置

只用 Telegram：

```text
TURNSTILE_SECRET_KEY
TELEGRAM_BOT_TOKEN
TELEGRAM_CHAT_ID
```

只用邮件：

```text
TURNSTILE_SECRET_KEY
RESEND_API_KEY
NOTIFY_EMAIL_FROM
NOTIFY_EMAIL_TO
```

两套也可同时配置。此项目在至少一个已配置通知渠道确认成功后才返回成功；两套都失败则失败。**Crisp 不是这个留言接口的通知渠道。**

### 9.2 后台怎么添加

1. 打开正在部署的 Pages 项目。
2. 进入设置中的 **Variables and Secrets**。
3. 选择生产环境，确认没有填到另一个项目或只填预览环境。
4. 新增一项，名称按表填写，大小写保持一致。
5. 粘贴自己的值，不额外加引号，不带前后空格。
6. 密钥使用 Secret / 加密类型；若界面显示 Encrypt，启用它。
7. 保存，然后依次添加其他项。
8. 全部保存后，创建一次新部署。

| 名称 | 具体填什么 | 建议类型 |
|---|---|---|
| `TURNSTILE_SECRET_KEY` | 同一个 Turnstile 控件的 Secret Key | Secret |
| `TELEGRAM_BOT_TOKEN` | BotFather 提供的机器人 Token | Secret |
| `TELEGRAM_CHAT_ID` | 数字聊天 ID，群组可能带负号 | 可作为 Secret |
| `RESEND_API_KEY` | Resend 发信密钥 | Secret |
| `NOTIFY_EMAIL_FROM` | 已验证域名下的发信地址 | 可作为 Secret |
| `NOTIFY_EMAIL_TO` | 一个能收到信的完整邮箱地址 | 可作为 Secret |

生产与预览配置分开；密钥不会随 GitHub 或 ZIP 自动同步。保存后要让新部署使用它们。[官方变量与密钥](https://developers.cloudflare.com/pages/functions/bindings/#secrets)。

<a id="telegram"></a>
## 10. 配置 Telegram 留言通知

只想用邮件可跳过。

### 10.1 创建专用机器人

1. 在 Telegram 打开官方 `@BotFather`。
2. 发送 `/newbot`，按提示设置名称和用户名。
3. 私下保存 Bot Token。
4. 打开自己的新机器人，点击 Start，或发送 `/start`。
5. 再发一句可辨识的文字。
6. 新建专用机器人比复用已被其他平台接管的机器人更容易排错。

[Telegram 官方教程](https://core.telegram.org/bots/tutorial)。

### 10.2 查询 Chat ID

Chat ID 是数字，不是机器人用户名，也不是自己的 @用户名。

Windows 打开 PowerShell，粘贴以下完整代码。先给自己的机器人发送消息，再查询：

```powershell
$secureToken = Read-Host '输入自己的 Bot Token（不会回显）' -AsSecureString
$botToken = [Net.NetworkCredential]::new('', $secureToken).Password
try {
    $updates = Invoke-RestMethod -Method Get -Uri ('https://api.telegram.org/bot{0}/getUpdates' -f $botToken)
    $updates.result | ForEach-Object {
        if ($_.message.chat) {
            [pscustomobject]@{
                ChatId = $_.message.chat.id
                Type = $_.message.chat.type
                Name = $_.message.chat.first_name
            }
        }
    } | Sort-Object ChatId -Unique | Format-Table
} catch {
    Write-Host '读取失败：请检查网络、Token，或确认机器人未绑定其他服务。'
} finally {
    $botToken = $null
    $secureToken = $null
}
```

不要把 Token 写成明文命令再公开截图。以上用输入框接收，不将 Token 本身写进命令历史。

没有记录时：

- 确认消息发给了正确机器人，再发一句后重新查询。
- 已被其他平台设置 Webhook 的机器人可能无法使用 getUpdates。
- 不要直接删除其他服务的 Webhook；改用专用新机器人更稳妥。
- 本机网络不通，不等于 Cloudflare 的发送链路必然不通。

[官方 getUpdates 说明](https://core.telegram.org/bots/api#getupdates)。

### 10.3 保存并测试

- `TELEGRAM_BOT_TOKEN` 填机器人 Token。
- `TELEGRAM_CHAT_ID` 填刚取得的数字，负号不能删。
- 确认已保存 `TURNSTILE_SECRET_KEY`。
- 重新部署，按第 12 节提交真实测试留言。

<a id="resend"></a>
## 11. 配置 Resend 邮件通知

已成功使用 Telegram、暂时不需要邮件可跳过。

### 11.1 验证发信域名

1. 登录自己的 Resend 账号。
2. 添加自己控制的发信域名或子域名。
3. 按 Resend 给出的记录，在域名 DNS 增加对应验证记录。
4. 类型、主机名、内容都照当场显示填写，不能抄别人的 DKIM 值。
5. 等验证通过后，创建有发信权限的 API Key。

不能把 Gmail 地址直接当成自己已验证的 Resend 域名。Resend 的发信域名验证与 Pages 域名绑定是两个独立配置。[官方域名说明](https://resend.com/docs/dashboard/domains/introduction)。

### 11.2 三个值怎么填

| 名称 | 填写要求 |
|---|---|
| `RESEND_API_KEY` | 刚创建的发信 Key，只保存在 Cloudflare |
| `NOTIFY_EMAIL_FROM` | 已验证域名下的发信地址；可带 `APRIL <notice@你的域名>` 形式的显示名 |
| `NOTIFY_EMAIL_TO` | 一个真实收件邮箱；不要直接填逗号分隔的多个地址 |

保存后重新部署。测试时同时查看收件箱、垃圾邮件箱和 Resend 投递记录。接口接受发送不代表一定进入主收件箱，投递情况还需核对。

<a id="form-check"></a>
## 12. 重新部署并验证留言真正送达

### 12.1 先重部署

- Git：HTML 修改后提交并推送；仅改 Secret 时，在部署列表重新部署对应生产版本。
- direct：用填好 Site Key 的完整 direct 包创建新部署，保留 `_worker.js`。

等新部署成功，再打开生产域名，不要一直停留在旧预览地址。

### 12.2 真正的验收

1. 打开主页联系区。
2. 填自己的姓名、可用邮箱和可辨认的测试内容。
3. 等待验证码通过，提交一次。
4. 等待最终结果，不把“正在安全提交”当成成功。
5. 在 Telegram 或邮箱确认收到对应内容。
6. 再到统计页联系区重复一次，核对第二处配置。
7. 手机打开正式域名，再测一次。

项目失败时保留输入，后台确认成功后才清空。浏览器超时不表示一定没送达，先查通知记录再重发，避免重复。

### 12.3 返回内容怎么理解

| 结果 | 意思 | 先检查 |
|---|---|---|
| 留言暂未开放 | 网页仍用占位 Site Key | 第 8 节两处 HTML |
| 400，验证码未通过 | 验证配对、主机名、Token 有效期等问题 | 第 7–9 节 |
| GET 返回 405 | 接口存在，但不接受 GET | 不用因此更换密钥 |
| 503，未配验证码密钥 | 当前部署读不到 Secret | 生产环境和重部署 |
| 503，未配通知渠道 | Telegram / Resend 配置不完整 | 第 9 节配置表 |
| 502，通知发送失败 | 已配置渠道未确认成功 | Token、Chat ID、发信域名和服务记录 |
| 413 | 请求体过大 | 缩短留言 |
| 返回 HTML | 错误路由到了网页 | 后台文件和重写规则 |

Turnstile Token 有效期 5 分钟且只能用一次，过期或重复请求需要新验证，不能重放旧 Token。[官方服务端验证](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)。

<a id="domain"></a>
## 13. 绑定自己的域名和 HTTPS

先让 Pages 地址正常，再绑定域名，方便定位问题。

### 13.1 先在 Pages 添加域名

1. 打开本 Pages 项目的 **Custom domains**。
2. 添加自己有权管理的完整域名。
3. 按后台提示处理 DNS。
4. 等域名和 HTTPS 状态都正常。
5. 用正式域名再测试三个网页和留言。

**不能只加 DNS CNAME、不在 Pages 关联域名。** 这可能导致 522。[官方自定义域名说明](https://developers.cloudflare.com/pages/configuration/custom-domains/)。

### 13.2 主域名和子域名

- 主域名，如自己持有的 `example.com`：需将域名作为同一 Cloudflare 账户下的 Zone 接入，并在注册商按 Cloudflare 提供的值修改 Nameserver。先备份旧 DNS，特别是邮箱 MX/TXT。
- 子域名，如 `www.example.com`：按 Pages 提示创建 CNAME，目标是本项目的 Pages 主机名；DNS 不一定必须迁到 Cloudflare，但必须先完成 Pages 域名关联。

CNAME 目标不带 `https://` 或路径，不使用临时预览地址。

### 13.3 绑定后别漏三项

1. 将正式主机名加入 Turnstile 允许列表。
2. 核对 Crisp 的网站域名设置。
3. 在正式域名验收网页、留言和客服。

同时用主域名和 www 时，按自己的需要选择主要入口及重定向。证书未就绪时先查后台，不要随意把 SSL 改成 Flexible。

GitHub 仓库私有，不代表 Pages 网站自动私有；需要登录访问控制，应另配 Cloudflare Access。

<a id="crisp"></a>
## 14. 检查 Crisp 在线客服

Crisp 客服和留言接口是两条链路，必须分别验收。

### 14.1 代码位置

- `site/assets/js/crisp-embed.js`：共享加载文件。
- 三个 HTML：设置 `window.CRISP_WEBSITE_ID`。
- 页面咨询按钮：调用原生 Crisp 命令。

现有 ID 是否属于自己的工作区，要登录 Crisp 核对；不要仅凭网页里有 ID 就认定归属。更换工作区时只替换三个 HTML 的公开 Website ID，不额外安装第二套客服。Website ID 可公开，登录密码和 API 密钥不可公开。

### 14.2 实际验收

1. 在自己的工作区核对网站域名。
2. 正式域名打开网站，点击悬浮客服。
3. 确认能出现对话窗口，关闭后能再打开。
4. 页面咨询按钮应打开同一客服。
5. 手机检查按钮没有遮挡其他操作。

不出现时依次检查扩展拦截、网络、域名设置、工作区限制和 `client.crisp.chat` 请求。不要把所有 `pages.dev` 一概说成不能用，应以当前工作区和实际域名测试为准。

<a id="update"></a>
## 15. 以后如何更新网站

### Git 路线

```text
修改并保存 → 查看差异 → 提交 main → 推送 GitHub
→ 等新部署成功 → 核对提交 → 验收生产域名
```

只改教程可能也触发构建，但不等于网页内容发生变化。

### direct 路线

1. 保留当前可用 ZIP 和必要的私密配置记录。
2. 下载新版 direct 包，或在自己的解压目录修改。
3. 核对 Site Key 等公开配置没有退回占位符。
4. 保持根目录结构，重新压缩。
5. 在原项目创建新部署，上传整包。
6. 验收后再把它当成新的可用版本。

不要将源码 ZIP 与 direct ZIP 的目录互相覆盖。

### GitHub 更新了，网页没变时

按顺序查：是否推送成功 → 仓库与分支是否正确 → 构建是否成功 → 打开的是生产地址还是旧预览 → 浏览器缓存。

可用 `Ctrl + F5` 或无痕窗口对照。自行配置过 HTML 缓存规则时，也要检查规则，不要先重写页面。

<a id="rollback"></a>
## 16. 更新出问题如何回退

### 16.1 先恢复网站

1. Pages 打开部署列表。
2. 找到以前验收正常的**生产部署**。
3. 打开它的操作菜单，选择回退到该部署。
4. 核对目标并确认。
5. 重新检查三个网页和留言。

官方允许使用成功构建的生产部署回退，预览部署不能作为生产回退目标。[官方回退说明](https://developers.cloudflare.com/pages/configuration/rollbacks/)。

### 16.2 再修源头

Cloudflare 回退不会自动撤销 GitHub 代码。Git 项目应撤销/修复错误提交后正常推送，不要强制覆盖历史。

direct 项目保留此前可用 ZIP，必要时重新上传旧包。

代码回退不表示 DNS、Turnstile 主机名和 Secret 自动恢复。修改这些值前应私下记录；泄露过的密钥要在服务提供方撤销并重新配置。

<a id="troubleshoot"></a>
## 17. 常见问题和排错表

| 问题 | 常见原因 | 处理 |
|---|---|---|
| 找不到仓库 | 账号或 GitHub 应用权限不对 | 确认本仓库和授权，不选其他项目 |
| 进入 Worker 编辑器 | 创建错产品 | 返回创建 Pages |
| 首页 404 | 输出目录错或 ZIP 套了外层 | Git 用 `site`，direct 根目录有首页 |
| 样式图片 404 | 漏文件、目录或大小写变了 | 保持结构、整包部署 |
| 子页面变首页 | 错加 SPA 全路径重写 | 本项目多页面，不随意加 `/* /index.html 200` |
| 构建一直不结束 | 用了 `npm start` | 改为无框架配置 |
| 留言接口 404 | direct 没有 Worker | 用正确 direct 包，或 Git 部署完整仓库 |
| 验证码不显示 | 占位符没改、请求被阻止 | 检查两处 HTML 与浏览器网络 |
| 只有某域名验证失败 | 未加入允许列表 | 填正确主机名，不带协议和路径 |
| 加 Secret 还说没配置 | 项目/环境错、没重部署 | 核对生产环境并重部署 |
| Telegram 收不到 | 没 Start、Chat ID 或 Token 错 | 第 10 节逐项检查 |
| 邮件收不到 | 发信域名、FROM、TO 或垃圾箱 | 查看 Resend 投递记录 |
| 域名 522 | 只加 DNS，没关联 Pages | 先 Custom domains 再查 CNAME |
| HTTPS 未就绪 | DNS/证书尚未完成 | 查看后台状态，不乱改 SSL |
| 仍显示旧版本 | 部署失败、旧预览或缓存 | 核对提交、生产地址后刷新 |
| 客服和留言只有一项可用 | 两套独立配置 | 分别验收，不用一套结果代替另一套 |

求助时记录：地址、时间、部署 ID/提交、HTTP 状态和不含密钥的提示。不要公开完整环境变量、Token、私人邮箱消息或含凭据的网络截图。

<a id="acceptance"></a>
## 18. 验收清单、可选命令和官方资料

### 18.1 上线检查清单

- [ ] 选择了正确仓库与 Pages 项目。
- [ ] 三个页面能打开，图片、CSS 和 JS 无明显加载失败。
- [ ] 电脑、手机均检查布局和操作。
- [ ] 两处 Site Key 均填写，网页没有遗留占位。
- [ ] Turnstile 允许实际访问主机名。
- [ ] 生产 Secret 保存后已创建新部署。
- [ ] 至少一个通知渠道真实收到测试留言。
- [ ] 首页和统计页两处表单均测过。
- [ ] Crisp 连接自己确认的工作区。
- [ ] 正式域名和 HTTPS 正常，换域名后已重测。
- [ ] 密钥未进入 GitHub、ZIP 或公开截图。
- [ ] 保留可用版本和明确回退路径。

### 18.2 可选：核对下载包

在 ZIP 和校验文件目录打开 PowerShell：

```powershell
Get-FileHash -Algorithm SHA256 .\aprapp-cloudflare-direct-v1.0.5.zip
Get-FileHash -Algorithm SHA256 .\aprapp-cloudflare-source-v1.0.5.zip
Get-Content .\SHA256SUMS.txt
```

核对完整校验串，不只看文件名。不同版本校验值不同。

### 18.3 可选：只查线上路由，不发送留言

```powershell
$base = (Read-Host '输入网站完整 HTTPS 地址').TrimEnd('/')
curl.exe -I "$base/"
curl.exe -I "$base/premium/"
curl.exe -I "$base/2020-statistics"
curl.exe -i "$base/api/contact"
```

前三项应返回网页或正常跳转；最后 GET 预期 405。此检查不会主动发 Telegram/邮件，也不能代替真实送达验收。

### 18.4 可选：Wrangler 上传

不会命令行的人可跳过。安装本项目要求的 Node.js 后，在**完整源码根目录**运行：

```powershell
npx wrangler login
npx wrangler pages deploy site --project-name=HOST_PROJECT --branch=main
```

把 `HOST_PROJECT` 改成自己的实际项目名。此目录旁有 `functions`，Wrangler 可按官方流程处理。

若在 direct 解压目录上传，输出目录用当前目录 `.`，保留 `_worker.js`。Wrangler 接受文件夹，不接受 ZIP 作为输出目录。[官方命令](https://developers.cloudflare.com/pages/get-started/direct-upload/)。

### 18.5 官方资料

- [Git 集成](https://developers.cloudflare.com/pages/get-started/git-integration/)
- [构建配置](https://developers.cloudflare.com/pages/configuration/build-configuration/)
- [直接上传与 Functions](https://developers.cloudflare.com/pages/get-started/direct-upload/)
- [高级模式](https://developers.cloudflare.com/pages/functions/advanced-mode/)
- [变量与 Secret](https://developers.cloudflare.com/pages/functions/bindings/#secrets)
- [Turnstile 创建](https://developers.cloudflare.com/turnstile/get-started/widget-management/dashboard/)
- [Turnstile 主机名](https://developers.cloudflare.com/turnstile/additional-configuration/hostname-management/)
- [Turnstile 后台验证](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)
- [自定义域名](https://developers.cloudflare.com/pages/configuration/custom-domains/)
- [回退](https://developers.cloudflare.com/pages/configuration/rollbacks/)
- [Telegram 教程](https://core.telegram.org/bots/tutorial)
- [Telegram getUpdates](https://core.telegram.org/bots/api#getupdates)
- [Resend 发信域名](https://resend.com/docs/dashboard/domains/introduction)

**真正完成：三个网页正常、两处留言真实送达、客服与正式域名通过自己的验收，并能找到可用的回退版本。看到“部署成功”图标只是其中一步。**

