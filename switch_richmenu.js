// ============================================
// リッチメニュー切り替えツール
// 使い方:
//   node switch_richmenu.js new    ← 新リッチメニュー（API版）に切り替え
//   node switch_richmenu.js old    ← 元のリッチメニュー（LINE公式管理画面版）に戻す
//   node switch_richmenu.js status ← 現在の状態を確認
// ============================================

const https = require('https');
const TOKEN = "FZi49uBEagts6XA1ewmpt5NBsmHiVi9firJ8q8/tLnqFXJ7d2h9qsk9SwTIKp2hN/nm4p0QwkvwmY23KbRh9AEnJMbdGXPOv/PEWPUjijZfF3iN6X104vF2jF6jEIQ9/HwODqKz+9YOBmKtNimsyEwdB04t89/1O/w1cDnyilFU=";

function req(method, hostname, path) {
  return new Promise((resolve, reject) => {
    const r = https.request({ hostname, path, method, headers: { 'Authorization': 'Bearer ' + TOKEN } }, (res) => {
      let d = ''; res.on('data', c => d += c);
      res.on('end', () => resolve({ status: res.statusCode, body: d }));
    });
    r.on('error', reject);
    r.end();
  });
}

async function main() {
  const action = process.argv[2];

  if (!action || !['new', 'old', 'status'].includes(action)) {
    console.log("Usage:");
    console.log("  node switch_richmenu.js new    ... New menu (API)");
    console.log("  node switch_richmenu.js old    ... Old menu (LINE Manager)");
    console.log("  node switch_richmenu.js status ... Check current state");
    return;
  }

  // 現在のデフォルト確認
  const defRes = await req('GET', 'api.line.me', '/v2/bot/user/all/richmenu');
  let currentDefault = null;
  try { currentDefault = JSON.parse(defRes.body).richMenuId; } catch (e) {}

  // API作成メニュー一覧
  const listRes = await req('GET', 'api.line.me', '/v2/bot/richmenu/list');
  const menus = JSON.parse(listRes.body).richmenus || [];

  if (action === 'status') {
    console.log("=== Current Status ===");
    if (currentDefault) {
      console.log("API default is SET:", currentDefault);
      console.log("-> New rich menu (API) is active");
    } else {
      console.log("API default is NOT set");
      console.log("-> Old rich menu (LINE Manager) is active");
    }
    console.log("\nAPI rich menus:", menus.length);
    menus.forEach((m, i) => console.log(`  ${i + 1}. ${m.richMenuId} | ${m.name}`));
    return;
  }

  if (action === 'new') {
    // 新メニューに切り替え
    if (menus.length === 0) {
      console.log("ERROR: No API rich menu found. Run setup_richmenu.js first.");
      return;
    }
    const menuId = menus[menus.length - 1].richMenuId; // 最新のメニュー
    console.log("Setting new menu as default:", menuId);
    const setRes = await req('POST', 'api.line.me', `/v2/bot/user/all/richmenu/${menuId}`);
    if (setRes.status === 200) {
      console.log("Done! New rich menu is now active.");
    } else {
      console.log("ERROR:", setRes.status, setRes.body);
    }
    return;
  }

  if (action === 'old') {
    // 元のメニューに戻す（APIデフォルトを解除）
    if (!currentDefault) {
      console.log("Already showing old menu (no API default set).");
      return;
    }
    console.log("Removing API default...");
    const delRes = await req('DELETE', 'api.line.me', '/v2/bot/user/all/richmenu');
    if (delRes.status === 200) {
      console.log("Done! Old rich menu (LINE Manager) is now active.");
    } else {
      console.log("ERROR:", delRes.status, delRes.body);
    }
    return;
  }
}

main();
