# VPS 本地兼容性检查记录

检查日期：2026-09-13。首次检查网站源码基线：`6227d2a`；第 1–5 节保留首次只读检查的历史记录。用户随后批准修复，第 6 节记录新结果。

最新结论：5 个 HTML 图片引用缺失已补齐；新增 Node VPS 后端适配和小白部署教程。本地后端/资源检查通过，但没有部署真实 VPS，不能宣称 Linux/Nginx、真实通知账号和全部手机交互已验收或无 bug。

## 1. 实际测试环境与复测命令

本机 Windows，Node.js `v24.19.0`，Python `3.13.15`，仅监听回环地址 `127.0.0.1:8125`。未登录或部署任何 VPS。

在工程根目录开启本地文件服务器：

```powershell
py -m http.server 8125 --bind 127.0.0.1 --directory site
```

另开一个终端，在同一项目目录运行：

```powershell
node tools/test-vps-compatibility.mjs
```

完成后在服务器终端按 `Ctrl+C` 停止。此文件服务器仅用于本地检查，不是生产部署方案。测试脚本只接受本地地址，不会向 Telegram、Resend 或 Turnstile 发送真实请求。

## 2. 检查结果

| 项目 | 本次结果 | 含义 |
|---|---|---|
| `/`、`/premium/`、`/2020-statistics.html` | 通过 | 三个页面均返回 HTML |
| HTML 引用、CSS URL、本地文件名精确匹配及 HTTP 获取 | 165 个去重路径；总计 254 项通过、5 项失败、56 项警告 | 检测实际文件名，避免 Windows 大小写宽松掩盖 Linux 风险；不等于全浏览器验收 |
| HTML 直接引用的图片 | 5 个路径缺失 | 需要修复或补齐真实授权资源后回归 |
| CSS 引用的资源 | 56 项警告 | 包括旧字体格式和模板图片；是否实际触发需要浏览器样式/交互检查，不能一概认定都是可见 bug，也不能一概忽略 |
| 普通静态服务器的 `POST /api/contact` | 返回 501，不执行后台 | 符合纯文件服务器限制；不是表单上线通过 |
| 真实 Pages 表单处理函数，第三方服务模拟 | 通过 | 缺密钥、邮箱错误、缺字段、验证码失败、蜜罐、缺通知渠道、通知失败、留言/订阅成功、GET 拒绝分支均检查 |
| 真实消息通知与验证码 | 未测试 | 没有使用真实密钥，模拟成功不代表真实账号配置正确 |
| 真实 Linux/Nginx、HTTPS、视频 Range、所有浏览器交互 | 未测试 | 必须在目标 VPS 上另做部署验收 |

## 3. 已确认的 5 个图片路径问题

都来自 `site/index.html`，不是 VPS 专属故障，也不是大小写差异：

| 当前 HTML 引用 | 磁盘情况 |
|---|---|
| `assets/images/appscreen-7.webp` | 不存在；有另一个文件 `appscreen7.webp`，尚未确认它是否就是目标图 |
| `assets/images/appscreen-8.webp` | 不存在；有另一个文件 `appscreen8.webp`，尚未确认它是否就是目标图 |
| `assets/images/MarketAnalysis-3.webp` | 不存在 |
| `assets/images/MarketAnalysis-4.webp` | 不存在 |
| `assets/images/MarketAnalysis-5.webp` | 不存在 |

本次是检查，不擅自删除轮播内容、替换图片或用占位图填补。修复需要确认对应原资源/授权资源后再实施。

## 4. VPS 迁移前必须解决的依赖

网站 HTML/CSS/JS 可以由 Nginx 托管，Web root 指向发布后的 `site` 内容。不要把仓库根目录作为公网目录，否则可能暴露教程、工具或不应发布的文件。

但 `functions/api/contact.js` 是 Cloudflare Pages Functions 入口，导出的 `onRequestPost({ request, env })` 不会被 Nginx 自动执行。`_worker.js` 也是 Cloudflare 运行格式，不能当成普通 Node 服务直接运行。安装 PHP 也不会自动解决：前端 `cloudflare-forms.js` 实际请求的是 `/api/contact`，不是 HTML 中遗留的 PHP action。

迁移表单需要独立后端/运行时适配，让同域名的 `POST /api/contact` 真正执行验证和通知，并返回约定的 JSON。不要将任意 API 路径回退成首页 HTML 或返回假成功。

