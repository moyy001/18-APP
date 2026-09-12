param([string]$Version = "v1.0.0-baseline")

$ErrorActionPreference = "Stop"
$project = Split-Path -Parent $PSScriptRoot
$output = Join-Path $project "release-assets"
$stage = Join-Path ([System.IO.Path]::GetTempPath()) ("aprapp-release-" + [guid]::NewGuid())
$direct = Join-Path $stage "direct"
$source = Join-Path $stage "source"

New-Item -ItemType Directory -Force -Path $output, $direct, $source | Out-Null
Copy-Item -Recurse -Force (Join-Path $project "site\*") $direct
Copy-Item -Force (Join-Path $project "tools\release-worker.js") (Join-Path $direct "_worker.js")
Copy-Item -Recurse -Force (Join-Path $project "site") $source
Copy-Item -Recurse -Force (Join-Path $project "functions") $source
Copy-Item -Force (Join-Path $project "README.md") $source

$directNote = @'
APR App - Cloudflare Pages 直接上传包

1. 解压后可直接上传这里的全部内容到 Cloudflare Pages。
2. ZIP 根目录已直接包含 index.html 和 _worker.js，不要再套一层文件夹。
3. 表单启用前，替换 HTML 中的 YOUR_TURNSTILE_SITE_KEY。
4. 在 Cloudflare 项目设置中添加 TURNSTILE_SECRET_KEY，以及 Telegram 或 Resend 密钥。
5. 当前为保真基线版，公开发布前必须替换原站品牌、客服、追踪、联系方式和下载地址。
完整小白教程请查看 GitHub 仓库的 CLOUDFLARE_DEPLOY_BEGINNER_GUIDE.md。
'@
Set-Content -LiteralPath (Join-Path $direct "部署前必读.txt") -Value $directNote -Encoding UTF8

$sourceNote = @'
APR App - 完整工程源码包

这是用于修改、GitHub 集成部署的源码：site/ 是发布目录，functions/ 是 Cloudflare Pages Functions。
公开发布前必须替换原站品牌、客服、追踪、联系方式和下载地址。
完整教程位于 GitHub 仓库的 CLOUDFLARE_DEPLOY_BEGINNER_GUIDE.md。
'@
Set-Content -LiteralPath (Join-Path $source "部署前必读.txt") -Value $sourceNote -Encoding UTF8

$directZip = Join-Path $output "aprapp-cloudflare-direct-$Version.zip"
$sourceZip = Join-Path $output "aprapp-cloudflare-source-$Version.zip"
Remove-Item -Force -ErrorAction SilentlyContinue $directZip, $sourceZip
Compress-Archive -Path (Join-Path $direct "*") -DestinationPath $directZip -CompressionLevel Optimal
Compress-Archive -Path (Join-Path $source "*") -DestinationPath $sourceZip -CompressionLevel Optimal
Remove-Item -Recurse -Force $stage
Write-Output $directZip
Write-Output $sourceZip
