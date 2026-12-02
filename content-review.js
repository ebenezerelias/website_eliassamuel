// Source text extracted from ELIAS DOCUMENTARY.docx; additions are review-marked.
const approvedParagraphs = ["IN LOVING MEMORY", "A heart for children.A life remembered.", "Elias Samuel", "Went to be with the Lord on 15 February 1997", "Some lives stay with us through the stories we carry. Help us remember Elias Samuel, his faith, and his passion for children’s ministry.", "Share your memoriesA note from the family", "Your memories will help shape a family documentary", "Remembering his life. Sharing his story.", "A NOTE FROM THE FAMILY", "His story lives on in your memories.", "Elias Samuel had a heart for Christian children’s ministry. As his family, we want to remember his life through the people who knew him.", "Perhaps you served alongside him, knew him as a friend, or met him through his ministry or has been part of his family. Whatever your connection, we would love to hear the moments that have stayed with you.", "We are gathering these recollections, photographs, and recordings for a documentary video. A simple memory can help us tell a fuller, more personal story.", "With love, Elias Samuel’s family", "EVERY MEMORY HAS A PLACE", "A little of what you remember.A lasting part of his story.", "You don’t need a perfect story or a professional recording. Share what feels natural to you.", "✎      Write a memory", "A moment, a conversation, or something he taught you. Our questions below can help you get started.", "Explore the questions▷      Tell it in your voice", "Record a video or voice note on your phone. Tell us how you knew him and what you remember.", "See how to share files▧", "Open the photo album", "Photographs, letters, or old recordings can bring memories to life. A little context is always helpful.", "Contribute a keepsake", "TAKE A MOMENT TO REMEMBER", "What comes to mind  when you think  of Elias Samuel?", "Use any of these questions as a starting point. Share as much or as little as you feel comfortable with.", "A space to gather your thoughts", "Write your memories here and download a copy. Then upload that file using the Dropbox link below to share it with the family. Downloading alone does not send your answers.", "TAKE A MOMENT TO REMEMBER", "What comes to mindwhen you thinkof Elias Samuel?", "Use any of these questions as a starting point. Share as much or as little as you feel comfortable with.", "A space to gather your thoughts", "Write your memories here and download a copy. Then upload that file using the Dropbox link below to share it with the family. Downloading alone does not send your answers.", "Your words stay on this page until you download them. Refreshing will clear them.", "PHOTOGRAPHS, VIDEOS & VOICE NOTES", "Have something to share?", "Along with your file, please include your name and anything you know about it: who is pictured, where it was taken, or when it happened.", "Upload files on Dropbox", "Opens in a new tab. Upload photographs, videos, voice notes, or your downloaded memories.", "Please share only material you have permission to contribute. The family is collecting these memories for a documentary.", "GET IN TOUCH", "Speak with the family.", "For help sharing your memories or files, please call either number below.", "+919176152590", "+919940719595", "+919443078997", "Thank you for helping us remember.", "Every story helps us see a little more of the life he lived.", "Share a Memory", "A remembrance by his family · With love and gratitude"];
const normalizeSource = text => text.normalize('NFC').replace(/\s+/gu, '').toLowerCase();
const approvedText = approvedParagraphs.map(normalizeSource).join('\n');
function markAdditionalContent() {
  document.querySelectorAll('[data-content-addition]').forEach(el => {
    if (el.tagName === 'MARK') el.replaceWith(document.createTextNode(el.textContent));
    else {el.removeAttribute('data-content-addition'); el.removeAttribute('title');}
  });
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const additions = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (node.parentElement.closest('script,style,.content-review-panel')) continue;
    const text = normalizeSource(node.textContent);
    if (!text || /^[✦✳✎▷▧]+$/u.test(text)) continue;
    if (!approvedText.includes(text)) additions.push(node);
  }
  for (const node of additions) {
    const mark = document.createElement('mark');
    mark.dataset.contentAddition = 'true';
    mark.title = 'Review: wording is not in ELIAS DOCUMENTARY.docx';
    node.replaceWith(mark); mark.append(node);
  }
  document.querySelectorAll('[placeholder]').forEach(el => {
    if (!approvedText.includes(normalizeSource(el.placeholder))) {
      el.dataset.contentAddition = 'true';
      el.title = 'Review: placeholder wording is not in ELIAS DOCUMENTARY.docx';
    }
  });
}
markAdditionalContent();
document.querySelectorAll('[data-lang]').forEach(button => button.addEventListener('click', () => setTimeout(markAdditionalContent, 0)));
document.querySelector('#memory-form').addEventListener('submit', () => setTimeout(markAdditionalContent, 0));
