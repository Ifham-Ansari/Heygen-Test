// main.js
// Uses HeyGen Streaming Avatar SDK (make sure the SDK <script> is included in your HTML)
// Example: <script src="https://sdk.heygen.com/streaming-avatar/v1/streaming-avatar.umd.js"></script>

const logEl = document.getElementById('log');
const videoEl = document.getElementById('videoElement');

function log(msg, type = 'info') {
  const time = new Date().toLocaleTimeString();
  logEl.innerHTML += `[${time}] ${msg}<br>`;
  logEl.scrollTop = logEl.scrollHeight;
  console[type === 'error' ? 'error' : 'log'](msg);
}

// UI references
const textModeBtn = document.getElementById('textModeBtn');
const voiceModeBtn = document.getElementById('voiceModeBtn');
const textModeControls = document.getElementById('textModeControls');
const voiceModeControls = document.getElementById('voiceModeControls');
const voiceStatus = document.getElementById('voiceStatus');
const textInput = document.getElementById('textInput');
const sendTextBtn = document.getElementById('sendTextBtn');
const startSessionBtn = document.getElementById('startSessionBtn');
const stopSessionBtn = document.getElementById('stopSessionBtn');
const startVoiceBtn = document.getElementById('startVoiceBtn');
const stopVoiceBtn = document.getElementById('stopVoiceBtn');

let currentMode = 'text';
let avatar = null;
let sessionData = null;

async function switchMode(mode) {
  if (currentMode === mode) return;
  currentMode = mode;
  if (mode === 'text') {
    textModeBtn.classList.add('active');
    voiceModeBtn.classList.remove('active');
    textModeControls.style.display = 'flex';
    voiceModeControls.style.display = 'none';
    if (avatar && typeof avatar.closeVoiceChat === 'function') {
      try { await avatar.closeVoiceChat(); } catch (e) { log('Error closing voice chat: ' + e, 'error'); }
    }
  } else {
    textModeBtn.classList.remove('active');
    voiceModeBtn.classList.add('active');
    textModeControls.style.display = 'none';
    voiceModeControls.style.display = 'flex';
    if (avatar) {
      await startVoiceChat();
    }
  }
}

async function fetchAccessToken() {
  const res = await fetch('/token');
  if (!res.ok) throw new Error('Failed to get token from server');
  const j = await res.json();
  return j.token;
}

async function initializeAvatarSession() {
  try {
    log('Fetching streaming token from server...');
    const token = await fetchAccessToken();

    // ✅ Create streaming avatar instance
    avatar = new StreamingAvatar({ token });

    log('Creating and starting avatar stream...');
    sessionData = await avatar.createStartAvatar({
      avatarName: 'default',   // replace with actual avatar ID if needed
      quality: 'high',
      disableIdleTimeout: true,
      language: 'en'
    });

    // ✅ When stream is ready
    avatar.on('stream_ready', (detail) => {
      if (detail && detail.stream) {
        videoEl.srcObject = detail.stream;
        videoEl.onloadedmetadata = () => videoEl.play().catch(console.error);
      }
      voiceModeBtn.disabled = false;
      log('Stream is ready. Voice mode enabled.');
    });

    // ✅ Handle events
    const StreamingEvents = window.StreamingEvents || {
      USER_START: 'USER_START',
      USER_STOP: 'USER_STOP',
      AVATAR_START_TALKING: 'AVATAR_START_TALKING',
      AVATAR_STOP_TALKING: 'AVATAR_STOP_TALKING'
    };

    avatar.on(StreamingEvents.USER_START, () => voiceStatus.textContent = 'Listening...');
    avatar.on(StreamingEvents.USER_STOP, () => voiceStatus.textContent = 'Processing...');
    avatar.on(StreamingEvents.AVATAR_START_TALKING, () => voiceStatus.textContent = 'Avatar is speaking...');
    avatar.on(StreamingEvents.AVATAR_STOP_TALKING, () => voiceStatus.textContent = 'Waiting for you...');

    stopSessionBtn.disabled = false;
    startSessionBtn.disabled = true;
    log('Avatar session initialized successfully.');
  } catch (err) {
    log('Failed to initialize avatar session: ' + err.message, 'error');
  }
}

async function startVoiceChat() {
  if (!avatar) return;
  try {
    await avatar.startVoiceChat({ useSilencePrompt: false });
    voiceStatus.textContent = 'Waiting for you to speak...';
    log('Voice chat started.');
  } catch (e) {
    log('Error starting voice chat: ' + e.message, 'error');
  }
}

async function stopVoiceChat() {
  if (!avatar) return;
  try {
    await avatar.closeVoiceChat();
    voiceStatus.textContent = 'Voice chat stopped';
    log('Voice chat stopped.');
  } catch (e) {
    log('Error stopping voice chat: ' + e.message, 'error');
  }
}

async function sendTextTask() {
  if (!avatar || !sessionData) {
    log('No active session to send text', 'error');
    return;
  }
  const txt = textInput.value.trim();
  if (!txt) return;
  try {
    await avatar.task({
      session_id: sessionData.session_id,
      text: txt,
      task_type: 'talk'
    });
    log('Sent text: ' + txt);
    textInput.value = '';
  } catch (e) {
    log('Error sending text: ' + e.message, 'error');
  }
}

async function stopSession() {
  try {
    if (avatar) {
      try { await avatar.closeVoiceChat(); } catch (_) { }
      try { await avatar.stop(); } catch (_) { }
      avatar = null;
    }
    videoEl.srcObject = null;
    stopSessionBtn.disabled = true;
    startSessionBtn.disabled = false;
    voiceModeBtn.disabled = true;
    log('Session stopped and cleaned up.');
  } catch (e) {
    log('Error stopping session: ' + e.message, 'error');
  }
}

// --- UI bindings ---
textModeBtn.addEventListener('click', () => switchMode('text'));
voiceModeBtn.addEventListener('click', () => switchMode('voice'));
sendTextBtn.addEventListener('click', sendTextTask);
startSessionBtn.addEventListener('click', initializeAvatarSession);
stopSessionBtn.addEventListener('click', stopSession);
startVoiceBtn.addEventListener('click', startVoiceChat);
stopVoiceBtn.addEventListener('click', stopVoiceChat);
textInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendTextTask(); });
