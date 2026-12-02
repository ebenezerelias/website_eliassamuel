const form = document.querySelector('#memory-form');
const sendButton = document.querySelector('#send-memories');
const status = document.querySelector('#form-status');
const keys = ['name', 'contact', 'connection', 'memory', 'impact', 'remember'];
const messages = {
  en: {
    name_required: 'Please enter your name.',
    contact_required: 'Please enter a valid WhatsApp number, including your country code.',
    pdf: 'Download as PDF', preparing_pdf: 'Preparing PDF…', pdf_done: 'Your PDF download is ready. Downloading does not send your memories.', pdf_error: 'The PDF could not be created. Your answers are still here. Please try again.',
    empty: 'Please answer at least one question before sending or saving a PDF.',
    invalid: 'Please check your answers: name up to 200 characters, contact details up to 300, and each answer up to 10,000.',
    sending: 'Sending your memories…', send: 'Send my memories',
    success: 'Thank you. Your memories have been received by the family. Your answers remain here.',
    unavailable: 'Sending is currently unavailable. Your answers are still here. Please try again later or contact the family on WhatsApp.',
    unconfirmed: 'We could not confirm whether your memories were received. Your answers are still here. Please check with the family before sending again to avoid a duplicate.',
    repeated: 'These memories have already been received. You can edit your answers to send an update.'
  },
  ta: {
    name_required: 'உங்கள் பெயரை எழுதுங்கள்.',
    contact_required: 'நாட்டுக் குறியீட்டுடன் சரியான WhatsApp எண்ணை எழுதுங்கள்.',
    pdf: 'PDF ஆகப் பதிவிறக்கவும்', preparing_pdf: 'PDF தயாராகிறது…', pdf_done: 'உங்கள் PDF பதிவிறக்கம் தயாராக உள்ளது. பதிவிறக்குவது உங்கள் நினைவுகளை அனுப்பாது.', pdf_error: 'PDF உருவாக்க முடியவில்லை. உங்கள் பதில்கள் இங்கே உள்ளன. மீண்டும் முயற்சிக்கவும்.',
    empty: 'அனுப்புவதற்கு அல்லது PDF ஆகச் சேமிப்பதற்கு முன் குறைந்தது ஒரு கேள்விக்குப் பதிலளியுங்கள்.',
    invalid: 'உங்கள் பதில்களைச் சரிபாருங்கள்: பெயர் 200 எழுத்துகள் வரை, தொடர்பு விவரங்கள் 300 எழுத்துகள் வரை, ஒவ்வொரு பதிலும் 10,000 எழுத்துகள் வரை இருக்கலாம்.',
    sending: 'உங்கள் நினைவுகள் அனுப்பப்படுகின்றன…', send: 'என் நினைவுகளை அனுப்பவும்',
    success: 'நன்றி. உங்கள் நினைவுகள் குடும்பத்தினரிடம் பெறப்பட்டுள்ளன. உங்கள் பதில்கள் இங்கே உள்ளன.',
    unavailable: 'தற்போது அனுப்ப இயலவில்லை. உங்கள் பதில்கள் இங்கே உள்ளன. பிறகு மீண்டும் முயற்சிக்கவும் அல்லது WhatsApp மூலம் குடும்பத்தினரைத் தொடர்புகொள்ளவும்.',
    unconfirmed: 'உங்கள் நினைவுகள் பெறப்பட்டனவா என்பதை உறுதிசெய்ய முடியவில்லை. உங்கள் பதில்கள் இங்கே உள்ளன. மீண்டும் அனுப்புவதற்கு முன் குடும்பத்தினரிடம் சரிபாருங்கள்.',
    repeated: 'இந்த நினைவுகள் ஏற்கெனவே பெறப்பட்டுள்ளன. பதில்களைத் திருத்தி மீண்டும் அனுப்பலாம்.'
  }
};
let exportingPdf = false;
let sending = false;
let statusKey = '';
let statusError = false;
let lastSent = '';
let pendingSubmission;
let pendingSignature = '';
const language = () => document.documentElement.lang === 'ta' ? 'ta' : 'en';
function renderStatus() {
  status.textContent = statusKey ? messages[language()][statusKey] : '';
  status.dataset.state = statusError ? 'error' : 'info';
  sendButton.textContent = messages[language()][sending ? 'sending' : 'send'];
  sendButton.disabled = sending;
  const pdfButton = document.querySelector('#download-pdf');
  pdfButton.textContent = messages[language()][exportingPdf ? 'preparing_pdf' : 'pdf'];
  pdfButton.setAttribute('aria-disabled', String(exportingPdf));
  form.setAttribute('aria-busy', String(sending));
}
function show(key, error = false) {statusKey = key; statusError = error; renderStatus();}
function values() {const data = new FormData(form); return Object.fromEntries(keys.map(key => [key, String(data.get(key) || '')]));}
function valid(data) {
  if (!data.name.trim()) {show('name_required', true); form.elements.name.focus(); return false;}
  const digits = data.contact.replace(/\D/g, '');
  if (!/^\+?[0-9\s().-]+$/.test(data.contact.trim()) || digits.length < 7 || digits.length > 15) {show('contact_required', true); form.elements.contact.focus(); return false;}
  if (!keys.slice(2).some(key => data[key].trim())) {show('empty', true); form.elements.connection.focus(); return false;}
  if (keys.some(key => data[key].length > (key === 'name' ? 200 : key === 'contact' ? 300 : 10000))) {show('invalid', true); return false;}
  return true;
}
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (sending) return;
  const data = values();
  if (!valid(data)) return;
  const signature = JSON.stringify(data);
  if (signature === lastSent) {show('repeated'); return;}
  if (signature !== pendingSignature) {
    pendingSubmission = {...data, language: language(), submissionId: crypto.randomUUID()};
    pendingSignature = signature;
  }
  sending = true; show('sending');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 65000);
  try {
    const result = await window.MemoriesSubmit.submit(window.MEMORIES_APPS_SCRIPT_URL, pendingSubmission, controller.signal);
    if (result.ok === true) {lastSent = signature; show('success');}
    else {show(['empty', 'name_required', 'contact_required', 'invalid', 'unavailable'].includes(result.error) ? result.error : 'unconfirmed', true);}
  } catch {show('unconfirmed', true);}
  finally {clearTimeout(timer); sending = false; renderStatus(); status.focus();}
});
document.addEventListener('languagechange', renderStatus);
let pdfResources;
function loadPdfResources() {
  if (pdfResources) return pdfResources;
  pdfResources = (async () => {
    if (!window.pdfMake) await new Promise((resolve,reject) => {
      const script = document.createElement('script');script.src='assets/vendor/pdfmake.min.js';
      script.onload=resolve;script.onerror=()=>{script.remove();reject(new Error('PDF library unavailable'));};
      document.head.append(script);
    });
    const entries = await Promise.all(['Regular','SemiBold'].map(async weight => {
      const response = await fetch(`assets/fonts/BalooThambi2-${weight}.ttf`);
      if (!response.ok) throw new Error('PDF font unavailable');
      const bytes = new Uint8Array(await response.arrayBuffer());
      let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
      return [weight+'.ttf',btoa(binary)];
    }));
    window.pdfMake.addVirtualFileSystem(Object.fromEntries(entries));
    return {Baloo:{normal:'Regular.ttf',bold:'SemiBold.ttf',italics:'Regular.ttf',bolditalics:'SemiBold.ttf'}};
  })().catch(error => {pdfResources=null;throw error;});
  return pdfResources;
}
document.querySelector('#download-pdf').addEventListener('click',async event=>{
  event.preventDefault();
  if (exportingPdf) return;
  const data=values();if(!valid(data))return;
  const lang=language();
  const labels=Object.fromEntries(keys.map(key=>[key,document.querySelector(`label[for="${key}"]`).textContent]));
  exportingPdf=true;renderStatus();
  try {
    const fonts=await loadPdfResources();
    const doc=window.pdfMake.createPdf(window.MemoriesPdf.definition(data,labels,lang),null,fonts);
    const blob=await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(new Error('PDF generation timed out')),60000);
      doc.getBlob(blob=>{clearTimeout(timer);resolve(blob);});
    });
    const url=URL.createObjectURL(blob);const link=document.createElement('a');
    link.href=url;link.download='memories-of-elias-samuel.pdf';document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
    if(!sending)show('pdf_done');
  }catch{if(!sending)show('pdf_error',true);}
  finally{exportingPdf=false;renderStatus();}
});
