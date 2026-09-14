# original vs clone-home · 克隆评估报告

> 历史视觉基线，非当前版本全功能验收。最新变更与测试范围见 [2026-09-14 修复记录](REPORTS/REPAIR_2026-09-14.md)。

## 结论
- 原站 URL: https://www.aprapp.org/
- 克隆 URL: http://127.0.0.1:8124/
- 自动推断复杂度: L2
- 复刻模式建议: 视觉复刻 / 内容爆改
- 自动报告边界: 结构、数量、框架、console 可自动比；传入 visual-diff 后可纳入像素差异分。内容残留和法务仍需审计。

## 技术信号
| 项目 | 原站 | 克隆站 |
|---|---|---|
| title | APRIL-四月手机APP应用定制开发服务商 | Mobile Phone App Custom Development | APRIL-四月手机APP应用定制开发服务商 | Mobile Phone App Custom Development |
| lang | zh | zh |
| frameworks | none | none |
| scrollHeight | 10657 | 10657 |
| h1 | 为您开发成人APP软件, ₮10880U, ₮15360U, ₮20160U | 为您开发成人APP软件, ₮10880U, ₮15360U, ₮20160U |

## 数量对比
| 指标 | 原站 | 克隆站 | 自动评分 |
|---|---:|---:|---:|
| sections | 21 | 21 | 5/5 |
| links | 86 | 86 | 5/5 |
| images | 50 | 50 | 5/5 |
| video | 0 | 0 | 5/5 |
| canvas | 0 | 0 | 5/5 |
| forms | 2 | 2 | 5/5 |
| buttons | 3 | 3 | 5/5 |
| inputs | 6 | 6 | 5/5 |
| interactive | 95 | 95 | 5/5 |
| scripts | 4 | 3 | 3/5 |

## 复刻评分
- 源证据: 3/5
- 结构保真: 5/5
- 视觉保真: 5/5
- 动效/交互: 5/5
- 响应式: 5/5
- 功能完整: 5/5
- 内容替换: 需人工看文案残留
- 法务/部署风险: 需人工核查 license / 素材

## Console
- 原站 console errors: 0
- 克隆 console errors: 0
- 原站 page errors: 0
- 克隆 page errors: 0

## 路由覆盖
- 原站路由: 5
- 克隆路由: 5
- 覆盖率: 100%
- 原站 route map: D:\xmu\aprapp-clone\RECON\routes\original-route-map.json
- 克隆 route map: D:\xmu\aprapp-clone\RECON\routes-clone\clone-route-map.json
- 缺失路由: 无
- 额外路由: 无


## 交互覆盖
- 原站可见交互目标: 59
- 克隆可见交互目标: 59
- 原站 canvas 目标: 0
- 克隆 canvas 目标: 0
- 原站 changed actions: 13/22
- 克隆 changed actions: 13/22
- 原站 interaction probe: D:\xmu\aprapp-clone\RECON\interactions\original-interactions.json
- 克隆 interaction probe: D:\xmu\aprapp-clone\RECON\interactions-clone\clone-interactions.json
- 判断: 交互数量信号接近，仍需看截图确认状态质量。


## 截图证据
- 原站侦察: D:\xmu\aprapp-clone\RECON\original-recon.json
- 克隆侦察: D:\xmu\aprapp-clone\RECON\clone-home-recon.json
- 像素差异: D:\xmu\aprapp-clone\RECON\visual-home-1440.json
- 像素差异率: 0
- 原站截图: screenshots\original-1440.png, screenshots\original-768.png, screenshots\original-390.png
- 克隆截图: screenshots\clone-home-1440.png, screenshots\clone-home-768.png, screenshots\clone-home-390.png

## 全页面多视口视觉验收

| 页面 | 1440px | 768px | 390px |
|---|---:|---:|---:|
| 首页 | 5/5，差异 0% | 5/5，差异 0% | 5/5，差异 0% |
| Premium | 5/5，差异 0.062820% | 5/5，差异 0.042216% | 5/5，差异 0.052849% |
| 2020 Statistics | 5/5，差异 0% | 5/5，差异 0% | 5/5，差异 0% |

- 九组截图的页面高度、图片数量和链接数量均与原站一致。
- Premium 的极小差异来自第三方客服脚本/截图时序，不影响页面几何、内容或交互。
- 详细证据位于 `RECON/visual-*.json` 和 `RECON/screenshots/`。

## E2E 功能验收

- 结果：31/31 通过，失败 0。
- 覆盖：标题和区块、轮播初始化、粘性导航、返回顶部、FAQ 开合、视频弹窗、联系表单三种状态、订阅表单三种状态、移动菜单、套餐按钮、统计报告图片、原版客服处理器保留。
- 网络：验收期间所有本地资源请求成功，4xx/5xx 为 0。
- 证据：`RECON/e2e-acceptance.json`。

## 已知边界

- 原站后端源码不可见；`contact-form/contact.php` 与 `mailchimp/process-subscribe.php` 是仍存活的动态 PHP 端点，但当前公开页面脚本主要呈现本地验证状态。本地复刻保留页面运行结果，未复制不可见的服务端邮件/订阅逻辑。
- 第三方追踪/客服受网络、CORS、地区和服务商状态影响，不能由本地工程控制可用性。
- 当前为原版保真基线，仍包含原站品牌、公开客服标识和追踪配置；不得未经替换与授权确认直接公开发布。

> **复刻后首要操作：执行 `POST_CLONE_CUSTOMIZATION_GUIDE.md`，替换追踪、客服、联系方式、品牌、表单和下载链接，再进行发布回归。**
