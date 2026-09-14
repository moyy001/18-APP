# APR App 复刻细节复核

> 历史报告：以下内容记录 2026-09-12 的基线，不代表当前版本。Crisp 已换为自有工作区的 iframe，Tawk 已移除，表单已接入真实后端。当前修复和验收请看 [2026-09-14 修复记录](REPORTS/REPAIR_2026-09-14.md)。

复核日期：2026-09-12

## 结论

当前工程可以作为原版保真基线使用。路由、页面几何、主要内容、响应式布局和已识别交互均有可重复的自动化证据；未发现缺页、占位页、本地资源 404、空白功能区或被简化的主流程。

它不等于原站服务端源码的字节级复制。无法由本地工程固定的差异包括 Cloudflare 边缘动态注入、Crisp/Tawk.to 的实时响应、第三方 CORS/网络状态以及不可见的服务端实现。

## 逐项核对

| 项目 | 结果 | 证据/说明 |
|---|---|---|
| 路由 | 通过 | 原站与本地均为 5 个已发现路由，缺失 0、额外 0 |
| 首页结构 | 通过 | 区块、链接、图片、表单、按钮和页面高度一致 |
| Premium 结构 | 通过 | 三档套餐、功能矩阵、服务说明、订阅区和页脚完整 |
| Statistics 结构 | 通过 | 16 张报告图片、视频、联系信息和表单完整 |
| 桌面视觉 | 通过 | 3 页在 1440px 均为 5/5 |
| 平板视觉 | 通过 | 3 页在 768px 均为 5/5 |
| 手机视觉 | 通过 | 3 页在 390px 均为 5/5 |
| 首页/统计页像素 | 通过 | 三种视口差异均为 0% |
| Premium 像素 | 通过 | 最大差异 0.062820%，页面尺寸一致；差异属于动态脚本/截图时序级别 |
| 交互探测 | 通过 | 原站和本地均为 59 个候选、22 个动作、13 个状态变化 |
| E2E | 通过 | 31/31：导航、FAQ、轮播、视频、表单、移动菜单、套餐按钮和返回顶部 |
| 本地网络 | 通过 | E2E 期间本地资源 4xx/5xx 为 0 |
| 首页资源采集 | 通过 | 45/45 第一方资源成功 |
| 视频 | 通过 | 本地 MP4 为 6,974,637 字节，可直接访问并由弹窗打开 |
| Source map | 信息项 | 两个第一方 JS 的 source map 在原站均为 404，无法取得未压缩源码 |

## 原版账号与服务保留核对

按用户要求，以下配置当前仍保留，用于基线对照：

- Crisp Website ID：`124d1889-7744-4366-a7e7-ae1eaf961a5a`，三个 HTML 页面均存在。
- Tawk.to：`58127f62c7829d0cd36c88a9/default`，位于 Premium 脚本。
- Cloudflare Rocket Loader：三个 HTML 页面均保留。
- Telegram：`aprapproot`。
- LINE：`v_NxA7Vzrf`。
- WhatsApp：`14422184631`。
- Email：`AprAppRoot@gmail.com`。
- APP 入口：`https://app.aprapp.org`。

Cloudflare RUM/Browser Insights 属于原站边缘层动态注入。本地页面保留可见的 Cloudflare Loader 配置，但在 `127.0.0.1` 上不能等价模拟原域名 Zone 的边缘注入行为。

## 细节边界与继承问题

- 首页原始标记中存在非规范的自闭合/重复属性写法，例如图片标签的 `loading="lazy" / loading="lazy"`，以及两个下载图片的重复 `alt`。浏览器解析后的 DOM 与原站一致，视觉和交互不受影响；基线阶段未清理，以免无意改变原版输入。
- 部分装饰性轮播图片使用空 `alt`，这是原站语义。品牌改造阶段可以在不影响布局的前提下补充无障碍文本。
- Premium 会受 Tawk.to/Crisp 实时加载和跨域策略影响；第三方服务异常不能视为本地静态资源缺失。
- 当前页面脚本主要执行本地校验与状态提示，但原站并非完全没有后台：`/contact-form/contact.php` 与 `/mailchimp/process-subscribe.php` 当前均返回 HTTP 200、`text/html; charset=UTF-8`、`cf-cache-status: DYNAMIC`，空 GET 分别返回提交错误和邮箱校验提示。`/premium/php/form-process.php` 当前为 404，Premium 模板中的对应 AJAX 代码没有可用端点。
- 原站响应头包含 `Server: cloudflare`、`CF-RAY`、`cf-cache-status: HIT`，权威 NS 为 `ethan.ns.cloudflare.com` 与 `violet.ns.cloudflare.com`。这证明站点位于 Cloudflare DNS/CDN/反向代理之后；不能仅凭这些信号断定源站托管于 Cloudflare Pages，源站仍可能是传统静态主机或带 PHP 的服务器。
- `app.aprapp.org` 是外部子域，不属于 `www.aprapp.org` 静态页面路由集合；当前按原站外链保留。

## 发布前硬性清单

- [ ] 执行 `POST_CLONE_CUSTOMIZATION_GUIDE.md`。
- [ ] 替换 Crisp、Tawk.to、Cloudflare 和全部联系方式。
- [ ] 替换品牌、Logo、文案、价格、团队资料和统计素材。
- [ ] 替换 APP/商店/APK 链接。
- [ ] 接入并验证自有表单后端。
- [ ] 清理原版 HTML 非规范属性并做一次截图回归。
- [ ] 完成素材、字体、视频和文案授权确认。
- [ ] 再跑路由、E2E、外链残留和三视口视觉验收。

> 当前是原版保真基线，不应直接公开发布。复刻完成后的第一优先级是替换追踪、客服、联系方式、品牌、表单和下载链接。

## 第二轮细节复核（同探针对比）

对原站与本地站分别运行了 3 页面 × 3 视口的相同浏览器探针，机器可读证据为：

- `RECON/detail-audit-original.json`
- `RECON/detail-audit.json`

核对结果：

- 9/9 页面视口均无横向溢出。
- 原站与本地的 `scrollWidth`、`scrollHeight`、运行时图片数量完全一致。
- 9/9 均无断图、失效页内锚点、重复 ID、页面脚本异常或本地资源 4xx/5xx。
- 本地出现的第三方失败请求全部为受执行环境网络限制的 Crisp/Tawk.to；原站自身也出现 Tawk.to CORS 错误。这些不是本地资源缺失。
- 首页桌面/平板/手机运行时图片数分别为 50/44/60；差异来自轮播插件按视口生成的克隆节点，原站与本地逐项一致。
- 三页均没有 `canonical`、Open Graph 或 Twitter Card 元数据。
- 首页、Premium、Statistics 分别有 8、1、4 个 `target="_blank"` 链接，全部缺少 `rel="noopener noreferrer"`。
- 首页桌面运行时 50 张图片中有 38 张空 `alt`，但没有缺失 `alt` 属性；主要是轮播和装饰图，属于原站语义。
- 首页运行时有 4 个 `h1`，Premium 与 Statistics 各 1 个。首页多 `h1` 属于原版内容结构，视觉无影响，但品牌改造时宜重新梳理 SEO 标题层级。
- 首页响应头当前给出 `Strict-Transport-Security: max-age=0; includeSubDomains; preload`；`max-age=0` 实际表示不保持 HSTS，应在最终自有域名确认全站 HTTPS 后重新配置。

以上均作为“继承的原站问题”保留在基线中，不在保真阶段擅自修改。发布改造阶段应修复后再重跑视觉与功能回归。
