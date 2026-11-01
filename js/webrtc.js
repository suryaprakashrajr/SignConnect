"use strict";

/* ---------- WebRTC Call (via PeerJS Cloud signaling — real-time, short codes) ---------- */
const localVideo = document.getElementById('localVideo');
const remoteVideo = document.getElementById('remoteVideo');
const remoteWrap = document.getElementById('remoteWrap');
const remoteLabel = document.getElementById('remoteLabel');
const connDot = document.getElementById('connDot');
const connStatus = document.getElementById('connStatus');

let localStream = null;
let peer = null;          // our PeerJS instance
let activeCall = null;    // the current MediaConnection

const startCamBtn = document.getElementById('startCamBtn');
const toggleMicBtn = document.getElementById('toggleMicBtn');
const toggleCamBtn = document.getElementById('toggleCamBtn');
const hangupBtn = document.getElementById('hangupBtn');
const createOfferBtn = document.getElementById('createOfferBtn');
const createAnswerBtn = document.getElementById('createAnswerBtn');
const copyLocalSdpBtn = document.getElementById('copyLocalSdpBtn');
const myCodeDisplay = document.getElementById('myCodeDisplay');
const joinCodeInput = document.getElementById('joinCodeInput');

function setStatus(text, mode){
  connStatus.textContent = text;
  connDot.className = 'dot' + (mode==='live' ? ' live' : mode==='rec' ? ' rec' : '');
}

const statusLog = document.getElementById('statusLog');
function log(text, kind){
  statusLog.textContent = text;
  statusLog.className = 'status-log' + (kind ? ' '+kind : '');
}

function wireIncomingStream(call){
  activeCall = call;
  call.on('stream', (remoteStream)=>{
    remoteVideo.srcObject = remoteStream;
    remoteWrap.classList.remove('empty');
    remoteLabel.style.display = 'flex';
    setStatus('Connected', 'live');
    log('Connected ✓ You should now see and hear each other.', 'ok');
  });
  call.on('close', ()=>{
    setStatus('Call ended');
    remoteWrap.classList.add('empty');
    remoteLabel.style.display = 'none';
  });
  call.on('error', (err)=>{
    log('Call error: ' + err.message + ' — ask your friend to check their code and try again.', 'error');
  });
}

if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){
  log('This browser context is blocking camera/mic access (no navigator.mediaDevices found). This usually means the page is running inside an embedded preview. Download the file and open it directly in Chrome or Edge, then reload.', 'error');
  startCamBtn.disabled = true;
}

startCamBtn.addEventListener('click', async ()=>{
  log('Requesting camera & microphone permission…');
  startCamBtn.disabled = true;
  try{
    localStream = await navigator.mediaDevices.getUserMedia({ video:{ width:640, height:480 }, audio:true });
    localVideo.srcObject = localStream;
    toggleMicBtn.disabled = false;
    toggleCamBtn.disabled = false;
    hangupBtn.disabled = false;
    createOfferBtn.disabled = false;
    createAnswerBtn.disabled = false;
    setStatus('Camera ready — not connected');
    log('Camera ready. ONE of you clicks "Get a call code" and shares the 6-character code shown. The other types it in and clicks "Join call".', 'ok');
  }catch(err){
    startCamBtn.disabled = false;
    let hint = err.message;
    if(err.name === 'NotAllowedError') hint = "Permission denied. Click the camera icon in your browser's address bar and allow access, then try again.";
    if(err.name === 'NotFoundError') hint = 'No camera/microphone was found on this device.';
    if(err.name === 'NotReadableError') hint = 'Your camera is already in use by another app. Close it and try again.';
    log('Could not access camera/microphone: ' + hint, 'error');
  }
});

toggleMicBtn.addEventListener('click', ()=>{
  if(!localStream) return;
  const track = localStream.getAudioTracks()[0];
  track.enabled = !track.enabled;
  toggleMicBtn.textContent = track.enabled ? 'Mute mic' : 'Unmute mic';
});
toggleCamBtn.addEventListener('click', ()=>{
  if(!localStream) return;
  const track = localStream.getVideoTracks()[0];
  track.enabled = !track.enabled;
  toggleCamBtn.textContent = track.enabled ? 'Turn off camera' : 'Turn on camera';
});
hangupBtn.addEventListener('click', ()=>{
  if(activeCall){ activeCall.close(); activeCall = null; }
  setStatus('Call ended');
  remoteWrap.classList.add('empty');
  remoteLabel.style.display = 'none';
});

function makePeer(id, onOpen){
  // No host/port/key set below -> PeerJS automatically uses its free public
  // cloud signaling server (0.peerjs.com), which also brokers STUN/TURN.
  const p = new Peer(id, { debug: 0 });
  p.on('open', (openedId)=>{ onOpen(openedId); });
  p.on('error', (err)=>{
    if(err.type === 'unavailable-id'){
      // extremely rare collision — caller will retry with a new code
      return;
    }
    if(err.type === 'peer-unavailable'){
      log("That code wasn't found. Double check it with your friend — codes are case-insensitive but must match exactly.", 'error');
    } else if(err.type === 'network' || err.type === 'server-error'){
      log('Could not reach the signaling relay. Check your internet connection and try again.', 'error');
    } else {
      log('Connection error: ' + err.type, 'error');
    }
    createOfferBtn.disabled = false;
    createAnswerBtn.disabled = false;
  });
  return p;
}

createOfferBtn.addEventListener('click', async ()=>{
  if(!localStream){ log('Start your camera first.', 'error'); return; }
  createOfferBtn.disabled = true;
  log('Getting your call code…');
  let attempts = 0;

  function attemptCreate(){
    attempts++;
    const code = randomCode(6);
    if(peer) peer.destroy();
    peer = makePeer(code, (id)=>{
      myCodeDisplay.textContent = id.match(/.{1,3}/g).join(' ');
      copyLocalSdpBtn.disabled = false;
      setStatus('Waiting for a friend to join…');
      log('Code ready ✓ — share "'+id+'" with your friend. Keep this tab open; the call connects automatically the moment they join.', 'ok');
    });
    peer.on('error', (err)=>{
      if(err.type === 'unavailable-id' && attempts < 4){ attemptCreate(); }
    });
    peer.on('call', (incomingCall)=>{
      log('Your friend is joining…');
      incomingCall.answer(localStream);
      wireIncomingStream(incomingCall);
    });
  }
  attemptCreate();
});

createAnswerBtn.addEventListener('click', ()=>{
  if(!localStream){ log('Start your camera first.', 'error'); return; }
  const code = joinCodeInput.value.trim().toUpperCase().replace(/\s+/g,'');
  if(!code){ log('Type the 6-character code your friend shared with you.', 'error'); return; }
  createAnswerBtn.disabled = true;
  log('Connecting to code "'+code+'"…');
  if(peer) peer.destroy();
  peer = makePeer(undefined, ()=>{
    const call = peer.call(code, localStream);
    if(!call){
      log('Could not start the call. Check the code and try again.', 'error');
      createAnswerBtn.disabled = false;
      return;
    }
    wireIncomingStream(call);
    log('Joining… this should connect within a few seconds.');
  });
});

copyLocalSdpBtn.addEventListener('click', async ()=>{
  const code = myCodeDisplay.textContent.replace(/\s+/g,'');
  if(!code || code.startsWith('—')) return;
  try{
    await navigator.clipboard.writeText(code);
    copyLocalSdpBtn.textContent = 'Copied ✓';
    setTimeout(()=>copyLocalSdpBtn.textContent='Copy code', 1400);
  }catch(e){ /* clipboard may be unavailable in some contexts — code is still visible/selectable */ }
});