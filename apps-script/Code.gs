/**
 * 年末電子信：領取追蹤（Google Apps Script）
 *
 * 用法：整段貼進試算表的「擴充功能 → Apps Script」，先執行一次 setup，再部署成網頁應用程式。
 *
 * 分頁：
 *   名單：A 欄信件 ID、B 欄名字（你從 信件名單.local.tsv 貼進來），C～E 欄自動計算
 *   紀錄：每次開信／回報寫一列（時間、信件 ID、事件）
 *   回禮：朋友放進「回禮區」的塗鴉／卡片（公開）。想隱藏哪一筆，把「顯示」欄改成 FALSE 就好
 *          「版面」欄記的是這份回禮長什麼樣子、擺在房間哪裡，由網頁自動維護，不要手動改
 *   悄悄話：朋友寫給你的話（只有你看得到）
 *   密碼：每位朋友的密碼、通關密語（由編輯器按「存檔並加密」時自動寫入，需要管理金鑰）
 *
 * 大廳（只有你看得到）：網站網址後面加 /lobby.html，輸入管理金鑰，就能看所有悄悄話、回禮和領取狀態。
 *
 * 第一次使用：依序執行 setup → makeAdminKey → setWallCode，然後部署。makeAdminKey 會在「執行記錄」印出管理金鑰，
 * 複製到編輯器的「試算表同步設定」。
 *
 * ⚠ 之後更新程式碼時，只要「貼上新程式碼 → 儲存 → 重新部署」就好。
 *   不要再執行 setup（它會重建公式欄），也絕對不要再執行 makeAdminKey
 *   （會換一把新金鑰，編輯器那邊就同步不上去了）。
 *
 * 回禮的圖片會存進你的 Google 雲端硬碟「年末信回禮」資料夾（設成知道連結的人可檢視），所以第一次要授權雲端硬碟。
 */

var LIST = '名單';
var LOG = '紀錄';
var WALL = '回禮';
var WHISPER = '悄悄話';
var FOLDER = '年末信回禮';
var PASS = '密碼';
// 網友的回禮要輸入這組碼才看得到內容和照片。
// 這組碼「不寫在程式碼裡」，因為這個檔案在公開的 GitHub repo 上，寫在這裡等於公告。
// 改成存在 Apps Script 自己的「指令碼屬性」，執行一次 setWallCode() 就會設定好。
function wallCode() {
  return PropertiesService.getScriptProperties().getProperty('WALL_CODE') || '';
}

/** 設定回禮區的解鎖碼。把下面的 '0000' 換成你要的四位數，執行一次，然後把它改回 '0000' 再存檔。 */
function setWallCode() {
  var code = '0000'; // ← 改成你要的碼，執行完記得改回來
  PropertiesService.getScriptProperties().setProperty('WALL_CODE', code);
  Logger.log('解鎖碼已設定為：' + code + '（這行只會出現在你自己的執行記錄裡）');
}
var EVENTS = ['opened', 'received', 'finished', 'gift', 'wall', 'whisper', 'move'];

