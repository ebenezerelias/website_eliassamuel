// Deploy as a web app: execute as yourself; access Anyone.
// Enable the Google Sheets advanced service (included in appsscript.json).
const SPREADSHEET_ID = '1jqJTIZRMKtIbLq7tn6rB4cQzwEYuOSXX3uELaq2PwR4';
const TAB = 'Submissions';
const FIELDS = ['name', 'contact', 'connection', 'memory', 'impact', 'remember'];
function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() { return json_({ok: true, service: 'elias-memories', version: 1}); }
function validate_(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'invalid';
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.submissionId || '')) return 'invalid';
  if (!['en', 'ta'].includes(body.language)) return 'invalid';
  for (const key of FIELDS) {
    if (typeof body[key] !== 'string' || body[key].includes('\u0000') || body[key].length > (key === 'name' ? 200 : key === 'contact' ? 300 : 10000)) return 'invalid';
  }
  if (!body.name.trim()) return 'name_required';
  const digits = body.contact.replace(/\D/g, '');
  if (!/^\+?[0-9\s().-]+$/.test(body.contact.trim()) || digits.length < 7 || digits.length > 15) return 'contact_required';
  if (!FIELDS.slice(2).some(key => body[key].trim())) return 'empty';
  return '';
}
function doPost(event) {
  let lock;
  try {
    const raw = event && event.postData && event.postData.contents;
    if (typeof raw !== 'string' || raw.length > 250000) return json_({ok: false, error: 'invalid'});
    let data;
    try { data = JSON.parse(raw); } catch (_) { return json_({ok: false, error: 'invalid'}); }
    const error = validate_(data);
    if (error) return json_({ok: false, error});
    lock = LockService.getScriptLock();
    if (!lock.tryLock(10000)) return json_({ok: false, error: 'busy'});
    // Serialize duplicate checks and appends, including retries after lost responses.
    const ids = Sheets.Spreadsheets.Values.get(SPREADSHEET_ID, TAB + '!A:A').values || [];
    const found = ids.findIndex(row => row[0] === data.submissionId);
    if (found >= 0) {
      const stored = Sheets.Spreadsheets.Values.get(SPREADSHEET_ID, TAB + '!C' + (found + 1) + ':I' + (found + 1)).values || [];
      const expected = [data.language].concat(FIELDS.map(key => data[key]));
      const same = expected.every((value, i) => value === ((stored[0] || [])[i] || ''));
      return json_(same ? {ok: true, submissionId: data.submissionId} : {ok: false, error: 'conflict'});
    }
    const row = [data.submissionId, new Date().toISOString(), data.language].concat(FIELDS.map(key => data[key]));
    const result = Sheets.Spreadsheets.Values.append(
      {majorDimension: 'ROWS', values: [row]}, SPREADSHEET_ID, TAB + '!A:I',
      {valueInputOption: 'RAW', insertDataOption: 'INSERT_ROWS'}
    );
    if (!result.updates || result.updates.updatedRows !== 1) return json_({ok: false, error: 'unconfirmed'});
    return json_({ok: true, submissionId: data.submissionId});
  } catch (_) {
    // Never expose or log answers, contacts or Google error details.
    return json_({ok: false, error: 'unconfirmed'});
  } finally {
    if (lock && lock.hasLock()) lock.releaseLock();
  }
}
