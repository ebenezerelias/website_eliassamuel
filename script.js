const form = document.querySelector('#memory-form');
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const fields = ['name', 'connection', 'memory', 'impact', 'remember'].map(key => [key, document.querySelector(`label[for="${key}"]`).textContent]);
  const tamil = document.documentElement.lang === 'ta';
  const status = document.querySelector('#form-status');
  if (!fields.slice(1).some(([key]) => data.get(key).trim())) {
    status.textContent = tamil ? 'பதிவிறக்குவதற்கு முன் ஒரு நினைவை எழுதுங்கள் அல்லது ஒரு கேள்விக்குப் பதிலளியுங்கள்.' : 'Please write a memory or answer one of the questions before downloading.';
    document.querySelector('#connection').focus();
    return;
  }
  const text = (tamil ? 'எலியாஸ் சாமுவேலின் நினைவாக\nதனிப்பட்ட நினைவுகள்\n\n' : 'REMEMBERING ELIAS SAMUEL\nPersonal recollections\n\n') + fields.map(([key, label]) => `${label}\n${data.get(key).trim() || (tamil ? '(பதிலளிக்கப்படவில்லை)' : '(Not answered)')}`).join('\n\n');
  const url = URL.createObjectURL(new Blob([text], {type: 'text/plain;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'memories-of-elias-samuel.txt';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  status.textContent = tamil ? 'உங்கள் பதிவிறக்கம் தயாராக உள்ளது. குடும்பத்தினருக்கு எதுவும் அனுப்பப்படவில்லை. கீழுள்ள Dropbox இணைப்பின் மூலம் இந்தக் கோப்பைப் பதிவேற்றி அவர்களுடன் பகிருங்கள்.' : 'Your download is ready. Nothing has been sent to the family. Upload this file using the Dropbox link below to share it with them.';
});
