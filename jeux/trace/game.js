(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const DPR = Math.max(1, Math.min(2, window.devicePixelRatio || 1));

  function fit() {
    const w = 960, h = 540;
    canvas.width = w * DPR;
    canvas.height = h * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  fit();
  window.addEventListener('resize', fit);

  // MODIFIÉ : Gravité et force de saut réduites pour ralentir le saut
  const GRAVITY = 0.45;    // Passé de 0.9 à 0.45
  const FRICTION = 0.8;
  const MOVE_SPEED = 0.3; 
  const JUMP_FORCE = 11;   // Passé de 17 à 11
  const LEVEL_LENGTH = 3400;
  const GROUND_Y = 420;

  const keys = new Set();
  window.addEventListener('keydown', e => {
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key)) e.preventDefault();
    keys.add(e.key.toLowerCase());
  });
  window.addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
  document.getElementById('restart').onclick = () => reset(false);

  function rect(x, y, w, h){ return {x, y, w, h}; }
  function aabb(a, b){ return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
  function clamp(v, min, max){ return Math.max(min, Math.min(max, v)); }
  function random(min, max){ return Math.random() * (max - min) + min; }

  let platforms = [], spikes = [], movers = [], platformColors = [];
  let startZone, finishZone;

  // Ghost system
  let ghostRuns = [];          // stocke les runs précédents
  let currentGhost = [];       // stocke la trace du run actuel
  let ghostColors = [];        // couleurs des fantômes

  function buildLevelRandom() {
    platforms = []; spikes = []; movers = []; platformColors = [];

    for (let i = 0; i < LEVEL_LENGTH; i += 300){
      platforms.push(rect(i, GROUND_Y, 260, 24));
      platformColors.push('#ffffff'); // plateformes blanches
    }

    const numPlatforms = 15;
    for (let i = 0; i < numPlatforms; i++){
      const w = random(80, 150), h = 20;
      const x = random(300, LEVEL_LENGTH - 200);
      const y = random(200, GROUND_Y - 50);
      platforms.push(rect(x, y, w, h));
      platformColors.push('#ffffff'); // plateformes blanches

      if (Math.random() < 0.4){
        const numSpikes = Math.floor(w / 24);
        for (let j = 0; j < numSpikes; j++){
          spikes.push({x: x + j * 24, y: y - 24, w: 24, h: 24});
        }
      }

      if (Math.random() < 0.3){
        movers.push({
          baseX: x,
          x: x,
          y: y,
          w: w / 2,
          h: h,
          dx: random(50, 150),
          speed: random(0.8, 2)
        });
      }
    }

    startZone = rect(50, GROUND_Y - 60, 80, 60);
    finishZone = rect(LEVEL_LENGTH - 180, GROUND_Y - 60, 80, 60);
  }

  const player = {x:0, y:0, w:28, h:40, vx:0, vy:0, onGround:false, facing:-1, deaths:0, time:0, best:null};
  let camX = 0;
  let levelWon = false, levelLost = false, levelTimer = 0, canJump = false;
  let last = 0, perf = 0;

  function saveGhost() {
    if (currentGhost.length > 5) {
      ghostRuns.push([...currentGhost]);
      // Couleur aléatoire pour ce fantôme
      ghostColors.push(`rgb(${Math.floor(random(50,255))},${Math.floor(random(50,255))},${Math.floor(random(50,255))})`);
    }
    currentGhost = [];
  }

  function reset(regenerate = false) {
    saveGhost();

    if (regenerate) buildLevelRandom();

    player.x = finishZone ? finishZone.x + 10 : 50;
    player.y = GROUND_Y - 60;
    player.vx = 0;
    player.vy = 0;
    player.onGround = false;
    camX = player.x - 400;
    levelWon = false;
    levelLost = false;
    levelTimer = 0;
  }

  function moveAndCollide(ent, dx, dy){
    let nx = ent.x + dx;
    let ny = ent.y + dy;
    nx = clamp(nx, 0, LEVEL_LENGTH - ent.w);

    for (const p of [...platforms, ...movers]){
      if(dy !== 0){
        const test = {x: ent.x, y: ny, w: ent.w, h: ent.h};
        if(aabb(test, p)){
          if(dy > 0){ ny = p.y - ent.h; ent.onGround = true; }
          else { ny = p.y + p.h; }
          ent.vy = 0;
        }
      }
      if(dx !== 0){
        const test = {x: nx, y: ent.y, w: ent.w, h: ent.h};
        if(aabb(test, p)){
          if(dx > 0) nx = p.x - ent.w; else nx = p.x + p.w;
          ent.vx = 0;
        }
      }
    }

    ent.x = nx;
    ent.y = ny;
  }

  function update(dt){
    const left = keys.has('arrowleft') || keys.has('a');
    const right = keys.has('arrowright') || keys.has('d');
    const jumpKey = keys.has(' ') || keys.has('arrowup') || keys.has('w');

    if(keys.has('r')) { reset(false); keys.delete('r'); }

    if(!levelWon && !levelLost){
      if(left){ player.vx -= MOVE_SPEED; player.facing = -1; }
      if(right){ player.vx += MOVE_SPEED; player.facing = 1; }
      player.vx *= player.onGround ? FRICTION : 0.98;
      player.vy += GRAVITY;

      movers.forEach(m => m.x = m.baseX + Math.sin(perf * 0.001 * m.speed) * m.dx);

      moveAndCollide(player, player.vx, 0);
      player.onGround = false;
      moveAndCollide(player, 0, player.vy);

      if(jumpKey && canJump){ player.vy = -JUMP_FORCE; player.onGround = false; canJump = false; }
      if(!jumpKey && player.onGround) canJump = true;

      currentGhost.push({x: player.x, y: player.y});

      for(const s of spikes){
        const tri = {x: s.x + 8, y: s.y, w: s.w - 16, h: s.h - 4};
        if(aabb(player, tri)){
          player.deaths++;
          break;
        }
      }

      if(aabb(player, startZone)){
        levelWon = true;
        player.best = Math.min(player.best ?? Infinity, levelTimer|0);
      }

      if(player.y > canvas.height / DPR + 200){
        player.deaths++;
        reset(true);
      }

      levelTimer += dt;
    }

    camX = clamp(player.x - 440, 0, LEVEL_LENGTH - 960);
  }

  function drawGhosts() {
    const X = x => Math.round(x - camX);

    ghostRuns.forEach((run, index) => {
      const alpha = Math.max(0.15, 0.56 - index * 0.1);
      const color = ghostColors[index] || 'rgba(150,150,255,0.5)';
      ctx.fillStyle = color.replace(')', `,${alpha})`).replace('rgb','rgba');

      run.forEach(pos => {
        ctx.fillRect(X(pos.x), pos.y, player.w, player.h);
      });
    });
  }

  function draw(){
    ctx.clearRect(0,0,canvas.width,canvas.height);
    const X = x => Math.round(x - camX);

    const skyGrad = ctx.createLinearGradient(0,0,0,540);
    skyGrad.addColorStop(0,'#0a0b14');
    skyGrad.addColorStop(1,'#10131a');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0,0,960,540);

    platforms.forEach((p, i) => {
      ctx.fillStyle = platformColors[i] || '#ffffff';
      ctx.fillRect(X(p.x), p.y, p.w, p.h);
    });

    movers.forEach(m => {
      ctx.fillStyle = '#44526d';
      ctx.fillRect(X(m.x), m.y, m.w, m.h);
    });

    spikes.forEach(s => {
      ctx.fillStyle = '#ff7878';
      ctx.fillRect(X(s.x), s.y, s.w, s.h);
    });

    drawBanner(startZone,'DEPART','#9cff6e');
    drawBanner(finishZone,'ARRIVEE','#6ee7ff');

    drawGhosts();
    drawPlayer();

    ctx.fillStyle = 'rgba(255,255,255,.8)';
    ctx.font = '14px system-ui,Segoe UI,Arial';
    ctx.fillText('Temps: '+(levelTimer|0)+'s',16,24);
    ctx.fillText('Morts: '+player.deaths,16,44);
    if(player.best!=null) ctx.fillText('Record: '+(player.best|0)+'s',16,64);
  }

  function drawPlayer(){
    const X = x => Math.round(x - camX);
    const px = X(player.x), py = player.y;
    ctx.fillStyle = '#f0f3ff';
    ctx.fillRect(px, py, player.w, player.h);
  }

  function drawBanner(zone, text, color){
    const X = x => Math.round(x - camX);
    ctx.fillStyle = color;
    ctx.fillRect(X(zone.x), zone.y, zone.w, zone.h);
    ctx.fillStyle = '#0b0e14';
    ctx.font = 'bold 12px system-ui,Segoe UI,Arial';
    ctx.fillText(text, X(zone.x) + 8, zone.y + zone.h / 2 + 4);
  }

  function loop(ts){
    perf = ts;
    const dt = Math.min(0.05, (ts - last) / 1000) || 0;
    last = ts;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  buildLevelRandom();
  reset(false);
  requestAnimationFrame(loop);

})();