#!/bin/bash
# ============================================
# クローバー薬局 本店 リッチメニュー設定スクリプト
# LINE Messaging API を使用
# ============================================

# === 設定 ===
# ★★★ ここにチャネルアクセストークンを入力してください ★★★
CHANNEL_ACCESS_TOKEN="YOUR_CHANNEL_ACCESS_TOKEN_HERE"

# リッチメニュー画像ファイル（同じフォルダに置いてください）
IMAGE_FILE="richmenu_image.png"

# ============================================
# Step 1: リッチメニューを作成
# ============================================
echo "=== Step 1: リッチメニュー作成中... ==="

RICHMENU_ID=$(curl -s -X POST https://api.line.me/v2/bot/richmenu \
  -H "Authorization: Bearer ${CHANNEL_ACCESS_TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{
  "size": {
    "width": 2500,
    "height": 1686
  },
  "selected": true,
  "name": "クローバー薬局 本店 リッチメニュー",
  "chatBarText": "メニューを開く",
  "areas": [
    {
      "bounds": { "x": 0, "y": 0, "width": 833, "height": 843 },
      "action": {
        "type": "message",
        "label": "営業時間",
        "text": "営業時間"
      }
    },
    {
      "bounds": { "x": 833, "y": 0, "width": 834, "height": 843 },
      "action": {
        "type": "uri",
        "label": "クローバー薬局 本店",
        "uri": "https://note.com/cloverph/n/n026e4082b6b0"
      }
    },
    {
      "bounds": { "x": 1667, "y": 0, "width": 833, "height": 843 },
      "action": {
        "type": "uri",
        "label": "Instagram",
        "uri": "https://www.instagram.com/cloverph.5319/"
      }
    },
    {
      "bounds": { "x": 0, "y": 843, "width": 833, "height": 843 },
      "action": {
        "type": "message",
        "label": "処方箋予約",
        "text": "処方箋予約"
      }
    },
    {
      "bounds": { "x": 833, "y": 843, "width": 834, "height": 843 },
      "action": {
        "type": "uri",
        "label": "処方箋予約説明書",
        "uri": "https://note.com/cloverph/n/n221750ae6f4f"
      }
    },
    {
      "bounds": { "x": 1667, "y": 843, "width": 833, "height": 843 },
      "action": {
        "type": "uri",
        "label": "情報発信してます 見てね♪",
        "uri": "https://note.com/cloverph"
      }
    }
  ]
}' | jq -r '.richMenuId')

echo "リッチメニューID: ${RICHMENU_ID}"

if [ "${RICHMENU_ID}" = "null" ] || [ -z "${RICHMENU_ID}" ]; then
  echo "エラー: リッチメニューの作成に失敗しました。チャネルアクセストークンを確認してください。"
  exit 1
fi

# ============================================
# Step 2: 画像をアップロード
# ============================================
echo "=== Step 2: 画像アップロード中... ==="

UPLOAD_RESULT=$(curl -s -o /dev/null -w "%{http_code}" -X POST \
  "https://api-data.line.me/v2/bot/richmenu/${RICHMENU_ID}/content" \
  -H "Authorization: Bearer ${CHANNEL_ACCESS_TOKEN}" \
  -H "Content-Type: image/png" \
  -T "${IMAGE_FILE}")

if [ "${UPLOAD_RESULT}" = "200" ]; then
  echo "画像アップロード成功！"
else
  echo "エラー: 画像アップロード失敗 (HTTP ${UPLOAD_RESULT})"
  exit 1
fi

# ============================================
# Step 3: デフォルトリッチメニューに設定
# ============================================
echo "=== Step 3: デフォルトリッチメニューに設定中... ==="

DEFAULT_RESULT=$(curl -s -o /dev/null -w "%{http_code}" -X POST \
  "https://api.line.me/v2/bot/user/all/richmenu/${RICHMENU_ID}" \
  -H "Authorization: Bearer ${CHANNEL_ACCESS_TOKEN}")

if [ "${DEFAULT_RESULT}" = "200" ]; then
  echo "デフォルトリッチメニュー設定成功！"
else
  echo "エラー: デフォルト設定失敗 (HTTP ${DEFAULT_RESULT})"
  exit 1
fi

echo ""
echo "============================================"
echo "✅ リッチメニューの設定が完了しました！"
echo "リッチメニューID: ${RICHMENU_ID}"
echo "============================================"
