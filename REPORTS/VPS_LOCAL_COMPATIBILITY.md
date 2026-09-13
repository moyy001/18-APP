# VPS 本地兼容性检查记录

检查日期：2026-09-13。网站运行源码基线：`6227d2a`。本次新增测试脚本和文档，不修改网页、客服模式或表单生产代码。

结论：三个静态页面可以通过普通 HTTP 文件服务器访问，但当前版本不能宣称可在普通 VPS 上完整运行且无 bug。发现 5 个 HTML 图片引用缺失；表单还需要 VPS 后端适配。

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
