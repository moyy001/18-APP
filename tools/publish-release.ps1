param(
  [string]$Owner = "moyy001",
  [string]$Repository = "aprapp-clone",
  [string]$Tag = "v1.0.0-baseline"
)

$ErrorActionPreference = "Stop"
$project = Split-Path -Parent $PSScriptRoot
$credentialInput = "protocol=https`nhost=github.com`n`n"
$credentialLines = $credentialInput | git credential fill
$credential = @{}
foreach ($line in $credentialLines) {
  if ($line -match "^([^=]+)=(.*)$") { $credential[$matches[1]] = $matches[2] }
}
if (-not $credential.password) { throw "没有找到 GitHub 登录凭据。" }

$headers = @{
  Authorization = "Bearer $($credential.password)"
  Accept = "application/vnd.github+json"
  "X-GitHub-Api-Version" = "2022-11-28"
}
$body = @{
  tag_name = $Tag
  target_commitish = "main"
  name = "APR App Cloudflare 可部署版 $Tag"
  body = @"
## 下载说明

- ``aprapp-cloudflare-direct-$Tag.zip``：解压后将根目录内容直接上传到 Cloudflare Pages，内含 ``_worker.js`` 表单后台。
- ``aprapp-cloudflare-source-$Tag.zip``：完整工程源码，适合 GitHub 集成、Wrangler 部署和二次修改。

本版本已删除原站 Premium 模板遗留的 Tawk.to，在线客服统一使用 Crisp。

## 部署前必须做

配置 Turnstile Site Key/Secret，并按需配置 Telegram 或 Resend 邮箱通知。

> 重要：这是原站保真基线版。公开发布前必须替换原站品牌、客服账号、追踪代码、联系方式、应用入口和下载地址。详细步骤见仓库 ``CLOUDFLARE_DEPLOY_BEGINNER_GUIDE.md``。
"@
  draft = $false
  prerelease = $false
} | ConvertTo-Json

$release = Invoke-RestMethod -Method Post -Uri "https://api.github.com/repos/$Owner/$Repository/releases" -Headers $headers -Body $body -ContentType "application/json"
$assets = @(
  Join-Path $project "release-assets\aprapp-cloudflare-direct-$Tag.zip"
  Join-Path $project "release-assets\aprapp-cloudflare-source-$Tag.zip"
)
foreach ($asset in $assets) {
  $name = [Uri]::EscapeDataString((Split-Path -Leaf $asset))
  Invoke-RestMethod -Method Post -Uri "https://uploads.github.com/repos/$Owner/$Repository/releases/$($release.id)/assets?name=$name" -Headers $headers -InFile $asset -ContentType "application/zip" | Out-Null
}
Write-Output $release.html_url
