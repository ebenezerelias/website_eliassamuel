const {randomUUID} = require('node:crypto');
const limits = {name: 200, contact: 300, connection: 10000, memory: 10000, impact: 10000, remember: 10000};
const questions = ['connection', 'memory', 'impact', 'remember'];
function validate(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return {error: 'invalid'};
  if (body.website !== undefined && (typeof body.website !== 'string' || body.website !== '')) return {error: 'invalid'};
  if (!['en', 'ta'].includes(body.language)) return {error: 'invalid'};
  const data = {language: body.language};
  for (const [key, max] of Object.entries(limits)) {
    if (body[key] !== undefined && typeof body[key] !== 'string') return {error: 'invalid'};
    const value = body[key] || '';
    if (value.length > max || value.includes('\u0000')) return {error: 'invalid', field: key};
    data[key] = value; // Preserve Unicode, punctuation and line breaks exactly.
  }
  if (!data.name.trim()) return {error: 'name_required', field: 'name'};
  const digits = data.contact.replace(/\D/g, '');
  if (!/^\+?[0-9\s().-]+$/.test(data.contact.trim()) || digits.length < 7 || digits.length > 15) return {error: 'contact_required', field: 'contact'};
  if (!questions.some(key => data[key].trim())) return {error: 'empty', field: 'connection'};
  return {data};
}
function createHandler({append, configured, uuid = randomUUID, now = () => new Date()}) {
  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return res.status(405).json({ok: false, error: 'method'});
    }
    // Compare with the actual requested host, never a client-supplied redirect URL.
    let origin;
    try { origin = new URL(req.headers.origin); } catch { return res.status(403).json({ok: false, error: 'origin'}); }
    const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || '');
    if (origin.host !== req.headers.host || origin.protocol !== (local ? 'http:' : 'https:') || req.headers['sec-fetch-site'] === 'cross-site') {
      return res.status(403).json({ok: false, error: 'origin'});
    }
    if (!(req.headers['content-type'] || '').toLowerCase().startsWith('application/json')) return res.status(415).json({ok: false, error: 'content_type'});
    let body = req.body;
    try { if (typeof body === 'string') body = JSON.parse(body); } catch { return res.status(400).json({ok: false, error: 'invalid'}); }
    if (Buffer.byteLength(JSON.stringify(body) || '') > 250000) return res.status(413).json({ok: false, error: 'too_large'});
    const result = validate(body);
    if (result.error) return res.status(400).json({ok: false, ...result});
    if (!configured()) return res.status(503).json({ok: false, error: 'unavailable'});
    const submissionId = uuid();
    const d = result.data;
    const row = [submissionId, now().toISOString(), d.language, d.name, d.contact, ...questions.map(k => d[k])];
    try {
      await append(row);
      return res.status(201).json({ok: true, submissionId});
    } catch {
      // Do not log form contents, contact details, credentials, or provider responses.
      // Do not retry an append automatically: a timed-out write may have succeeded.
      return res.status(502).json({ok: false, error: 'unconfirmed'});
    }
  };
}
module.exports = {validate, createHandler};