/** 第一次使用時手動執行一次：建立兩個分頁、標題列和自動計算的公式 */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  var log = ss.getSheetByName(LOG) || ss.insertSheet(LOG);
  log.getRange('A1:C1').setValues([['時間', '信件 ID', '事件']]).setFontWeight('bold');
  log.setFrozenRows(1);
  log.getRange('A:A').setNumberFormat('yyyy-mm-dd hh:mm:ss');

  var list = ss.getSheetByName(LIST) || ss.insertSheet(LIST, 0);
  // 重新建立公式欄。A、B 欄（信件 ID、名字）和 J 欄（性質）要保留，
  // 不然每跑一次 setup，你標好的「網友」就會整欄被清掉，回禮的鎖也會跟著失效。
  list.getRange('C1:I').clearContent();
  list.getRange('K1:L').clearContent();
  list.getRange('A1:H1').setValues([['信件 ID', '名字', '已開信', '看完卡片', '拆了禮物', '回禮數', '悄悄話數', '狀態']]).setFontWeight('bold');
  list.getRange('J1').setValue('性質').setFontWeight('bold'); // real＝現實朋友，online＝網友（回禮會上鎖）
  list.setFrozenRows(1);
  var count = function (sheet, evt) {
    return '=ARRAYFORMULA(IF(A2:A="","",IF(COUNTIFS(\'' + LOG + '\'!B:B,A2:A,\'' + LOG + '\'!C:C,"' + evt + '")>0,"✅","")))';
  };
  list.getRange('C2').setFormula(count(LOG, 'opened'));
  list.getRange('D2').setFormula(count(LOG, 'finished'));
  list.getRange('E2').setFormula(count(LOG, 'gift'));
  list.getRange('F2').setFormula('=ARRAYFORMULA(IF(A2:A="","",COUNTIFS(\'' + WALL + '\'!B:B,A2:A)))');
  list.getRange('G2').setFormula('=ARRAYFORMULA(IF(A2:A="","",COUNTIFS(\'' + WHISPER + '\'!B:B,A2:A)))');
  list.getRange('H2').setFormula(
    '=ARRAYFORMULA(IF(A2:A="","",IF(E2:E="✅","拆了禮物",IF(D2:D="✅","看完卡片",IF(C2:C="✅","已開信","未領取")))))');
  list.getRange('L1:M1').setValues([['總覽', '']]).setFontWeight('bold');
  list.getRange('L2:M6').setValues([
    ['總共幾封', '=COUNTA(A2:A)'],
    ['已開信', '=COUNTIF(C2:C,"✅")'],
    ['看完卡片', '=COUNTIF(D2:D,"✅")'],
    ['拆了禮物', '=COUNTIF(E2:E,"✅")'],
    ['未領取', '=COUNTIF(H2:H,"未領取")'],
  ]);
  list.setColumnWidth(1, 140);

  var pass = ss.getSheetByName(PASS) || ss.insertSheet(PASS);
  pass.getRange('A1:F1').setValues([['名字', '密碼', '通關密語', '小禮物', '卡片頁數', '信件 ID（前 12 碼）']]).setFontWeight('bold');
  pass.setFrozenRows(1);
  pass.getRange('B:B').setFontFamily('Courier New'); // 密碼用等寬字體，容易分清楚 0/O、l/1

  var wall = ss.getSheetByName(WALL) || ss.insertSheet(WALL);
  wall.getRange('A1:G1').setValues([['時間', '信件 ID', '暱稱', '想說的話', '圖片（JSON）', '顯示', '版面（JSON，別手動改）']]).setFontWeight('bold');
  wall.setFrozenRows(1);
  var whisper = ss.getSheetByName(WHISPER) || ss.insertSheet(WHISPER);
  whisper.getRange('A1:D1').setValues([['時間', '信件 ID', '名字', '悄悄話']]).setFontWeight('bold');
  whisper.setFrozenRows(1);
  getFolder(); // 順便建立雲端硬碟資料夾並請你授權

  var sheet1 = ss.getSheetByName('工作表1') || ss.getSheetByName('Sheet1');
  if (sheet1 && sheet1.getLastRow() === 0 && ss.getSheets().length > 2) ss.deleteSheet(sheet1);
}

/** 網頁送來的紀錄 */
function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    if (data.event === 'sync') return syncAll(data);
    if (data.event === 'move') return moveGifts(SpreadsheetApp.getActiveSpreadsheet(), data); // 編輯器按「存檔並加密」時送來的名單和密碼（要管理金鑰）
    var id = String(data.id || '');
    var event = String(data.event || '');

    // 防灌假資料：格式不對、事件不對、或不在名單裡的 ID 一律丟棄
    if (!/^[0-9a-f]{64}$/.test(id) || EVENTS.indexOf(event) === -1) return reply('ignored');
    var list = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(LIST);
    var last = list.getLastRow();
    if (last < 2) return reply('ignored');
    var ids = list.getRange(2, 1, last - 1, 1).getValues();
    var known = ids.some(function (row) { return String(row[0]).trim() === id; });
    if (!known) return reply('ignored');

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    if (event === 'wall') return saveWall(ss, id, data);
    if (event === 'move') return moveGifts(ss, data);
    if (event === 'whisper') return saveWhisper(ss, id, data, list);
    ss.getSheetByName(LOG).appendRow([new Date(), id, event]);
    return reply('ok');
  } catch (err) {
    return reply('error');
  }
}

