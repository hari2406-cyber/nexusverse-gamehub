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
