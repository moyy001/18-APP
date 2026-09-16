# Crisp 原生客服部署与故障排查：小白教程

> 当前版本已经接入 Crisp 官方原生 SDK，不再使用自定义 iframe 外壳，也没有 `iframe/native` 模式开关。三个正式页面共用 `site/assets/js/crisp-embed.js` 加载 `https://client.crisp.chat/l.js`。

当前源码使用的 Crisp Website ID：

```text
08441863-8c02-4e0a-8c29-ad0b0dc1e03b
```

## 1. 先理解以前为什么打不开

2026-09-13 的隔离测试中，同一个 Website ID、同一份官方原生 SDK 在本地和原站可以打开，但在 `https://aprapp-clone.pages.dev` 一直转圈。实时连接握手对这个 Origin 返回 HTTP 451；Crisp 官方支持随后说明，共享 `*.pages.dev` 主机名因重复滥用被平台层限制，不能按单个 Website ID 解封。

因此，当时的问题不是 Website ID 填错，也不是原生接入代码失效。更准确地说，是 Cloudflare Pages 默认共享 `pages.dev` 域名所经过的 Crisp/上游实时链路受限；这不代表所有 Cloudflare 服务或所有自定义域名都不能使用 Crisp。清 Cookie、重置会话、关闭 Crisp 安全保护或重复更换 ID 都不能解决这类 HTTP 451。

当前项目仍使用官方原生 SDK。本地验收已经通过；部署到 Cloudflare Pages 时，可以先用 `pages.dev` 检查网页和表单，但 Crisp 的正式验收应在你绑定的自定义域名完成。VPS 部署也应使用自己的 HTTPS 域名验收。

详细历史证据见 [Crisp 加载诊断报告](REPORTS/CRISP_LOADING_DIAGNOSIS.md)，本地原生验收见 [原生客服本地验收](REPORTS/CRISP_NATIVE_LOCAL_2026-09-14.md)。

## 2. 更换成你的 Crisp Website ID

1. 登录 Crisp，选择要接收消息的工作区。
2. 打开 Settings → Website Settings → Setup instructions。
3. 复制 `window.CRISP_WEBSITE_ID` 引号中的 UUID。不要复制引号、邮箱、密码或 API Key。
4. 在项目中全局搜索当前 ID，把以下三个文件中的值全部替换为同一个新 ID：

```text
site/index.html
site/premium/index.html
site/2020-statistics.html
```

三个页面的接入形式应保持为：

```html
<script data-cfasync="false">window.CRISP_WEBSITE_ID = "你的 Website ID";</script>
<script src="assets/js/crisp-embed.js" data-cfasync="false"></script>
```

套餐页位于子目录，第二行路径是 `../assets/js/crisp-embed.js`。不要在 HTML 中再粘贴第二份官方 SDK，也不要重新加入 Tawk.to。

`site/assets/js/crisp-embed.js` 会检查 ID 格式，初始化 `$crisp` 命令队列，并异步加载官方 `l.js`。通常只需要替换三个 HTML 文件中的 ID，不要修改这个加载器。

## 3. Cloudflare Pages 的正确上线顺序

1. 先部署当前项目，用 `pages.dev` 地址检查页面、图片、视频和表单。
2. 在 Cloudflare Pages 项目中打开 Custom domains，绑定你自己的域名并等待状态变为 Active。
3. 确认该域名可以正常使用 HTTPS，浏览器没有证书警告。
4. 在 Crisp → Settings → Workspace Settings → Information 的 `Domain` 填实际访问主机名，不带 `https://`、路径或末尾斜杠。如果启用了域名限制，也要把实际主机名加入允许范围。
5. 用自定义域名打开首页、套餐页和统计页，逐页测试客服。

示例：网站地址为 `https://www.example.com/` 时，Crisp 的 Domain 填：

```text
www.example.com
```

不要把 `aprapp-clone.pages.dev` 当成你的自定义域名。若你继续只使用共享 `pages.dev` 地址，网页本身可以部署，但原生 Crisp 仍可能因为上述平台限制无法完成实时连接。

## 4. VPS 或本地部署

本地开发服务器可以直接测试原生 Crisp；不要双击 HTML 文件测试。VPS 上线时先配置自己的域名和 HTTPS，再把同一主机名填入 Crisp 后台。

本地成功只证明 ID、脚本和按钮链路正常。正式域名仍要单独完成下面的验收，因为浏览器网络、域名限制和第三方实时服务都可能不同。

## 5. 验收清单

- [ ] 首页、套餐页、统计页使用同一个 Website ID。
- [ ] Network 中只加载一次 `https://client.crisp.chat/l.js`。
- [ ] 首页“咨询详情”、套餐页“Buy Now”和统计页“与在线客服聊天！”都能打开官方 Crisp 窗口。
- [ ] 窗口出现欢迎内容和输入框，不是一直显示加载动画。
- [ ] 关闭后可以再次打开，页面没有刷新或跳转。
- [ ] 桌面和手机宽度下，客服入口不遮挡主要按钮。
- [ ] Crisp Inbox 能看到测试访客；需要测试收发时，只向你自己的工作区发送一条注明“部署测试”的消息。
- [ ] 页面没有 `aprapp-crisp-frame` 自定义外壳，也没有 `embed.tawk.to` 或 `Tawk_API` 请求。

官方 SDK 内部可能自己创建 iframe，这是正常实现细节；判断标准是项目没有旧的自定义 iframe 外壳，并且聊天窗口可以正常收发。

## 6. 打不开时按这个顺序检查

1. 确认三个页面的 Website ID 完全一致，格式为 UUID，没有多余空格。
2. 打开 Network，确认 `https://client.crisp.chat/l.js` 已成功加载。
3. 检查 Crisp 后台的 Domain、域名安全限制、页面/国家/语言/IP 限制。
4. 如果地址是 `*.pages.dev`，窗口转圈且实时连接出现 HTTP 451 或 WebSocket 异常，直接改用自定义域名验收；不要反复清 Cookie 或换 ID。
5. 如果自定义域名也失败，用无痕窗口复测，并把实际域名、发生时间、Network 中的状态码发给 Crisp 支持检查。
6. 如果本地和自定义域名都没有加载 `l.js`，检查内容拦截扩展、企业防火墙和 DNS；换一个网络交叉验证。

`l.js` 返回 200 只表示 SDK 下载成功。只有窗口出现输入框并完成你自己的工作区收发测试，才算原生客服验收通过。

## 7. 不使用 Crisp 时

不要只把 Website ID 留空。应同时：

1. 删除三个页面中的 Website ID 和 `crisp-embed.js` 脚本标签。
2. 把所有 `$crisp.push(["do", "chat:open"])` 按钮改成你的其他客服链接或删除。
3. 确认全站不再调用后，再删除 `site/assets/js/crisp-embed.js`。

## 8. 发布提醒

提交 `main` 后，GitHub 绑定的 Cloudflare Pages 会重新部署；旧 Release ZIP 不会自动变化。若你还提供 Release 下载包，应重新运行项目打包脚本、核对文件并发布新版本。

修改同一 Crisp 工作区的名称、头像或欢迎语时，可以继续保留原 Website ID。换成另一个 ID 等同于更换工作区，旧聊天历史不会自动迁移。跨域名、跨设备保持同一实名用户需要登录系统并按 Crisp 的 Identity Verification / Session Continuity 方案接入，纯静态匿名页面无法保证。
