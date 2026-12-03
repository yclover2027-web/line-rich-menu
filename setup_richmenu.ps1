# ============================================
# クローバー薬局 本店 リッチメニュー設定スクリプト
# LINE Messaging API (PowerShell版)
# ============================================

# === 設定 ===
# LINEの合鍵（チャネルアクセストークン）はファイルに書かず、実行前に設定した
# 環境変数 LINE_CHANNEL_ACCESS_TOKEN から読み込みます（GitHubで誰でも見られてしまうのを防ぐため）。
# 設定例: $env:LINE_CHANNEL_ACCESS_TOKEN = "（LINE Developersで発行したトークン）"
$CHANNEL_ACCESS_TOKEN = $env:LINE_CHANNEL_ACCESS_TOKEN
if (-not $CHANNEL_ACCESS_TOKEN) {
    Write-Host "環境変数 LINE_CHANNEL_ACCESS_TOKEN が設定されていません。README.md の手順を確認してください。" -ForegroundColor Red
    exit 1
}
$IMAGE_FILE = "richmenu_image.png"

# ============================================
# Step 1: リッチメニューを作成
# ============================================
Write-Host "=== Step 1: Rich Menu creating... ===" -ForegroundColor Cyan

$jsonBody = @'
{
  "size": { "width": 2500, "height": 1686 },
  "selected": true,
  "name": "Clover Pharmacy Rich Menu",
  "chatBarText": "Menu",
  "areas": [
    {
      "bounds": { "x": 0, "y": 0, "width": 833, "height": 843 },
      "action": { "type": "message", "label": "Hours", "text": "営業時間" }
    },
    {
      "bounds": { "x": 833, "y": 0, "width": 834, "height": 843 },
      "action": { "type": "uri", "label": "Blog", "uri": "https://note.com/cloverph/n/n026e4082b6b0" }
    },
    {
      "bounds": { "x": 1667, "y": 0, "width": 833, "height": 843 },
      "action": { "type": "uri", "label": "Instagram", "uri": "https://www.instagram.com/cloverph.5319/" }
    },
    {
      "bounds": { "x": 0, "y": 843, "width": 833, "height": 843 },
      "action": { "type": "message", "label": "Prescription", "text": "処方箋予約" }
    },
    {
      "bounds": { "x": 833, "y": 843, "width": 834, "height": 843 },
      "action": { "type": "uri", "label": "Guide", "uri": "https://note.com/cloverph/n/n221750ae6f4f" }
    },
    {
      "bounds": { "x": 1667, "y": 843, "width": 833, "height": 843 },
      "action": { "type": "uri", "label": "Info", "uri": "https://note.com/cloverph" }
    }
  ]
}
'@

$bodyBytes = [System.Text.Encoding]::UTF8.GetBytes($jsonBody)

try {
    $response = Invoke-RestMethod -Uri "https://api.line.me/v2/bot/richmenu" `
        -Method Post `
        -Headers @{ "Authorization" = "Bearer $CHANNEL_ACCESS_TOKEN"; "Content-Type" = "application/json" } `
        -Body $bodyBytes
    $RICHMENU_ID = $response.richMenuId
    Write-Host "Rich Menu ID: $RICHMENU_ID" -ForegroundColor Green
}
catch {
    Write-Host "Error: Failed to create rich menu." -ForegroundColor Red
    Write-Host $_.Exception.Message
    Write-Host "Response: $($_.ErrorDetails.Message)" -ForegroundColor Yellow
    exit 1
}

# ============================================
# Step 2: 画像をアップロード
# ============================================
Write-Host "=== Step 2: Uploading image... ===" -ForegroundColor Cyan

$imagePath = Join-Path $PSScriptRoot $IMAGE_FILE
if (-not (Test-Path $imagePath)) {
    Write-Host "Error: Image file '$IMAGE_FILE' not found." -ForegroundColor Red
    exit 1
}

$imageBytes = [System.IO.File]::ReadAllBytes($imagePath)

try {
    Invoke-RestMethod -Uri "https://api-data.line.me/v2/bot/richmenu/$RICHMENU_ID/content" `
        -Method Post `
        -Headers @{ "Authorization" = "Bearer $CHANNEL_ACCESS_TOKEN"; "Content-Type" = "image/png" } `
        -Body $imageBytes
    Write-Host "Image upload success!" -ForegroundColor Green
}
catch {
    Write-Host "Error: Image upload failed." -ForegroundColor Red
    Write-Host $_.Exception.Message
    exit 1
}

# ============================================
# Step 3: デフォルトリッチメニューに設定
# ============================================
Write-Host "=== Step 3: Setting as default... ===" -ForegroundColor Cyan

try {
    Invoke-RestMethod -Uri "https://api.line.me/v2/bot/user/all/richmenu/$RICHMENU_ID" `
        -Method Post `
        -Headers @{ "Authorization" = "Bearer $CHANNEL_ACCESS_TOKEN" }
    Write-Host "Default rich menu set!" -ForegroundColor Green
}
catch {
    Write-Host "Error: Failed to set default." -ForegroundColor Red
    Write-Host $_.Exception.Message
    exit 1
}

Write-Host ""
Write-Host "============================================" -ForegroundColor Green
Write-Host "Done! Rich Menu ID: $RICHMENU_ID" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Green
