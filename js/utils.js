"use strict";

/* ---------- Shared utility helpers ---------- */

function timeNow(){
  const d = new Date();
  return d.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit', second:'2-digit'});
}

// Short, human-friendly room codes (like a Meet code) — excludes easily confused characters.
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function randomCode(len){
  let out = '';
  for(let i=0;i<len;i++) out += CODE_CHARS[Math.floor(Math.random()*CODE_CHARS.length)];
  return out;
}

function dist(a,b){ return Math.hypot(a.x-b.x, a.y-b.y); }