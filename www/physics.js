// Traktör Çekişme — saf fizik modülü (çizimden bağımsız, testte de kullanılır)
(function (root) {
  const TRACK = 100; // metre, tam çekiş
  const TUG_GOAL = 6.0; // halat çekişmede kazanma mesafesi (metre)

  const LOADS = [
    { id: 'hafif', name: 'Hafif', ton: 6, w: 10, mult: 1.0 },
    { id: 'orta', name: 'Orta', ton: 9, w: 13, mult: 1.6 },
    { id: 'agir', name: 'Ağır', ton: 12, w: 16, mult: 2.4 },
    { id: 'cokagir', name: 'Çok ağır', ton: 16, w: 21, mult: 3.4 },
    { id: 'canavar', name: 'Canavar', ton: 22, w: 28, mult: 4.8 },
  ];

  // 5 Pist / hava koşulu: tutuş, soğutma ve ödül çarpanını etkiler
  const WEATHERS = [
    { id: 'gunesli', name: 'Güneşli', icon: '☀️', desc: 'Dengeli toprak pist', grip: 1.0, cool: 1.0, mult: 1.0 },
    { id: 'gunbatimi', name: 'Gün Batımı', icon: '🌅', desc: 'Sıkı toprak · çabuk ısınır', grip: 1.06, cool: 0.86, mult: 1.15 },
    { id: 'yagmur', name: 'Yağmurlu', icon: '🌧️', desc: 'Kaygan çamur · serin motor', grip: 0.84, cool: 1.24, mult: 1.25 },
    { id: 'gece', name: 'Gece', icon: '🌙', desc: 'Sert gece pisti · projektörler', grip: 1.08, cool: 1.12, mult: 1.3 },
    { id: 'kar', name: 'Karlı', icon: '❄️', desc: 'Buzlu pist · süper soğutma', grip: 0.78, cool: 1.38, mult: 1.4 },
  ];

  // 12 benzersiz traktör: her birinin kendi gövde tipi, teker oranı, kabini ve stili var
  const TRACTORS = [
    { name: 'Toprak 60', hp: 60, cost: 0, color: '#e0531a', s: 0.92, body: 'sprite', spr: 't1', cab: false, stacks: 1, rr: 0.82, fr: 0.5, wb: 2.45, ex: [2.15, 2.2], tag: 'Turuncu tenteli klasik' },
    { name: 'Bereket 75', hp: 75, cost: 400, color: '#b81f17', s: 0.94, body: 'sprite', spr: 't2', cab: false, stacks: 1, rr: 0.86, fr: 0.52, wb: 2.55, ex: [2.0, 2.62], tag: 'Kırmızı tenteli köy traktörü' },
    { name: 'Kartal 90', hp: 90, cost: 900, color: '#1c5aa6', s: 0.96, body: 'sprite', spr: 't3', cab: true, stacks: 1, rr: 0.92, fr: 0.66, wb: 2.6, ex: [1.0, 2.66], tag: 'Mavi kabinli 4x4' },
    { name: 'Yıldırım 100', hp: 100, cost: 1600, color: '#2c7a35', s: 0.98, body: 'sprite', spr: 't4', cab: true, stacks: 1, rr: 0.98, fr: 0.62, wb: 2.5, ex: [1.02, 2.5], tag: 'Yeşil 4x4 · kabinli, tepe lambalı' },
    { name: 'Kartal 100', hp: 100, cost: 2600, color: '#8f1d20', s: 0.99, body: 'longnose', spr: 't5', cab: true, stacks: 1, rr: 0.88, fr: 0.56, wb: 3.02, tag: 'Uzun burun · 4x4 çekiş' },
    { name: 'Pehlivan 125', hp: 125, cost: 4000, color: '#51687d', s: 1.03, body: 'big4wd', spr: 't6', cab: true, stacks: 2, rr: 0.92, fr: 0.68, wb: 2.95, bullbar: true, tag: 'Dev eşit tekerlekli 4x4' },
    { name: 'Yıldırım 150', hp: 150, cost: 6000, color: '#e6b10f', s: 1.06, body: 'racer', spr: 't7', cab: true, stacks: 2, rr: 0.90, fr: 0.48, wb: 2.92, spoiler: true, tag: 'Arka kanatlı yarış traktörü' },
    { name: 'Kızıl 185', hp: 185, cost: 8500, color: '#8a1a12', s: 1.10, body: 'heavy', spr: 't8', cab: true, stacks: 2, rr: 0.92, fr: 0.54, wb: 2.98, duals: true, bullbar: true, tag: 'Çift teker ağır hizmet' },
    { name: 'Titan 230', hp: 230, cost: 12000, color: '#232427', s: 1.13, body: 'dragster', spr: 't9', cab: false, stacks: 2, rr: 0.95, fr: 0.38, wb: 3.18, duals: true, blower: true, tag: 'Açık kafes V8 Dragster' },
    { name: 'Kızıl Tepe Canavarı', hp: 300, cost: 16000, color: '#b5231a', s: 1.17, body: 'monster', spr: 't10', cab: true, stacks: 3, rr: 0.95, fr: 0.54, wb: 3.08, duals: true, blower: true, bullbar: true, flames: true, tag: 'Alev boyalı 3 egzozlu canavar' },
    { name: 'Bozkurt 380', hp: 380, cost: 22000, color: '#1f4b82', s: 1.20, body: 'tracked', spr: 't11', cab: true, stacks: 3, rr: 0.92, fr: 0.58, wb: 3.05, tracked: true, blower: true, bullbar: true, tag: 'Arka tank paletli zırhlı' },
    { name: 'Altın Efsane 500', hp: 500, cost: 32000, color: '#d79a10', s: 1.24, body: 'legend', spr: 't12', cab: true, stacks: 4, rr: 0.96, fr: 0.56, wb: 3.15, duals: true, blower: true, spoiler: true, bullbar: true, tag: '4 egzozlu altın şampiyon' },
  ];

  const UPGRADES = [
    { id: 'motor', name: 'Motor', desc: 'Daha çok güç', max: 5, cost: [80, 250, 600, 1200] },
    { id: 'lastik', name: 'Lastik', desc: 'Daha az patinaj', max: 5, cost: [70, 220, 520, 1000] },
    { id: 'agirlik', name: 'Ön ağırlık', desc: 'Daha az şaha kalkma', max: 5, cost: [50, 160, 400, 800] },
    { id: 'sogutma', name: 'Soğutma', desc: 'Motor geç ısınır', max: 5, cost: [50, 160, 400, 800] },
    { id: 'turbo', name: 'Turbo (NOS)', desc: 'Daha uzun ve güçlü turbo', max: 5, cost: [90, 260, 640, 1300] },
  ];

  // 24 Kalıcı Görev & Başarım (ilerleme çubuklu)
  const MISSIONS = [
    { id: 'first_pull', cat: 'Başlangıç', name: 'İlk Marş', desc: 'İlk çekişini tamamla', reward: 100, goal: 1 },
    { id: 'first_full', cat: 'Başlangıç', name: 'İlk Tam Çekiş', desc: 'Herhangi bir yükte 100 m tamamla', reward: 150, goal: 1 },
    { id: 'bonus_gate_3', cat: 'Başlangıç', name: 'Altın Avcısı', desc: 'Pistteki 3 Altın Bonus Kapısından geç', reward: 220, goal: 3 },
    { id: 'perfect_3', cat: 'Başlangıç', name: 'Kalkış Ustası', desc: '3 kez Mükemmel Kalkış yap', reward: 250, goal: 3 },
    { id: 'close_save_3', cat: 'Ustalık', name: 'Usta Kurtarış', desc: '3 kez şaha kalkmadan son anda kurtul', reward: 280, goal: 3 },
    { id: 'cool_driver', cat: 'Ustalık', name: 'Soğukkanlı Şoför', desc: 'Motor 75° üstüne çıkmadan 60 m geç', reward: 220, goal: 1 },
    { id: 'steady_70', cat: 'Ustalık', name: 'Denge Ustası', desc: 'Neredeyse hiç şaha kalkmadan 70 m geç', reward: 260, goal: 1 },
    { id: 'hot_full', cat: 'Ustalık', name: 'Ateşle Dans', desc: 'Motor 90° üstüne çıktığı halde tam çekiş yap', reward: 450, goal: 1 },
    { id: 'speed_35', cat: 'Ustalık', name: 'Hız Tutkunu', desc: 'Tek çekişte 35 km/s hıza ulaş', reward: 280, goal: 1 },
    { id: 'streak_3', cat: 'Ustalık', name: 'Seri Çekişçi', desc: 'Arka arkaya 3 tam çekiş yap', reward: 500, goal: 3 },
    { id: 'perfect_10', cat: 'Ustalık', name: 'Kalkış Efsanesi', desc: 'Toplam 10 kez Mükemmel Kalkış yap', reward: 600, goal: 10 },
    { id: 'sunset_full', cat: 'Pist', name: 'Gün Batımı Süvarisi', desc: 'Gün Batımı pistinde tam çekiş yap', reward: 320, goal: 1 },
    { id: 'rain_80', cat: 'Pist', name: 'Çamur Aslanı', desc: 'Yağmurlu pistte 80 m geç', reward: 300, goal: 1 },
    { id: 'night_full', cat: 'Pist', name: 'Gece Şövalyesi', desc: 'Gece Arenasında tam çekiş yap', reward: 400, goal: 1 },
    { id: 'snow_80', cat: 'Pist', name: 'Kış Fatihi', desc: 'Karlı pistte 80 m geç', reward: 420, goal: 1 },
    { id: 'turbo_full', cat: 'Pist', name: 'Turbo Canavarı', desc: 'Turbo kullanarak tam çekiş tamamla', reward: 300, goal: 1 },
    { id: 'no_turbo_full', cat: 'Pist', name: 'Saf Güç', desc: 'Turbo basmadan Orta veya üstü yükte tam çekiş', reward: 450, goal: 1 },
    { id: 'heavy_full', cat: 'Zirve', name: 'Ağır Siklet', desc: 'Ağır veya daha zor yükte tam çekiş', reward: 500, goal: 1 },
    { id: 'monster_full', cat: 'Zirve', name: 'Canavar Avcısı', desc: 'Canavar yükte (22 ton) tam çekiş yap', reward: 1200, goal: 1 },
    { id: 'dist_500', cat: 'Zirve', name: 'Kilometre Taşı', desc: 'Toplam 500 m çekiş yap', reward: 300, goal: 500 },
    { id: 'dist_2500', cat: 'Zirve', name: 'Uzun Yol Kaptanı', desc: 'Toplam 2.500 m çekiş yap', reward: 900, goal: 2500 },
    { id: 'collect_3', cat: 'Garaj', name: 'Garaj Tutkunu', desc: 'Toplam 3 traktöre sahip ol', reward: 400, goal: 3 },
    { id: 'collect_6', cat: 'Garaj', name: 'Koleksiyoncu', desc: 'Toplam 6 traktöre sahip ol', reward: 1000, goal: 6 },
    { id: 'max_upg', cat: 'Garaj', name: 'Tam Donanım', desc: 'Herhangi bir parçayı 5. seviyeye çıkar', reward: 350, goal: 1 },
    { id: 'style_buy', cat: 'Garaj', name: 'Modifiye Meraklısı', desc: 'Yeni boya, jant veya korna satın al', reward: 200, goal: 1 },
    { id: 'league_3', cat: 'Arena', name: 'Lig Yükselişi', desc: 'Kızıl Tepe Liginde 3 rakip yen', reward: 500, goal: 3 },
    { id: 'league_all', cat: 'Arena', name: 'Kızıl Tepe Şampiyonu', desc: 'Ligdeki 8 rakibin tamamını yen', reward: 2000, goal: 8 },
    { id: 'vs_play', cat: 'Arena', name: 'Dostluk Maçı', desc: '1 kez 2 Kişilik VS maçı tamamla', reward: 200, goal: 1 },
    { id: 'tug_3', cat: 'Arena', name: 'Halat Kralı', desc: '3 kez Kafa Kafaya Halat Çekişme oyna', reward: 450, goal: 3 },
  ];

  // Günlük Görev Havuzu (her gün 3 taze görev otomatik seçilir)
  const DAILY_POOL = [
    { id: 'd_dist', name: 'Günün Mesafesi', desc: 'Bugün toplam 250 m çek', type: 'dist', goal: 250, reward: 180 },
    { id: 'd_pulls', name: 'Pist Isınması', desc: 'Bugün 4 çekiş tamamla', type: 'pulls', goal: 4, reward: 160 },
    { id: 'd_full', name: 'Günün Tam Çekişi', desc: 'Bugün 2 kez tam çekiş yap', type: 'fulls', goal: 2, reward: 240 },
    { id: 'd_perf', name: 'Keskin Kalkış', desc: 'Bugün 2 kez Mükemmel Kalkış yap', type: 'perfects', goal: 2, reward: 220 },
    { id: 'd_gate', name: 'Bonus Toplayıcı', desc: 'Bugün 2 Altın Kapıdan geç', type: 'gates', goal: 2, reward: 200 },
    { id: 'd_turbo', name: 'Turbo Günü', desc: 'Bugün 2 çekişte Turbo kullan', type: 'turbos', goal: 2, reward: 180 },
    { id: 'd_weather', name: 'Zorlu Hava', desc: 'Yağmur, Gece veya Karda 2 çekiş yap', type: 'hardw', goal: 2, reward: 260 },
    { id: 'd_save', name: 'Soğuk Sinirler', desc: 'Bugün 1 şaha kalkma kurtarışı yap', type: 'saves', goal: 1, reward: 220 },
  ];

  const DAILY_REWARDS = [100, 175, 250, 350, 500];

  // Sürücü Rütbeleri (toplam puan / ilerlemeye göre)
  const RANKS = [
    { name: 'Acemi Çiftçi', icon: '🌱', min: 0 },
    { name: 'Köy Şoförü', icon: '🚜', min: 250 },
    { name: 'Çamur Ustası', icon: '💨', min: 800 },
    { name: 'Motor Canavarı', icon: '🔥', min: 1800 },
    { name: 'Kızıl Tepe Ağası', icon: '⭐', min: 3500 },
    { name: 'Efsane Pehlivan', icon: '👑', min: 6500 },
  ];
  function getRank(pts) {
    let cur = RANKS[0], next = RANKS[1] || null;
    for (let i = 0; i < RANKS.length; i++) {
      if (pts >= RANKS[i].min) { cur = RANKS[i]; next = RANKS[i + 1] || null; }
    }
    return { cur, next, pts };
  }

  function dailyQuestsFor(dateStr) {
    let h = 2166136261;
    for (let i = 0; i < dateStr.length; i++) { h ^= dateStr.charCodeAt(i); h = Math.imul(h, 16777619); }
    const pool = DAILY_POOL.slice();
    const out = [];
    for (let k = 0; k < 3 && pool.length; k++) {
      h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
      out.push(pool.splice(h % pool.length, 1)[0]);
    }
    return out;
  }

  // her traktör seviyesinin tabana eklediği
  const TB = { power: 5.5, grip: 0.12, front: 3.2, cool: 0.12, turbo: 0.08 };

  function stats(lv, tr) {
    const i = Math.max(0, Math.min(TRACTORS.length - 1, tr | 0));
    const tLv = (lv && lv.turbo) || 1;
    return {
      power: 30 + i * TB.power + ((lv.motor || 1) - 1) * 6,
      grip: 1 + i * TB.grip + ((lv.lastik || 1) - 1) * 0.16,
      front: 13 + i * TB.front + ((lv.agirlik || 1) - 1) * 3.2,
      cool: 1 + i * TB.cool + ((lv.sogutma || 1) - 1) * 0.3,
      turbo: 1 + i * TB.turbo + (tLv - 1) * 0.24,
    };
  }

  function newRun(launchBonus) {
    return {
      x: 0, v: 0, thr: 0, pitch: 0, pv: 0, heat: 0, sink: 0, slip: 0, t: 0, still: 0,
      state: 'run', mud: 1,
      nitro: 100, nitroOn: false, usedTurbo: false,
      launchBonus: launchBonus || 0,
      maxHeat: 0, maxPitch: 0, maxV: 0,
      saveArmed: false, closeSaves: 0, justSaved: false,
    };
  }

  // Bir fizik adımı. hold: gaz basılı mı. opt: { turbo, weather }
  function step(r, hold, dt, st, load, opt) {
    if (r.state !== 'run') return r;
    r.t += dt;
    r.justSaved = false;
    const wGrip = opt && opt.weather ? opt.weather.grip : 1;
    const wCool = opt && opt.weather ? opt.weather.cool : 1;
    const wantTurbo = !!(opt && opt.turbo);

    r.thr += ((hold ? 1 : 0) - r.thr) * Math.min(1, dt * (hold ? 2.3 : 4.5));

    // Turbo / NOS
    const canNitro = wantTurbo && hold && r.nitro > 0.5;
    r.nitroOn = canNitro;
    let boost = 1;
    if (canNitro) {
      const tStat = st.turbo || 1;
      boost = Math.min(1.65, 1.42 + (tStat - 1) * 0.09);
      r.nitro = Math.max(0, r.nitro - (30 / tStat) * dt);
      r.usedTurbo = true;
    }

    // Mükemmel kalkış bonusu (ilk 1.8 saniye)
    let launchMult = 1;
    if (r.launchBonus > 0 && r.t < 1.8 && hold) {
      const fade = 1 - r.t / 1.8;
      launchMult = 1 + r.launchBonus * 0.24 * fade;
    }

    const feng = st.power * r.thr * boost * launchMult / (1 + r.v * 0.16);
    r.mud = 0.86 + 0.14 * Math.sin(r.x * 0.45) * Math.sin(r.x * 0.13 + 1);
    const nitroTract = canNitro ? 1.38 : 1;
    const tract = st.grip * wGrip * nitroTract * (24 + r.pitch * 26) * r.mud * (r.launchBonus > 0 && r.t < 1.8 ? 1 + r.launchBonus * 0.18 : 1);
    let fdel = feng;
    let slip = 0;
    if (feng > tract) {
      slip = (feng - tract) / tract;
      fdel = tract * (1 - Math.min(0.45, slip * 0.6));
      r.sink = Math.min(1, r.sink + slip * dt * 0.5);
    } else {
      r.sink = Math.max(0, r.sink - dt * 0.06);
    }
    r.slip = slip;

    const prog = Math.min(1, r.x / TRACK);
    const fsled = load.w * (0.45 + 1.9 * Math.pow(prog, 1.6));
    const froll = 1.2 + r.sink * 10 + r.v * r.v * 0.35;
    const M = 5 + load.w * 0.45;
    const net = fdel - fsled - froll;
    r.v = Math.max(0, r.v + (net / M) * dt);
    r.x += r.v * dt;
    if (r.v > r.maxV) r.maxV = r.v;

    // şaha kalkma + son anda kurtarma (Close Save)
    const pAssist = opt && opt.assist ? opt.assist : 1;
    const pt = Math.max(0, (fdel - st.front) * (r.nitroOn ? 0.042 : 0.05) * pAssist);
    r.pv += ((pt - r.pitch) * 13 - r.pv * 3.0) * dt;
    r.pitch += r.pv * dt;
    if (r.pitch < 0) { r.pitch = 0; if (r.pv < 0) r.pv = -r.pv * 0.25; }
    if (r.pitch > r.maxPitch) r.maxPitch = r.pitch;
    if (r.pitch > 0.62) r.saveArmed = true;
    else if (r.saveArmed && r.pitch < 0.22) {
      r.saveArmed = false;
      r.closeSaves = (r.closeSaves || 0) + 1;
      r.justSaved = true;
    }
    if (r.pitch > 0.82) { r.nitroOn = false; r.state = 'flip'; return r; }

    // ısı
    const effCool = st.cool * wCool;
    if (r.thr > 0.72 || r.nitroOn) {
      const baseHeat = r.thr > 0.72 ? (r.thr - 0.72) * 42 : 0;
      const nitroHeat = r.nitroOn ? 6 : 0;
      r.heat += (baseHeat + nitroHeat) * dt / effCool;
    } else {
      r.heat = Math.max(0, r.heat - 18 * wCool * dt);
    }
    if (r.heat > r.maxHeat) r.maxHeat = r.heat;
    if (r.heat >= 100) { r.heat = 100; r.nitroOn = false; r.state = 'blow'; return r; }

    if (r.x >= TRACK) { r.x = TRACK; r.nitroOn = false; r.state = 'full'; return r; }
    if (r.x > 3 && r.v < 0.35) { r.still += dt; if (r.still > 1.5) { r.nitroOn = false; r.state = 'stop'; } }
    else r.still = 0;
    if (r.t > 45) { r.nitroOn = false; r.state = 'stop'; }
    return r;
  }

  function coins(dist, load, full, weather) {
    const wm = weather ? weather.mult : 1;
    return Math.round((dist * load.mult + (full ? 50 * load.mult : 0)) * wm);
  }

  // ---------- Halat Çekişme (2 Kişilik Kafa Kafaya VS) ----------
  function newTugPlayer() {
    return { thr: 0, pitch: 0, pv: 0, heat: 0, sink: 0, slip: 0, nitro: 100, nitroOn: false, state: 'run', stun: 0, slams: 0, justSlam: false };
  }
  function newTug() {
    return { pos: 0, v: 0, t: 0, winner: -1, reason: '', tension: 0, P: [newTugPlayer(), newTugPlayer()] };
  }

  function stepTug(tug, holds, turbos, dt, st, weather) {
    if (tug.winner >= 0) return tug;
    tug.t += dt;
    const wGrip = weather ? weather.grip : 1;
    const wCool = weather ? weather.cool : 1;
    const forces = [0, 0];

    for (let i = 0; i < 2; i++) {
      const p = tug.P[i];
      // Şaha kalkınca devrilmek yerine ön teker yere çarpar: kısa süre çekemez
      p.justSlam = false;
      if (p.stun > 0) p.stun = Math.max(0, p.stun - dt);
      const hold = !!holds[i] && p.stun <= 0;
      const wantT = !!turbos[i] && p.stun <= 0;
      p.thr += ((hold ? 1 : 0) - p.thr) * Math.min(1, dt * (hold ? 2.6 : 4.8));
      p.nitroOn = wantT && hold && p.nitro > 0.5;
      let boost = 1;
      if (p.nitroOn) {
        const tStat = st.turbo || 1;
        boost = Math.min(1.65, 1.42 + (tStat - 1) * 0.09);
        p.nitro = Math.max(0, p.nitro - (34 / tStat) * dt);
      } else if (p.nitro < 100 && !hold) {
        p.nitro = Math.min(100, p.nitro + 8 * dt);
      }

      const dirV = i === 0 ? -tug.v : tug.v;
      const speedTerm = Math.max(0, dirV);
      const feng = st.power * p.thr * boost / (1 + speedTerm * 0.2);
      const mud = 0.9 + 0.1 * Math.sin((tug.pos + i * 3) * 0.9);
      const tract = st.grip * wGrip * (p.nitroOn ? 1.38 : 1) * (23 + p.pitch * 14) * mud;
      let fdel = feng;
      let slip = 0;
      if (feng > tract) {
        slip = (feng - tract) / tract;
        fdel = tract * (1 - Math.min(0.45, slip * 0.6));
        p.sink = Math.min(1, p.sink + slip * dt * 0.45);
      } else {
        p.sink = Math.max(0, p.sink - dt * 0.08);
      }
      p.slip = slip;
      forces[i] = Math.max(0, fdel - p.sink * 4);

      const pt = Math.max(0, (fdel - st.front) * (p.nitroOn ? 0.03 : 0.034));
      p.pv += ((pt - p.pitch) * 13 - p.pv * 3.0) * dt;
      p.pitch += p.pv * dt;
      if (p.pitch < 0) { p.pitch = 0; if (p.pv < 0) p.pv = -p.pv * 0.25; }
      if (p.pitch > 0.7) {
        // devrilme yok: ön taraf sertçe yere iner, 1 saniye çekiş kaybı
        p.pitch = 0.7; p.pv = -3.2; p.thr = 0; p.nitroOn = false;
        p.stun = 1.0; p.slams++; p.justSlam = true;
      }

      const effCool = st.cool * wCool;
      if (p.thr > 0.72 || p.nitroOn) {
        const baseHeat = p.thr > 0.72 ? (p.thr - 0.72) * 44 : 0;
        const nitroHeat = p.nitroOn ? 7 : 0;
        p.heat += (baseHeat + nitroHeat) * dt / effCool;
      } else {
        p.heat = Math.max(0, p.heat - 20 * wCool * dt);
      }
      if (p.heat >= 100) {
        p.heat = 100; p.state = 'blow'; p.nitroOn = false;
        tug.winner = 1 - i; tug.reason = 'blow';
        return tug;
      }
    }

    tug.tension = Math.min(1, (forces[0] + forces[1]) / (st.power * 1.4));
    const net = (forces[1] - forces[0]) - tug.v * 3.8;
    const M = 10;
    tug.v += (net / M) * dt;
    tug.pos += tug.v * dt;

    if (tug.pos <= -TUG_GOAL) { tug.pos = -TUG_GOAL; tug.winner = 0; tug.reason = 'pull'; }
    else if (tug.pos >= TUG_GOAL) { tug.pos = TUG_GOAL; tug.winner = 1; tug.reason = 'pull'; }
    return tug;
  }

  function botRun(lv, load, ai, tr) {
    const st = stats(lv, tr), r = newRun(), DT = 1 / 120;
    const rec = [[0, 0]];
    let hold = true, acc = 0;
    while (r.state === 'run') {
      if (hold && (r.heat > ai.h || r.pitch > ai.p)) hold = false;
      else if (!hold && r.heat < ai.r && r.pitch < ai.p * 0.5) hold = true;
      step(r, hold, DT, st, load);
      acc += DT;
      if (acc >= 0.1 - 1e-9) { acc -= 0.1; rec.push([+r.x.toFixed(2), +r.pitch.toFixed(3)]); }
    }
    rec.push([+r.x.toFixed(2), +r.pitch.toFixed(3)]);
    return { rec, x: r.x, t: r.t, state: r.state };
  }

  const RIVALS = [
    { name: 'Köylü Hasan', color: '#3f8f3a', tr: 0, lv: [1, 1, 1, 1], load: 0, weather: 0, ai: { h: 65, p: 0.3, r: 40 }, prize: 120, quote: 'İlk çamura hoş geldin genç!' },
    { name: 'Ayşe Abla', color: '#2f6fc0', tr: 1, lv: [1, 2, 1, 2], load: 1, weather: 0, ai: { h: 95, p: 0.4, r: 94.5 }, prize: 240, quote: 'Motoru yakmadan yetiş bakalım.' },
    { name: 'Çamurcu Rıza', color: '#8a5a2b', tr: 2, lv: [2, 2, 2, 2], load: 1, weather: 2, ai: { h: 60, p: 0.35, r: 59.5 }, prize: 400, quote: 'Yağmurda bu çamur benim evim!' },
    { name: 'Kara Mehmet', color: '#4a4a4a', tr: 3, lv: [2, 3, 2, 3], load: 2, weather: 1, ai: { h: 75, p: 0.35, r: 65 }, prize: 620, quote: 'Gün batımında hararet affetmez.' },
    { name: 'Fırtına Elif', color: '#8a4fd1', tr: 4, lv: [3, 3, 3, 3], load: 2, weather: 4, ai: { h: 30, p: 0.7, r: 5 }, prize: 900, quote: 'Karda patinajsız çekiş sanattır!' },
    { name: 'Demir Yusuf', color: '#7a8a99', tr: 5, lv: [3, 4, 3, 4], load: 3, weather: 3, ai: { h: 85, p: 0.6, r: 75 }, prize: 1350, quote: 'Gece projektörleri altında görüşelim.' },
    { name: 'Usta Zeynep', color: '#e08a1e', tr: 7, lv: [4, 4, 4, 4], load: 3, weather: 1, ai: { h: 40, p: 0.75, r: 15 }, prize: 2000, quote: 'Çift tekerle yere yapışırım!' },
    { name: 'Kızıl Tepe Şampiyonu', color: '#ffc53d', tr: 9, lv: [5, 5, 5, 5], load: 4, weather: 3, ai: { h: 30, p: 0.45, r: 20 }, prize: 3500, quote: 'Canavar yükünü 100 metreye götürebilir misin?' },
  ];
  function rivalLv(rv) { return { motor: rv.lv[0], lastik: rv.lv[1], agirlik: rv.lv[2], sogutma: rv.lv[3], turbo: 1 }; }
  function rivalRun(rv) { return botRun(rivalLv(rv), LOADS[rv.load], rv.ai, rv.tr); }

  function beats(a, b) {
    const af = a.state === 'full', bf = b.state === 'full';
    if (af && bf) return a.t < b.t;
    if (af !== bf) return af;
    return a.x > b.x;
  }

  const api = {
    TRACK, TUG_GOAL, LOADS, WEATHERS, UPGRADES, TRACTORS, RIVALS,
    MISSIONS, DAILY_POOL, DAILY_REWARDS, RANKS, getRank, dailyQuestsFor,
    stats, newRun, step, coins, newTug, stepTug, botRun, rivalLv, rivalRun, beats,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Phys = api;
})(this);
