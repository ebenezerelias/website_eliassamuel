(function (root) {
  async function submit(endpoint, data, signal, fetcher = fetch) {
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(endpoint || '')) {
      return {ok: false, error: 'unavailable'};
    }
    // text/plain avoids a CORS preflight. Keep readable CORS responses: never no-cors.
    const response = await fetcher(endpoint, {
      method: 'POST', mode: 'cors', credentials: 'omit', redirect: 'follow',
      headers: {'Content-Type': 'text/plain;charset=UTF-8'},
      body: JSON.stringify(data), signal
    });
    if (!response.ok) return {ok: false, error: 'unconfirmed'};
    const result = await response.json();
    if (result?.ok === true && result.submissionId === data.submissionId) return result;
    const errors = ['invalid', 'empty', 'name_required', 'contact_required'];
    return {ok: false, error: errors.includes(result?.error) ? result.error : 'unconfirmed'};
  }
  if (typeof module === 'object' && module.exports) module.exports = {submit};
  else root.MemoriesSubmit = {submit};
})(typeof window === 'object' ? window : globalThis);