VPS 后端需要重新配置环境密钥（不会自动继承 Cloudflare Secrets）；Turnstile 也要授权实际域名。现有 `CF-Connecting-IP` 只有在请求确实来自受信任的 Cloudflare 代理时才可信，直连 VPS 不能信任用户自行提交的同名头。应根据最终反向代理拓扑处理来源与 IP，不应为了迁移关闭验证码或安全保护。

客服、Telegram、LINE、WhatsApp 和下载入口还受真实域名、访客网络、浏览器和第三方服务影响，本地能打开不能保证换域名后完全相同。当前客服模式继续保持 iframe；本次未重新调查原生客服问题。

## 5. 下一轮迁移验收范围

先确认 VPS 系统、域名、是否仍通过 Cloudflare 代理，以及表单是否需要真实收件，再确定后端适配方案。完成必要修复后应在目标环境逐项验证：

- 三个页面、全部轮播资源和字体不存在实际触发的 404。
- Linux 文件名精确一致，HTTPS 和静态 MIME 正确，视频请求支持需要的 Range 行为。
- 菜单、FAQ、视频弹窗、客服开关和真实手机键盘/滚动正常。
- `/api/contact` 的成功、错误、验证码失败、通知失败、超时和防垃圾处理符合实际部署。
- 自己的通知账号真实收到消息，访客没有收到假成功提示。
- 源码、服务器目录和环境变量不暴露密钥。

正式发布仍须替换原站品牌、追踪配置、联系方式、应用入口和下载地址，并确认资源使用授权。

## 6. 批准修复后的本地回归

新增 [VPS 小白部署教程](../VPS_DEPLOY_BEGINNER_GUIDE.md)，从 GitHub main 下载源码开始，覆盖 Windows 本地启动、Ubuntu 24.04、Node/Nginx/systemd、HTTPS、全部 env 字段、公开 Site Key、更新方式和排错。真实 Secret 样例全部为空；不发布到网页目录。

### 6.1 图片补齐证据

从原站当前 HTML 再次确认原路径，再请求 `https://www.aprapp.org/assets/images/文件名`：5 个资源均返回 HTTP 200、`image/webp`，下载到相同本地路径；没有用另一套 appscreen7/8 图混代，没有删轮播项。下载后 SHA-256：

| 文件 | 字节数 | SHA-256 |
|---|---:|---|
| `appscreen-7.webp` | 35552 | `8684efb88b956c5f9750c3234261d8ed55b8b6d15854a53413ee84a53a9437e3` |
| `appscreen-8.webp` | 46852 | `68ec5af8a289be9c371c40048677c58777c144309019a8a3d2f2d22ac99e7fa3` |
| `MarketAnalysis-3.webp` | 24148 | `54c3152c30709afd36df932b834966ed90d0aadfb46f94e2c321d3cb11ea81d8` |
| `MarketAnalysis-4.webp` | 27908 | `00ce13b5563a8d3bcbb7691c0d315c0055069068ef789d1aa57b2d50487b901f` |
| `MarketAnalysis-5.webp` | 34524 | `1e7ac50ba76bacf048c2ffd746dec13bb18d8137b202cdeec98a676e6c826c78` |

本地 HTTP 测试确认五图返回 WebP、RIFF/WEBP 文件头正确。Chrome 已实际点击截图轮播末组，`appscreen-7/8` 均解码为 600×1289 并展示。原有懒加载使未切换到的横向轮播图片暂时 `complete=false`，不能据此判定再次丢图。

### 6.2 适配器与安全边界

`vps/server.mjs` 使用 Node 内置 HTTP/Fetch API，复用真实 `functions/api/contact.js`，不引入 npm 第三方运行依赖。只公开 `site/`；检查路径和最终 realpath，拒绝点路径/目录外软链接，未知 API 不回退首页。静态支持 HEAD、MIME、单段 Range、If-Range 不匹配时全量返回。

