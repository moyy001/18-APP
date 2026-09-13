# 当前开发工具安装记录

日期：2026-09-13。为本项目补齐工具，不改变网站上线所需依赖。

| 工具 | 已安装版本/位置 | 用途 |
|---|---|---|
| Node.js / npm | `24.21.0` / `11.19.0`；`D:\xmu\.tools\node-v24.21.0-win-x64` | 独立官方便携运行时；不覆盖 Codex 自带 Node |
| GitHub CLI | `2.100.0`；`D:\xmu\.tools\github-cli-v2.100.0\bin\gh.exe` | 后续管理 GitHub 仓库/Release；CLI 尚未登录，现有 Git 同步不受影响 |
| Cloudflare Wrangler | `4.131.1`；`D:\xmu\.tools\cloudflare\node_modules\wrangler\bin\wrangler.js` | 本地 Cloudflare 预演和以后经授权部署 |
| Cloudflare 部署 skill | `C:\Users\user\.codex\skills\cloudflare-deploy` | 由 skill-installer 从 `openai/skills` 官方 curated 目录安装，下个回合可用 |
| Git / Python / 浏览器工具 | 原环境已有 | 不重复安装 |

工具目录在仓库外，不放进 `site`、GitHub 源码或 Release。没有修改系统 PATH、自动创建 Token、登录账号、安装数据库、关闭安全保护或重启 Windows。Node/GitHub CLI ZIP 的 SHA-256 分别与官方发布校验清单/资产 digest 匹配后才执行；Wrangler 使用官方 npm 包，安装锁文件保留在它的独立目录。

Wrangler 的 `--version` 可运行；`npm audit --omit=dev --json` 当次返回 0 个已知漏洞，这不是永远没有供应链风险的保证。npm 提示 esbuild/workerd 的 postinstall 尚未单独批准，安装的 Windows 平台二进制已可使用；未为此全局允许所有安装脚本。Wrangler 调用时设置 `WRANGLER_SEND_METRICS=false`，未触发远程部署或账号 OAuth。

本机调用示例（PowerShell）：

```powershell
& 'D:/xmu/.tools/node-v24.21.0-win-x64/node.exe' --version
& 'D:/xmu/.tools/github-cli-v2.100.0/bin/gh.exe' --version
$env:WRANGLER_SEND_METRICS = 'false'
& 'D:/xmu/.tools/node-v24.21.0-win-x64/node.exe' 'D:/xmu/.tools/cloudflare/node_modules/wrangler/bin/wrangler.js' --version
```

其他电脑应从 [Node 官网](https://nodejs.org/en/download)、[GitHub CLI 官方发布页](https://github.com/cli/cli/releases) 和 [Wrangler 官方安装说明](https://developers.cloudflare.com/workers/wrangler/install-and-update/) 安装，不照搬这台电脑的绝对路径。VPS 网站本身没有第三方 npm 运行依赖，`node vps/server.mjs` 即可本地启动，生产按 [VPS 教程](VPS_DEPLOY_BEGINNER_GUIDE.md) 配置。

`clone-any-website` skill 已在本机，但它配套 ego 浏览器安装脚本和安装说明只支持 macOS；本机 Windows 没有其 `ego-browser` 运行时。不安装 macOS DMG，不把一般浏览器测试声称为该 skill 的专用评分验收。当前已有的 Windows 浏览器工具可用于本地工程回归，不能替代其固定运行时的同探针评分结果。

真实 Linux/Nginx/systemd 验收仍需要可用 Linux 环境或目标 VPS。当前没有可用 Docker 命令，WSL 查询只返回安装帮助，未获得可运行 Linux 发行版；当前终端不是管理员。没有为此修改 Windows 虚拟化功能或自动重启，尚不能把 Windows 本地通过称为 Linux 实机通过。若后续必须在本机验收 Linux，需要用户以管理员方式启用 WSL/安装 Ubuntu，并自行处理必要的重启和首次账号设置；不要将一般便携工具安装当成已完成 Linux 环境。