/** 產生管理金鑰（只要執行一次；再執行會換新的，舊的就失效）。金鑰會印在「執行記錄」裡，複製到編輯器 */
function makeAdminKey() {
  var key = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  PropertiesService.getScriptProperties().setProperty('ADMIN_KEY', key);
  Logger.log('管理金鑰（整串複製，貼到編輯器的「試算表同步設定」）：\n' + key);
}

/** 把名單（信件 ID＋名字）和密碼寫進試算表。需要管理金鑰；金鑰不對一律拒絕 */
function syncAll(data) {
  var key = PropertiesService.getScriptProperties().getProperty('ADMIN_KEY');
  if (!key || String(data.key || '') !== key) return reply('forbidden');
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var friends = (data.friends || []).slice(0, 500);
  var ids = [];
  var circles = [];
  var rows = [];
  friends.forEach(function (f) {
    var id = String(f.id || '');
    if (!/^[0-9a-f]{64}$/.test(id)) return;
    ids.push([id, clip(f.name, 40)]);
    circles.push([f.circle === 'online' ? 'online' : 'real']);
    rows.push([clip(f.name, 40), clip(f.password, 8), clip(f.passphrase, 60), f.gift ? '有' : '', f.pages || '', id.slice(0, 12)]);
  });
  var list = ss.getSheetByName(LIST);
  list.getRange(2, 1, Math.max(1, list.getMaxRows() - 1), 2).clearContent();
  list.getRange(2, 10, Math.max(1, list.getMaxRows() - 1), 1).clearContent();
  if (ids.length) {
    list.getRange(2, 1, ids.length, 2).setValues(ids);
    list.getRange(2, 10, circles.length, 1).setValues(circles);
  }
  var pass = ss.getSheetByName(PASS);
  pass.getRange(2, 1, Math.max(1, pass.getMaxRows() - 1), 6).clearContent();
  if (rows.length) pass.getRange(2, 1, rows.length, 6).setValues(rows);
  return reply('ok:' + ids.length);
}

/** 回禮區：存圖片到雲端硬碟，寫一列到「回禮」分頁 */
function saveWall(ss, id, data) {
  var items = (data.items || []).slice(0, 8);
  if (!items.length) return reply('ignored');
  var saved = [];
  items.forEach(function (it, i) {
    var m = /^data:(image\/(?:webp|png|jpeg|gif));base64,([A-Za-z0-9+\/=]+)$/.exec(String(it.dataUrl || ''));
    if (!m || m[2].length > 4000000) return; // 格式不對或太大（約 3 MB）就略過
    var ext = m[1].split('/')[1];
    var blob = Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], id.slice(0, 8) + '-' + Date.now() + '-' + i + '.' + ext);
    var file = getFolder().createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    saved.push({ kind: it.kind === 'card' ? 'card' : 'doodle', url: 'https://lh3.googleusercontent.com/d/' + file.getId() });
  });
  if (!saved.length) return reply('ignored');
  var look = data.look || {};
  // 這份回禮是誰放的：名單上標成網友的，回禮就要上鎖
  var circle = 'real';
  var lrows = list.getRange(2, 1, Math.max(1, list.getLastRow() - 1), 10).getValues();
  lrows.forEach(function (r) { if (String(r[0]).trim() === id && String(r[9]) === 'online') circle = 'online'; });
  // 馬賽克縮圖：上鎖時只送這張（限制大小，太大就不存）
  var mo = String(look.mo || '');
  if (!/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+\/=]{1,4000}$/.test(mo)) mo = '';
  var meta = {
    uid: /^[0-9a-f-]{36}$/i.test(String(look.uid || '')) ? String(look.uid) : Utilities.getUuid(),
    type: ['box', 'ornament', 'sock', 'frame', 'wish', 'balloon', 'cracker'].indexOf(look.type) >= 0 ? look.type : 'box',
    season: look.season === 'ny' ? 'ny' : 'xmas',
    style: Math.max(0, Math.min(11, Number(look.style) || 0)),
    x: clamp01(look.x), y: clamp01(look.y),
    circle: circle, mo: mo,
  };
  ss.getSheetByName(WALL).appendRow([new Date(), id, clip(data.nick, 20), clip(data.text, 300), JSON.stringify(saved), true, JSON.stringify(meta)]);
  return reply('ok');
}

