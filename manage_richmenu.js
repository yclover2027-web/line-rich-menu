// リッチメニュー状態確認 & 古いメニュー削除ツール
const https = require('https');
// LINEの合鍵（チャネルアクセストークン）はファイルに書かず、実行前にPowerShellで設定した
// 環境変数 LINE_CHANNEL_ACCESS_TOKEN から読み込みます（GitHubで誰でも見られてしまうのを防ぐため）。
// 設定例: $env:LINE_CHANNEL_ACCESS_TOKEN = "（LINE Developersで発行したトークン）"
const TOKEN = process.env.LINE_CHANNEL_ACCESS_TOKEN;
if (!TOKEN) {
  console.error('環境変数 LINE_CHANNEL_ACCESS_TOKEN が設定されていません。README.md の手順を確認してください。');
  process.exit(1);
}

function req(method, path) {
  return new Promise((resolve, reject) => {
    const r = https.request({ hostname: 'api.line.me', path, method, headers: { 'Authorization': 'Bearer ' + TOKEN } }, (res) => {
      let d = ''; res.on('data', c => d += c); res.on('end', () => resolve({ status: res.statusCode, body: d }));
    });
    r.on('error', reject); r.end();
  });
}

async function main() {
  // 全リッチメニュー取得
  const listRes = await req('GET', '/v2/bot/richmenu/list');
  const menus = JSON.parse(listRes.body).richmenus || [];
  console.log("=== All Rich Menus ===");
  menus.forEach((m, i) => console.log(`${i + 1}. ${m.richMenuId} | ${m.name}`));

  // デフォルト確認
  const defRes = await req('GET', '/v2/bot/user/all/richmenu');
  console.log("\n=== Default Rich Menu ===");
  console.log(defRes.status, defRes.body);

  // 古いメニューを削除（デフォルト以外）
  const action = process.argv[2];
  if (action === 'cleanup') {
    let defaultId = '';
    try { defaultId = JSON.parse(defRes.body).richMenuId; } catch(e) {}
    console.log("\nDefault ID:", defaultId);
    
    for (const m of menus) {
      if (m.richMenuId !== defaultId) {
        console.log(`Deleting: ${m.richMenuId}...`);
        const del = await req('DELETE', `/v2/bot/richmenu/${m.richMenuId}`);
        console.log("  Result:", del.status);
      } else {
        console.log(`Keeping (default): ${m.richMenuId}`);
      }
    }
    console.log("\nCleanup done!");
  } else {
    console.log("\nTo cleanup old menus, run: node manage_richmenu.js cleanup");
  }
}
main();
