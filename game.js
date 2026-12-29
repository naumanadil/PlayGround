(() => {
  const canvas = document.querySelector('#game');
  const ctx = canvas.getContext('2d');
  const frame = document.querySelector('#gameFrame');
  const overlay = document.querySelector('#overlay');
  const intro = document.querySelector('#introCard');
  const result = document.querySelector('#resultCard');
  const tapHint = document.querySelector('#tapHint');
  const scoreEl = document.querySelector('#score');
  const bestEl = document.querySelector('#bestScore');
  const statusEl = document.querySelector('#statusText');
  const W = 960;
  let H = 570, ground = 528;
  let dpr = 1, mode = 'ready', last = 0, time = 0, score = 0;
  let best = Number(localStorage.getItem('skyline-skip-best') || 0);
  let bird = { x: 250, y: 275, vy: 0, tilt: 0, wing: 0 };
  let buildings = [], particles = [], audioCtx = null, soundOn = false;
  bestEl.textContent = String(best).padStart(2, '0');

  function resize() {
    const box = frame.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, 2);
    H = W * box.height / box.width;
    ground = H - 42;
    canvas.width = Math.round(box.width * dpr);
    canvas.height = Math.round(box.height * dpr);
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  }
  new ResizeObserver(resize).observe(frame); resize();
  const rand = (a,b) => a + Math.random() * (b-a);

  function makeBuilding(x, starter=false) {
    const gap = 180;
    const center = rand(H * .5 - 42, H * .5 + 42);
    const width = rand(108, 144);
    const palette = [
      { face:'#d68d72', side:'#b86f61', shade:'#a65b57', window:'#ffd9a5', trim:'#f1b08e' },
      { face:'#839caa', side:'#647f91', shade:'#526b7d', window:'#ffe2a6', trim:'#b4c5c6' },
      { face:'#b7a07d', side:'#978464', shade:'#817252', window:'#fce0a2', trim:'#d7c29c' },
      { face:'#a78c9a', side:'#876f83', shade:'#725b71', window:'#ffe0aa', trim:'#c4a8ae' },
      { face:'#79978f', side:'#5e7e78', shade:'#4e6a68', window:'#ffdda4', trim:'#a8bbb0' },
    ];
    const style = palette[Math.floor(rand(0,palette.length))];
    return { x, width, gap, center, style, type: Math.floor(rand(0,4)), passed:false, seed: Math.floor(rand(1,1000)), starter };
  }
  function reset() {
    score = 0; scoreEl.textContent = '00';
    bird = { x: 250, y: H * .5, vy: 0, tilt: 0, wing: 0 };
    buildings = [makeBuilding(710), makeBuilding(1050), makeBuilding(1390)];
    particles = [];
  }
  reset();

  function start() {
    if (mode === 'playing') return;
    if (mode === 'over') reset();
    mode = 'playing';
    intro.classList.add('hidden'); result.classList.add('hidden'); tapHint.classList.remove('hidden');
    statusEl.textContent = 'KEEP YOUR WINGS UP';
    flap();
  }
  function flap() {
    if (mode === 'ready') { start(); return; }
    if (mode !== 'playing') return;
    bird.vy = -405;
    bird.wing = 1;
    tone(430, .045, 'sine', .045);
    for (let i=0;i<4;i++) particles.push({x:bird.x-18,y:bird.y+rand(-5,8),vx:rand(-60,-20),vy:rand(-18,25),life:rand(.18,.38),r:rand(2,4),color:'#fff2d4'});
  }
  function endGame() {
    if (mode !== 'playing') return;
    mode = 'over'; tapHint.classList.add('hidden');
    statusEl.textContent = 'FLIGHT COMPLETE';
    if (score > best) { best = score; localStorage.setItem('skyline-skip-best', best); bestEl.textContent = String(best).padStart(2, '0'); }
    document.querySelector('#finalScore').textContent = score;
    document.querySelector('#resultTitle').textContent = score >= 10 ? 'City legend!' : score >= 4 ? 'Nice flying!' : 'So close!';
    document.querySelector('#resultKicker').textContent = score > 0 ? 'A VERY NICE LITTLE FLIGHT' : 'THE CITY WELCOMES YOU BACK';
    result.classList.remove('hidden'); tone(150, .22, 'triangle', .08);
  }
  function tone(freq, duration, type='sine', volume=.05) {
    if (!soundOn) return;
    try {
      audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
      osc.type = type; osc.frequency.value = freq; gain.gain.setValueAtTime(volume, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, audioCtx.currentTime + duration);
      osc.connect(gain); gain.connect(audioCtx.destination); osc.start(); osc.stop(audioCtx.currentTime+duration);
    } catch (_) {}
  }

  document.querySelector('#playBtn').addEventListener('click', start);
  document.querySelector('#retryBtn').addEventListener('click', start);
  document.querySelector('#soundBtn').addEventListener('click', () => {
    soundOn = !soundOn;
    document.querySelector('#soundIcon').textContent = soundOn ? '♫' : '♪';
    document.querySelector('#soundBtn').setAttribute('aria-label', soundOn ? 'Mute sound' : 'Enable sound');
    if (soundOn) tone(580,.09,'sine',.04);
  });
  canvas.addEventListener('pointerdown', e => { e.preventDefault(); flap(); });
  window.addEventListener('keydown', e => {
    if (['Space','ArrowUp','KeyW'].includes(e.code)) { e.preventDefault(); if (mode === 'over') start(); else flap(); }
  });

  function roundedRect(x,y,w,h,r,fill) {
    if (h <= 0 || w <= 0) return;
    ctx.beginPath(); ctx.roundRect(x,y,w,h,Math.min(r,w/2,h/2)); ctx.fillStyle=fill; ctx.fill();
  }
  function drawSky() {
    const sky = ctx.createLinearGradient(0,0,0,H);
    sky.addColorStop(0,'#8ec4d3'); sky.addColorStop(.55,'#d5d7c8'); sky.addColorStop(1,'#f6c9a7');
    ctx.fillStyle=sky; ctx.fillRect(0,0,W,H);
    // softly glowing afternoon sun
    const glow=ctx.createRadialGradient(710,135,8,710,135,145);
    glow.addColorStop(0,'#fff5c4b8');glow.addColorStop(.34,'#fff0bd55');glow.addColorStop(1,'#fff1c400');
    ctx.fillStyle=glow;ctx.fillRect(560,0,300,290);
    ctx.fillStyle='#fff0c8';ctx.beginPath();ctx.arc(710,135,34,0,Math.PI*2);ctx.fill();
    // little wispy clouds
    for (let i=0;i<4;i++) {
      let cx=((i*280 + 70 - (time*8)%1120)+1120)%1120-60, cy=92+(i%3)*50;
      ctx.fillStyle='#ffffff35';ctx.beginPath();ctx.ellipse(cx,cy,45,8,0,0,Math.PI*2);ctx.ellipse(cx+24,cy-4,23,10,0,0,Math.PI*2);ctx.ellipse(cx-22,cy-2,20,7,0,0,Math.PI*2);ctx.fill();
    }
    // far away hills
    ctx.fillStyle='#779d9d36';ctx.beginPath();ctx.moveTo(0,390);
    for(let x=0;x<=W+20;x+=20) ctx.lineTo(x,355+Math.sin(x*.011+1.4)*24+Math.sin(x*.024)*9);
    ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();
    // quiet distant skyline, parallax
    for(let i=0;i<15;i++){
      const bw=38+(i*19%33), bh=50+(i*31%95);
      const x=((i*86-(time*18)%1290)+1290)%1290-170;
      const y=ground-bh;
      ctx.fillStyle=i%2?'#5d7c8060':'#53777b50';ctx.fillRect(x,y,bw,bh);
      ctx.fillStyle='#ffe0ab55';
      for(let wy=y+12;wy<ground-10;wy+=15) for(let wx=x+9;wx<x+bw-7;wx+=14) if((Math.floor(wx+wy+i)%3)!==0)ctx.fillRect(wx,wy,4,6);
    }
  }
  function drawBuilding(b) {
    const {x,width:w,center:c,gap:g,style:s,type}=b;
    const topH = c-g/2, botY=c+g/2;
    // cast shadow and side depth
    ctx.fillStyle='#374a5540';ctx.fillRect(x+w-5,0,7,topH+5);ctx.fillRect(x+w-5,botY,7,ground-botY+8);
    // main building slabs
    ctx.fillStyle=s.face;ctx.fillRect(x,0,w,topH);
    ctx.fillStyle=s.side;ctx.beginPath();ctx.moveTo(x+w,0);ctx.lineTo(x+w+13,7);ctx.lineTo(x+w+13,topH-5);ctx.lineTo(x+w,topH);ctx.fill();
    ctx.fillStyle=s.face;ctx.fillRect(x,botY,w,ground-botY+8);
    ctx.fillStyle=s.side;ctx.beginPath();ctx.moveTo(x+w,botY);ctx.lineTo(x+w+13,botY-5);ctx.lineTo(x+w+13,ground+6);ctx.lineTo(x+w,ground+8);ctx.fill();
    // rooftop construction and stepped crown, unique profiles
    if(type===0){
      ctx.fillStyle=s.shade;ctx.fillRect(x-7,topH-9,w+13,10);ctx.fillRect(x+w*.22,topH-27,w*.56,19);ctx.fillRect(x+w*.35,topH-36,w*.3,10);
      ctx.fillStyle=s.trim;ctx.fillRect(x+w*.29,topH-23,w*.42,2);
    }else if(type===1){
      ctx.fillStyle=s.shade;ctx.fillRect(x-6,topH-8,w+12,9);ctx.fillRect(x+9,topH-22,w-18,15);ctx.fillStyle=s.trim;ctx.fillRect(x+13,topH-19,w-26,3);
      ctx.fillStyle=s.shade;ctx.fillRect(x+w*.44,topH-37,w*.12,16);ctx.fillRect(x+w*.48,topH-44,w*.04,9);
    }else if(type===2){
      ctx.fillStyle=s.shade;ctx.fillRect(x-7,topH-8,w+14,9);ctx.beginPath();ctx.moveTo(x+w*.15,topH-8);ctx.lineTo(x+w*.5,topH-35);ctx.lineTo(x+w*.85,topH-8);ctx.fill();ctx.fillStyle=s.trim;ctx.fillRect(x+w*.45,topH-34,w*.1,25);
    }else{
      ctx.fillStyle=s.shade;ctx.fillRect(x-6,topH-8,w+12,9);ctx.fillRect(x+w*.12,topH-24,w*.76,18);ctx.fillRect(x+w*.25,topH-33,w*.5,10);ctx.fillStyle=s.trim;ctx.fillRect(x+w*.31,topH-30,w*.38,3);
    }
    // architectural windows
    const winW=10, winH=15, cols=Math.max(2,Math.floor((w-26)/22));
    for(let col=0;col<cols;col++) for(let row=0;row<Math.ceil(ground/25);row++){
      const wx=x+13+col*((w-24)/cols), wy=18+row*25;
      if(wx+winW>x+w-8)continue;
      if(wy+winH<topH-45){
        ctx.fillStyle=(Math.sin((row+1)*17+(col+1)*31+b.seed)>-.08)?s.window:'#45596244';
        ctx.fillRect(wx,wy,winW,winH);ctx.fillStyle='#fff8d455';ctx.fillRect(wx+1,wy+1,2,winH-2);
      }
    }
    for(let col=0;col<cols;col++)for(let row=0;row<Math.ceil(ground/25);row++){
      const wx=x+13+col*((w-24)/cols),wy=botY+18+row*25;
      if(wx+winW>x+w-8)continue;
      if(wy+winH<ground-8){
        ctx.fillStyle=(Math.sin((row+2)*17+(col+3)*31+b.seed)>-.08)?s.window:'#45596244';ctx.fillRect(wx,wy,winW,winH);
        ctx.fillStyle='#fff8d455';ctx.fillRect(wx+1,wy+1,2,winH-2);
      }
    }
    // ledges at the safe passage opening
    ctx.fillStyle=s.trim;ctx.fillRect(x-4,topH-4,w+8,5);ctx.fillRect(x-4,botY-1,w+8,5);
    ctx.fillStyle='#fff2d455';ctx.fillRect(x-3,topH-4,w+5,1);
  }
  function drawGround() {
    const g=ctx.createLinearGradient(0,ground,0,H);g.addColorStop(0,'#586e64');g.addColorStop(.08,'#384f52');g.addColorStop(1,'#273d47');
    ctx.fillStyle=g;ctx.fillRect(0,ground,W,H-ground);
    ctx.fillStyle='#f2bb88';ctx.fillRect(0,ground,W,4);
    // road stripe and tiny curb marks
    ctx.fillStyle='#dcb98c44';ctx.fillRect(0,ground+12,W,1);
    for(let x=-(time*48%70);x<W;x+=70){ctx.fillStyle='#f1d2a355';ctx.fillRect(x,ground+23,34,2);}
    // foreground silhouettes
    for(let i=0;i<18;i++){
      const x=((i*64-(time*42)%1152)+1152)%1152-100;
      ctx.fillStyle=i%2?'#30484b':'#344f50';ctx.fillRect(x,ground-13-(i*13%15),32,17+(i*13%15));
      ctx.fillStyle='#edc78b66';ctx.fillRect(x+8,ground-17-(i*13%15),3,4);
    }
  }
  function drawBird(dt) {
    const bob = mode==='ready' ? Math.sin(time*3.4)*7 : 0;
    ctx.save();ctx.translate(bird.x,bird.y+bob);ctx.rotate(bird.tilt);
    // gentle shadow
    ctx.fillStyle='#33435330';ctx.beginPath();ctx.ellipse(-2,18,19,5,0,0,Math.PI*2);ctx.fill();
    // tail feather
    ctx.fillStyle='#e98762';ctx.beginPath();ctx.moveTo(-16,2);ctx.lineTo(-27,-5);ctx.lineTo(-24,4);ctx.lineTo(-29,10);ctx.lineTo(-15,9);ctx.fill();
    // body
    ctx.fillStyle='#fff4da';ctx.beginPath();ctx.ellipse(0,0,22,15,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#ead8b7';ctx.lineWidth=1;ctx.stroke();
    // wing flapping
    const wingAngle = mode==='ready' ? Math.sin(time*9)*.35 : Math.sin(time*20)*.28;
    ctx.save();ctx.translate(-3,1);ctx.rotate(-wingAngle);
    ctx.fillStyle='#f2bd86';ctx.beginPath();ctx.ellipse(-1,1,13,7,-.22,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#d89c72';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-10,1);ctx.lineTo(5,2);ctx.moveTo(-7,4);ctx.lineTo(4,5);ctx.stroke();ctx.restore();
    // head and face
    ctx.fillStyle='#fff4da';ctx.beginPath();ctx.arc(13,-7,11,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#ead8b7';ctx.stroke();
    ctx.fillStyle='#263954';ctx.beginPath();ctx.arc(17,-9,2,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#f47a60';ctx.beginPath();ctx.moveTo(22,-5);ctx.lineTo(31,-2);ctx.lineTo(22,1);ctx.closePath();ctx.fill();
    // tiny courier scarf
    ctx.fillStyle='#ec7868';ctx.beginPath();ctx.moveTo(-10,-10);ctx.quadraticCurveTo(-2,-14,8,-10);ctx.lineTo(6,-5);ctx.quadraticCurveTo(-3,-8,-8,-4);ctx.fill();
    ctx.restore();
  }
  function drawParticles(dt) {
    for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;ctx.globalAlpha=Math.max(0,p.life/.38);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();}
    ctx.globalAlpha=1;particles=particles.filter(p=>p.life>0);
  }
  function update(dt) {
    if(mode==='playing'){
      const speed=225+Math.min(score*3,80);
      bird.vy+=1050*dt;bird.y+=bird.vy*dt;bird.tilt=Math.max(-.48,Math.min(.95,bird.vy/560));bird.wing=Math.max(0,bird.wing-dt*4);
      for(const b of buildings){b.x-=speed*dt;
        if(!b.passed&&b.x+b.width<bird.x){b.passed=true;score++;scoreEl.textContent=String(score).padStart(2,'0');tone(700,.11,'sine',.055);}
      }
      if(buildings[0].x+buildings[0].width < -40){buildings.shift();const lastB=buildings[buildings.length-1];buildings.push(makeBuilding(lastB.x+340));}
      const hitX = buildings.find(b=>bird.x+14>b.x-4&&bird.x-14<b.x+b.width+4);
      if(hitX && (bird.y-10<hitX.center-hitX.gap/2 || bird.y+10>hitX.center+hitX.gap/2))endGame();
      if(bird.y>ground-12||bird.y<8)endGame();
    } else if(mode==='ready') {bird.y=H*.5;bird.tilt=-.04;}
    time+=dt;
  }
  function render(dt) {
    ctx.clearRect(0,0,W,H);drawSky();
    for(const b of buildings)drawBuilding(b);
    drawGround();drawParticles(dt);drawBird(dt);
    // subtle vignette
    const v=ctx.createRadialGradient(W*.5,H*.48,180,W*.5,H*.48,650);v.addColorStop(.5,'#1c304300');v.addColorStop(1,'#1c30431b');ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
  }
  function loop(now) {
    const dt=Math.min((now-last)/1000||0, .035);last=now;
    if(mode==='playing'||mode==='ready') update(dt); else time+=dt*.45;
    render(dt);requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
