/**
 * 年末電子信：領取追蹤（Google Apps Script）
 *
 * 用法：整段貼進試算表的「擴充功能 → Apps Script」，先執行一次 setup，再部署成網頁應用程式。
 *
 * 分頁：
 *   名單：A 欄信件 ID、B 欄名字（你從 信件名單.local.tsv 貼進來），C～E 欄自動計算
 *   紀錄：每次開信／回報寫一列（時間、信件 ID、事件）
 */

var LIST = '名單';
var LOG = '紀錄';
var EVENTS = ['opened', 'received'];

/** 第一次使用時手動執行一次：建立兩個分頁、標題列和自動計算的公式 */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  var log = ss.getSheetByName(LOG) || ss.insertSheet(LOG);
  log.getRange('A1:C1').setValues([['時間', '信件 ID', '事件']]).setFontWeight('bold');
  log.setFrozenRows(1);
  log.getRange('A:A').setNumberFormat('yyyy-mm-dd hh:mm:ss');

  var list = ss.getSheetByName(LIST) || ss.insertSheet(LIST, 0);
  list.getRange('A1:E1').setValues([['信件 ID', '名字', '已開信', '已回報', '狀態']]).setFontWeight('bold');
  list.setFrozenRows(1);
  list.getRange('C2').setFormula(
    '=ARRAYFORMULA(IF(A2:A="","",IF(COUNTIFS(\'' + LOG + '\'!B:B,A2:A,\'' + LOG + '\'!C:C,"opened")>0,"✅","")))');
  list.getRange('D2').setFormula(
    '=ARRAYFORMULA(IF(A2:A="","",IF(COUNTIFS(\'' + LOG + '\'!B:B,A2:A,\'' + LOG + '\'!C:C,"received")>0,"✅","")))');
  list.getRange('E2').setFormula(
    '=ARRAYFORMULA(IF(A2:A="","",IF(D2:D="✅","已回報",IF(C2:C="✅","已開信","未領取"))))');
  list.getRange('G1:H1').setValues([['總覽', '']]).setFontWeight('bold');
  list.getRange('G2:H5').setValues([
    ['總共幾封', '=COUNTA(A2:A)'],
    ['已開信', '=COUNTIF(C2:C,"✅")'],
    ['已回報', '=COUNTIF(D2:D,"✅")'],
    ['未領取', '=COUNTIF(E2:E,"未領取")'],
  ]);
  list.setColumnWidth(1, 140);

  var sheet1 = ss.getSheetByName('工作表1') || ss.getSheetByName('Sheet1');
  if (sheet1 && sheet1.getLastRow() === 0 && ss.getSheets().length > 2) ss.deleteSheet(sheet1);
}

/** 網頁送來的紀錄 */
function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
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

    SpreadsheetApp.getActiveSpreadsheet().getSheetByName(LOG).appendRow([new Date(), id, event]);
    return reply('ok');
  } catch (err) {
    return reply('error');
  }
}

/** 用瀏覽器直接打開網址時顯示（確認部署成功用） */
function doGet() {
  return reply('追蹤服務運作中');
}

function reply(text) {
  return ContentService.createTextOutput(text).setMimeType(ContentService.MimeType.TEXT);
}