| 外部输入 | 流向 | 风险与本地验证 |
|---|---|---|
| URL 路径 | stat/realpath → 文件读取 | 路径穿越/目录外软链接暴露文件；编码路径与临时目录外软链接回归均拒绝 |
| POST 字段与数据流 | 体积检查 → formData → 验证/通知 | 大请求、跨站提交或垃圾信息；测试实际 chunked 上限、同来源、字段检查、蜜罐和模拟验证码失败 |
| 客户端 IP 头 | 共享验证码请求 | 伪造来源；适配器不转发两种代理头，验证请求不存在 remoteip 的测试通过 |
| 私密 env | 通知认证/服务器进程 | 密钥公开或日志泄漏；公开文件入口拒绝、样例留空、打包目录检查、错误日志不打印异常详情；未使用真实凭据 |

POST 仅接受同来源表单；实际数据体上限 20000 字节，包括无 Content-Length 的 chunked 请求。默认 Node 只监听回环，Nginx 提供域名入口和限流。VPS 不信任客户端 CF-Connecting-IP/X-Forwarded-For，也不把这两个头交给验证码；remoteip 是官方可选字段，Secret/token 验证保留。

共享 Pages 函数和以后直传打包用的 worker 模板增加单请求 10 秒超时、错误日志不输出凭据/正文、无效 form_type/格式拒绝、通知通道独立失败处理。一条通知超时但另一条成功不再被 Promise.all 一并判成失败；所有通知失败仍返回 502，不假成功。

### 6.3 已运行与尚未运行

- Windows Node `v24.19.0`：`node --test tools/test-vps-server.mjs`，39 个计数测试通过、0 失败（38 个子测试和 1 个父测试），第三方模拟，不发送真实消息。包含三页、五图、私密目录/穿越/软链接、同源、体积、错误和成功、模拟超时、通道部分失败、IP 头、Range 等。
- 安装便携 Node `v24.21.0` 后同一测试复测 39/39；随后增加直传 worker 模板回归，最终 44 个计数测试通过、0 失败（两套父测试包含在内）。VPS、Pages 共享处理器和 worker 通知超时/部分通道成功行为均在模拟环境检查。
- 启动 `node vps/server.mjs` 后运行资源检查：165 个去重路径，264 项通过、0 失败、56 项 CSS 引用警告。警告仍需目标浏览器/旧字体回退或模板状态验收，不删 CSS 以掩盖。
- Chrome 本地已操作菜单锚点和截图轮播末组；本轮不是全部浏览器交互/响应式验收。当前 iframe 客服模式与 ID 未改。
- 未部署真实 Ubuntu/Nginx/systemd/HTTPS；未用真实 Turnstile/Telegram/Resend 密钥验收；模拟抛出 TimeoutError 检查的是失败处理，不是实际等待 10 秒网络超时。
- 未重新调查原生 Crisp 限制；旧 Release ZIP 不自动更新，本次尚未发布新 Release。新的源码打包脚本纳入 VPS 运行文件，并防止覆盖旧 ZIP、限定临时目录清理。
- 新安装 Wrangler `4.131.1`，本地 `pages dev site --ip 127.0.0.1 --port 8126 --compatibility-date 2026-09-13` 编译成功：三页均 200，真实本地 Pages 路由 GET `/api/contact` 返回 405，缺 Secret 的 POST 返回 503。没有账号登录、远程部署或真实通知；这验证了本地 Workers 运行时，不是 Linux/Nginx。
- Node VPS 的真实演示视频 Range 请求返回 `206 video/mp4`、`bytes 0-1023/6974637`、1024 字节；仍不等于全设备播放/拖动验收。
- 本地生成直传/源码检查 ZIP（未发布到 GitHub Release）：直传包含 `_worker.js`、不含 VPS 工具；源码包含 VPS 配置/服务/入口、共享 Functions 和测试。两包未发现 `.env`、`.git`、node_modules 或 .wrangler 目录。真实样例密钥仍为空，教程独立放在仓库。
- Wrangler 日志进一步确认统计页 `.html` 返回 308 到 `/2020-statistics`，客户端跟随后为 200；VPS 已补齐对应无扩展名路由、首页/套餐页规范地址和查询参数保留，避免迁移后书签 404。新增规范地址测试后最终本地测试计数为 45 项通过、0 失败；前述 39/44 是此前增量记录。

后续真实 VPS 部署前需要实际系统、域名、SSH 接入方式以及你自己的通知/验证码配置。原 Cloudflare Pages 构建仍使用 `site`；VPS 文件不要求改成运行 `npm start`，二者可以独立维护。
