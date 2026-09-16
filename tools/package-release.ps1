param([string]$Version = "v1.0.0-baseline")

$ErrorActionPreference = "Stop"
if ($Version -notmatch '^v[0-9][A-Za-z0-9.-]*$') { throw "Version must be a safe version label." }
$project = Split-Path -Parent $PSScriptRoot
& node (Join-Path $project "tools\build-release-worker.mjs") --check
if ($LASTEXITCODE -ne 0) { throw "Release worker is stale. Run npm run build:worker before packaging." }
$output = Join-Path $project "release-assets"
$stage = Join-Path ([System.IO.Path]::GetTempPath()) ("aprapp-release-" + [guid]::NewGuid())
$direct = Join-Path $stage "direct"
$source = Join-Path $stage "source"

New-Item -ItemType Directory -Force -Path $output, $direct, $source | Out-Null
Copy-Item -Recurse -Force (Join-Path $project "site\*") $direct
Copy-Item -Force (Join-Path $project "tools\release-worker.js") (Join-Path $direct "_worker.js")
Copy-Item -Recurse -Force (Join-Path $project "site") $source
Copy-Item -Recurse -Force (Join-Path $project "functions") $source
Copy-Item -Force (Join-Path $project "package.json") $source
Copy-Item -Force (Join-Path $project "package-lock.json") $source
New-Item -ItemType Directory -Path (Join-Path $source "vps") | Out-Null
foreach ($vpsFile in @("server.mjs", "config.env.example", "aprapp.service", "nginx.conf.example")) {
    Copy-Item -LiteralPath (Join-Path $project "vps\$vpsFile") -Destination (Join-Path $source "vps")
}
New-Item -ItemType Directory -Path (Join-Path $source "tools") | Out-Null
foreach ($testFile in @("test-vps-server.mjs", "test-vps-compatibility.mjs", "test-forms.mjs", "build-release-worker.mjs", "e2e-acceptance.mjs", "release-worker.js")) {
    Copy-Item -LiteralPath (Join-Path $project "tools\$testFile") -Destination (Join-Path $source "tools")
}
Copy-Item -Force (Join-Path $project "README.md") $source
Copy-Item -Path (Join-Path $project "*.md") -Destination $source
Copy-Item -Recurse -LiteralPath (Join-Path $project "REPORTS") -Destination (Join-Path $source "REPORTS")
Copy-Item -Recurse -LiteralPath (Join-Path $project "tools\lib") -Destination (Join-Path $source "tools\lib")

$directNote = @'
APR App - Cloudflare Pages 直接上传包

1. 解压后可直接上传这里的全部内容到 Cloudflare Pages。
2. ZIP 根目录已直接包含 index.html 和 _worker.js，不要再套一层文件夹。
3. 表单启用前，替换 HTML 中的 YOUR_TURNSTILE_SITE_KEY。
4. 在 Cloudflare 项目设置中添加 TURNSTILE_SECRET_KEY，以及 Telegram 或 Resend 密钥。
5. 当前已使用官方原生 Crisp；公开发布前仍须确认 Website ID 属于你的工作区，并替换原站品牌、追踪、联系方式和下载地址。
完整小白教程请查看 GitHub 仓库的 CLOUDFLARE_DEPLOY_BEGINNER_GUIDE.md。
'@
Set-Content -LiteralPath (Join-Path $direct "部署前必读.txt") -Value $directNote -Encoding UTF8

$sourceNote = @'
APR App - 完整工程源码包

这是用于修改、GitHub 集成部署的源码：site/ 是发布目录，functions/ 是 Cloudflare Pages Functions。
VPS 请使用 vps/server.mjs，按仓库 VPS_DEPLOY_BEGINNER_GUIDE.md 配置 Node、Nginx 和服务器密钥。
当前已使用官方原生 Crisp；公开发布前仍须确认 Website ID 属于你的工作区，并替换原站品牌、追踪、联系方式和下载地址。
完整教程位于 GitHub 仓库的 CLOUDFLARE_DEPLOY_BEGINNER_GUIDE.md。
'@
Set-Content -LiteralPath (Join-Path $source "部署前必读.txt") -Value $sourceNote -Encoding UTF8

$directZip = Join-Path $output "aprapp-cloudflare-direct-$Version.zip"
$sourceZip = Join-Path $output "aprapp-cloudflare-source-$Version.zip"
if ((Test-Path -LiteralPath $directZip) -or (Test-Path -LiteralPath $sourceZip)) {
    throw "Archive already exists. Use a new version; existing downloads will not be overwritten."
}
Compress-Archive -Path (Join-Path $direct "*") -DestinationPath $directZip -CompressionLevel Optimal
Compress-Archive -Path (Join-Path $source "*") -DestinationPath $sourceZip -CompressionLevel Optimal
$resolvedStage = (Resolve-Path -LiteralPath $stage).Path
$resolvedTemp = [System.IO.Path]::GetFullPath([System.IO.Path]::GetTempPath()).TrimEnd('\', '/')
if ((Split-Path -Parent $resolvedStage) -ne $resolvedTemp -or (Split-Path -Leaf $resolvedStage) -notlike 'aprapp-release-*') {
    throw "Refusing cleanup outside the exact release temporary directory."
}
Remove-Item -LiteralPath $resolvedStage -Recurse -Force
Write-Output $directZip
Write-Output $sourceZip