/** 悄悄話：連同名字寫進「悄悄話」分頁 */
function saveWhisper(ss, id, data, list) {
  var text = clip(data.text, 1000);
  if (!text) return reply('ignored');
  var rows = list.getRange(2, 1, list.getLastRow() - 1, 2).getValues();
  var name = '';
  rows.forEach(function (r) { if (String(r[0]).trim() === id) name = r[1]; });
  // 保險：同一封信在 5 分鐘內送來一模一樣的內容，當作是重複點了送出，只留第一筆
  var wsh = ss.getSheetByName(WHISPER);
  var last = wsh.getLastRow();
  if (last > 1) {
    var recent = wsh.getRange(Math.max(2, last - 19), 1, Math.min(20, last - 1), 4).getValues();
    for (var k = 0; k < recent.length; k++) {
      if (String(recent[k][1]).trim() === id && String(recent[k][3]) === text &&
          new Date() - new Date(recent[k][0]) < 5 * 60 * 1000) return reply('ok');
    }
  }
  // 朋友自己填了名字就用他填的；一封信多人共用時才分得出是誰
  var who = clip(data.name, 20);
  if (who && who !== name) name = who + '・' + name;
  else if (who) name = who;
  wsh.appendRow([new Date(), id, name, text]);
  return reply('ok');
}

/** 試算表不要把「=開頭」的字當公式執行（防公式注入），並限制長度 */
function clip(v, n) {
  var t = String(v || '').replace(/\s+/g, ' ').trim().slice(0, n);
  return /^[=+\-@]/.test(t) ? "'" + t : t;
}

function clamp01(v) {
  var n = Number(v);
  return isNaN(n) ? 0.5 : Math.max(0, Math.min(1, n));
}

/** 讀「版面」欄；舊資料沒有這欄就給預設值 */
function readMeta(cell, i) {
  try {
    var m = JSON.parse(cell);
    if (m && m.uid) return m;
  } catch (err) {}
  return { uid: 'old-' + i, type: 'box', style: i % 6, x: 0, y: 0, circle: 'real', mo: '', season: 'xmas' };
}

/** 搬動回禮的位置：朋友只能搬自己的（用信件 ID 比對），你用管理金鑰可以搬全部 */
function moveGifts(ss, data) {
  var moves = (data.moves || []).slice(0, 60);
  if (!moves.length) return reply('ignored');
  var adminKey = PropertiesService.getScriptProperties().getProperty('ADMIN_KEY');
  var isOwner = !!adminKey && String(data.key || '') === adminKey;
  var id = String(data.id || '');
  if (!isOwner && !/^[0-9a-f]{64}$/.test(id)) return reply('forbidden');

  var sh = ss.getSheetByName(WALL);
  if (!sh || sh.getLastRow() < 2) return reply('ignored');
  var n = sh.getLastRow() - 1;
  var rows = sh.getRange(2, 1, n, 7).getValues();
  var want = {};
  moves.forEach(function (m) { want[String(m.uid)] = m; });

  var changed = 0;
  for (var i = 0; i < n; i++) {
    var meta = readMeta(rows[i][6], i);
    var m = want[meta.uid];
    if (!m) continue;
    if (!isOwner && String(rows[i][1]).trim() !== id) continue; // 不是自己的就跳過
    meta.x = clamp01(m.x);
    meta.y = clamp01(m.y);
    sh.getRange(i + 2, 7).setValue(JSON.stringify(meta));
    changed++;
  }
  return reply('ok:' + changed);
}

function getFolder() {
  var it = DriveApp.getFoldersByName(FOLDER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER);
}

