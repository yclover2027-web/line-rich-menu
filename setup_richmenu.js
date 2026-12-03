// ============================================
// クローバー薬局 本店 リッチメニュー設定スクリプト
// LINE Messaging API (Node.js版)
// ============================================

const https = require('https');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

// === 設定 ===
// LINEの合鍵（チャネルアクセストークン）はファイルに書かず、実行前にPowerShellで設定した
// 環境変数 LINE_CHANNEL_ACCESS_TOKEN から読み込みます（GitHubで誰でも見られてしまうのを防ぐため）。
// 設定例: $env:LINE_CHANNEL_ACCESS_TOKEN = "（LINE Developersで発行したトークン）"
const CHANNEL_ACCESS_TOKEN = process.env.LINE_CHANNEL_ACCESS_TOKEN;
if (!CHANNEL_ACCESS_TOKEN) {
  console.error('環境変数 LINE_CHANNEL_ACCESS_TOKEN が設定されていません。README.md の手順を確認してください。');
  process.exit(1);
}
const IMAGE_FILE = "richmenu_image.png";

// リッチメニュー定義
const richMenuBody = {
  size: { width: 2500, height: 1686 },
  selected: true,
  name: "Clover Pharmacy Rich Menu",
  chatBarText: "Menu",
  areas: [
    {
      bounds: { x: 0, y: 0, width: 833, height: 843 },
      action: { type: "message", label: "Hours", text: "\u55b6\u696d\u6642\u9593" }
    },
    {
      bounds: { x: 833, y: 0, width: 834, height: 843 },
      action: { type: "uri", label: "Blog", uri: "https://note.com/cloverph/n/n026e4082b6b0" }
    },
    {
      bounds: { x: 1667, y: 0, width: 833, height: 843 },
      action: { type: "uri", label: "Instagram", uri: "https://www.instagram.com/cloverph.5319/" }
    },
    {
      bounds: { x: 0, y: 843, width: 833, height: 843 },
      action: { type: "message", label: "Prescription", text: "\u51e6\u65b9\u7b8b\u4e88\u7d04" }
    },
    {
      bounds: { x: 833, y: 843, width: 834, height: 843 },
      action: { type: "uri", label: "Guide", uri: "https://note.com/cloverph/n/n221750ae6f4f" }
    },
    {
      bounds: { x: 1667, y: 843, width: 833, height: 843 },
      action: { type: "uri", label: "Info", uri: "https://note.com/cloverph" }
    }
  ]
};

// --- Helper: HTTPS リクエスト ---
function request(options, body) {
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        resolve({ statusCode: res.statusCode, body: data });
      });
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

async function main() {
  try {
    // Step 1: リッチメニュー作成
    console.log("=== Step 1: Creating rich menu... ===");
    const jsonBody = JSON.stringify(richMenuBody);

    const createRes = await request({
      hostname: 'api.line.me',
      path: '/v2/bot/richmenu',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${CHANNEL_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(jsonBody)
      }
    }, jsonBody);

    console.log("Response:", createRes.statusCode, createRes.body);

    if (createRes.statusCode !== 200) {
      console.error("ERROR: Failed to create rich menu.");
      process.exit(1);
    }

    const richMenuId = JSON.parse(createRes.body).richMenuId;
    console.log("Rich Menu ID:", richMenuId);

    // Step 2: 画像を圧縮してアップロード
    console.log("\n=== Step 2: Processing & uploading image... ===");
    const imagePath = path.join(__dirname, IMAGE_FILE);

    if (!fs.existsSync(imagePath)) {
      console.error(`ERROR: Image file '${IMAGE_FILE}' not found.`);
      process.exit(1);
    }

    // 画像を2500x1686にリサイズし、JPEG圧縮で1MB以下に
    let imageData = await sharp(imagePath)
      .resize(2500, 1686, { fit: 'fill' })
      .jpeg({ quality: 80 })
      .toBuffer();

    console.log("Compressed image size:", (imageData.length / 1024 / 1024).toFixed(2), "MB");

    // まだ大きい場合はさらに圧縮
    if (imageData.length > 1024 * 1024) {
      imageData = await sharp(imagePath)
        .resize(2500, 1686, { fit: 'fill' })
        .jpeg({ quality: 60 })
        .toBuffer();
      console.log("Re-compressed image size:", (imageData.length / 1024 / 1024).toFixed(2), "MB");
    }

    if (imageData.length > 1024 * 1024) {
      imageData = await sharp(imagePath)
        .resize(2500, 1686, { fit: 'fill' })
        .jpeg({ quality: 40 })
        .toBuffer();
      console.log("Final compressed image size:", (imageData.length / 1024 / 1024).toFixed(2), "MB");
    }

    const uploadRes = await request({
      hostname: 'api-data.line.me',
      path: `/v2/bot/richmenu/${richMenuId}/content`,
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${CHANNEL_ACCESS_TOKEN}`,
        'Content-Type': 'image/jpeg',
        'Content-Length': imageData.length
      }
    }, imageData);

    console.log("Upload response:", uploadRes.statusCode, uploadRes.body);

    if (uploadRes.statusCode !== 200) {
      console.error("ERROR: Image upload failed.");
      process.exit(1);
    }
    console.log("Image upload success!");

    // Step 3: デフォルトリッチメニュー設定
    console.log("\n=== Step 3: Setting as default... ===");

    const defaultRes = await request({
      hostname: 'api.line.me',
      path: `/v2/bot/user/all/richmenu/${richMenuId}`,
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${CHANNEL_ACCESS_TOKEN}`,
        'Content-Length': 0
      }
    });

    console.log("Default response:", defaultRes.statusCode, defaultRes.body);

    if (defaultRes.statusCode !== 200) {
      console.error("ERROR: Failed to set default.");
      process.exit(1);
    }

    console.log("\n============================================");
    console.log("DONE! Rich Menu ID:", richMenuId);
    console.log("============================================");

  } catch (err) {
    console.error("Error:", err.message);
    process.exit(1);
  }
}

main();
