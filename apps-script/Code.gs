/**
 * Elektroinstalace JD – příjem poptávek z webu jdelectro.cz
 *
 * Co dělá:
 *  1. přijme POST z formuláře (fetch i obyčejné odeslání bez JS),
 *  2. ověří a ořízne vstupy, odfiltruje roboty (honeypot, čas vyplnění, rate limit),
 *  3. zapíše řádek do Google tabulky,
 *  4. pošle e-mail Jaroslavovi (odpověď jde rovnou zákazníkovi),
 *  5. pošle zákazníkovi potvrzení (pokud vyplnil e-mail),
 *  6. vrátí JSON {ok: true} / {ok: false, error} (nebo HTML stránku při odeslání bez JS).
 *
 * Nasazení krok za krokem: viz README.md, sekce „Formulář (Google Apps Script)“.
 */

// ===================== NASTAVENÍ (TODO) =====================
var CONFIG = {
  // TODO: e-mail, kam chodí poptávky
  NOTIFY_EMAIL: 'TODO@jdelectro.cz',
  // TODO: ID Google tabulky (z URL: docs.google.com/spreadsheets/d/<TOTO_JE_ID>/edit)
  SHEET_ID: 'TODO_SHEET_ID',
  SHEET_NAME: 'Poptávky',
  BUSINESS_NAME: 'Elektroinstalace JD',
  OWNER_NAME: 'Jaroslav Drahokoupil',
  // TODO: telefon a web do podpisu potvrzovacího e-mailu
  PHONE: '+420 XXX XXX XXX',
  WEBSITE: 'https://jdelectro.cz',
  THANKS_URL: 'https://jdelectro.cz/dekuji.html',
  // TODO: potvrdit dobu odpovědi (musí sedět s textem na webu)
  RESPONSE_TIME: 'zpravidla do 24 hodin',
  MIN_FILL_TIME_MS: 3000,     // rychlejší odeslání = robot
  RATE_LIMIT_MAX: 5,          // max. odeslání ze stejného e-mailu/telefonu…
  RATE_LIMIT_WINDOW_S: 3600   // …za hodinu
};

var MAX_LEN = { jmeno: 100, telefon: 30, email: 120, sluzba: 80, obec: 80, zprava: 2000, preferuje: 20, zdroj: 120, stranka: 300 };

// ===================== VSTUPNÍ BOD =====================
function doPost(e) {
  var params = (e && e.parameter) || {};
  var isAjax = params.ajax === '1';
  var result;
  try {
    result = handleSubmission_(params);
  } catch (err) {
    console.error(err);
    result = { ok: false, error: 'Interní chyba serveru.' };
  }
  return isAjax ? json_(result) : html_(result);
}

// GET jen pro rychlou kontrolu, že je skript nasazený
function doGet() {
  return json_({ ok: true, info: 'Formulář ' + CONFIG.BUSINESS_NAME + ' běží.' });
}

// ===================== ZPRACOVÁNÍ =====================
function handleSubmission_(p) {
  // Honeypot: skryté pole "web" vyplňují jen roboti → tváříme se, že je vše OK
  if (clean_(p.web, 200)) return { ok: true };

  // Kontrola času vyplnění (ts posílá JS; bez JS chybí → nekontrolujeme)
  var ts = parseInt(p.ts, 10);
  if (ts && Date.now() - ts < CONFIG.MIN_FILL_TIME_MS) return { ok: true };

  var d = {};
  Object.keys(MAX_LEN).forEach(function (k) { d[k] = clean_(p[k], MAX_LEN[k]); });

  // Validace
  if (!d.jmeno) return { ok: false, error: 'Chybí jméno.' };
  var digits = d.telefon.replace(/\D/g, '');
  if (digits.length < 9 || !/^[+0-9 ()\-]+$/.test(d.telefon)) return { ok: false, error: 'Neplatný telefon.' };
  if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) return { ok: false, error: 'Neplatný e-mail.' };
  if (p.souhlas !== 'ano') return { ok: false, error: 'Chybí souhlas se zpracováním údajů.' };

  // Rate limit podle e-mailu / telefonu
  var key = 'rl_' + Utilities.base64EncodeWebSafe(
    Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, (d.email.toLowerCase() + '|' + digits))
  );
  var cache = CacheService.getScriptCache();
  var count = parseInt(cache.get(key) || '0', 10);
  if (count >= CONFIG.RATE_LIMIT_MAX) return { ok: false, error: 'Příliš mnoho odeslání. Zkuste to prosím později nebo zavolejte.' };
  cache.put(key, String(count + 1), CONFIG.RATE_LIMIT_WINDOW_S);

  saveToSheet_(d);
  notifyOwner_(d);
  if (d.email) confirmToCustomer_(d);

  return { ok: true };
}

