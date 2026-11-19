import { prepare, layout, setLocale } from './assets/pretext.js';
await document.fonts.ready;
const elements = [...document.querySelectorAll('.family-letter p, .ways article p, .draft-note p')];
const prepared = new Map();
let scheduled = false;
function relayout() {
  scheduled = false;
  setLocale(document.documentElement.lang);
  for (const el of elements) {
    const style = getComputedStyle(el);
    const font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const key = `${el.textContent}|${font}`;
    let cached = prepared.get(el);
    if (!cached || cached.key !== key) {
      cached = {key, handle: prepare(el.textContent, font)};
      prepared.set(el, cached);
    }
    if (el.clientWidth > 0) {
      const result = layout(cached.handle, el.clientWidth, parseFloat(style.lineHeight));
      // A minimum preserves native wrapping if a script/font shapes differently.
      el.style.minHeight = `${result.height}px`;
    }
  }
}
function schedule() { if (!scheduled) {scheduled = true; requestAnimationFrame(relayout);} }
const resize = new ResizeObserver(schedule);
elements.forEach(el => {
  resize.observe(el);
  new MutationObserver(schedule).observe(el, {childList:true,subtree:true,characterData:true});
});
new MutationObserver(schedule).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
document.fonts.addEventListener('loadingdone', schedule);
schedule();
// Optional editing is restricted to the design preview, never the visitor page.
if (new URLSearchParams(location.search).has('design')) {
  elements.forEach(el => {el.contentEditable = 'true'; el.setAttribute('aria-label','Editable design preview text');});
}
