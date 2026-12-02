const {GoogleAuth} = require('google-auth-library');
const {createHandler} = require('../server/memories.cjs');
let auth;
module.exports = createHandler({
  configured: () => Boolean(process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && process.env.GOOGLE_PRIVATE_KEY && process.env.GOOGLE_SPREADSHEET_ID),
  append: async row => {
    auth ||= new GoogleAuth({
      credentials: {
        client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
        private_key: process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n')
      },
      scopes: ['https://www.googleapis.com/auth/spreadsheets']
    });
    const client = await auth.getClient();
    const id = encodeURIComponent(process.env.GOOGLE_SPREADSHEET_ID);
    const range = encodeURIComponent('Submissions!A:I');
    const response = await client.request({
      url: `https://sheets.googleapis.com/v4/spreadsheets/${id}/values/${range}:append`,
      method: 'POST',
      params: {valueInputOption: 'RAW', insertDataOption: 'INSERT_ROWS'},
      data: {majorDimension: 'ROWS', values: [row]},
      timeout: 20000,
      retry: false
    });
    if (response.data?.updates?.updatedRows !== 1) throw new Error('Unconfirmed append');
  }
});