/** Ořízne, zkrátí a odstraní řídicí znaky. Chrání i proti vzorcům v tabulce (=, +, -, @). */
function clean_(value, max) {
  var s = String(value == null ? '' : value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim();
  return s.length > max ? s.slice(0, max) : s;
}

function sheetSafe_(s) {
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

// ===================== TABULKA =====================
function saveToSheet_(d) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = SpreadsheetApp.openById(CONFIG.SHEET_ID);
    var sheet = ss.getSheetByName(CONFIG.SHEET_NAME) || ss.insertSheet(CONFIG.SHEET_NAME);
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(['Datum', 'Jméno', 'Telefon', 'E-mail', 'Služba', 'Obec', 'Zpráva', 'Preferuje', 'Zdroj', 'Stránka']);
      sheet.setFrozenRows(1);
      sheet.getRange(1, 1, 1, 10).setFontWeight('bold');
    }
    sheet.appendRow([
      new Date(),
      sheetSafe_(d.jmeno), sheetSafe_(d.telefon), sheetSafe_(d.email),
      sheetSafe_(d.sluzba), sheetSafe_(d.obec), sheetSafe_(d.zprava),
      sheetSafe_(d.preferuje), sheetSafe_(d.zdroj), sheetSafe_(d.stranka)
    ]);
  } finally {
    lock.releaseLock();
  }
}

// ===================== E-MAILY =====================
function notifyOwner_(d) {
  var subject = 'Nová poptávka: ' + (d.sluzba || 'nespecifikováno') + ' – ' + (d.obec || 'obec neuvedena');
  var rows = [
    ['Jméno', d.jmeno],
    ['Telefon', d.telefon],
    ['E-mail', d.email || '—'],
    ['Služba', d.sluzba || '—'],
    ['Obec', d.obec || '—'],
    ['Preferuje', d.preferuje || '—'],
    ['Zpráva', d.zprava || '—'],
    ['Zdroj', d.zdroj + (d.stranka ? ' (' + d.stranka + ')' : '')]
  ];

  var text = rows.map(function (r) { return r[0] + ': ' + r[1]; }).join('\n');
  var telHref = 'tel:' + d.telefon.replace(/[^\d+]/g, '');
  var html =
    '<div style="font-family:Arial,sans-serif;font-size:15px;color:#1c2127">' +
    '<h2 style="margin:0 0 12px">Nová poptávka z webu</h2>' +
    '<p style="margin:0 0 16px"><a href="' + esc_(telHref) + '" style="display:inline-block;background:#ffc21a;color:#1c2127;padding:10px 16px;border-radius:999px;font-weight:bold;text-decoration:none">Zavolat ' + esc_(d.telefon) + '</a></p>' +
    '<table cellpadding="6" style="border-collapse:collapse">' +
    rows.map(function (r) {
      return '<tr><td style="color:#4a525c;vertical-align:top;white-space:nowrap"><b>' + esc_(r[0]) + '</b></td>' +
        '<td style="white-space:pre-wrap">' + esc_(r[1]) + '</td></tr>';
    }).join('') +
    '</table></div>';

  var opts = { name: CONFIG.BUSINESS_NAME + ' – web', htmlBody: html };
  if (d.email) opts.replyTo = d.email;
  MailApp.sendEmail(CONFIG.NOTIFY_EMAIL, subject, text, opts);
}

