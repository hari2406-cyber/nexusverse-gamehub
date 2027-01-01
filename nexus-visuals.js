// Respect reduced-motion settings for the decorative video loops.
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
function updateCyberVideos() {
  document.querySelectorAll('.cybercore-video, .hub-cyber-video').forEach(video => {
    if (motionPreference.matches) video.pause();
    else video.play().catch(() => {});
  });
}
updateCyberVideos();
motionPreference.addEventListener('change', updateCyberVideos);

// Website audio: browsers can block audible autoplay until a user gesture.
const introVoice = document.getElementById('introVoice');
const introSound = document.getElementById('introSound');
const hubVisual = document.getElementById('hubVisual');
const musicToggle = document.getElementById('musicToggle');
const hubStart = document.getElementById('hub');
let soundEnabled = true, inHub = false, inGame = false;
function syncAudioControls() {
  if (introSound) {
    introSound.setAttribute('aria-pressed', String(soundEnabled));
    introSound.textContent = soundEnabled ? '♪ Mute website audio' : '♪ Enable website audio';
  }
  if (musicToggle) {
    musicToggle.setAttribute('aria-pressed', String(soundEnabled && !inGame));
    musicToggle.textContent = soundEnabled ? '♪ Sound on' : '♪ Sound off';
  }
}
function startVoice() {
  if (!introVoice || !soundEnabled || inGame || !introVoice.paused || introVoice.ended) return;
  introVoice.play().then(syncAudioControls).catch(syncAudioControls);
}
function startHubSound() {
  if (!hubVisual) return;
  hubVisual.muted = !soundEnabled || !inHub || inGame;
  hubVisual.play().catch(() => { hubVisual.muted = true; });
}
function setWebsiteSound(enabled) {
  soundEnabled = enabled;
  if (!enabled) introVoice?.pause();
  else startVoice();
  startHubSound();
  syncAudioControls();
}
function updateHubVisibility() {
  if (!hubStart) return;
  const entered = hubStart.getBoundingClientRect().top < window.innerHeight;
  if (entered !== inHub) {
    inHub = entered;
    if (!entered) inGame = false;
    startHubSound();
  }
  document.body.classList.toggle('hub-entered', entered);
}
window.addEventListener('scroll', updateHubVisibility, { passive: true });
window.addEventListener('resize', updateHubVisibility);
updateHubVisibility();
startVoice();
// Retry after interaction when the browser rejects audible autoplay.
document.addEventListener('pointerdown', () => { startVoice(); if (inHub) startHubSound(); }, { passive: true });
document.addEventListener('keydown', () => { startVoice(); if (inHub) startHubSound(); });
introSound?.addEventListener('click', () => setWebsiteSound(!soundEnabled));
musicToggle?.addEventListener('click', () => setWebsiteSound(!soundEnabled));
introVoice?.addEventListener('ended', syncAudioControls);
// Called by all game launch paths. The game's iframe controls its own audio.
window.silenceWebsiteForGame = () => {
  inGame = true;
  introVoice?.pause();
  if (hubVisual) hubVisual.muted = true;
  syncAudioControls();
};
window.addEventListener('blur', () => {
  if (document.activeElement === document.getElementById('gameFrame')) window.silenceWebsiteForGame();
});
document.getElementById('resumeHubAudio')?.addEventListener('click', () => {
  inGame = false; startHubSound(); syncAudioControls();
});
syncAudioControls();

// Launch each procedural realm in the existing game player.
document.querySelectorAll('[data-realm]').forEach(button => {
  button.addEventListener('click', () => {
    window.silenceWebsiteForGame();
    const title = button.querySelector('strong').textContent;
    const frame = document.getElementById('gameFrame');
    if (!frame) return;
    frame.src = `procedural-realm.html?realm=${encodeURIComponent(button.dataset.realm)}`;
    frame.title = title;
    document.getElementById('currentGameTitle').textContent = title;
    document.getElementById('gamePlayer').scrollIntoView({ behavior: 'smooth' });
  });
});
