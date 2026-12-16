// Traktör Çekişme — oyun, çizim, ses ve arayüz
(function () {
  'use strict';
  const { TRACK, LOADS, UPGRADES, RIVALS, stats, newRun, step, coins, botRun, rivalLv, beats } = window.Phys;
  const PAINTS = [
    { id: 'kirmizi', name: 'Kırmızı', col: '#c8361f', cost: 0 },
    { id: 'yesil', name: 'Yeşil', col: '#3f8f3a', cost: 150 },
    { id: 'mavi', name: 'Mavi', col: '#2f6fc0', cost: 150 },
    { id: 'turuncu', name: 'Turuncu', col: '#e0761e', cost: 250 },
    { id: 'siyah', name: 'Siyah', col: '#2b2b2b', cost: 400 },
  ];
  const $ = (id) => document.getElementById(id);

  // ---------- kayıt ----------
  const SAVE_KEY = 'tc_save_v1';
  const defSave = () => ({ coins: 0, lv: { motor: 1, lastik: 1, agirlik: 1, sogutma: 1 }, best: {}, top: [], load: 0, sound: true, league: 0, paint: 'kirmizi', paints: ['kirmizi'] });
  let save;
  try { save = Object.assign(defSave(), JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) { save = defSave(); }
  const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} };
  const ghostKey = (l) => 'tc_ghost_' + LOADS[l].id;
  const loadGhost = (l) => { try { return JSON.parse(localStorage.getItem(ghostKey(l)) || 'null'); } catch (e) { return null; } };

  // ---------- tuval ----------
  const cv = $('cv');
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, DPR = 1;
  function resize() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  // ---------- ses ----------
  let ac = null, eng = null, engGain = null, filt = null;
  function audioInit() {
    if (ac || !save.sound) return;
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      eng = ac.createOscillator(); eng.type = 'sawtooth';
      const sub = ac.createOscillator(); sub.type = 'square';
      filt = ac.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 400;
      engGain = ac.createGain(); engGain.gain.value = 0;
      const subGain = ac.createGain(); subGain.gain.value = 0.35;
      eng.connect(filt); sub.connect(subGain); subGain.connect(filt);
      filt.connect(engGain); engGain.connect(ac.destination);
      eng.frequency.value = 45; sub.frequency.value = 22.5;
      eng.start(); sub.start();
      eng._sub = sub;
    } catch (e) { ac = null; }
  }
  function engineSound(on, thr, v, slip) {
    if (!ac || !eng) return;
    const t = ac.currentTime;
    const f = 38 + thr * 75 + v * 5 + Math.min(1, slip) * 35;
    eng.frequency.setTargetAtTime(f, t, 0.05);
    eng._sub.frequency.setTargetAtTime(f / 2, t, 0.05);
    filt.frequency.setTargetAtTime(300 + thr * 900, t, 0.05);
    engGain.gain.setTargetAtTime(on && save.sound ? 0.05 + thr * 0.07 : 0, t, 0.08);
  }
  function boom(dur = 0.6, vol = 0.5) {
    if (!ac || !save.sound) return;
    const n = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, n, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.5);
    const src = ac.createBufferSource(); src.buffer = buf;
    const g = ac.createGain(); g.gain.value = vol;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    src.connect(lp); lp.connect(g); g.connect(ac.destination); src.start();
  }
  function blip(freq, dur = 0.12) {
    if (!ac || !save.sound) return;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'square'; o.frequency.value = freq; g.gain.value = 0.08;
    g.gain.setTargetAtTime(0, ac.currentTime + dur * 0.6, 0.03);
    o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + dur + 0.1);
  }
  const buzz = (ms) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

  // ---------- oyun durumu ----------
  let curLoad = save.load || 0;
  let mode = 'garage'; // garage | count | pull | anim | result
  let run = null, st = null, load = null, loadIdx = save.load || 0;
  let hold = false, countT = 0, animT = 0;
  let ghost = null, rec = [], recT = 0;
  let wheelA = 0, frontA = 0, shake = 0, flash = 0, flipA = 0, flipV = 0;
  let parts = [];
  let camX = 0;
  let kind = 'free'; // free | league
  let rival = null; // lig rakibi: { rv, idx, res }
  let ghostCol = null;
  const paintCol = () => (PAINTS.find((p) => p.id === save.paint) || PAINTS[0]).col;

  // ---------- garaj arayüzü ----------
  function renderGarage() {
    $('coinTxt').textContent = save.coins;
    $('sndBtn').textContent = save.sound ? '🔊 Ses' : '🔇 Ses';
    const u = $('upgs'); u.innerHTML = '';
    for (const up of UPGRADES) {
      const lv = save.lv[up.id];
      const div = document.createElement('div'); div.className = 'upg';
      let pips = ''; for (let i = 1; i <= up.max; i++) pips += `<span class="pip ${i <= lv ? 'f' : ''}"></span>`;
      const maxed = lv >= up.max;
      const cost = maxed ? 0 : up.cost[lv - 1];
      div.innerHTML = `<div><b>${up.name}</b> <small>${up.desc}</small><div class="pips">${pips}</div></div>`;
      const b = document.createElement('button');
      b.textContent = maxed ? 'TAM' : `🪙 ${cost}`;
      b.disabled = maxed || save.coins < cost;
      b.onclick = () => { if (save.coins >= cost && !maxed) { save.coins -= cost; save.lv[up.id]++; persist(); audioInit(); blip(660); renderGarage(); } };
      div.appendChild(b); u.appendChild(div);
    }
    const l = $('loads'); l.innerHTML = '';
    LOADS.forEach((ld, i) => {
      const b = document.createElement('button');
      b.className = 'loadbtn' + (i === loadIdx ? ' sel' : '');
      const best = save.best[ld.id];
      b.innerHTML = `${ld.name}<small>${ld.ton} ton · x${ld.mult}</small><small>Rekor: ${best ? best.toFixed(1) + ' m' : '—'}</small>`;
      b.onclick = () => { loadIdx = i; save.load = i; persist(); blip(440, 0.06); renderGarage(); };
      l.appendChild(b);
    });
    // lig
    const lg = $('league');
    const li = save.league;
    if (li >= RIVALS.length) {
      lg.innerHTML = `<div class="rival"><div class="swatch" style="background:#ffc53d">🏆</div><div><b>ŞAMPİYONSUN!</b><small>Bütün rakipleri yendin. Yine de meydan okuyabilirsin.</small></div></div>`;
    } else {
      const rv = RIVALS[li], res = rivalResult(li);
      const target = res.state === 'full' ? `Tam çekiş · ${res.t.toFixed(1)} sn` : `${res.x.toFixed(1)} m`;
      lg.innerHTML = `<div class="rival"><div class="swatch" style="background:${rv.color}">🚜</div><div><b>${li + 1}. ${rv.name}</b>`
        + `<small>${LOADS[rv.load].name} yük · Hedef: ${target} · Ödül: 🪙 ${rv.prize}</small>`
        + `<small>Traktörü: Motor ${rv.lv[0]} · Lastik ${rv.lv[1]} · Ağırlık ${rv.lv[2]} · Soğutma ${rv.lv[3]}</small></div></div>`;
    }
    let lp = '<div class="ladder">';
    for (let i = 0; i < RIVALS.length; i++) lp += `<span class="${i < li ? 'won' : i === li ? 'cur' : ''}" title="${RIVALS[i].name}"></span>`;
    lg.innerHTML += lp + '</div>';
    $('leagueBtn').textContent = li >= RIVALS.length ? 'ŞAMPİYONA RÖVANŞ' : 'MEYDAN OKU';
    // boya
    const pc = $('paints'); pc.innerHTML = '';
    for (const pt of PAINTS) {
      const own = save.paints.includes(pt.id);
      const b = document.createElement('button');
      b.className = 'paintbtn' + (save.paint === pt.id ? ' sel' : '');
      b.innerHTML = `<span class="swatch" style="background:${pt.col}"></span><small>${own ? pt.name : '🪙 ' + pt.cost}</small>`;
      b.disabled = !own && save.coins < pt.cost;
      b.onclick = () => {
        if (!own) { if (save.coins < pt.cost) return; save.coins -= pt.cost; save.paints.push(pt.id); blip(660); }
        else blip(440, 0.06);
        save.paint = pt.id; persist(); renderGarage();
      };
      pc.appendChild(b);
    }
    const tl = $('topList'); tl.innerHTML = '';
    if (!save.top.length) tl.innerHTML = '<li>Henüz çekiş yok. İlk rekoru sen kır!</li>';
    for (const t of save.top) {
      const li = document.createElement('li');
      li.textContent = `${t.d.toFixed(1)} m · ${LOADS[t.l].name} yük · ${t.r}`;
      tl.appendChild(li);
    }
  }
  $('sndBtn').onclick = () => { save.sound = !save.sound; persist(); if (save.sound) audioInit(); else engineSound(false, 0, 0, 0); renderGarage(); };
  $('goBtn').onclick = () => { audioInit(); if (ac && ac.state === 'suspended') ac.resume(); startPull('free'); };
  $('leagueBtn').onclick = () => { audioInit(); if (ac && ac.state === 'suspended') ac.resume(); startPull('league'); };
  $('againBtn').onclick = () => startPull(kind);

  // Rakip sonucu deterministik: bir kez hesapla, sakla.
  const rivalCache = {};
  function rivalResult(i) {
    if (!rivalCache[i]) { const rv = RIVALS[i]; rivalCache[i] = botRun(rivalLv(rv), LOADS[rv.load], rv.ai); }
    return rivalCache[i];
  }
  $('garBtn').onclick = () => showGarage();

  function show(id) { for (const l of ['garage', 'hud', 'result']) $(l).classList.toggle('on', l === id); }
  function showGarage() { mode = 'garage'; show('garage'); renderGarage(); engineSound(false, 0, 0, 0); }

  function startPull(k) {
    kind = k || 'free';
    rival = null; ghostCol = null;
    let li = loadIdx;
    if (kind === 'league') {
      const idx = Math.min(save.league, RIVALS.length - 1);
      const rv = RIVALS[idx];
      rival = { rv, idx, res: rivalResult(idx) };
      li = rv.load; ghostCol = rv.color;
    }
    st = stats(save.lv); load = LOADS[li]; curLoad = li;
    run = newRun(); hold = false; $('gas').classList.remove('on');
    ghost = rival ? rival.res.rec : loadGhost(li); rec = [[0, 0]]; recT = 0;
    wheelA = frontA = 0; shake = flash = 0; flipA = flipV = 0; parts = []; camX = 0;
    countT = 3; acc = 0; mode = 'count'; show('hud');
    $('count').style.display = 'flex'; $('count').textContent = '3'; blip(440);
    $('warn').textContent = ''; $('ghostInfo').textContent = rival ? `Rakip: ${rival.rv.name} · ${load.name} yük` : ghost ? 'Hayalet: kendi rekorun' : '';
  }

  // ---------- gaz düğmesi ----------
  const gas = $('gas');
  const press = (e) => { e.preventDefault(); hold = true; gas.classList.add('on'); audioInit(); if (ac && ac.state === 'suspended') ac.resume(); };
  const release = (e) => { if (e) e.preventDefault(); hold = false; gas.classList.remove('on'); };
  gas.addEventListener('pointerdown', press);
  gas.addEventListener('pointerup', release);
  gas.addEventListener('pointercancel', release);
  gas.addEventListener('pointerleave', release);
  gas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', (e) => { if (e.code === 'Space' && (mode === 'pull' || mode === 'count')) { hold = true; gas.classList.add('on'); } });
  window.addEventListener('keyup', (e) => { if (e.code === 'Space') release(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { release(); engineSound(false, 0, 0, 0); } });

  // ---------- parçacıklar ----------
  function puff(x, y, vx, vy, r, col, life, grow) { parts.push({ x, y, vx, vy, r, col, life, max: life, grow, g: 0 }); }
  function chunk(x, y, vx, vy) { parts.push({ x, y, vx, vy, r: 0.06 + Math.random() * 0.08, col: '#4a2c16', life: 1.2, max: 1.2, grow: 0, g: 9 }); }

  // ---------- ana döngü ----------
  let last = performance.now(), acc = 0;
  const DT = 1 / 120;
  function frame(now) {
    let dt = Math.min(0.05, (now - last) / 1000); last = now;
    update(dt);
    draw(dt);
    requestAnimationFrame(frame);
  }

  function update(dt) {
    if (mode === 'count') {
      const prev = Math.ceil(countT);
      countT -= dt;
      const c = Math.ceil(countT);
      if (c !== prev && c > 0) { $('count').textContent = c; blip(440); }
      if (countT <= 0) { $('count').textContent = 'ÇEK!'; blip(880, 0.25); setTimeout(() => { $('count').style.display = 'none'; }, 500); mode = 'pull'; }
      engineSound(true, hold ? 0.5 : 0.1, 0, 0);
    }
    if (mode === 'pull') {
      acc += dt;
      while (acc >= DT && run.state === 'run') { step(run, hold, DT, st, load); acc -= DT; }
      recT += dt;
      if (recT >= 0.1) { recT -= 0.1; rec.push([+run.x.toFixed(2), +run.pitch.toFixed(3)]); }
      engineSound(true, run.thr, run.v, run.slip);
      // efektler
      const rx = run.x;
      if (Math.random() < 0.25 + run.thr * 0.7) {
        const dark = 0.25 + run.thr * 0.6;
        const c = Math.round(200 - dark * 170);
        const ex = exhaustPos();
        puff(ex.x, ex.y, -0.4 - run.v * 0.5 + Math.random() * 0.4, 1.2 + Math.random() * 0.8, 0.12 + run.thr * 0.1, `rgba(${c},${c},${c},`, 1.4, 0.5 + run.thr * 0.6);
      }
      if (run.slip > 0.02 || run.v > 1.5) {
        const n = run.slip > 0.02 ? 3 : 1;
        for (let i = 0; i < n; i++) chunk(rx - 0.6, 0.15, -2 - Math.random() * 3 - run.slip * 4, 2 + Math.random() * 3);
      }
      const warn = run.heat > 80 ? 'MOTOR KIZIYOR!' : run.pitch > 0.55 ? 'ŞAHA KALKIYOR!' : run.slip > 0.15 ? 'PATİNAJ!' : '';
      $('warn').textContent = warn;
      $('dist').textContent = run.x.toFixed(1) + ' m';
      $('heatBar').style.width = run.heat.toFixed(0) + '%';
      if (ghost) {
        const gi = Math.min(ghost.length - 1, Math.floor(run.t * 10));
        const diff = run.x - ghost[gi][0];
        $('ghostInfo').textContent = (rival ? rival.rv.name + ': ' : 'Hayalete göre: ') + (diff >= 0 ? '+' : '') + diff.toFixed(1) + ' m · ' + run.t.toFixed(1) + ' sn';
      }
      if (run.state !== 'run') endPull();
    }
    if (mode === 'anim') {
      animT -= dt;
      engineSound(run.state === 'full', 0.3, 0, 0);
      if (run.state === 'flip') {
        flipV += 6 * dt; flipA = Math.min(Math.PI * 0.92 - run.pitch, flipA + flipV * dt);
      }
      if (run.state === 'blow' && Math.random() < 0.8) {
        const ex = exhaustPos();
        puff(ex.x - 0.6, ex.y - 0.4, Math.random() - 0.5, 1 + Math.random(), 0.35, 'rgba(40,40,40,', 2.2, 1.2);
      }
      if (run.state === 'full' && Math.random() < 0.6) {
        const cols = ['#ffc53d', '#c8361f', '#3aa0ff', '#5fc85a', '#fff'];
        parts.push({ x: run.x + (Math.random() - 0.5) * 8, y: 7, vx: (Math.random() - 0.5) * 2, vy: -1, r: 0.09, col: cols[(Math.random() * 5) | 0], life: 3, max: 3, grow: 0, g: 1.5, conf: true });
      }
      if (animT <= 0) showResult();
    }
    // parçacık fiziği
    for (const p of parts) {
      p.life -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.grow * dt;
      if (p.g > 5 && p.y < 0) { p.y = 0; p.vx *= 0.3; p.vy = 0; }
    }
    parts = parts.filter((p) => p.life > 0);
    if (parts.length > 400) parts.splice(0, parts.length - 400);
    shake = Math.max(0, shake - dt * 2); flash = Math.max(0, flash - dt * 2);
  }

  function endPull() {
    hold = false; gas.classList.remove('on');
    $('warn').textContent = '';
    const msg = { full: 'TAM ÇEKİŞ!', stop: 'Traktör durdu', flip: 'DEVRİLDİN!', blow: 'MOTOR PATLADI!' }[run.state];
    $('warn').textContent = msg;
    if (run.state === 'blow') { boom(0.9, 0.7); shake = 1; flash = 1; buzz([80, 40, 200]); }
    if (run.state === 'flip') { boom(0.5, 0.5); shake = 0.6; buzz(250); flipV = 1.5; flipA = 0; }
    if (run.state === 'full') { blip(523, 0.15); setTimeout(() => blip(659, 0.15), 150); setTimeout(() => blip(784, 0.3), 300); buzz([60, 60, 60]); }
    rec.push([+run.x.toFixed(2), +run.pitch.toFixed(3)]);
    mode = 'anim'; animT = run.state === 'stop' ? 1.0 : 2.0;
  }

  function showResult() {
    mode = 'result'; engineSound(false, 0, 0, 0);
    const full = run.state === 'full';
    // devrilme ve patlamada da gidilen mesafe sayılır
    const d = run.x;
    const earned = coins(d, load, full);
    save.coins += earned;
    const prev = save.best[load.id] || 0;
    const isBest = d > prev;
    if (isBest) {
      save.best[load.id] = d;
      try { localStorage.setItem(ghostKey(curLoad), JSON.stringify(rec)); } catch (e) {}
    }
    let leagueTxt = '';
    if (rival) {
      const won = beats(run, rival.res);
      const rr = rival.res;
      const theirs = rr.state === 'full' ? `${rr.t.toFixed(1)} sn'de tam çekiş` : `${rr.x.toFixed(1)} m`;
      if (won) {
        const firstWin = rival.idx === save.league;
        if (firstWin) { save.coins += rival.rv.prize; save.league++; }
        leagueTxt = `<b>${rival.rv.name.toUpperCase()} YENİLDİ!</b> (${theirs})<br>`
          + (firstWin ? `Lig ödülü +${rival.rv.prize} 🪙<br>` : '')
          + (firstWin && save.league >= RIVALS.length ? '🏆 <b>KIZIL TEPE ŞAMPİYONUSUN!</b><br>' : firstWin ? `Sıradaki rakip: ${RIVALS[save.league].name}<br>` : '');
      } else {
        leagueTxt = `<b>${rival.rv.name} kazandı</b> (${theirs})<br>`;
      }
    }
    const reasons = { full: 'Tam çekiş', stop: 'Durdu', flip: 'Devrildi', blow: 'Motor patladı' };
    save.top.push({ d, l: curLoad, r: reasons[run.state] });
    save.top.sort((a, b) => b.d * LOADS[b.l].mult - a.d * LOADS[a.l].mult);
    save.top = save.top.slice(0, 5);
    persist();
    if (window.Online) window.Online.submitRun({ load: load.id, dist: d, ghost: rec });
    const titles = {
      full: 'TAM ÇEKİŞ! 🏆',
      stop: 'Traktör durdu',
      flip: 'Devrildin! 🙃',
      blow: 'Motor patladı! 💥',
    };
    const tips = {
      full: 'Bir ağır yük dene!',
      stop: 'Motor güçsüz kaldı. Garajda Motor ya da Lastik al.',
      flip: 'Şaha kalkınca gazı bırak. Garajda Ön ağırlık al.',
      blow: 'Isı çubuğu kızarınca gazı bırak. Soğutma işe yarar.',
    };
    $('resTitle').textContent = titles[run.state];
    $('resDist').textContent = d.toFixed(1) + ' m';
    $('resInfo').innerHTML = leagueTxt + `${isBest ? '<b>YENİ REKOR!</b> Hayaletin kaydedildi.<br>' : `Rekorun: ${prev.toFixed(1)} m<br>`}+${earned} 🪙 · ${load.name} yük<br><small>${tips[run.state]}</small>`;
    show('result');
  }

  // ---------- çizim ----------
  let ppm = 40, groundY = 0;
  const sx = (x) => (x - camX) * ppm + W * 0.5;
  const sy = (y) => groundY - y * ppm;

  // traktör geometrisi (metre): arka teker merkezi (0, R) ; ön teker (2.7, r)
  const RR = 0.85, FR = 0.45, WB = 2.7;
  function exhaustPos() {
    const p = run ? run.pitch + flipA : 0;
    const lx = 1.75, ly = 2.55; // yerel koordinat (pivot: arka teker temas noktası)
    const sink = run ? run.sink * 0.3 : 0;
    return { x: (run ? run.x : 0) + lx * Math.cos(p) - ly * Math.sin(p), y: lx * Math.sin(p) + ly * Math.cos(p) - sink };
  }

  function draw(dt) {
    ppm = Math.max(28, Math.min(70, Math.min(W / 10, H / 12)));
    groundY = H * 0.66;
    const tx = run ? run.x : 0;
    const targetCam = tx - 1.2;
    camX += (targetCam - camX) * Math.min(1, dt * 6);
    if (mode === 'garage') camX = 0;

    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake * 14, (Math.random() - 0.5) * shake * 14);

    // gökyüzü
    const sky = ctx.createLinearGradient(0, 0, 0, groundY);
    sky.addColorStop(0, '#5fb6e6'); sky.addColorStop(1, '#cfeaf5');
    ctx.fillStyle = sky; ctx.fillRect(-20, -20, W + 40, groundY + 20);
    // güneş
    ctx.fillStyle = '#ffe38a'; ctx.beginPath(); ctx.arc(W * 0.8, H * 0.14, 34, 0, 7); ctx.fill();
    // uzak kırmızı tepeler (parallax)
    hills(0.15, '#c9573f', 0.32, 90);
    hills(0.3, '#a8442e', 0.2, 60);
    // seyirci çiti
    const fy = groundY - ppm * 0.9;
    ctx.fillStyle = '#7a5532';
    for (let i = -2; i < W / 30 + 3; i++) {
      const x = ((i * 30 - (camX * ppm * 0.6) % 30) + 30) % (W + 60) - 30;
      ctx.fillRect(x, fy - 18, 5, 26);
    }
    ctx.fillRect(0, fy - 14, W, 4); ctx.fillRect(0, fy - 4, W, 4);
    crowd(fy - 18);

    // zemin
    ctx.fillStyle = '#6b8f3a'; ctx.fillRect(0, groundY - ppm * 0.5, W, ppm * 0.5);
    const g2 = ctx.createLinearGradient(0, groundY, 0, H);
    g2.addColorStop(0, '#6e4627'); g2.addColorStop(1, '#3f2614');
    ctx.fillStyle = g2; ctx.fillRect(0, groundY - 2, W, H - groundY + 2);
    // çamur lekeleri
    ctx.fillStyle = 'rgba(40,22,10,.35)';
    for (let m = Math.floor(camX - 8); m < camX + 8; m += 1) {
      const h = Math.sin(m * 12.9898) * 43758.5453; const r = h - Math.floor(h);
      ctx.beginPath(); ctx.ellipse(sx(m + r), groundY + 8 + r * 30, ppm * (0.4 + r * 0.6), 4 + r * 4, 0, 0, 7); ctx.fill();
    }
    // tekerlek izleri
    if (run) {
      ctx.fillStyle = 'rgba(30,15,5,.5)';
      ctx.fillRect(sx(-3), groundY - 1, Math.max(0, sx(run.x) - sx(-3)), 5);
    }
    // mesafe işaretleri
    ctx.textAlign = 'center'; ctx.font = `bold ${Math.round(ppm * 0.35)}px system-ui`;
    for (let m = 0; m <= TRACK; m += 10) {
      const x = sx(m); if (x < -60 || x > W + 60) continue;
      ctx.fillStyle = '#fff'; ctx.fillRect(x - 2, groundY - ppm * 1.4, 4, ppm * 1.4);
      ctx.fillStyle = m === TRACK ? '#c8361f' : '#ffc53d';
      ctx.fillRect(x, groundY - ppm * 1.4, ppm * 0.7, ppm * 0.45);
      ctx.fillStyle = '#2a1a12'; ctx.fillText(m, x + ppm * 0.35, groundY - ppm * 1.07);
    }
    // bitiş
    const fx = sx(TRACK);
    if (fx > -50 && fx < W + 50) {
      for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? '#fff' : '#111'; ctx.fillRect(fx - 4, groundY - i * 10 - 10, 8, 10); }
    }
    // rekor bayrağı
    const best = save.best[LOADS[curLoad].id];
    if (best && mode !== 'garage' && !rival) {
      const bx = sx(best);
      ctx.fillStyle = '#2a1a12'; ctx.fillRect(bx - 1.5, groundY - ppm * 2.4, 3, ppm * 2.4);
      ctx.fillStyle = '#e5301b'; ctx.beginPath(); ctx.moveTo(bx, groundY - ppm * 2.4); ctx.lineTo(bx + ppm * 0.9, groundY - ppm * 2.15); ctx.lineTo(bx, groundY - ppm * 1.9); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.round(ppm * 0.28)}px system-ui`; ctx.fillText('REKOR', bx + ppm * 0.4, groundY - ppm * 2.55);
    }

    // hayalet
    if (ghost && run && mode !== 'garage') {
      const gi = Math.min(ghost.length - 1, run.t * 10);
      const a = ghost[Math.floor(gi)], b = ghost[Math.min(ghost.length - 1, Math.ceil(gi))];
      const f = gi - Math.floor(gi);
      const gx = a[0] + (b[0] - a[0]) * f, gp = a[1] + (b[1] - a[1]) * f;
      ctx.globalAlpha = ghostCol ? 0.5 : 0.33;
      drawRig(gx, gp, 0, 0, gx / TRACK, true, ghostCol);
      ctx.globalAlpha = 1;
    }

    // oyuncu
    const rx = run ? run.x : 0;
    const pitch = run ? run.pitch + flipA : 0.0;
    if (run) {
      wheelA += ((run.state === 'run' ? run.v + run.slip * 9 * run.thr : 0) * dt) / RR;
      frontA += ((run.state === 'run' ? run.v : 0) * dt) / FR;
    }
    drawRig(rx, pitch, run ? run.sink : 0, run ? run.thr : 0, rx / TRACK, false);

    // parçacıklar
    for (const p of parts) {
      const a = Math.max(0, p.life / p.max);
      if (p.col.endsWith(',')) ctx.fillStyle = p.col + (a * 0.7).toFixed(2) + ')';
      else { ctx.globalAlpha = Math.min(1, a * 2); ctx.fillStyle = p.col; }
      ctx.beginPath();
      if (p.conf) ctx.rect(sx(p.x), sy(p.y), ppm * 0.18, ppm * 0.1);
      else ctx.arc(sx(p.x), sy(p.y), Math.max(1, p.r * ppm), 0, 7);
      ctx.fill(); ctx.globalAlpha = 1;
    }
    // çamur ön katman (batma)
    ctx.fillStyle = 'rgba(70,40,18,.9)';
    if (run && run.sink > 0.05) {
      ctx.beginPath(); ctx.ellipse(sx(rx), groundY + 3, ppm * 1.1, ppm * 0.25 * run.sink + 3, 0, Math.PI, 0); ctx.fill();
    }
    ctx.restore();

    if (flash > 0) { ctx.fillStyle = `rgba(255,220,150,${flash * 0.6})`; ctx.fillRect(0, 0, W, H); }
    if (mode === 'garage') { ctx.fillStyle = 'rgba(255,231,189,.0)'; }
  }

  function hills(par, col, hgt, wav) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, groundY);
    const off = camX * ppm * par;
    for (let x = 0; x <= W + 10; x += 10) {
      const wx = (x + off) / wav;
      const y = groundY - H * hgt * (0.55 + 0.25 * Math.sin(wx) + 0.2 * Math.sin(wx * 2.3 + 1));
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, groundY); ctx.fill();
  }

  function crowd(y) {
    const off = camX * ppm * 0.6;
    const cols = ['#e5301b', '#3a7bd5', '#ffc53d', '#2e9e57', '#8a4fd1', '#fff'];
    for (let i = -2; i < W / 16 + 2; i++) {
      const id = Math.floor((i * 16 + off) / 16);
      const x = id * 16 - off;
      const h = Math.abs(Math.sin(id * 7.13));
      const bob = mode === 'anim' && run && run.state === 'full' ? Math.abs(Math.sin(performance.now() / 120 + id)) * 6 : 0;
      ctx.fillStyle = cols[id % cols.length < 0 ? 0 : Math.abs(id) % cols.length];
      ctx.fillRect(x + 2, y - 12 - h * 8 - bob, 10, 14);
      ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(x + 7, y - 16 - h * 8 - bob, 5, 0, 7); ctx.fill();
    }
  }

  // Traktör + römork kızağı
  function drawRig(x, pitch, sink, thr, prog, isGhost, tint) {
    const px = sx(x), py = groundY + sink * 0.3 * ppm;
    // kızak (römork)
    const sledX = x - 5.6;
    const sxl = sx(sledX), sw = 3.2 * ppm;
    ctx.fillStyle = isGhost ? '#fff' : '#3d3d3d';
    ctx.fillRect(sxl, groundY - ppm * 0.35, sw, ppm * 0.3);
    ctx.fillStyle = isGhost ? '#fff' : '#555';
    ctx.beginPath(); ctx.moveTo(sxl + sw, groundY - ppm * 0.35); ctx.lineTo(sxl + sw + ppm * 0.4, groundY - ppm * 0.05); ctx.lineTo(sxl + sw, groundY - ppm * 0.05); ctx.fill();
    // ağırlık kutusu öne kayar
    const bw = ppm * 1.1, bxp = sxl + (sw - bw) * Math.min(1, Math.max(0, prog));
    ctx.fillStyle = isGhost ? '#fff' : '#c8361f';
    ctx.fillRect(bxp, groundY - ppm * 1.25, bw, ppm * 0.9);
    if (!isGhost) {
      ctx.fillStyle = '#ffc53d'; ctx.font = `bold ${Math.round(ppm * 0.3)}px system-ui`; ctx.textAlign = 'center';
      ctx.fillText((load || LOADS[curLoad]).ton + 't', bxp + bw / 2, groundY - ppm * 0.68);
    }
    // zincir
    const hl = { x: -0.95, y: 0.55 };
    const hx = px + (hl.x * Math.cos(pitch) - hl.y * Math.sin(pitch)) * ppm;
    const hy = py - (hl.x * Math.sin(pitch) + hl.y * Math.cos(pitch)) * ppm;
    ctx.strokeStyle = isGhost ? '#fff' : '#222'; ctx.lineWidth = Math.max(2, ppm * 0.06); ctx.setLineDash([ppm * 0.12, ppm * 0.06]);
    ctx.beginPath(); ctx.moveTo(sxl + sw + ppm * 0.35, groundY - ppm * 0.2); ctx.lineTo(hx, hy); ctx.stroke(); ctx.setLineDash([]);

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-pitch);
    ctx.scale(ppm, -ppm); // artık 1 birim = 1 metre, y yukarı
    const body = isGhost ? (tint || '#ffffff') : paintCol(), dark = isGhost ? '#ffffff' : '#2a1a12';
    // şasi
    ctx.fillStyle = dark; ctx.fillRect(-0.4, 0.55, WB + 0.4, 0.25);
    // motor kaputu
    ctx.fillStyle = body;
    rr(0.3, 0.75, 2.75, 0.85, 0.12);
    // ızgara
    ctx.fillStyle = isGhost ? '#fff' : '#3b3b3b'; ctx.fillRect(2.95, 0.82, 0.12, 0.7);
    // egzoz
    ctx.fillStyle = isGhost ? '#fff' : '#555'; ctx.fillRect(1.68, 1.55, 0.13, 1.0);
    ctx.fillStyle = isGhost ? '#fff' : '#333'; ctx.fillRect(1.64, 2.45, 0.21, 0.1);
    // kabin
    ctx.fillStyle = body; rr(-0.75, 0.75, 1.3, 0.75, 0.1);
    ctx.fillStyle = dark; ctx.fillRect(-0.7, 1.45, 0.09, 1.05); ctx.fillRect(0.42, 1.45, 0.09, 1.05);
    ctx.fillStyle = body; rr(-0.85, 2.45, 1.5, 0.16, 0.06);
    if (!isGhost) {
      ctx.fillStyle = 'rgba(180,225,255,.55)'; ctx.fillRect(-0.61, 1.5, 1.03, 0.92);
      // sürücü
      ctx.fillStyle = '#2b5fa8'; ctx.fillRect(-0.4, 1.45, 0.42, 0.5);
      ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(-0.18, 2.1, 0.17, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffc53d'; ctx.fillRect(-0.38, 2.2, 0.42, 0.08); // şapka
      // logo
      ctx.save(); ctx.translate(1.7, 1.05); ctx.scale(0.01, -0.01); ctx.fillStyle = '#ffc53d'; ctx.font = 'bold 32px system-ui'; ctx.textAlign = 'center'; ctx.fillText('RHF', 0, 0); ctx.restore();
    }
    // ön ağırlıklar (yükseltme sayısına göre)
    const fw = isGhost ? 1 : save.lv.agirlik;
    ctx.fillStyle = isGhost ? '#fff' : '#444';
    for (let i = 0; i < fw; i++) ctx.fillRect(3.07 + i * 0.13, 0.6, 0.11, 0.55);
    // tekerlekler
    wheel(0, RR, RR, wheelA, isGhost, true);
    wheel(WB, FR, FR, frontA, isGhost, false);
    ctx.restore();
  }

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.fill();
  }

  function wheel(cx, cy, r, ang, isGhost, big) {
    ctx.fillStyle = isGhost ? '#fff' : '#1c1c1c';
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
    // tırnaklar
    if (!isGhost) {
      ctx.fillStyle = '#111';
      const n = big ? 14 : 9;
      for (let i = 0; i < n; i++) {
        const a = -ang + (i / n) * Math.PI * 2;
        ctx.save(); ctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.rotate(a);
        ctx.fillRect(-0.06, -0.08, 0.12, 0.16); ctx.restore();
      }
    }
    ctx.fillStyle = isGhost ? '#fff' : '#ffc53d';
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.55, 0, 7); ctx.fill();
    ctx.strokeStyle = isGhost ? '#fff' : '#b8860b'; ctx.lineWidth = r * 0.08;
    for (let i = 0; i < 5; i++) {
      const a = -ang + (i / 5) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * r * 0.5, cy + Math.sin(a) * r * 0.5); ctx.stroke();
    }
    ctx.fillStyle = isGhost ? '#fff' : '#2a1a12'; ctx.beginPath(); ctx.arc(cx, cy, r * 0.14, 0, 7); ctx.fill();
  }

  renderGarage();
  requestAnimationFrame(frame);

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
