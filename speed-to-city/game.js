(() => {
  const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
  const hud = document.getElementById('hud'), keys = new Set();
  const stops = [[0,-42],[42,0],[0,42],[-42,0]], blocks = [];
  const colors = ['#c38c63','#7daca8','#c48d81','#9a9cb4'];
  for (const x of [-48,-32,-16,16,32,48]) for (const y of [-48,-32,-16,16,32,48])
    blocks.push({x,y,color:colors[Math.abs(x*3+y)%4]});
  let bike, stop, carrying, coins, notice, noticeTime;
  function reset() {
    bike={x:0,y:12,angle:-Math.PI/2,speed:0}; stop=0; carrying=false; coins=0;
    notice='Drive to the orange ring for your first ride.'; noticeTime=4; keys.clear();
  }
  function interact() {
    const [x,y]=stops[stop];
    if (Math.hypot(bike.x-x,bike.y-y)>5 || Math.abs(bike.speed)>3) {
      notice='Stop inside the orange ring first.'; noticeTime=2; return;
    }
    if (carrying) { coins+=100; notice='Ride complete! +100 coins'; }
    else notice='Passenger aboard. Follow the next ring.';
    carrying=!carrying; stop=(stop+1)%stops.length; noticeTime=3;
  }
  function key(e, down) {
    const code=({ArrowUp:'KeyW',ArrowDown:'KeyS',ArrowLeft:'KeyA',ArrowRight:'KeyD'})[e.code] || e.code;
    if (!['KeyW','KeyS','KeyA','KeyD','KeyE'].includes(code)) return;
    if (e.target.tagName==='BUTTON' && e.code==='Space') return;
    e.preventDefault();
    if (down) { keys.add(code); if (code==='KeyE' && !e.repeat) interact(); } else keys.delete(code);
  }
  window.addEventListener('keydown',e=>key(e,true)); window.addEventListener('keyup',e=>key(e,false));
  window.addEventListener('blur',()=>keys.clear());
  document.querySelectorAll('[data-key]').forEach(b=>{
    b.addEventListener('pointerdown',e=>{ b.setPointerCapture(e.pointerId); keys.add(b.dataset.key); });
    for (const event of ['pointerup','pointercancel','lostpointercapture']) b.addEventListener(event,()=>keys.delete(b.dataset.key));
  });
  document.getElementById('interact').onclick=interact; document.getElementById('reset').onclick=reset;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function update(dt) {
    const throttle=Number(keys.has('KeyW'))-Number(keys.has('KeyS'));
    const turn=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
    const target=throttle>0?18:throttle<0?-5:0;
    const step=(throttle?9:5)*dt;
    bike.speed+=clamp(target-bike.speed,-step,step);
    bike.angle+=turn*clamp(Math.abs(bike.speed)/7,0,1)*1.9*dt*(bike.speed<0?-1:1);
    const nx=clamp(bike.x+Math.cos(bike.angle)*bike.speed*dt,-63,63);
    const ny=clamp(bike.y+Math.sin(bike.angle)*bike.speed*dt,-63,63);
    if (blocks.some(b=>Math.abs(nx-b.x)<5.8 && Math.abs(ny-b.y)<5.8)) bike.speed*=-0.22;
    else { bike.x=nx; bike.y=ny; }
    noticeTime=Math.max(0,noticeTime-dt);
  }
  function draw() {
    const scale=4.05, ox=480, oy=270;
    ctx.fillStyle='#454a50';ctx.fillRect(0,0,960,540);
    ctx.save();ctx.translate(ox,oy);ctx.scale(scale,scale);ctx.translate(-bike.x,-bike.y);
    ctx.strokeStyle='#ffffff0b';ctx.lineWidth=.12;
    for(let i=-65;i<65;i+=2){ctx.beginPath();ctx.moveTo(i,-65);ctx.lineTo(i,65);ctx.stroke();}
    ctx.strokeStyle='#e8c984';ctx.lineWidth=.23;ctx.setLineDash([2.2,2.8]);
    ctx.beginPath();ctx.moveTo(0,-65);ctx.lineTo(0,65);ctx.moveTo(-65,0);ctx.lineTo(65,0);ctx.stroke();ctx.setLineDash([]);
    blocks.forEach(b=>{
      ctx.fillStyle='#252831';ctx.fillRect(b.x-5.4+1,b.y-5.4+1,11,11);
      ctx.fillStyle=b.color;ctx.fillRect(b.x-5,b.y-5,10,10);
      ctx.fillStyle='#ffffff20';ctx.fillRect(b.x-5,b.y-5,10,1);
      ctx.fillStyle='#354959';for(let k=0;k<3;k++)ctx.fillRect(b.x-4+k*3,b.y-2,1.8,2.3);
      ctx.fillStyle='#974b35';ctx.fillRect(b.x-4,b.y+2,8,1.3);
      ctx.fillStyle='#f4d49c';ctx.font='bold 1px sans-serif';ctx.textAlign='center';ctx.fillText('TEA KADAI',b.x,b.y+3);
    });
    const [sx,sy]=stops[stop];ctx.strokeStyle='#ffb13b';ctx.lineWidth=.5;ctx.beginPath();ctx.arc(sx,sy,3.2,0,Math.PI*2);ctx.stroke();
    ctx.fillStyle='#ffac3c35';ctx.fill();
    ctx.translate(bike.x,bike.y);ctx.rotate(bike.angle);
    ctx.fillStyle='#171a21';ctx.fillRect(-1.4,-.42,2.8,.84);
    ctx.fillStyle='#ffb72e';ctx.fillRect(-.85,-.45,1.7,.9);
    ctx.fillStyle='#263a50';ctx.beginPath();ctx.arc(-.1,0,.48,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#fff2c4';ctx.fillRect(1.15,-.22,.25,.44);ctx.restore();
    ctx.fillStyle='#10131cce';ctx.fillRect(12,12,320,62);
    ctx.fillStyle='#fff';ctx.font='bold 17px system-ui';ctx.textAlign='left';
    ctx.fillText(Math.round(Math.abs(bike.speed)*3.6)+' km/h  ·  '+coins+' coins',22,36);
    ctx.font='14px system-ui';ctx.fillStyle='#ffd28b';ctx.fillText(noticeTime>0?notice:(carrying?'Drop off':'Pick up')+' · '+Math.round(Math.hypot(sx-bike.x,sy-bike.y))+' m',22,59);
    hud.textContent=carrying?'Passenger aboard':'Looking for passenger';
  }
  let last=0;function loop(t){const dt=last?Math.min(.04,(t-last)/1000):0;last=t;update(dt);draw();requestAnimationFrame(loop);}
  reset();requestAnimationFrame(loop);
})();
