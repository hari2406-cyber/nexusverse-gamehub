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

// Browsers may block audible autoplay until the visitor interacts.
const introVoice = document.getElementById('introVoice');
const introSound = document.getElementById('introSound');
if (introVoice && introSound) {
  const syncVoice = () => {
    introSound.setAttribute('aria-pressed', String(!introVoice.paused));
    introSound.textContent = introVoice.paused ? '♪ Play intro voice' : '♪ Stop intro voice';
  };
  const tryVoice = () => introVoice.play().then(syncVoice).catch(syncVoice);
  tryVoice();
  introSound.addEventListener('click', () => {
    if (introVoice.paused) { introVoice.currentTime = 0; tryVoice(); }
    else { introVoice.pause(); syncVoice(); }
  });
  introVoice.addEventListener('ended', syncVoice);
  document.getElementById('enterHubBtn')?.addEventListener('click', () => {
    introVoice.pause(); syncVoice();
  });
}

// Only a user gesture enables sound. Muting never stops the visual.
const hubVisual = document.getElementById('hubVisual');
const musicToggle = document.getElementById('musicToggle');
const hubStart = document.getElementById('hub');
function updateHubVisibility() {
  if (!hubStart) return;
  const entered = hubStart.getBoundingClientRect().top < window.innerHeight;
  document.body.classList.toggle('hub-entered', entered);
  if (!entered && hubVisual) hubVisual.muted = true;
}
window.addEventListener('scroll', updateHubVisibility, { passive: true });
window.addEventListener('resize', updateHubVisibility);
updateHubVisibility();
if (hubVisual && musicToggle) {
  function syncMusicButton() {
    musicToggle.setAttribute('aria-pressed', String(!hubVisual.muted));
    musicToggle.textContent = hubVisual.muted ? '♪ Music off' : '♪ Music on';
  }
  musicToggle.addEventListener('click', async () => {
    if (!hubVisual.muted) {
      hubVisual.muted = true;
      syncMusicButton();
      return;
    }
    hubVisual.muted = false;
    try { await hubVisual.play(); }
    catch { hubVisual.muted = true; }
    syncMusicButton();
  });
  hubVisual.addEventListener('volumechange', syncMusicButton);
  syncMusicButton();
}

// Launch each procedural realm in the existing game player.
document.querySelectorAll('[data-realm]').forEach(button => {
  button.addEventListener('click', () => {
    const title = button.querySelector('strong').textContent;
    const frame = document.getElementById('gameFrame');
    if (!frame) return;
    frame.src = `procedural-realm.html?realm=${encodeURIComponent(button.dataset.realm)}`;
    frame.title = title;
    document.getElementById('currentGameTitle').textContent = title;
    document.getElementById('gamePlayer').scrollIntoView({ behavior: 'smooth' });
  });
});
