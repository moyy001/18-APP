# APR App 部署到 Cloudflare Pages：纯小白教程

> 适用项目：`D:\xmu\aprapp-clone`
>
> **先不要直接公开上线原版。** 当前工程仍保留原站品牌、客服账号、追踪配置、联系方式和下载地址，仅用于保真验收。请先完成本文第 2 章的替换。

## 0. 你要完成什么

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

## 1. 先备份

在 Windows 文件资源管理器打开：

```text
D:\xmu\aprapp-clone
```

复制整个文件夹，改名为：

```text
aprapp-clone-backup
```

以后改错时可以从备份恢复。

## 2. 上线前必须替换的内容

推荐使用 VS Code。打开 VS Code 后选择“文件 → 打开文件夹”，选择：

```text
D:\xmu\aprapp-clone
```

按 `Ctrl + Shift + F` 可以搜索整个项目。修改后按 `Ctrl + S` 保存。

### 2.1 Crisp 客服账号

原版 Crisp Website ID：

```text
124d1889-7744-4366-a7e7-ae1eaf961a5a
```

需要修改三个文件：

```text
site\index.html
site\premium\index.html
site\2020-statistics.html
```

在 VS Code 全局搜索原 ID，把三个结果全部替换成你自己的 Crisp Website ID。

如果你不使用 Crisp：不要只删除 ID。还要删除同一段中的 `client.crisp.chat/l.js` 加载代码，并把所有 `$crisp.push(['do','chat:open'])` 按钮改成你的客服链接。

### 2.2 Tawk.to 客服账号

修改文件：

```text
site\premium\js\scripts.js
```

搜索：

```text
https://embed.tawk.to/58127f62c7829d0cd36c88a9/default
```

把它替换为 Tawk.to 后台提供给你的完整嵌入地址。如果只使用 Crisp，可以删除 `scripts.js` 中加载 Tawk.to 的那一小段代码，但不要删除整个 `scripts.js`。

### 2.3 Telegram、LINE、WhatsApp 和邮箱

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

### 2.4 APP、Google Play、App Store 和 APK 链接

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

### 2.5 品牌、域名、标题和文案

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

### 2.6 Logo、favicon 和图片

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

### 2.7 价格、团队资料和统计内容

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

### 2.8 Cloudflare 追踪

当前 HTML 保留原版 Cloudflare Rocket Loader 标记：

```text
site\index.html
site\premium\index.html
site\2020-statistics.html
```

部署到你自己的 Cloudflare Pages 后，Cloudflare 会根据你的账户和域名提供边缘服务。不要复制或手工伪造原域名的 RUM Token。

如果需要 Web Analytics：登录 Cloudflare → Web Analytics → Add a site，复制 Cloudflare 为你的站点生成的脚本，再放到三个 HTML 的 `</body>` 前。只使用你自己的 Token。

### 2.9 表单后台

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

## 3. 修改完成后的本地检查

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

## 4. 上传到 GitHub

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

## 5. 在 Cloudflare Pages 连接 GitHub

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

部署完成后会得到类似地址：

```text
https://aprapp-clone.pages.dev
```

如果首页 404，第一件事是确认 Build output directory 为 `site`，并确认仓库里存在 `site/index.html`。

## 6. 绑定自己的域名

1. 打开 Cloudflare → Workers & Pages → 你的项目。
2. 点击 `Custom domains`。
3. 点击 `Set up a domain`。
4. 输入你的域名，例如 `www.example.com`。
5. 按提示确认 DNS 记录。

如果绑定根域名 `example.com`，域名的 Nameserver 通常需要托管到 Cloudflare。绑定完成后等待证书状态变成 Active，再访问 HTTPS 地址。

不要删除还在使用的旧 DNS 记录。正式切换前先用 `pages.dev` 地址完整测试。

## 7. 每次修改如何自动上线

GitHub 集成成功后，每次执行 `git push`，Cloudflare Pages 都会自动重新部署。流程是：

```text
修改文件 → 本地测试 → git add → git commit → git push → 等待 Cloudflare 部署完成
```

不要直接在 Cloudflare 线上临时改文件，否则 GitHub 源码和线上版本可能不一致。

## 8. 常见问题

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

检查 Crisp/Tawk ID 是否正确；打开浏览器开发者工具查看是否被广告拦截器、CORS 或地区网络阻止。

### 视频打不开

确认文件存在：

```text
site\assets\mp4\aprapp-video.mp4
```

### GitHub 更新了，Cloudflare 没更新

进入 Cloudflare 项目的 Deployments，查看最新提交是否构建失败。确认生产分支仍为 `main`。

## 9. 正式发布前最后确认

- [ ] GitHub 仓库目前为 Private。
- [ ] 原版 Crisp/Tawk/联系方式全部替换。
- [ ] 原品牌、域名、团队资料和价格全部替换。
- [ ] 下载链接全部属于你。
- [ ] 表单已连接你的服务并测试成功/失败状态。
- [ ] 手机、平板、电脑布局都已检查。
- [ ] 图片、字体、视频和文案具有使用授权。
- [ ] 隐私政策说明了客服、分析和表单数据用途。
- [ ] `pages.dev` 地址验收通过后才绑定正式域名。

## 10. 官方参考

- Cloudflare Pages 静态 HTML：https://developers.cloudflare.com/pages/framework-guides/deploy-anything/
- GitHub 集成：https://developers.cloudflare.com/pages/get-started/git-integration/
- 自定义域名：https://developers.cloudflare.com/pages/configuration/custom-domains/
- 直接上传：https://developers.cloudflare.com/pages/get-started/direct-upload/
- 自定义响应头：https://developers.cloudflare.com/pages/configuration/headers/

如果你只记住一句话：**先替换所有原版账号和品牌，再把 GitHub 私有仓库连接到 Cloudflare，构建目录填写 `site`。**
