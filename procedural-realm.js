(() => {
  const modes = {
    prism: ['Prism Circuit', '#56e8ff', 'Move with arrows or WASD. Collect the glowing crystals.'],
    orbit: ['Orbit Drift', '#ab86ff', 'Use left and right to change your orbit speed. Collect orbiting lights.'],
    rune: ['Rune Recall', '#ffb95c', 'Remember the flashing tiles, then press their numbers in order.'],
    tide: ['Tidal Runner', '#43f4b5', 'Move up and down to avoid drifting blocks.'],
    forge: ['Crystal Forge', '#ff657e', 'Select the glowing tile using the arrow keys and Enter.'],
    aurora: ['Aurora Sync', '#86acff', 'Match the target color with keys 1–4.']
  };
  const requested = new URLSearchParams(location.search).get('realm');
  const mode = Object.hasOwn(modes, requested) ? requested : 'prism';
  const [name, accent, help] = modes[mode];
  const canvas = document.getElementById('scene'), ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  document.getElementById('title').textContent = name;
  document.getElementById('instructions').textContent = help;
  const colors = ['#56e8ff','#ab86ff','#ffb95c','#43f4b5'];
  const rand = n => Math.floor(Math.random() * n);
  const point = () => ({x: 45 + rand(710), y: 45 + rand(360)});
  let running, score, player, target, objects, cursor, sequence, step, phase, until, colorIndex, speed, elapsed, previous;
  const keys = new Set();
  const trail = [];
  // Bake the static floor illumination and texture once per page load.
  const floor = document.createElement('canvas');
  floor.width = 800; floor.height = 450;
  const floorCtx = floor.getContext('2d');
  const light = floorCtx.createRadialGradient(420,180,10,400,225,500);
  light.addColorStop(0,'#25283d'); light.addColorStop(1,'#080a13');
  floorCtx.fillStyle = light; floorCtx.fillRect(0,0,800,450);
  floorCtx.strokeStyle = '#ffffff0d';
  for (let x=0;x<800;x+=32) { floorCtx.beginPath(); floorCtx.moveTo(x,0); floorCtx.lineTo(x,450); floorCtx.stroke(); }
  for (let y=0;y<450;y+=32) { floorCtx.beginPath(); floorCtx.moveTo(0,y); floorCtx.lineTo(800,y); floorCtx.stroke(); }
  for (let i=0;i<1400;i++) {
    const x=(i*137.51)%800, y=(i*71.73)%450;
    floorCtx.fillStyle=i%2 ? '#ffffff0b' : '#00000018'; floorCtx.fillRect(x,y,2,1);
  }
  function reset() {
    running = true; score = 0; player = {x: 400, y: 225}; target = point();
    objects = Array.from({length: 6}, (_, i) => ({x: 850 + i * 155, y: 50 + rand(350)}));
    cursor = 0; sequence = [rand(4), rand(4), rand(4)]; step = 0;
    phase = 'show'; until = 0; colorIndex = rand(4); speed = 1.5; elapsed = 0; keys.clear();
    trail.length = 0;
    if (mode === 'orbit') {
      const angle = Math.random()*Math.PI*2;
      target = {x:400+Math.cos(angle)*165,y:225+Math.sin(angle)*165};
    }
    if (mode === 'forge') colorIndex = 1 + rand(8);
    scoreEl.textContent = 'Score: 0';
  }
  function addScore() { score++; scoreEl.textContent = 'Score: ' + score; }
  function action(key) {
    if (!running) return;
    if (mode === 'rune' && /^[1-4]$/.test(key) && phase === 'input') {
      if (+key - 1 === sequence[step]) {
        if (++step === sequence.length) {
          addScore(); sequence = [...sequence.slice(1), rand(4)]; step = 0; phase = 'show'; until = elapsed;
        }
      } else { step = 0; phase = 'show'; until = elapsed; }
    }
    if (mode === 'aurora' && /^[1-4]$/.test(key)) {
      if (+key - 1 === colorIndex) { addScore(); colorIndex = (colorIndex + 1 + rand(3)) % 4; }
    }
    if (mode === 'forge' && key === 'enter') {
      if (cursor === colorIndex) { addScore(); colorIndex = (colorIndex + 1 + rand(8)) % 9; }
    }
  }
  const arrows = {ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',a:'left',d:'right',w:'up',s:'down'};
  document.addEventListener('keydown', e => {
    const key = e.key.toLowerCase(), dir = arrows[e.key] || arrows[key];
    if (dir || /^[1-4]$/.test(key) || key === 'enter') {
      if (e.target.tagName === 'BUTTON' && key === 'enter') return;
      e.preventDefault();
      if (!e.repeat) {
        if (mode === 'forge' && dir) {
          const delta = {left: -1, right: 1, up: -3, down: 3}[dir];
          cursor = (cursor + delta + 9) % 9;
        }
        action(dir || key);
      }
      keys.add(dir || key);
    }
  });
  document.addEventListener('keyup', e => keys.delete(arrows[e.key] || arrows[e.key.toLowerCase()] || e.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());
  document.querySelectorAll('[data-dir]').forEach(b => {
    const dir = b.dataset.dir;
    b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); keys.add(dir);
      if (mode === 'forge') cursor = (cursor + ({left:-1,right:1,up:-3,down:3}[dir]) + 9) % 9;
    });
    for (const event of ['pointerup','pointercancel','lostpointercapture']) b.addEventListener(event, () => keys.delete(dir));
  });
  document.getElementById('restart').addEventListener('click', reset);
  if (mode === 'rune' || mode === 'aurora' || mode === 'forge') {
    const controls = document.getElementById('pad');
    controls.replaceChildren();
    const labels = mode === 'forge' ? ['←','↑','↓','→','Enter'] : ['1','2','3','4'];
    labels.forEach(label => {
      const b = document.createElement('button'); b.textContent = label;
      b.onclick = () => {
        const dir = {'←':'left','↑':'up','↓':'down','→':'right'}[label];
        if (dir) cursor = (cursor + ({left:-1,right:1,up:-3,down:3}[dir]) + 9) % 9;
        else action(label.toLowerCase());
      };
      controls.append(b);
    });
  }
  function update(dt) {
    elapsed += dt;
    const dx = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0);
    const dy = (keys.has('down') ? 1 : 0) - (keys.has('up') ? 1 : 0);
    if (mode === 'prism') {
      player.x = Math.max(15, Math.min(785, player.x + dx * dt * 240));
      player.y = Math.max(15, Math.min(435, player.y + dy * dt * 240));
      if (Math.hypot(player.x-target.x, player.y-target.y) < 32) { addScore(); target = point(); }
    } else if (mode === 'orbit') {
      speed = Math.max(.4, Math.min(4, speed + dx * dt * 2));
      const angle = elapsed * speed;
      player = {x: 400 + Math.cos(angle)*165, y: 225 + Math.sin(angle)*165};
      if (Math.hypot(player.x-target.x, player.y-target.y) < 28) {
        addScore(); const a = Math.random()*Math.PI*2; target = {x:400+Math.cos(a)*165,y:225+Math.sin(a)*165};
      }
    } else if (mode === 'tide') {
      player.y = Math.max(18, Math.min(432, player.y + dy * dt * 260));
      objects.forEach(o => { o.x -= dt * 180; if (o.x < -35) { o.x = 830; o.y = 35 + rand(380); addScore(); }
        if (Math.abs(o.x-player.x)<35 && Math.abs(o.y-player.y)<30) running = false;
      });
      player.x = 145;
    } else if (mode === 'rune' && phase === 'show') {
      if (elapsed-until > 2.4) { phase = 'input'; step = 0; }
    }
  }
  function tile(x,y,w,h,color,label) {
    const g = ctx.createLinearGradient(x,y,x+w,y+h);
    g.addColorStop(0,'#344052'); g.addColorStop(.38,color); g.addColorStop(1,'#101421');
    ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = 14; ctx.fillStyle = g;
    ctx.beginPath(); ctx.roundRect(x,y,w,h,10); ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffffff66'; ctx.stroke();
    if (label) { ctx.fillStyle='#fff'; ctx.font='bold 24px system-ui'; ctx.textAlign='center'; ctx.fillText(label,x+w/2,y+h/2+8); }
    ctx.restore();
  }
  function crystal(p, color, size) {
    ctx.save(); ctx.translate(p.x,p.y); ctx.shadowColor=color; ctx.shadowBlur=22;
    const g=ctx.createLinearGradient(-size,-size,size,size); g.addColorStop(0,'white'); g.addColorStop(.35,color); g.addColorStop(1,'#17152a');
    ctx.fillStyle=g; ctx.beginPath(); ctx.moveTo(0,-size); ctx.lineTo(size*.75,0); ctx.lineTo(0,size); ctx.lineTo(-size*.75,0); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function draw() {
    ctx.drawImage(floor,0,0);
    if (mode === 'orbit') {
      ctx.strokeStyle=accent;ctx.beginPath();ctx.arc(400,225,165,0,Math.PI*2);ctx.stroke();
    }
    if (['prism','orbit','tide'].includes(mode)) {
      // Reflected glow on the floor plane, then emissive objects.
      ctx.save();ctx.globalAlpha=.22;ctx.fillStyle=accent;ctx.filter='blur(10px)';
      ctx.beginPath();ctx.ellipse(player.x,Math.min(435,player.y+23),22,5,0,0,Math.PI*2);ctx.fill();ctx.restore();
      if (mode === 'tide') objects.forEach(o => tile(o.x-20,o.y-22,40,44,accent));
      else crystal(target,accent,19);
      // A flattened mirrored image suggests a reflective floor; fading
      // historical positions provide a low cost motion trail.
      ctx.save(); ctx.globalAlpha=.2; ctx.translate(player.x,player.y+25);
      ctx.scale(1,-.38); crystal({x:0,y:0},accent,15); ctx.restore();
      trail.forEach((p,i) => { ctx.save(); ctx.globalAlpha=(i+1)/trail.length*.22; crystal(p,accent,12); ctx.restore(); });
      crystal(player,'#e1edff',15);
    } else if (mode === 'rune') {
      const flash = phase === 'show' ? sequence[Math.min(2, Math.floor((elapsed-until)/.8))] : -1;
      colors.forEach((c,i) => tile(185+(i%2)*225,35+Math.floor(i/2)*180,200,150, i===flash ? c : '#262b3b',String(i+1)));
    } else if (mode === 'forge') {
      for(let i=0;i<9;i++) {
        const x=190+(i%3)*145,y=18+Math.floor(i/3)*140;
        tile(x,y,130,125,i===colorIndex ? accent : '#262b3b',i===cursor ? '●' : '');
      }
    } else {
      tile(265,30,270,130,colors[colorIndex],'TARGET');
      colors.forEach((c,i)=>tile(35+i*185,230,165,155,c,String(i+1)));
    }
    if (!running) {
      ctx.fillStyle='#080a13cc';ctx.fillRect(0,0,800,450);ctx.fillStyle='#fff';ctx.font='bold 30px system-ui';ctx.textAlign='center';ctx.fillText('Press Start / Restart to play again',400,230);
    }
  }
  function loop(now) {
    const dt = previous == null ? 0 : Math.min(.04,(now-previous)/1000); previous = now;
    if (running) {
      update(dt);
      if (['prism','orbit','tide'].includes(mode)) {
        trail.push({...player}); if (trail.length > 5) trail.shift();
      }
    }
    draw(); requestAnimationFrame(loop);
  }
  reset(); requestAnimationFrame(loop);
})();
