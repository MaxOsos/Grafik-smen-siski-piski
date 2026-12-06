/* Анимации и звуки для каждого сотрудника.
 * FX.icon(name, onClick) — маленькая живая иконка возле имени.
 * FX.play(name, brk, rowEl) — сцена поверх таблицы, после которой «проявляется» время перерыва.
 * Звуки синтезируются через Web Audio — никаких внешних файлов. */
(() => {
  'use strict';
  const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  const CANCEL = Symbol('cancel');
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const fmt = (m) => {
    const x = ((m % 1440) + 1440) % 1440;
    return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
  };

  /* ---------------------------------------------------------------- CSS */
  const css = `
  .fx-idle{display:inline-flex;align-items:center;justify-content:center;width:2rem;height:2rem;font-size:1.3rem;line-height:1;cursor:pointer;background:transparent;border:0;border-radius:.6rem;transition:background .2s,transform .2s;flex-shrink:0}
  .fx-idle:hover{background:rgba(148,163,184,.15);transform:scale(1.2)}
  .fx-idle>span{display:inline-block}
  @keyframes fx-wiggle{0%,70%,100%{transform:rotate(0)}74%{transform:rotate(-20deg)}78%{transform:rotate(18deg)}82%{transform:rotate(-12deg)}86%{transform:rotate(8deg)}90%{transform:rotate(0)}}
  @keyframes fx-banana{0%,100%{transform:rotate(-22deg)}50%{transform:rotate(26deg) translateY(-3px)}}
  @keyframes fx-puff{0%,100%{transform:scale(1);opacity:.95}50%{transform:scale(1.35) translate(2px,-2px);opacity:.45}}
  @keyframes fx-bob{0%,100%{transform:translateY(0) rotate(-7deg)}50%{transform:translateY(-4px) rotate(7deg)}}
  @keyframes fx-gallop{0%,100%{transform:translateY(0) rotate(0)}25%{transform:translateY(-5px) rotate(-9deg)}50%{transform:translateY(0) rotate(0)}75%{transform:translateY(-2px) rotate(5deg)}}
  @keyframes fx-spin{to{transform:rotate(360deg)}}
  @keyframes fx-hop{0%,55%,100%{transform:translateY(0) scale(1,1)}62%{transform:translateY(0) scale(1.1,.8)}72%{transform:translateY(-8px) scale(.95,1.1)}82%{transform:translateY(0) scale(1.08,.9)}90%{transform:translateY(0) scale(1,1)}}
  @keyframes fx-kick{0%,78%,100%{transform:rotate(0) translateX(0)}82%{transform:rotate(-28deg) translateX(-2px)}86%{transform:rotate(22deg) translateX(4px)}91%{transform:rotate(-8deg)}95%{transform:rotate(0)}}
  @keyframes fx-gallop-fast{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-9px) rotate(-6deg)}}
  @media (prefers-reduced-motion: reduce){.fx-idle>span{animation:none!important}}
  .fx-root{position:fixed;inset:0;z-index:60;overflow:hidden;cursor:pointer}
  .fx-stage{position:absolute;overflow:hidden;border-radius:1.25rem;background:rgba(2,6,23,.78);border:1px solid rgba(71,85,105,.6);box-shadow:0 25px 60px rgba(0,0,0,.55);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px)}
  .fx-abs{position:absolute;translate:-50% -50%;pointer-events:none;line-height:1;white-space:nowrap;user-select:none}
  .fx-hint{position:absolute;bottom:8px;right:12px;font:600 11px ${FONT};color:rgba(148,163,184,.6);pointer-events:none}
  .fx-new{animation:fx-new 1.4s ease-out 2}
  @keyframes fx-new{0%{box-shadow:0 0 0 0 rgba(52,211,153,.8)}100%{box-shadow:0 0 0 14px rgba(52,211,153,0)}}
  `;
  const styleEl = document.createElement('style');
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  /* -------------------------------------------------------------- AUDIO */
  let muted = localStorage.getItem('fx-muted') === '1';
  let audio = null;
  let master = null;
  let noiseBuffer = null;

  function ac() {
    if (muted) return null;
    if (!audio) {
      try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
    }
    if (audio.state === 'suspended') audio.resume();
    return audio;
  }
  function out(a) {
    if (!master) {
      master = a.createGain();
      master.gain.value = 0.55;
      master.connect(a.destination);
    }
    return master;
  }
  function noiseBuf(a) {
    if (!noiseBuffer) {
      noiseBuffer = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
      const d = noiseBuffer.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return noiseBuffer;
  }
  function env(a, g, t, d, v, attack) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + Math.min(attack, d * 0.9));
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  }
  function tone(f, d, o = {}) {
    const a = ac(); if (!a) return;
    const t = a.currentTime + (o.at || 0);
    const osc = a.createOscillator();
    const g = a.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + d);
    env(a, g, t, d, o.vol ?? 0.3, o.attack ?? 0.01);
    osc.connect(g).connect(out(a));
    osc.start(t); osc.stop(t + d + 0.05);
  }
  function noise(d, o = {}) {
    const a = ac(); if (!a) return;
    const t = a.currentTime + (o.at || 0);
    const src = a.createBufferSource();
    src.buffer = noiseBuf(a); src.loop = true;
    const f = a.createBiquadFilter();
    f.type = o.filter || 'lowpass';
    f.frequency.setValueAtTime(o.freq || 1000, t);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + d);
    f.Q.value = o.q || 1;
    const g = a.createGain();
    env(a, g, t, d, o.vol ?? 0.3, o.attack ?? 0.01);
    src.connect(f).connect(g).connect(out(a));
    src.start(t, Math.random()); src.stop(t + d + 0.05);
  }
  // «Голос»: пила через полосовой фильтр с кривой высоты тона (мяу, ржание, киай).
  function voice(pts, o = {}) {
    const a = ac(); if (!a) return;
    const t = a.currentTime + (o.at || 0);
    const d = pts[pts.length - 1][0];
    const osc = a.createOscillator();
    osc.type = o.type || 'sawtooth';
    osc.frequency.setValueAtTime(pts[0][1], t);
    pts.slice(1).forEach(([dt, f]) => osc.frequency.linearRampToValueAtTime(f, t + dt));
    if (o.vib) {
      const lfo = a.createOscillator(); const lg = a.createGain();
      lfo.frequency.value = o.vib[0]; lg.gain.value = o.vib[1];
      lfo.connect(lg).connect(osc.frequency); lfo.start(t); lfo.stop(t + d + 0.05);
    }
    const f = a.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = o.formant || 1000; f.Q.value = o.q || 1.2;
    const g = a.createGain(); const v = o.vol ?? 0.3;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.04);
    g.gain.setValueAtTime(v, t + d * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    osc.connect(f).connect(g).connect(out(a));
    osc.start(t); osc.stop(t + d + 0.05);
  }
  function say(text, lang) {
    if (muted || !('speechSynthesis' in window)) return;
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang; u.rate = 1.15; u.pitch = 0.7; u.volume = 0.9;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch { /* без голоса — не страшно */ }
  }

  const sfx = {
    whoosh: (at = 0, d = 0.45) => noise(d, { filter: 'bandpass', freq: 300, to: 2400, q: 1.5, vol: 0.25, attack: d * 0.6, at }),
    crash(at = 0) {
      noise(0.6, { filter: 'highpass', freq: 1800, vol: 0.45, at });
      noise(0.35, { filter: 'lowpass', freq: 900, to: 120, vol: 0.55, at });
      tone(140, 0.25, { type: 'square', to: 45, vol: 0.18, at });
      for (let i = 0; i < 10; i++) tone(rand(1800, 4400), 0.07, { type: 'triangle', vol: 0.09, at: at + 0.04 + i * 0.045 + rand(0, 0.03) });
    },
    rattle(at = 0, n = 8) { for (let i = 0; i < n; i++) tone(rand(1500, 3500), 0.04, { type: 'triangle', vol: 0.06, at: at + i * 0.06 + rand(0, 0.03) }); },
    splat(at = 0) { noise(0.28, { filter: 'lowpass', freq: 1800, to: 180, vol: 0.6, at }); tone(260, 0.22, { to: 70, vol: 0.35, at }); },
    slide(at = 0) { tone(350, 0.45, { to: 1500, vol: 0.13, at, attack: 0.05 }); tone(1500, 0.35, { to: 420, vol: 0.13, at: at + 0.45 }); },
    clink(at = 0) { tone(2400, 0.08, { type: 'triangle', vol: 0.16, at }); tone(3600, 0.06, { vol: 0.08, at: at + 0.01 }); },
    click: (at = 0) => tone(3200, 0.025, { type: 'square', vol: 0.08, at }),
    hiss(at = 0, d = 3) {
      noise(d, { filter: 'highpass', freq: 2500, vol: 0.24, attack: 0.15, at });
      noise(d * 0.8, { filter: 'bandpass', freq: 6000, q: 0.7, vol: 0.12, attack: 0.1, at });
    },
    meow: (at = 0, p = 1) => voice([[0, 480 * p], [0.15, 900 * p], [0.45, 560 * p], [0.55, 520 * p]], { formant: 1400 * p, q: 1.6, vol: 0.32, at }),
    lap: (at = 0) => noise(0.05, { filter: 'bandpass', freq: 2200, q: 5, vol: 0.3, at }),
    thump(at = 0) { tone(110, 0.09, { to: 45, vol: 0.45, at }); noise(0.05, { filter: 'lowpass', freq: 700, vol: 0.25, at }); },
    gallop(at = 0, d = 1.6) { for (let t = 0; t < d; t += 0.36) { sfx.thump(at + t); sfx.thump(at + t + 0.08); sfx.thump(at + t + 0.17); } },
    neigh: (at = 0) => voice([[0, 600], [0.2, 1300], [0.9, 700], [1.2, 450]], { formant: 1600, vib: [22, 130], vol: 0.3, at }),
    rumble(at = 0, d = 2.2) {
      noise(d, { filter: 'lowpass', freq: 120, to: 500, vol: 0.85, attack: d * 0.4, at });
      tone(45, d, { type: 'sawtooth', vol: 0.12, attack: d * 0.4, at });
    },
    crackle(at = 0, n = 16, span = 0.7) {
      for (let i = 0; i < n; i++) {
        const t = at + rand(0, span);
        tone(rand(2500, 5500), 0.02, { type: 'square', vol: 0.06, at: t });
        noise(0.03, { filter: 'highpass', freq: 4000, vol: 0.14, at: t });
      }
    },
    chime: (at = 0) => [1568, 2093, 2637, 3136].forEach((f, i) => tone(f, 1.1, { vol: 0.09, at: at + i * 0.09 })),
    chitter(at = 0) { for (let i = 0; i < 9; i++) tone(rand(2600, 4000), 0.035, { type: 'square', vol: 0.05, to: 3800, at: at + i * 0.055 }); },
    nut: (at = 0) => tone(rand(900, 1600), 0.04, { type: 'triangle', vol: 0.12, at }),
    punch(at = 0) { noise(0.12, { filter: 'lowpass', freq: 1200, to: 200, vol: 0.6, at }); tone(160, 0.1, { to: 60, vol: 0.45, at }); },
    bigHit(at = 0) {
      noise(0.5, { filter: 'lowpass', freq: 4000, to: 150, vol: 0.9, at });
      tone(90, 0.6, { to: 28, vol: 0.8, at });
      tone(1200, 0.05, { type: 'square', vol: 0.2, at });
    },
    kiai: (at = 0, p = 1) => voice([[0, 280 * p], [0.08, 430 * p], [0.32, 300 * p]], { formant: 900, q: 1, vol: 0.35, at }),
    pop(at = 0) { tone(660, 0.12, { type: 'triangle', vol: 0.15, at }); tone(990, 0.18, { type: 'triangle', vol: 0.15, at: at + 0.08 }); },
  };

  /* ------------------------------------------------------------ HELPERS */
  const measureCtx = document.createElement('canvas').getContext('2d');
  function textWidth(text, size, family = FONT) {
    measureCtx.font = `900 ${size}px ${family}`;
    return measureCtx.measureText(text).width;
  }
  // Точки, из которых «собирается» текст (относительно его центра).
  function textPoints(text, size, step) {
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d', { willReadFrequently: true });
    const w = Math.ceil(textWidth(text, size)) + 4;
    const h = Math.ceil(size * 1.2);
    c.width = w; c.height = h;
    ctx.font = `900 ${size}px ${FONT}`;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 2, h / 2);
    const data = ctx.getImageData(0, 0, w, h).data;
    const pts = [];
    for (let y = Math.floor(step / 2); y < h; y += step) {
      for (let x = Math.floor(step / 2); x < w; x += step) {
        if (data[(y * w + x) * 4 + 3] > 128) pts.push({ x: x - w / 2, y: y - h / 2 });
      }
    }
    return pts;
  }
  function arcKF(dx, dy, lift, rot = 0, n = 14, x0 = 0, y0 = 0, r0 = 0) {
    const kf = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      kf.push({ transform: `translate(${x0 + dx * t}px,${y0 + dy * t - lift * 4 * t * (1 - t)}px) rotate(${r0 + rot * t}deg)` });
    }
    return kf;
  }

  function karateka(belt, band) {
    return `<svg width="64" height="104" viewBox="0 0 64 104" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M22 62 L12 100 M42 62 L54 100" stroke="#f8fafc" stroke-width="9"/>
      <path d="M18 28 L46 28 L44 62 L20 62 Z" fill="#f8fafc" stroke="#0f172a" stroke-width="2"/>
      <path d="M32 28 L26 46 M32 28 L38 46" stroke="#94a3b8" stroke-width="2"/>
      <path d="M18 31 L8 44 L16 52" stroke="#e2e8f0" stroke-width="7"/>
      <circle cx="16" cy="52" r="4.5" fill="#f1c27d" stroke="#0f172a" stroke-width="1.5"/>
      <path d="M46 31 L58 36 L62 28" stroke="#f8fafc" stroke-width="7"/>
      <circle cx="62" cy="28" r="5" fill="#f1c27d" stroke="#0f172a" stroke-width="1.5"/>
      <rect x="19" y="52" width="26" height="5" fill="${belt}"/>
      <path d="M24 57 l-3 8 M30 57 l2 8" stroke="${belt}" stroke-width="3"/>
      <circle cx="32" cy="14" r="11" fill="#f1c27d" stroke="#0f172a" stroke-width="2"/>
      <rect x="21" y="7" width="22" height="5" fill="${band}"/>
      <path d="M21 9 l-9 -4 M21 10 l-8 4" stroke="${band}" stroke-width="3"/>
      <circle cx="36" cy="15" r="1.6" fill="#0f172a"/>
    </svg>`;
  }
  const GRENADE = `<svg width="26" height="44" viewBox="0 0 26 44"><rect x="3" y="12" width="20" height="30" rx="5" fill="#4b5a2a" stroke="#111" stroke-width="1.5"/><rect x="5" y="22" width="16" height="6" fill="#d4d4d8" opacity=".75"/><rect x="7" y="5" width="12" height="8" rx="2" fill="#8a8f98" stroke="#111"/><path d="M19 7 q6 2 4 14" stroke="#9ca3af" stroke-width="3" fill="none"/><circle cx="6" cy="6" r="3.5" fill="none" stroke="#d1d5db" stroke-width="1.5"/></svg>`;

  /* ------------------------------------------------------------- SCENES */
  const scenes = {
    // Джойстик летит, разбивается, а из обломков собирается время.
    async 'Дмитрий'(c) {
      const { W, H, cx, ty, size } = c;
      const sx = -40, sy = H * 0.2;
      const pad = c.el('🎮', { left: sx + 'px', top: sy + 'px', fontSize: '64px', zIndex: 3 });
      c.sfx.whoosh(0, 0.6);
      await c.A(pad, arcKF(cx - sx, ty - sy, 90, 1080), { duration: 700, easing: 'ease-in' });
      pad.remove();
      c.sfx.crash(); c.shake(450, 10); c.flash(cx, ty, 'rgba(255,255,255,.9)');
      const step = Math.max(5, Math.round(size / 13));
      const pts = textPoints(c.text, size, step);
      const cols = ['#ef4444', '#22c55e', '#3b82f6', '#eab308', '#94a3b8', '#475569', '#e2e8f0'];
      pts.forEach((p, i) => {
        const d = c.el(null, {
          left: cx + 'px', top: ty + 'px', width: step + 1 + 'px', height: step + 1 + 'px',
          background: cols[i % cols.length], borderRadius: i % 4 === 0 ? '50%' : '2px',
          boxShadow: 'inset -1px -1px 0 rgba(0,0,0,.35)',
        });
        const bx = rand(-W * 0.48, W * 0.48), by = rand(-H * 0.45, H * 0.45), r = rand(-900, 900);
        c.go(d, [
          { transform: 'translate(0,0) rotate(0) scale(.3)', easing: 'cubic-bezier(.1,.8,.3,1)' },
          { transform: `translate(${bx}px,${by}px) rotate(${r}deg) scale(1)`, offset: 0.3 },
          { transform: `translate(${bx}px,${by + 8}px) rotate(${r}deg) scale(1)`, offset: 0.5, easing: 'cubic-bezier(.6,0,.2,1)' },
          { transform: `translate(${p.x}px,${p.y}px) rotate(0deg) scale(1)` },
        ], { duration: 1900, delay: (i % 25) * 14 });
      });
      ['🔩', '⚙️', '🔘', '🕹️', '🔩', '🔋'].forEach((e, i) => {
        const d = c.el(e, { left: cx + 'px', top: ty + 'px', fontSize: rand(18, 26) + 'px' });
        const side = i % 2 ? 1 : -1;
        c.go(d, arcKF(side * rand(c.tw / 2 + 20, W * 0.45), H * 0.32 + rand(-10, 15), rand(60, 120), rand(-400, 400), 12), { duration: 900, easing: 'ease-out' });
      });
      c.sfx.rattle(0.9, 6); c.sfx.rattle(1.5, 8);
      await c.w(2000);
      c.sfx.clink();
      c.sub('#cbd5e1');
    },

    // Банан летит, проскальзывает, а банановый след превращается во время.
    async 'Баграт'(c) {
      const { H, cx, ty, size, tw } = c;
      const L = cx - tw / 2 - 30, R = cx + tw / 2 + 30;
      const x0 = -30, y0 = H * 0.75;
      const b = c.el('🍌', { left: x0 + 'px', top: y0 + 'px', fontSize: '54px', zIndex: 3 });
      c.sfx.whoosh(0, 0.55);
      await c.A(b, arcKF(L - x0, ty - y0, 140, 900), { duration: 650 });
      c.sfx.splat();
      const splat = c.el(null, { left: L + 'px', top: ty + 'px', width: size + 'px', height: size + 'px', background: 'radial-gradient(circle,#fde047 0 35%,transparent 70%)', borderRadius: '50%' });
      c.go(splat, [{ transform: 'scale(0)', opacity: 1 }, { transform: 'scale(1.6)', opacity: 0 }], { duration: 600 });
      const trail = c.el(null, {
        left: cx + 'px', top: ty + 'px', width: R - L + 'px', height: size * 0.85 + 'px',
        background: 'linear-gradient(180deg,rgba(253,224,71,0),rgba(253,224,71,.85) 25%,rgba(234,179,8,.95) 50%,rgba(253,224,71,.85) 75%,rgba(253,224,71,0))',
        borderRadius: size * 0.4 + 'px', transformOrigin: 'left center', transform: 'scaleX(0)',
      });
      c.sfx.slide();
      c.go(trail, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 900, easing: 'cubic-bezier(.2,.7,.3,1)' });
      await c.A(b, [
        { transform: `translate(${L - x0}px,${ty - y0}px) rotate(900deg)` },
        { transform: `translate(${R - x0}px,${ty - y0}px) rotate(1260deg)` },
      ], { duration: 900, easing: 'cubic-bezier(.2,.7,.3,1)' });
      const t = c.T({ color: '#fde047', textShadow: '0 3px 0 #a16207, 0 0 18px rgba(250,204,21,.55)', clipPath: 'inset(0 100% 0 0)' });
      c.go(trail, [{ opacity: 1, transform: 'scaleX(1) scaleY(1)' }, { opacity: 0, transform: 'scaleX(1) scaleY(.2)' }], { duration: 800 });
      c.go(b, arcKF(160, -H, 60, 720, 10, R - x0, ty - y0, 1260), { duration: 700, easing: 'ease-in' });
      c.sfx.whoosh(0.1, 0.4);
      await c.A(t, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], { duration: 650 });
      c.sub('#fde68a');
    },

    // Дымовая граната как в CS 1.6: «Fire in the hole!», дым, потом время.
    async 'Алексей'(c) {
      const { W, H, cx, ty, size, tw } = c;
      say('Fire in the hole!', 'en-US');
      c.sfx.click(0.05);
      const x0 = -20, y0 = H * 0.85, gy = ty + size * 0.35;
      const g = c.el(GRENADE, { left: x0 + 'px', top: y0 + 'px', zIndex: 3 });
      const x1 = cx - tw * 0.45, x2 = cx - tw * 0.15, x3 = cx;
      await c.A(g, arcKF(x1 - x0, gy - y0, 120, 540), { duration: 600 });
      c.sfx.clink();
      await c.A(g, arcKF(x2 - x1, 0, 40, 270, 10, x1 - x0, gy - y0, 540), { duration: 350 });
      c.sfx.clink();
      await c.A(g, [{ transform: `translate(${x2 - x0}px,${gy - y0}px) rotate(810deg)` }, { transform: `translate(${x3 - x0}px,${gy - y0}px) rotate(990deg)` }], { duration: 400, easing: 'ease-out' });
      c.sfx.hiss(0, 3.4);
      const text = c.T({ color: 'rgba(255,176,0,.95)', fontFamily: '"Arial Black", Verdana, sans-serif', textShadow: '0 0 8px rgba(255,140,0,.55)', opacity: 0 });
      const puffs = [];
      for (let i = 0; i < 44; i++) {
        const s = rand(80, 150);
        const p = c.el(null, {
          left: x3 + 'px', top: gy + 'px', width: s + 'px', height: s + 'px', borderRadius: '50%', zIndex: 4,
          background: 'radial-gradient(circle, rgba(226,232,240,.97), rgba(148,163,184,.8) 45%, rgba(100,116,139,0) 70%)',
        });
        const end = `translate(${rand(-W * 0.55, W * 0.55)}px,${rand(-H * 0.6, H * 0.25)}px) scale(${rand(1.6, 2.6)})`;
        p.dataset.end = end;
        c.go(p, [{ transform: 'translate(0,0) scale(.1)', opacity: 0 }, { opacity: 0.97, offset: 0.2 }, { transform: end, opacity: 0.97 }], { duration: rand(900, 1500), delay: i * 22, easing: 'ease-out' });
        puffs.push(p);
      }
      await c.w(1500);
      text.style.opacity = 1; g.style.opacity = 0;
      await c.w(800);
      puffs.forEach((p, i) => c.go(p, [{ transform: p.dataset.end, opacity: 0.97 }, { transform: `${p.dataset.end} translate(${rand(-20, 20)}px,-25px)`, opacity: 0 }], { duration: rand(1300, 2000), delay: i * 12, easing: 'ease-in' }));
      await c.w(1600);
      const kf = c.el(`<span style="color:#60a5fa">${c.name}</span> <span style="opacity:.8">💨 smokegrenade</span> <span style="color:#f87171">перерыв</span>`, {
        right: '12px', left: 'auto', top: '14px', translate: 'none', font: `700 12px ${FONT}`, color: '#e5e7eb', background: 'rgba(0,0,0,.55)', padding: '5px 8px', borderRadius: '4px',
      });
      c.go(kf, [{ transform: 'translateX(40px)', opacity: 0 }, { transform: 'translateX(0)', opacity: 1 }], { duration: 300 });
      c.sub('#fbbf24');
    },

    // Бабл-ти разливается, котики вылизывают лужу — остаётся время.
    async 'Виктория'(c) {
      const { W, cx, ty, size, tw } = c;
      const cupX = cx + tw / 2 + 10;
      const cup = c.el('🧋', { left: W + 30 + 'px', top: '-30px', fontSize: '54px', zIndex: 5 });
      c.sfx.whoosh(0, 0.6);
      await c.A(cup, arcKF(cupX - W - 30, ty + 30, 60, -540), { duration: 700, easing: 'ease-in' });
      c.sfx.splat(); c.sfx.splat(0.07);
      c.go(cup, [{ transform: `translate(${cupX - W - 30}px,${ty + 30}px) rotate(-540deg)` }, { transform: `translate(${cupX - W - 10}px,${ty + 40}px) rotate(-620deg)` }], { duration: 250 });
      c.T({ color: '#e7c9a3', textShadow: '0 2px 0 #7c4a1e, 0 0 10px rgba(231,201,163,.35)' });
      const puddle = c.el(null, {
        left: cx + 'px', top: ty + 4 + 'px', width: tw + 100 + 'px', height: size * 1.2 + 'px', zIndex: 2,
        background: 'radial-gradient(ellipse at 40% 40%, #f1dcc0, #d2a679 60%, #b9875a)',
        borderRadius: '58% 42% 55% 45% / 52% 60% 40% 48%', boxShadow: 'inset 0 -6px 12px rgba(0,0,0,.2)',
      });
      c.A(puddle, [{ transform: 'scale(0)' }, { transform: 'scale(1.1)', offset: 0.7 }, { transform: 'scale(1)' }], { duration: 450, easing: 'ease-out' });
      for (let i = 0; i < 16; i++) {
        const s = rand(8, 13);
        const pearl = c.el(null, { left: cx + 'px', top: ty + 'px', width: s + 'px', height: s + 'px', borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%,#6b4a3a,#1c110b)', zIndex: 3 });
        c.go(pearl, arcKF(rand(-tw / 2 - 50, tw / 2 + 50), rand(-size * 0.55, size * 0.6), rand(30, 80), 0, 8), { duration: 500, easing: 'ease-out' });
      }
      await c.w(500);
      const cats = [
        { e: '🐈', from: -50, x: cx - tw / 2 - 30, y: ty - size * 0.1, flip: 'scaleX(-1)', p: 1 },
        { e: '🐈‍⬛', from: -50, x: cx - tw / 4, y: ty + size * 0.55, flip: 'scaleX(-1)', p: 1.25 },
        { e: '🐈', from: W + 50, x: cx + tw / 2 + 25, y: ty - size * 0.45, flip: '', p: 0.85 },
      ].map((k, i) => {
        const el = c.el(k.e, { left: k.from + 'px', top: k.y + 'px', fontSize: '44px', zIndex: 4 });
        const dx = k.x - k.from;
        c.go(el, [{ transform: `translateX(0) ${k.flip}` }, { transform: `translateX(${dx}px) ${k.flip}` }], { duration: 700, delay: i * 180, easing: 'ease-out' });
        c.sfx.meow(0.25 + i * 0.3, k.p);
        return { ...k, el, dx };
      });
      await c.w(1150);
      const lean = (k) => (k.flip ? 10 : -10);
      cats.forEach((k) => c.go(k.el, [
        { transform: `translate(${k.dx}px,0) ${k.flip}` },
        { transform: `translate(${k.dx + lean(k)}px,5px) ${k.flip} rotate(10deg)` },
        { transform: `translate(${k.dx}px,0) ${k.flip}` },
      ], { duration: 280, iterations: 6 }));
      for (let t = 0; t < 1.7; t += 0.14) c.sfx.lap(t + rand(0, 0.04));
      await c.A(puddle, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.15)', opacity: 0 }], { duration: 1700, easing: 'ease-in' });
      cats.forEach((k, i) => {
        const back = k.flip ? '' : 'scaleX(-1)';
        const heart = c.el('💕', { left: k.x + 'px', top: k.y - 20 + 'px', fontSize: '20px', zIndex: 5 });
        c.go(heart, [{ transform: 'translateY(0) scale(.5)', opacity: 1 }, { transform: 'translateY(-50px) scale(1.2)', opacity: 0 }], { duration: 1000, delay: i * 100 });
        c.go(k.el, [{ transform: `translateX(${k.dx}px) ${back}` }, { transform: `translateX(${k.flip ? -W : W * 2}px) ${back}` }], { duration: 900, delay: 300 + i * 120, easing: 'ease-in' });
      });
      c.sfx.meow(0.1, 1.4); c.sfx.pop(0.4);
      await c.w(500);
      c.sub('#f5d0a9');
    },

    // Конь пробегает по тропинке и оставляет за собой время.
    async 'Максим'(c) {
      const { W, cx, ty, size, tw } = c;
      const path = c.el(null, {
        left: cx + 'px', top: ty + 'px', width: W + 20 + 'px', height: size * 1.35 + 'px',
        background: 'linear-gradient(180deg,#3f6212 0 9%,#65a30d 9% 12%,#7c5a33 12%,#a87b4f 50%,#7c5a33 88%,#65a30d 88% 91%,#3f6212 91%)',
      });
      c.go(path, [{ transform: 'scaleY(.1)', opacity: 0 }, { transform: 'scaleY(1)', opacity: 1 }], { duration: 350, easing: 'ease-out' });
      for (let i = 0; i < 22; i++) {
        c.el(null, { left: rand(0, W) + 'px', top: ty + rand(-size * 0.45, size * 0.45) + 'px', width: rand(4, 9) + 'px', height: rand(3, 6) + 'px', borderRadius: '50%', background: 'rgba(87,62,36,.7)' });
      }
      const text = c.T({ color: '#fff7e6', textShadow: '0 3px 0 #5b3a1a, 0 0 3px #000', clipPath: 'inset(0 0 0 100%)' });
      await c.w(350);
      const D = 1700, from = W + 60, span = W + 160;
      const horse = c.el('<span style="display:inline-block;animation:fx-gallop-fast .18s ease-in-out infinite">🐎</span>', { left: from + 'px', top: ty - size * 0.15 + 'px', fontSize: '72px', zIndex: 3 });
      c.go(horse, [{ transform: 'translateX(0)' }, { transform: `translateX(${-span}px)` }], { duration: D, easing: 'linear' });
      const tr = ((from - (cx + tw / 2)) / span) * D, tl = ((from - (cx - tw / 2)) / span) * D;
      c.go(text, [{ clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0%)' }], { duration: tl - tr, delay: tr, easing: 'linear', fill: 'both' });
      for (let i = 0; i < 24; i++) {
        const tt = (i * D) / 24;
        const x = from - (span * tt) / D + 30;
        const dust = c.el(null, { left: x + 'px', top: ty + size * 0.4 + 'px', width: '34px', height: '34px', borderRadius: '50%', background: 'radial-gradient(circle,rgba(214,190,150,.9),rgba(214,190,150,0) 70%)', zIndex: 2 });
        c.go(dust, [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 0.85, transform: 'scale(1)', offset: 0.2 }, { opacity: 0, transform: 'translate(24px,-16px) scale(1.9)' }], { duration: 750, delay: tt, fill: 'both' });
      }
      c.sfx.neigh(0); c.sfx.gallop(0.2, 1.6);
      await c.w(D + 250);
      c.sfx.pop();
      c.sub('#fde68a');
    },

    // Лавина снега, а под ней — замороженное время.
    async 'Максим03'(c) {
      const { W, H, cx, ty, size, tw } = c;
      c.sfx.rumble(0, 2.3);
      c.shake(1900, 6);
      const text = c.T({
        background: 'linear-gradient(180deg,#ffffff 0%,#bae6fd 45%,#7dd3fc 55%,#e0f2fe 100%)',
        WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
        WebkitTextStroke: '1px rgba(255,255,255,.85)', filter: 'drop-shadow(0 0 10px rgba(56,189,248,.8))', opacity: 0,
      });
      const chunks = [];
      for (let i = 0; i < 70; i++) {
        const s = rand(14, 60);
        const ch = c.el(null, {
          left: rand(0, W) + 'px', top: '-60px', width: s + 'px', height: s * rand(0.8, 1) + 'px', borderRadius: '50%', zIndex: 3,
          background: 'radial-gradient(circle at 35% 30%,#fff,#e0f2fe 60%,#bae6fd)', boxShadow: '0 2px 6px rgba(14,165,233,.35)',
        });
        const y = rand(H * 0.35, H + 30) + 60;
        ch.dataset.y = y;
        c.go(ch, [{ transform: 'translateY(0)' }, { transform: `translateY(${y}px)`, offset: 0.85 }, { transform: `translateY(${y - 6}px)`, offset: 0.93 }, { transform: `translateY(${y}px)` }], { duration: rand(500, 800), delay: rand(0, 1200), easing: 'cubic-bezier(.5,0,1,1)', fill: 'both' });
        chunks.push(ch);
      }
      const wall = c.el(null, {
        left: cx + 'px', top: H / 2 + 'px', width: W + 40 + 'px', height: H + 40 + 'px', zIndex: 2,
        background: 'linear-gradient(180deg,#f8fafc,#e0f2fe 60%,#bae6fd)', borderRadius: '0 0 40% 40% / 0 0 14% 14%',
      });
      c.go(wall, [{ transform: `translateY(${-H * 1.2}px)` }, { transform: 'translateY(0)' }], { duration: 750, delay: 900, easing: 'cubic-bezier(.6,0,1,1)', fill: 'both' });
      await c.w(1800);
      text.style.opacity = 1;
      await c.w(500);
      c.sfx.crackle(0, 18, 0.8);
      c.go(wall, [{ opacity: 1, transform: 'translateY(0) scale(1)' }, { opacity: 0, transform: 'translateY(30px) scale(1.05)' }], { duration: 900, easing: 'ease-in' });
      chunks.forEach((ch) => c.go(ch, [{ opacity: 1, transform: `translateY(${ch.dataset.y}px)` }, { opacity: 0, transform: `translateY(${+ch.dataset.y + 40}px) scale(.6)` }], { duration: rand(500, 900), delay: rand(0, 300) }));
      await c.w(700);
      c.go(text, [{ filter: 'drop-shadow(0 0 30px #fff) brightness(1.8)', transform: 'scale(1.12)' }, { filter: 'drop-shadow(0 0 10px rgba(56,189,248,.8))', transform: 'scale(1)' }], { duration: 600, easing: 'ease-out' });
      c.sfx.chime(0.05);
      c.drips('rgba(186,230,253,.9)', 9);
      for (let i = 0; i < 8; i++) {
        const s = c.el(i % 2 ? '❄️' : '✨', { left: cx + rand(-tw / 2 - 30, tw / 2 + 30) + 'px', top: ty + rand(-size * 0.7, size * 0.6) + 'px', fontSize: rand(12, 20) + 'px', zIndex: 4 });
        c.go(s, [{ opacity: 0, transform: 'scale(0) rotate(0)' }, { opacity: 1, transform: 'scale(1) rotate(90deg)' }, { opacity: 0, transform: 'scale(0) rotate(180deg)' }], { duration: 900, delay: i * 150, iterations: 2, fill: 'none' });
      }
      await c.w(300);
      c.sub('#bae6fd');
    },

    // Белка выкладывает время орехами.
    async 'Павел'(c) {
      const { cx, ty, size, tw } = c;
      const sy = ty + size * 0.4;
      const sx = Math.max(36, cx - tw / 2 - 55);
      const sq = c.el('🐿️', { left: '-40px', top: sy + 'px', fontSize: '56px', zIndex: 3 });
      const kf = [];
      for (let i = 0; i <= 24; i++) {
        const t = i / 24;
        kf.push({ transform: `translate(${(sx + 40) * t}px,${-Math.abs(Math.sin(3 * Math.PI * t)) * 40}px)` });
      }
      c.sfx.chitter(0.15);
      [0.15, 0.45, 0.75].forEach((t) => c.sfx.thump(t));
      await c.A(sq, kf, { duration: 900, easing: 'linear' });
      const step = Math.max(7, Math.round(size / 10));
      const pts = textPoints(c.text, size, step).sort((a, b) => a.x - b.x || a.y - b.y);
      const per = Math.min(14, 1700 / Math.max(pts.length, 1));
      const ox = sx, oy = sy - 20;
      pts.forEach((p, i) => {
        const n = c.el('🌰', { left: ox + 'px', top: oy + 'px', fontSize: step * 1.35 + 'px', zIndex: 2 });
        const dx = cx + p.x - ox, dy = ty + p.y - oy;
        c.go(n, [
          { transform: 'translate(0,0) scale(.4) rotate(0)', opacity: 0 },
          { opacity: 1, offset: 0.1 },
          { transform: `translate(${dx * 0.5}px,${dy * 0.5 - 60}px) scale(1) rotate(180deg)`, offset: 0.5 },
          { transform: `translate(${dx}px,${dy}px) scale(1) rotate(360deg)`, opacity: 1 },
        ], { duration: 420, delay: i * per, fill: 'both' });
      });
      const total = (pts.length * per) / 1000 + 0.4;
      for (let t = 0.35; t < total; t += 0.065) c.sfx.nut(t);
      const throws = Math.ceil((total * 1000) / 200);
      c.go(sq, [
        { transform: `translate(${sx + 40}px,0)` },
        { transform: `translate(${sx + 40}px,-8px) rotate(-12deg)` },
        { transform: `translate(${sx + 40}px,0)` },
      ], { duration: 200, iterations: throws });
      await c.w(total * 1000 + 150);
      c.sfx.chitter(); c.sfx.pop(0.3);
      c.go(sq, arcKF(0, 0, 50, 360, 12, sx + 40, 0, 0), { duration: 600 });
      c.sub('#fdba74');
    },

    // Два каратиста: удар, брызги, оба улетают, на месте лужи — время.
    async 'Медет'(c) {
      const { W, H, cx, ty, size, tw } = c;
      c.stage.style.overflow = 'visible';
      const fy = ty + 4;
      const A = c.el(karateka('#111827', '#dc2626'), { left: cx - 62 + 'px', top: fy + 'px', zIndex: 3 });
      const B = c.el(`<div style="transform:scaleX(-1)">${karateka('#92400e', '#2563eb')}</div>`, { left: cx + 62 + 'px', top: fy + 'px', zIndex: 3 });
      c.go(A, [{ transform: 'translateX(-200px)', opacity: 0 }, { transform: 'translateX(0)', opacity: 1 }], { duration: 400, easing: 'ease-out' });
      await c.A(B, [{ transform: 'translateX(200px)', opacity: 0 }, { transform: 'translateX(0)', opacity: 1 }], { duration: 400, easing: 'ease-out' });
      c.sfx.kiai(0, 1); c.sfx.kiai(0.3, 1.25);
      await c.w(450);
      for (let k = 0; k < 4; k++) {
        const atk = k % 2 ? B : A, def = k % 2 ? A : B, dir = k % 2 ? -1 : 1;
        c.go(atk, [{ transform: 'translateX(0)' }, { transform: `translateX(${dir * 36}px) rotate(${dir * 7}deg)`, offset: 0.4 }, { transform: 'translateX(0)' }], { duration: 300 });
        c.go(def, [{ transform: 'translateX(0)' }, { transform: `translateX(${dir * 12}px) rotate(${dir * 4}deg)`, offset: 0.5 }, { transform: 'translateX(0)' }], { duration: 300, delay: 100 });
        c.sfx.punch(0.12);
        const boom = c.el('💥', { left: cx + dir * 6 + 'px', top: fy - 26 + 'px', fontSize: '28px', zIndex: 4 });
        c.go(boom, [{ transform: 'scale(0)', opacity: 1 }, { transform: 'scale(1.2)', opacity: 1, offset: 0.5 }, { transform: 'scale(1.4)', opacity: 0 }], { duration: 300, delay: 110, fill: 'both' });
        await c.w(380);
      }
      c.sfx.kiai(0, 0.9);
      await c.A(A, [{ transform: 'translate(0,0)' }, { transform: 'translate(30px,-46px) rotate(-15deg)', offset: 0.5 }, { transform: 'translate(62px,-12px) rotate(-25deg)' }], { duration: 360, easing: 'ease-in' });
      c.sfx.bigHit(); c.shake(500, 14); c.flash(cx + 40, fy - 20, 'rgba(254,202,202,.95)');
      const big = c.el('💥', { left: cx + 40 + 'px', top: fy - 24 + 'px', fontSize: '96px', zIndex: 5 });
      c.go(big, [{ transform: 'scale(0) rotate(0)', opacity: 1 }, { transform: 'scale(1.3) rotate(15deg)', opacity: 1, offset: 0.4 }, { transform: 'scale(1.6) rotate(25deg)', opacity: 0 }], { duration: 650 });
      for (let i = 0; i < 28; i++) {
        const s = rand(5, 14);
        const drop = c.el(null, { left: cx + 40 + 'px', top: fy - 20 + 'px', width: s + 'px', height: s + 'px', borderRadius: '50%', background: '#dc2626', zIndex: 2 });
        c.go(drop, arcKF(rand(-W * 0.42, W * 0.42) - 40, rand(size * 0.05, size * 0.7), rand(40, 130), 0, 10), { duration: rand(550, 900), easing: 'ease-out' });
      }
      const puddle = c.el(null, {
        left: cx + 'px', top: ty + 6 + 'px', width: tw + 60 + 'px', height: size * 1.05 + 'px', zIndex: 1,
        background: 'radial-gradient(ellipse at 45% 40%,#ef4444,#b91c1c 55%,#7f1d1d)', borderRadius: '55% 45% 60% 40% / 45% 55% 45% 55%',
      });
      c.go(puddle, [{ transform: 'scale(0)' }, { transform: 'scale(1.08)', offset: 0.7 }, { transform: 'scale(1)' }], { duration: 500, delay: 250, easing: 'ease-out', fill: 'both' });
      c.sfx.splat(0.3);
      c.go(B, [{ transform: 'translate(0,0) rotate(0)' }, { transform: `translate(${W + innerWidth}px,${-H * 2.2}px) rotate(1080deg)` }], { duration: 1100, delay: 80, easing: 'cubic-bezier(.3,.6,.6,1)' });
      c.go(A, [{ transform: 'translate(62px,-12px) rotate(-25deg)' }, { transform: `translate(${-innerWidth}px,${-H * 2.2}px) rotate(-720deg)` }], { duration: 1200, delay: 400, easing: 'cubic-bezier(.4,0,.7,1)' });
      c.sfx.whoosh(0.1, 0.6); c.sfx.whoosh(0.45, 0.6);
      await c.w(1300);
      c.go(puddle, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.92)', opacity: 0.3 }], { duration: 900 });
      const t = c.T({ color: '#ef4444', textShadow: '0 0 2px #450a0a, 0 4px 0 #7f1d1d, 0 0 16px rgba(239,68,68,.6)', transformOrigin: 'top center', zIndex: 3 });
      c.go(t, [{ transform: 'scaleY(.15)', opacity: 0 }, { transform: 'scaleY(1.1)', opacity: 1, offset: 0.6 }, { transform: 'scaleY(1)', opacity: 1 }], { duration: 600, easing: 'ease-out' });
      c.sfx.splat(); c.sfx.pop(0.3);
      await c.w(350);
      c.drips('#b91c1c', 8);
      c.sub('#fca5a5');
    },
  };

  async function genericScene(c) {
    const t = c.T({ color: '#6ee7b7', textShadow: '0 0 18px rgba(16,185,129,.6)' });
    c.sfx.pop();
    await c.A(t, [{ transform: 'scale(0) rotate(-10deg)' }, { transform: 'scale(1.15) rotate(3deg)', offset: 0.7 }, { transform: 'scale(1) rotate(0)' }], { duration: 600 });
    c.sub('#a7f3d0');
  }

  /* -------------------------------------------------------------- PLAYER */
  let runId = 0;
  let activeRoot = null;
  let keyHandler = null;

  function stop() {
    runId++;
    if (keyHandler) { document.removeEventListener('keydown', keyHandler); keyHandler = null; }
    if (activeRoot) {
      const r = activeRoot; activeRoot = null;
      r.style.pointerEvents = 'none';
      r.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300 }).finished.then(() => r.remove(), () => r.remove());
    }
    if (master) {
      try { master.gain.setTargetAtTime(0, master.context.currentTime, 0.05); } catch { /* ignore */ }
      master = null;
    }
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  }

  async function play(name, brk, rowEl) {
    if (!Element.prototype.animate) return;
    stop();
    const id = runId;
    const alive = () => id === runId;
    const guard = (v) => { if (!alive()) throw CANCEL; return v; };

    const root = document.createElement('div');
    root.className = 'fx-root';
    root.title = 'Нажмите, чтобы пропустить';
    const box = document.getElementById('table-box');
    const r = box ? box.getBoundingClientRect() : { left: 0, width: innerWidth };
    const W = Math.round(Math.min(Math.max(r.width, 300), 680, innerWidth - 16));
    const H = Math.round(Math.min(300, innerHeight - 40));
    const cxv = clamp(r.width ? r.left + r.width / 2 : innerWidth / 2, W / 2 + 8, innerWidth - W / 2 - 8);
    let cyv = innerHeight / 2;
    if (rowEl) { const rb = rowEl.getBoundingClientRect(); cyv = rb.top + rb.height / 2; }
    cyv = clamp(cyv, H / 2 + 8, innerHeight - H / 2 - 8);
    const stage = document.createElement('div');
    stage.className = 'fx-stage';
    Object.assign(stage.style, { left: cxv - W / 2 + 'px', top: cyv - H / 2 + 'px', width: W + 'px', height: H + 'px' });
    const hint = document.createElement('div');
    hint.className = 'fx-hint';
    hint.textContent = 'клик — пропустить';
    stage.appendChild(hint);
    root.appendChild(stage);
    document.body.appendChild(root);
    activeRoot = root;
    root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
    root.addEventListener('click', () => { if (alive()) stop(); });
    keyHandler = (e) => { if (e.key === 'Escape' && alive()) stop(); };
    document.addEventListener('keydown', keyHandler);

    const text = brk ? fmt(brk.start) : '--:--';
    const size = Math.round(clamp(W / 4.2, 48, 104));
    const c = {
      stage, W, H, name, text, size,
      cx: W / 2, ty: H * 0.44, tw: textWidth(text, size),
      subText: brk ? `${name} · ${fmt(brk.start)} – ${fmt(brk.end)} · ${brk.end - brk.start} мин` : `${name} · перерыв ещё не взят`,
      sfx: new Proxy(sfx, { get: (t, k) => (...a) => { if (alive()) t[k](...a); } }),
      w: (ms) => sleep(ms).then(guard),
      go: (el, kf, o) => el.animate(kf, { fill: 'forwards', ...o }),
      A: (el, kf, o) => el.animate(kf, { fill: 'forwards', ...o }).finished.then(guard, guard),
      el(html, style = {}) {
        const d = document.createElement('div');
        d.className = 'fx-abs';
        if (html != null) d.innerHTML = html;
        Object.assign(d.style, style);
        stage.appendChild(d);
        return d;
      },
      T(style = {}) {
        const d = c.el(null, { left: c.cx + 'px', top: c.ty + 'px', font: `900 ${size}px ${FONT}`, ...style });
        d.textContent = text;
        return d;
      },
      sub(color) {
        const d = c.el(null, { left: c.cx + 'px', top: c.ty + size * 0.62 + 18 + 'px', font: `700 15px ${FONT}`, color, zIndex: 6, textShadow: '0 1px 3px rgba(0,0,0,.8)' });
        d.textContent = c.subText;
        c.go(d, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 350 });
      },
      shake(dur = 400, amp = 8) {
        const kf = [];
        for (let i = 0; i < 10; i++) kf.push({ transform: `translate(${rand(-amp, amp)}px,${rand(-amp, amp)}px)` });
        kf.push({ transform: 'translate(0,0)' });
        stage.animate(kf, { duration: dur });
      },
      flash(x, y, color) {
        const f = c.el(null, { left: x + 'px', top: y + 'px', width: '60px', height: '60px', borderRadius: '50%', background: `radial-gradient(circle, ${color}, transparent 70%)`, zIndex: 6 });
        c.go(f, [{ transform: 'scale(.2)', opacity: 1 }, { transform: 'scale(6)', opacity: 0 }], { duration: 450, easing: 'ease-out' });
      },
      // Сосульки / капли под цифрами.
      drips(color, n) {
        for (let i = 0; i < n; i++) {
          const h = rand(10, 24);
          const d = c.el(null, {
            left: c.cx + rand(-c.tw * 0.45, c.tw * 0.45) + 'px', top: c.ty + size * 0.36 + h / 2 + 'px', width: '0', height: '0',
            borderLeft: '4px solid transparent', borderRight: '4px solid transparent', borderTop: `${h}px solid ${color}`, transformOrigin: 'top center', zIndex: 3,
          });
          c.go(d, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: rand(400, 900), delay: rand(0, 400), fill: 'both', easing: 'ease-out' });
        }
      },
    };

    try {
      await (scenes[name] || genericScene)(c);
      await c.w(2000);
    } catch (e) {
      if (e !== CANCEL) console.error(e);
    } finally {
      if (alive()) stop();
    }
  }

  /* --------------------------------------------------------------- ICONS */
  const ICONS = {
    'Дмитрий': ['🎮', 'fx-wiggle 2.8s ease-in-out infinite'],
    'Баграт': ['🍌', 'fx-banana 1.6s ease-in-out infinite'],
    'Алексей': ['💨', 'fx-puff 2.2s ease-in-out infinite'],
    'Виктория': ['🧋', 'fx-bob 2s ease-in-out infinite'],
    'Максим': ['🐎', 'fx-gallop .9s ease-in-out infinite'],
    'Максим03': ['❄️', 'fx-spin 6s linear infinite'],
    'Павел': ['🐿️', 'fx-hop 2.4s ease-in-out infinite'],
    'Медет': ['🥋', 'fx-kick 2.6s ease-in-out infinite'],
  };

  function icon(name, onClick) {
    const [emoji, anim] = ICONS[name] || ['✨', 'fx-bob 2s ease-in-out infinite'];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fx-idle';
    btn.title = 'Показать анимацию';
    btn.setAttribute('aria-label', `Показать анимацию: ${name}`);
    const span = document.createElement('span');
    span.textContent = emoji;
    span.style.animation = anim;
    // Чтобы иконки не дёргались синхронно.
    span.style.animationDelay = `${-((name.length * 397) % 1000) / 1000 * 2}s`;
    btn.appendChild(span);
    btn.onclick = onClick;
    return btn;
  }

  window.FX = {
    play,
    icon,
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      localStorage.setItem('fx-muted', muted ? '1' : '0');
      if (muted) stop();
      return muted;
    },
  };
})();
