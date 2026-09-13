# 从 GitHub 下载到 VPS 上线：小白教程

> 这是另一个部署选择，不要求你离开现有。当前网页结构和 iframe 客服保持不变。VPS 新增的是运行静态网页和表单的 Node 适配器，不是 APP 业务后台、会员后台或支付后台。
>
> **正式公开前必须替换原站品牌、客服/追踪配置、Telegram、LINE、WhatsApp、邮箱、应用入口和下载地址，并确认图片/视频授权。** 每个值填在哪里，请逐项完成 [配置填写手册](CONFIG_FILLING_GUIDE.md)。不要直接公开原版保真基线。
>
> 本文假设：一台全新 Ubuntu 24.04、x86_64 VPS；一个属于你的域名；SSH 管理权限。宝塔、Docker、已有网站、ARM 服务器请先按实际环境调整，不能覆盖已有网站配置。这里没有替你购买、登录或部署真实 VPS。

## 1. 先下载正确的源码

1. 登录你的 GitHub，打开私有仓库 [moyy001/aprapp-clone](https://github.com/moyy001/aprapp-clone)。
2. 选择 `main` 分支，点击绿色 `Code` → `Download ZIP`。
3. 右键下载的 ZIP → “全部解压”。进入最里面的项目目录，直到能直接看见 `site`、`functions`、`vps` 和 `package.json`。
4. 用 VS Code 的“文件 → 打开文件夹”打开这个项目目录。
5. 先完成品牌/账号替换，再上传。保留当前客服时，不要去修改 `crisp-embed.js` 的模式；将来切换原生按 [原生替换教程](CRISP_NATIVE_REPLACEMENT_GUIDE.md)。新原生代码模板 ID 留空，由你填写自己的 ID。

**不要使用旧 Release 代替这次源码。** 已发布 ZIP 是固定快照，不会因为 main 更新自动变化。历史 Cloudflare 直传包中的 `_worker.js` 不能在 VPS 上当 Node 后台运行。当前 VPS 方案以 main 下载得到的 `vps/server.mjs` 为准；新的打包脚本会把 VPS 文件纳入以后生成的源码包，但本次没有发布新 Release。

主要目录用途：

| 文件/目录 | 用途 | 能否放进公开网页目录 |
|---|---|---|
| `site/` | 三个页面、图片、CSS、JS、视频 | 是，这是唯一公开资源根目录 |
| `functions/api/contact.js` | 验证码和通知的共享表单逻辑 | 否，由服务端执行 |
| `vps/server.mjs` | Node 静态服务器和 `/api/contact` 适配 | 否 |
| `vps/config.env.example` | 空白配置样例，不含真实密钥 | 不需要公开；样例保持空白 |
| `vps/aprapp.service` | 服务器开机自动启动配置 | 否 |
| `vps/nginx.conf.example` | 域名入口和表单限流配置 | 否 |
| `.env` / `/etc/aprapp/aprapp.env` | 真正的服务器密钥 | **绝对不能公开或上传 GitHub** |

## 2. 先在 Windows 本地跑一次

安装 [Node.js 官方 LTS](https://nodejs.org/en/download)，推荐 24.x；本项目要求至少 22，不需要安装数据库，也没有第三方 npm 依赖。安装完重新打开 VS Code，在“终端 → 新建终端”中运行：

```powershell
node --version
node vps/server.mjs
```

出现 `VPS adapter listening on http://127.0.0.1:8125` 后，在浏览器打开 `http://127.0.0.1:8125/`。再打开 `/premium/` 和 `/2020-statistics.html`。这一次运行的就是以后 VPS 使用的同一个适配器，不再只是 Python 文件服务器。

统计页 `.html` 会像 Pages 一样跳转到 `/2020-statistics`；首页 `/index.html` 和套餐页 `/premium/index.html` 也会跳转到规范地址。原有 HTML 链接不用为此删改。

另开一个终端运行：

```powershell
node --test tools/test-vps-server.mjs
node tools/test-vps-compatibility.mjs
```

第一条测试自己开启随机本地端口，真实通知服务全部模拟，不会发消息。第二条需要上面的 8125 服务仍在运行；它检查文件引用、精确大小写、HTTP 和共享表单分支。警告不等于全部通过，剩余 CSS 模板/备用字体引用见 [检查记录](REPORTS/VPS_LOCAL_COMPATIBILITY.md)。

不填写任何真实密钥时，网页仍可打开，表单会明确拒绝，不会假装已通知你。关闭服务器用它所在终端的 `Ctrl+C`。

本地需要实际验证码/通知时：复制 `vps/config.env.example` 到项目根目录，重命名为 `.env`，按第 5 节填写，改用下面命令启动；不要把真实值写回样例：

```powershell
node --env-file=.env vps/server.mjs
```

本地 `NODE_ENV=development`；`PUBLIC_ORIGIN` 留空时，提交页面的 Origin 必须与当前本地地址一致。Turnstile 后台需另外授权你的测试主机名；正式密钥与测试密钥不要混用。本地模拟测试成功不等于真实第三方账号配置完成。

## 3. 准备域名和 VPS

1. 在 VPS 商后台确认系统是 Ubuntu 24.04，记下公网 IP、SSH 用户名和端口。密码/私钥只用于你自己的 SSH/WinSCP 登录，不填进源码。
2. 使用 Windows 的 WinSCP，协议选 `SFTP`，主机名填 VPS IP，端口填 SSH 端口（常见 22），用户名和身份凭据用服务商提供的值。首次连接核对服务商提供的主机指纹，不随意忽略变化警告。
3. 使用服务商 Web 终端，或 Windows PowerShell 的 `ssh 用户名@服务器IP` 连接。下面 Linux 命令只在**服务器终端**执行，不是在本机 PowerShell 执行。
4. 先用一个新子域名，例如 `www2.你的域名`，不要直接改现有 Pages 正在使用的域名。DNS 添加 A 记录指向 VPS 公网 IPv4。没有可用 IPv6 就不要添加 AAAA。
5. 如果 DNS 在 Cloudflare，本文先用“仅 DNS/灰云”。橙云代理需要额外配置可信 Cloudflare 来源和 Nginx real IP，否则限流会把同一个代理出口下的访客当成同一人。不要为此关闭验证码；现有 Pages 项目不需要删除。
6. VPS 商安全组允许 TCP 80/443；SSH 端口限制到你的管理来源。**不要放行 8125**，Node 只监听服务器内部回环地址。已有防火墙请检查规则，不要盲目启用新防火墙把自己锁在外面。

## 4. 安装运行环境、上传源码

在服务器终端：

```bash
sudo apt update
sudo apt install -y nginx curl xz-utils snapd
uname -m
```

`uname -m` 为 `x86_64` 才使用下面 x64 包；`aarch64` 应到 Node 官网选 Linux ARM64，并对应修改包名。先运行 `node --version` 和 `command -v node`，如果已有受支持 Node，跳过安装，并在第 6 节把服务的 `ExecStart` 改为该 Node 的绝对路径。

全新服务器的 x64 示例使用官方 24.x 二进制包；执行时如果官网 LTS 已更新，可使用官方同系列新版并对应修改全部文件名。下载失败或校验不是 `OK` 必须先解决，不继续解压：

```bash
cd /tmp
curl -fLO https://nodejs.org/dist/v24.21.0/node-v24.21.0-linux-x64.tar.xz
curl -fLo aprapp-node-shasums.txt https://nodejs.org/dist/v24.21.0/SHASUMS256.txt
sha256sum --check --ignore-missing aprapp-node-shasums.txt
sudo tar -xJf node-v24.21.0-linux-x64.tar.xz -C /opt
sudo ln -s /opt/node-v24.21.0-linux-x64/bin/node /usr/local/bin/node
/usr/local/bin/node --version
```

如果 `/opt/node-v24.21.0-linux-x64` 或 `/usr/local/bin/node` 已存在，先检查已有安装，不强制覆盖。校验说明见 [Node 官方文档](https://github.com/nodejs/node#verifying-binaries)。项目没有 npm 安装步骤。

为网站创建独立低权限运行用户和目录（已有同名用户/目录先检查，不覆盖）：

```bash
sudo useradd --system --user-group --home-dir /opt/aprapp --shell /usr/sbin/nologin aprapp
sudo mkdir -p /opt/aprapp /etc/aprapp
```

在 SSH 用户终端运行 `mkdir -m 700 /tmp/aprapp-upload` 创建仅自己可读的临时上传目录；若已存在，先检查是否属于这次上传，不覆盖别人的目录。WinSCP 右侧地址栏填 `/tmp/aprapp-upload`，左侧选择本机修改后的 `site`、`functions`、`vps` 和 `package.json` 并上传。不要多套一层 `aprapp-clone-main`。不要上传 `.env`、`.git`、缓存或整个本机用户目录。

上传完成，由管理员执行：

```bash
sudo cp -a /tmp/aprapp-upload/site /tmp/aprapp-upload/functions /tmp/aprapp-upload/vps /tmp/aprapp-upload/package.json /opt/aprapp/
ls /opt/aprapp/site/index.html /opt/aprapp/vps/server.mjs
```

两条路径均存在才继续。源码临时目录不包含真实密钥，但仍是私有工程，部署确认后只清理你自己的这次临时上传目录，不删除 `/opt/aprapp`。

管理员确认上传完整后，在服务器执行：

```bash
sudo chown -R root:aprapp /opt/aprapp
sudo chmod -R u=rwX,g=rX,o= /opt/aprapp
sudo chmod 755 /opt/aprapp
sudo cp /opt/aprapp/vps/config.env.example /etc/aprapp/aprapp.env
sudo chmod 600 /etc/aprapp/aprapp.env
sudo nano /etc/aprapp/aprapp.env
```

仅在首次部署、目标 env 不存在时执行 `cp`；后续更新绝不覆盖真实 env。`nano` 是文本编辑器：方向键移动、填完 `Ctrl+O` → 回车保存、`Ctrl+X` 退出。不要把密钥直接写在命令参数里，避免进入终端历史。

## 5. 每个服务器配置：怎么填、填在哪里

全部填在 **`/etc/aprapp/aprapp.env`**；本地对应项目根目录 `.env`。格式为一行一个 `名称=值`，不在等号前后加空格。样例中空白字段不能当作已经配置好；填写后服务需要重启。Cloudflare 的 Secrets 不会自动迁移到 VPS。

| 名称 | VPS 怎么填 | 从哪里拿/注意什么 |
|---|---|---|
| `HOST` | 保持 `127.0.0.1` | 不改成公网 IP 或 `0.0.0.0`，入口交给 Nginx |
| `PORT` | 保持 `8125` | 若端口已占用，可换未占用端口；Nginx 两处 `proxy_pass` 必须同步改 |
| `NODE_ENV` | 填 `production` | 开启正式部署配置检查；本地用 `development` |
| `PUBLIC_ORIGIN` | 填 `https://你的实际域名` | 完整 HTTPS 来源，例如 `https://www2.example.com`；不填页面路径或多个域名。与浏览器地址完全一致，www 与无 www 不相同 |
| `TURNSTILE_SECRET_KEY` | 填 Turnstile **Secret Key** | Cloudflare → Turnstile → 你的 Widget → Secret Key；这是服务端私密值，不是 Site Key。必须填写才能接收表单 |
| `TELEGRAM_BOT_TOKEN` | 填 BotFather 提供的机器人 Token | Telegram 官方 `@BotFather` → `/newbot` 创建自己的机器人。Token 是带冒号的完整值，不填客服用户名。不使用 Telegram 就与下一项一起留空 |
| `TELEGRAM_CHAT_ID` | 填自己的接收会话数字 ID | 先在 Telegram 对自己的机器人点 Start 并发消息，再获取该会话的 `chat.id`。群组 ID 可能带负号，必须保留；机器人必须在目标群中。不要把用户名当成 Chat ID |
| `RESEND_API_KEY` | 填 Resend 给你的 API Key | Resend 后台 API Keys → 创建发送邮件用途的密钥，尽量限制到自己的发件域名；不填写登录密码。不使用邮箱通知则与下面两项一起留空 |
| `NOTIFY_EMAIL_TO` | 填你实际接收通知的邮箱 | 例如 `owner@example.com`，只填一个有效邮箱。本项不是网站显示的客服邮箱，也不是 Resend 登录邮箱的自动继承 |
| `NOTIFY_EMAIL_FROM` | 填已验证发件域名下的邮箱 | 例如 `Website <notice@example.com>`；有空格时在 env 中写 `NOTIFY_EMAIL_FROM="Website <notice@example.com>"`。Resend → Domains 添加你自己的域名，按其 DNS 记录完成验证，再使用该域名发件 |

通知至少配置完整一组：Telegram 的两项，或邮箱的三项；也可以两组都填。验证码成功但两组都缺失会返回 503；两组都失败会返回 502；一组失败但另一组成功则提交成功。单次第三方请求有 10 秒超时，访客不会因第三方无限转圈，但正常验证和发送仍需要网络时间。

Telegram Chat ID 的安全获取方法：使用 [Telegram 官方 Bot API](https://core.telegram.org/bots/api#getupdates) 的 `getUpdates`，查看你刚发给自己机器人的消息中的 `message.chat.id`。Token 是密码级凭据，不交给“查 ID”陌生机器人/网站、不贴到公开截图、GitHub 或浏览器 URL；机器人已有 webhook 时 getUpdates 可能不可用，不为查 ID 擅自删除已有 webhook。已有机器人可以由管理者提供正确 Chat ID。

**浏览器中的公开 Site Key 是另一处：** VS Code 全局搜索 `YOUR_TURNSTILE_SITE_KEY`，仅在 `site/index.html` 两处和 `site/premium/index.html` 一处换成同一 Widget 的 **Site Key**。保存、重新上传这两个页面。在 Turnstile 的 Hostname 管理中添加你的正式主机名，例如 `www2.example.com`，不带 `https://` 或路径。验证必须在服务端继续进行；[Cloudflare 官方验证说明](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)。

其他原版保留项不是服务器 Secret：品牌/Logo、Crisp Website ID、Telegram/LINE/WhatsApp 公开按钮、公开邮箱、应用/下载地址按 [1–18 项填写手册](CONFIG_FILLING_GUIDE.md) 修改相应 HTML/资源文件。**特别区分：** Crisp Website ID ≠ Telegram Token；Telegram 联系按钮用户名 ≠ Bot Token/Chat ID；页面客服邮箱 ≠ 通知收件/发件邮箱。改了服务器 env 不会自动替换网页上的原账号。

## 6. 设置开机自动运行

先打开源码 `/opt/aprapp/vps/aprapp.service`，确认 `ExecStart` 的 Node 路径存在；使用本文安装方案就是 `/usr/local/bin/node`。项目路径固定 `/opt/aprapp`，若你改变了目录，`WorkingDirectory` 和 `ExecStart` 中的目录都要同步修改。

```bash
sudo cp /opt/aprapp/vps/aprapp.service /etc/systemd/system/aprapp.service
sudo systemctl daemon-reload
sudo systemctl enable --now aprapp
sudo systemctl status aprapp --no-pager
curl -I http://127.0.0.1:8125/
```

首次复制前检查目标没有同名旧服务。看到 `active (running)` 和 HTTP 200 才继续。密钥文件由 systemd 管理器读取，然后将环境交给低权限 `aprapp` 进程；不要为了报权限错误把 env 改成 644/777。后台不需要写入源码目录、不在磁盘保存留言，也没有登录管理页面；消息只发送到自己的通知渠道。

## 7. 配置域名入口和 HTTPS

复制 Nginx 样例，并替换 `server_name example.com` 为你的真实域名。Nginx 样例放在 `sites-available`，不能贴进已有 `server {}` 内。

```bash
sudo cp /opt/aprapp/vps/nginx.conf.example /etc/nginx/sites-available/aprapp
sudo nano /etc/nginx/sites-available/aprapp
sudo ln -s /etc/nginx/sites-available/aprapp /etc/nginx/sites-enabled/aprapp
sudo nginx -t
sudo systemctl reload nginx
```

如果同名配置/软链接已存在，先备份和检查，不强制覆盖。不删除服务器上其他网站配置。访问 `http://你的域名` 应看到网页；生产配置要求 HTTPS，HTTP 下表单暂不能成功，这是预期保护。

安装并使用 Certbot 为自己的域名申请证书；服务器 80/443 和 DNS 必须已经通畅。按提示填写你自己的通知邮箱、阅读并由你决定接受服务条款：

```bash
sudo snap install --classic certbot
sudo /snap/bin/certbot --nginx -d example.com
sudo /snap/bin/certbot renew --dry-run
```

上面的 `example.com` 必须改成你的真实域名。已有 Certbot 就使用现有安装，不安装第二套。申请完成访问 `https://你的域名`，确认无证书警告和自动 HTTPS 跳转；[Certbot 官方 Nginx 教程](https://certbot.eff.org/instructions?ws=nginx&os=snap)。不要绕过浏览器证书警告。

当前后端只接受一个准确来源。需要 `www` 与根域名同时可访问时，在 Nginx 为第二个域名单独配置 HTTPS 证书和 301 跳转到 `PUBLIC_ORIGIN` 对应的主域名，不能让两个不同来源直接提交同一个表单后端。

## 8. 真正上线前逐项检查

- `/`、`/premium/`、`/2020-statistics.html` 三页均正常，手机布局、轮播、FAQ、视频弹窗和客服打开/关闭实机检查。
- 点击你自己的 Telegram/LINE/WhatsApp、邮箱、应用入口和下载地址，确认不再进入原站账号。
- 用真实 Turnstile 完成留言/订阅，自己的 Telegram/邮箱实际收到内容，网页没有假成功。
- 错邮箱、漏字段、验证码失败、超大请求和通知失败有错误提示；Nginx 限流可能返回 429，稍后重试。
- `/README.md`、`/.env`、`/vps/config.env.example`、`/functions/api/contact.js` 不可从公网下载。
- 视频可以播放和拖动；Node 支持单段 Range（206/416），还需真实视频/浏览器验收。
- GitHub 没有真实 Secret，VPS 未开放 8125，服务用户不是 root，HTTPS 证书续期 dry-run 成功。
- 真实换域名后的 Crisp 行为需再次检查；本地正常不能替第三方承诺任何域名/网络下秒开。

完成这些目标环境检查后，才能说 VPS 部署验收完成。本地检查不是已部署真实 Linux，也不是“永远不会有 bug”的保证。

## 9. 以后改代码/密钥与常见错误

网页改动：修改本地源码 → GitHub Desktop 提交并 Push → 用 WinSCP 上传到 SSH 用户的临时目录 → 管理员将对应 `site` 文件复制到 `/opt/aprapp/site` 并恢复 `root:aprapp` 所有权/组读取权限。普通 SSH 用户不能直接覆盖 root 管理的源码，这是预期保护；不要把源码目录改成 777。更新前备份即将修改的文件，不能覆盖真实 env。**GitHub 更新不会自动更新 VPS**，除非你另外配置部署流程；现有 Cloudflare Git 集成仍可按原设置自动部署，互不取代。

后端代码改动：上传对应 `vps/server.mjs` 或 `functions/api/contact.js` 后，运行 `sudo systemctl restart aprapp`。更新不复制/覆盖 `/etc/aprapp/aprapp.env`。

密钥改动：`sudo nano /etc/aprapp/aprapp.env` → 保存 → `sudo systemctl restart aprapp`；公开 Site Key/品牌/联系方式改动则要修改并上传 HTML，而不是改 env。

| 现象 | 核对位置和处理 |
|---|---|
| Nginx 502 | `sudo systemctl status aprapp --no-pager`；核对 Node 路径、项目路径、PORT 与 Nginx 两处 proxy_pass |
| 服务启动失败 | `sudo journalctl -u aprapp -n 50 --no-pager`；production 必须有 HTTPS PUBLIC_ORIGIN，端口不能被占用。分享日志前仍检查是否含敏感值 |
| 表单 403 | 页面地址与 PUBLIC_ORIGIN 完全一致吗？是不是从另一域名/HTTP/本地提交？不要改成允许任意来源 |
| 表单 400 | Site Key 与 Secret 是否来自同一个 Widget，Hostname 是否正确、字段是否完整、验证码是否过期 |
| 表单 413/415 | 请求太大/不是表单格式；不要取消体积上限，正常前端会用 FormData 提交 |
| 表单 503 | Secret 没配置或没有完整通知渠道；env 保存后是否重启 |
| 表单 500/502 | 验证服务不可达或通知失败；核对 VPS 出网、自己的 Token/Chat ID、Resend 域名/权限/额度 |
| 表单 429 | 提交过频；等待再试。若所有访客都发生，检查是否未经正确 real IP 配置就开了 Cloudflare 橙云 |
| 图片/图标异常 | 检查上传是否完整、文件名大小写、浏览器实际请求；已有 CSS 警告不能靠返回首页 HTML 掩盖 |

如果将来把 VPS 放在 Cloudflare 橙云后面，先按 [Cloudflare 官方来源 IP 说明](https://developers.cloudflare.com/support/troubleshooting/restoring-visitor-ips/restoring-original-visitor-ips/) 配置**仅信任其公布代理网段**的 Nginx real IP，并防止绕过代理；不要信任所有客户端提交的 CF-Connecting-IP/X-Forwarded-For。Node 适配器不转发这两个头给验证码，remoteip 是可选字段，验证仍使用 Secret/token。
