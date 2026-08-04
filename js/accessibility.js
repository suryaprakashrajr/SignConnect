"use strict";

/* ---------- Tabs ---------- */
const tabs = document.querySelectorAll('.tab');
tabs.forEach(t=>{
  t.addEventListener('click', ()=>{
    tabs.forEach(x=>x.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p=>p.classList.remove('active'));
    t.classList.add('active');
    document.getElementById('tab-'+t.dataset.tab).classList.add('active');
  });
});

/* ---------- Accessibility settings ---------- */
const contrastToggle = document.getElementById('contrastToggle');
contrastToggle.addEventListener('change', ()=>{
  document.body.setAttribute('data-contrast', contrastToggle.checked ? 'high' : 'normal');
});
const fontSizeRange = document.getElementById('fontSizeRange');
function applyFontSize(){
  document.getElementById('sttFeed').style.fontSize = fontSizeRange.value+'px';
  document.getElementById('sttInterim').style.fontSize = (parseInt(fontSizeRange.value)+2)+'px';
  document.getElementById('islFeed').style.fontSize = fontSizeRange.value+'px';
}
fontSizeRange.addEventListener('input', applyFontSize);
applyFontSize();