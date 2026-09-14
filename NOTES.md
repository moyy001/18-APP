# APR App · 克隆笔记

> 最新切换（2026-09-14）：用户明确要求使用原生客服和自己的 ID。当前三页已改用官方 `https://client.crisp.chat/l.js`，ID 为 `08441863-8c02-4e0a-8c29-ad0b0dc1e03b`；`crisp-embed.js` 已移除 iframe 外壳和模式开关。下文 iframe 状态与切换开关说明为历史记录，不能代表当前实现；历史 pages.dev 连接限制也不能视为已经解除。


## 2026-09-14 修复更新

- 复杂度 L2：静态多页与 jQuery 插件交互；保持现有视觉复刻，不重写框架。
- 原站首页经浏览器对照，首屏布局与本地保持一致；本轮未重新进行全站像素评分，下方历史分数不能作为当前测试结论。
- 删除旧假成功处理，统一表单验证、状态提示、超时与重复提交保护，按表单重置验证码。
- 修复 390px 手机客服 iframe 遮挡关闭按钮的问题；继续保持当前工作区与 iframe 模式。
- 后端统一来源并校验直接上传版生成物，Cloudflare 增加实际请求体字节限制。
- 运行端口统一为 8125；`npm test` 跑本地逻辑测试，`npm run test:e2e` 自动启动临时端口跑浏览器测试。
- 当前验收边界与结果见 [修复记录](REPORTS/REPAIR_2026-09-14.md)，不把模拟客服测试当作原生连接恢复。

## 源信息

- 原站 URL: https://www.aprapp.org/
- 源码仓库: 待核实
- 原作者: APR
- 许可证: 待核实；未确认前仅用于本地学习和复刻

## 复刻前预判

- 复杂度等级: 待侦察
- 推荐模式: 忠实的本地视觉复刻
- 不复刻的部分: 服务端业务、账号、支付和专有 API
- 主要风险: 原站素材和字体不得在未授权情况下公开再分发

## 运行与验证

- Web 根目录：`D:\xmu\aprapp-clone\site`
- 本地预览：`http://127.0.0.1:8124/`
- 页面技术栈：静态多页 HTML + CSS + jQuery 插件体系，无 React/Vue/Next 等 SPA 框架。
- 路由：5/5 覆盖；首页、Premium、2020 Statistics 三个 HTML 页面及视频资源均已镜像。
- 视觉：3 页面 × 3 视口全部 5/5；首页与 Statistics 像素差异为 0，Premium 最大差异 0.062820%。
- 交互：原站与本地均为 59 个候选、22 个探测动作、13 个状态变化。
- E2E：31/31 通过；本地资源请求失败 0。
- 总报告：`CLONE_REPORT.md`；机器可读验收：`RECON/e2e-acceptance.json`。

## 固定交付规则（用户指定）

- 当前阶段保留原版页面、文案、资源、追踪服务和客服账号，用于建立保真验收基线。
- 不在复刻尚未验收时提前替换品牌、账号、联系方式或数据流。
- 复刻完成后，把“替换原站账号、追踪、联系信息、品牌和下载链接”作为最高优先级修改。
- 每次阶段性交付、验收和发布前都要提醒用户执行 `POST_CLONE_CUSTOMIZATION_GUIDE.md`。
- 未完成账号替换和授权确认前，不公开发布。

## 复刻后首要修改

- [ ] Cloudflare Web Analytics / RUM 替换为用户自有 Zone/Token。
- [x] Crisp Website ID 已替换为用户自有 ID `08441863-8c02-4e0a-8c29-ad0b0dc1e03b`，主域名已设为 `aprapp-clone.pages.dev`。
- [x] Crisp 默认官方 iFrame，单一入口；提前加载，关闭后保留内部页面。首次冷加载不保证秒开。2026-09-13 确认当前 Pages Origin 的实时握手返回 HTTP 451；不能归因于 ID 或 Cookie。可在验证自有域名后切换原生 SDK，详见 `REPORTS/CRISP_LOADING_DIAGNOSIS.md`。
- [x] 原站遗留 Tawk.to 已删除；正式版统一使用 Crisp。
- [ ] Email、Telegram、LINE、WhatsApp 替换为用户账号。
- [ ] `app.aprapp.org`、Google Play、App Store 和 APK 下载链接替换为用户地址。
- [ ] Logo、品牌名、文案、团队资料、统计数据、套餐价格和素材替换。
- [ ] 表单接入用户自有后端，或明确保留为本地演示校验。
- [ ] 做一轮品牌残留、外部 URL、追踪 ID、隐私声明和素材许可审计。