/** 只有你看得到的大廳：要帶管理金鑰，回傳悄悄話、所有回禮（含被隱藏的）、每個人的領取狀態 */
function lobbyData(key) {
  var saved = PropertiesService.getScriptProperties().getProperty('ADMIN_KEY');
  if (!saved || key !== saved) return { error: 'forbidden' };
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var rows = function (name, cols) {
    var sh = ss.getSheetByName(name);
    if (!sh || sh.getLastRow() < 2) return [];
    return sh.getRange(2, 1, sh.getLastRow() - 1, cols).getValues();
  };
  var nameOf = {};
  rows(LIST, 2).forEach(function (r) { nameOf[String(r[0]).trim()] = r[1]; });

  var whispers = rows(WHISPER, 4).map(function (r) {
    return { time: new Date(r[0]).getTime(), name: r[2] || nameOf[String(r[1]).trim()] || '', text: r[3] };
  });
  var gifts = rows(WALL, 7).map(function (r, i) {
    var items = [];
    try { items = JSON.parse(r[4]); } catch (err) {}
    var meta = readMeta(r[6], i);
    return {
      time: new Date(r[0]).getTime(),
      who: nameOf[String(r[1]).trim()] || '',
      nick: r[2], text: r[3], items: items,
      hidden: r[5] === false || String(r[5]).toUpperCase() === 'FALSE',
      uid: meta.uid, type: meta.type, style: meta.style, x: meta.x, y: meta.y, season: meta.season || 'xmas',
    };
  });
  var people = rows(LIST, 8).map(function (r) {
    return { name: r[1], opened: r[2] === '✅', finished: r[3] === '✅', gift: r[4] === '✅', gifts: r[5], whispers: r[6], status: r[7] };
  });
  whispers.sort(function (a, b) { return b.time - a.time; });
  gifts.sort(function (a, b) { return b.time - a.time; });
  return { whispers: whispers, gifts: gifts, people: people };
}

/** 網址後面加 ?action=wall：回傳回禮區（不含信件 ID）。加 ?action=lobby&key=… 則是只有你看得到的大廳 */
function doGet(e) {
  if (e && e.parameter && e.parameter.action === 'lobby') {
    return ContentService.createTextOutput(JSON.stringify(lobbyData(String(e.parameter.key || '')))).setMimeType(ContentService.MimeType.JSON);
  }
  if (e && e.parameter && e.parameter.action === 'wall') {
    var wc = wallCode();
    var unlocked = !!wc && String(e.parameter.code || '') === wc;
    var ss2 = SpreadsheetApp.getActiveSpreadsheet();
    var sh = ss2.getSheetByName(WALL);
    // 每次讀取都看名單上「現在」的設定，所以你之後把某人改成網友，他以前放的回禮也會跟著鎖起來
    var circleOf = {};
    var lsh = ss2.getSheetByName(LIST);
    if (lsh && lsh.getLastRow() > 1) {
      lsh.getRange(2, 1, lsh.getLastRow() - 1, 10).getValues().forEach(function (r) {
        if (r[0]) circleOf[String(r[0]).trim()] = String(r[9]) === 'online' ? 'online' : 'real';
      });
    }
    var out = [];
    if (sh && sh.getLastRow() > 1) {
      sh.getRange(2, 1, sh.getLastRow() - 1, 7).getValues().forEach(function (r, i) {
        if (r[5] === false || String(r[5]).toUpperCase() === 'FALSE') return;
        var items = [];
        try { items = JSON.parse(r[4]); } catch (err) {}
        var meta = readMeta(r[6], i);
        var g = { time: new Date(r[0]).getTime(), nick: r[2], uid: meta.uid, type: meta.type, style: meta.style, x: meta.x, y: meta.y, season: meta.season || 'xmas' };
        var circle = circleOf[String(r[1]).trim()] || meta.circle || 'real';
        if (circle === 'online' && !unlocked) {
          // 上鎖：原圖網址和留言都不送出去，只給那張 16×16 的馬賽克
          g.locked = true;
          g.mo = meta.mo || '';
          g.items = [];
        } else {
          g.text = r[3];
          g.items = items;
        }
        out.push(g);
      });
    }
    out.sort(function (a, b) { return b.time - a.time; });
    return ContentService.createTextOutput(JSON.stringify(out.slice(0, 200))).setMimeType(ContentService.MimeType.JSON);
  }
  return reply('追蹤服務運作中');
}

function reply(text) {
  return ContentService.createTextOutput(text).setMimeType(ContentService.MimeType.TEXT);
}