function confirmToCustomer_(d) {
  var subject = 'Děkuji za poptávku – ' + CONFIG.BUSINESS_NAME;
  var recap = [
    ['Služba', d.sluzba || '—'],
    ['Obec', d.obec || '—'],
    ['Telefon', d.telefon],
    ['Zpráva', d.zprava || '—']
  ];

  var text =
    'Dobrý den,\n\n' +
    'děkuji za poptávku. Ozvu se vám ' + CONFIG.RESPONSE_TIME + '.\n\n' +
    'Rekapitulace:\n' + recap.map(function (r) { return r[0] + ': ' + r[1]; }).join('\n') + '\n\n' +
    'Pokud spěcháte, zavolejte mi na ' + CONFIG.PHONE + '.\n' +
    'Fotky problému můžete poslat odpovědí na tento e-mail.\n\n' +
    'S pozdravem\n' + CONFIG.OWNER_NAME + '\n' + CONFIG.BUSINESS_NAME + '\n' + CONFIG.PHONE + '\n' + CONFIG.WEBSITE;

  var html =
    '<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#1c2127;max-width:560px">' +
    '<p>Dobrý den,</p>' +
    '<p>děkuji za poptávku. Ozvu se vám <b>' + esc_(CONFIG.RESPONSE_TIME) + '</b>.</p>' +
    '<table cellpadding="6" style="border-collapse:collapse;background:#f4f5f7;border-radius:8px;width:100%">' +
    recap.map(function (r) {
      return '<tr><td style="color:#4a525c;vertical-align:top;white-space:nowrap"><b>' + esc_(r[0]) + '</b></td>' +
        '<td style="white-space:pre-wrap">' + esc_(r[1]) + '</td></tr>';
    }).join('') +
    '</table>' +
    '<p>Pokud spěcháte, zavolejte mi na <a href="tel:' + esc_(CONFIG.PHONE.replace(/[^\d+]/g, '')) + '">' + esc_(CONFIG.PHONE) + '</a>. ' +
    'Fotky problému můžete poslat odpovědí na tento e-mail.</p>' +
    '<p>S pozdravem<br><b>' + esc_(CONFIG.OWNER_NAME) + '</b><br>' + esc_(CONFIG.BUSINESS_NAME) + '<br>' +
    esc_(CONFIG.PHONE) + '<br><a href="' + esc_(CONFIG.WEBSITE) + '">' + esc_(CONFIG.WEBSITE.replace('https://', '')) + '</a></p>' +
    '</div>';

  MailApp.sendEmail(d.email, subject, text, {
    name: CONFIG.OWNER_NAME + ' – ' + CONFIG.BUSINESS_NAME,
    replyTo: CONFIG.NOTIFY_EMAIL,
    htmlBody: html
  });
}

// ===================== POMOCNÉ =====================
function esc_(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** Odpověď pro odeslání bez JavaScriptu: jednoduchá stránka s odkazem zpět na web. */
function html_(result) {
  var body = result.ok
    ? '<h1>Děkuji, poptávka byla odeslána.</h1><p><a href="' + CONFIG.THANKS_URL + '" target="_top">Pokračovat na web</a></p>' +
      '<script>try{window.top.location.href=' + JSON.stringify(CONFIG.THANKS_URL) + '}catch(e){}</script>'
    : '<h1>Poptávku se nepodařilo odeslat</h1><p>' + esc_(result.error || '') + '</p>' +
      '<p>Zavolejte prosím na ' + esc_(CONFIG.PHONE) + ' nebo se <a href="' + CONFIG.WEBSITE + '/#poptavka" target="_top">vraťte na formulář</a>.</p>';
  return HtmlService.createHtmlOutput(
    '<div style="font-family:Arial,sans-serif;max-width:560px;margin:40px auto;padding:0 16px">' + body + '</div>'
  ).setTitle(CONFIG.BUSINESS_NAME);
}

/** Ruční test z editoru Apps Scriptu: Spustit → testSubmission. */
function testSubmission() {
  Logger.log(JSON.stringify(handleSubmission_({
    jmeno: 'Test Testovací', telefon: '777 123 456', email: CONFIG.NOTIFY_EMAIL,
    sluzba: 'Drobná oprava / porucha', obec: 'Testov', zprava: 'Testovací poptávka z editoru.',
    preferuje: 'Zavolat', souhlas: 'ano', zdroj: 'test', ts: String(Date.now() - 10000)
  })));
}
