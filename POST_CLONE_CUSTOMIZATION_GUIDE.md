# APR App 复刻后重点修改教程

> **固定提醒：复刻验收完成后，不要直接发布。先执行本教程，将原站品牌、账号、追踪、联系方式、表单和下载链接全部替换为你的配置。**

## 1. 为什么先保留原版

复刻阶段的目标是建立可测量基线。如果一边复刻一边换品牌、追踪、客服和数据，就无法判断截图、DOM、交互和网络差异来自复刻错误还是主动改造。

因此分两个阶段：

1. **Baseline 阶段**：原版结构、资源、行为和账号字符串保留，只做复刻和验收。
2. **Customization 阶段**：基线通过后，按本教程集中替换，然后再做回归验收。

## 2. 开始修改前需要的信息

```text
新品牌名：
新部署域名：
Logo / favicon 文件：

Cloudflare Zone：
Cloudflare Web Analytics Token：

客服方案：Crisp（Tawk.to 原站遗留代码已删除）
Crisp Website ID：

客服邮箱：
Telegram 链接：
LINE 链接：
WhatsApp 链接：

APP Web 入口：
Google Play 链接：
App Store 链接：
APK 下载链接：

表单模式：仅前端校验 / 自有 API / 第三方表单
表单 API URL：
请求方法：
字段映射：
成功/失败响应结构：
```

只需提供前端公开标识，不要把密码、Cloudflare Global API Key、客服平台私钥或服务端密钥写进 HTML/JS。私密值应放在部署平台的 secret/环境变量中。

## 3. 替换顺序（按此顺序执行）

### 3.1 先换品牌与域名

- Logo、favicon、页面 title、meta description、Open Graph/Twitter 元数据。
- `APRIL`、`April App`、`AprApp`、`APR-Team`、`aprapp.org` 等文字残留。
- 页脚版权和年份。
- 页面内部的绝对 URL、canonical URL 和社交分享 URL。

### 3.2 换追踪服务

- Cloudflare Web Analytics/Browser Insights 绑定到你的 Zone。
- 替换客户端公开 Token，不复用原站 `data-cf-beacon` 值。
- 确认本地环境不发送生产分析数据；只在生产域名启用。
- 在隐私声明中说明采集范围，必要时增加 consent 流程。

### 3.3 换客服账号

- 想从当前 iframe 换成原生，按 [原生客服详细替换教程](CRISP_NATIVE_REPLACEMENT_GUIDE.md) 操作。原生代码模板的 ID 留空；逐页填写自己的 ID，模式切换与直接粘贴只能二选一。
- 首页和统计页的 `CRISP_WEBSITE_ID`。
- 套餐页的 Crisp 配置；Tawk.to 已删除，不需要填写。
- `site/assets/js/crisp-embed.js` 是全站统一客服入口，默认官方 iFrame；通常只替换三个 HTML 文件中的 Website ID。要恢复原生 SDK，先验证自有域名能连接 Crisp，再把此文件中 `var integrationMode = "iframe";` 的 `iframe` 改为 `native`。当前 Pages 域名的实时连接返回 HTTP 451，清 Cookie 不是修复；详见 `REPORTS/CRISP_LOADING_DIAGNOSIS.md`。
- 保留按钮、移动布局和开启行为，只替换 Crisp Website ID。
- 验证 Hero“咨询详情”、套餐“Buy Now”、联系区“在线客服”和表单成功提示中的客服入口。

### 3.4 换联系方式

- `mailto:AprAppRoot@gmail.com`
- `https://t.me/aprapproot`
- `https://line.me/ti/p/v_NxA7Vzrf`
- `https://wa.me/14422184631`
- 页面中可见的账号文字，不只是 `href`。

### 3.5 换业务和下载链接

- `https://app.aprapp.org/`
- Google Play / App Store 按钮。
- APK 下载、视频和其他演示资源。
- 套餐详情、价格、服务期、支付方式和 CTA。

### 3.6 换表单数据流

原站当前在 `main.js` 中对表单 `preventDefault()`，只做前端校验。如果要真实提交：

1. 保留现有空值和邮箱格式错误状态。
2. 增加 loading，提交期间禁用按钮。
3. 接入你的 API，设置合理超时。
4. 处理成功、验证错误、限流、网络错误和服务器错误。
5. 不在前端保存私密凭据。
6. 对线上提交增加 CSRF/来源校验、反垃圾和隐私告知。

### 3.7 换内容与素材

- 标题、正文、FAQ、价格、统计数字、功能更新。
- Hero、APP 截图、团队头像、市场分析图、统计报告、演示视频。
- 保持原尺寸、宽高比和轮播节点数，避免替换素材后布局和交互失真。

## 4. 重点搜索清单

每次改完都在 `site/` 中搜索：

```text
APRIL
April App
AprApp
APR-Team
aprapp.org
AprAppRoot@gmail.com
aprapproot
124d1889-7744-4366-a7e7-ae1eaf961a5a
client.crisp.chat
cloudflareinsights
data-cf-beacon
googletagmanager
gtag(
```

搜索结果必须分为：

- 应当替换的生产配置。
- 可以保留的归档/致谢文档。
- 必须从发布包排除的 `RECON/` 证据。

## 5. 修改后回归验收

- [ ] 3 个 HTML 页面和 1 个 MP4 路由仍可访问。
- [ ] 1440/768/390 三档截图无破版。
- [ ] 导航、锚点、吸顶、回顶和移动菜单正常。
- [ ] 所有轮播、FAQ、视频弹窗、入场动画正常。
- [ ] 客服按钮只打开你的客服账号。
- [ ] 分析请求只进入你的 Cloudflare/Analytics 资产。
- [ ] 表单的空值、格式、loading、成功和失败状态通过。
- [ ] 无原站账号、联系方式和第三方 ID 残留。
- [ ] 公开发布包不包含 `RECON/`。
- [ ] 字体、图片、视频和文案的发布授权已确认。

## 6. 每次交付必须出现的提醒

> **提醒：当前是原版保真基线。复刻完成后，请先执行 `POST_CLONE_CUSTOMIZATION_GUIDE.md`，重点替换追踪、客服、联系方式、品牌、表单和下载链接，再公开发布。**
