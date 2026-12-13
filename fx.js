(function () {
    const style = document.createElement('style');
    style.textContent = `
        .fx-lane {
            position: relative;
            overflow: hidden;
            min-height: 44px;
            border-radius: 12px;
            padding: 4px 0;
        }
        .fx-cine-trail {
            position: absolute;
            top: 50%;
            left: 0;
            height: 34px;
            transform: translateY(-50%);
            border-radius: 10px;
            z-index: 10;
            pointer-events: none;
            animation: fxCineTrail 3.2s cubic-bezier(0.25, 0.1, 0.25, 1) forwards;
        }
        @keyframes fxCineTrail {
            0%   { width: 0%; opacity: 0; }
            15%  { opacity: 0.85; }
            75%  { width: 100%; opacity: 0.65; }
            100% { width: 100%; opacity: 0; }
        }
        .fx-cine-actor {
            position: absolute;
            top: 50%;
            left: -90px;
            transform: translateY(-50%);
            z-index: 15;
            pointer-events: none;
            display: flex;
            align-items: center;
            filter: drop-shadow(0 4px 10px rgba(0,0,0,0.75));
            animation: fxCineGlide 3.2s cubic-bezier(0.22, 0.61, 0.36, 1) forwards;
        }
        @keyframes fxCineGlide {
            0%   { left: -80px; opacity: 0; transform: translateY(-50%) scale(0.85); }
            12%  { opacity: 1; transform: translateY(-55%) scale(1.05); }
            30%  { transform: translateY(-44%) scale(1.0); }
            50%  { transform: translateY(-56%) scale(1.06); }
            70%  { transform: translateY(-46%) scale(1.0); }
            88%  { opacity: 1; transform: translateY(-50%) scale(1.02); }
            100% { left: 102%; opacity: 0; transform: translateY(-50%) scale(0.9); }
        }
        .fx-cine-karate {
            position: absolute;
            top: 50%;
            left: 0;
            transform: translateY(-50%);
            z-index: 15;
            pointer-events: none;
            display: flex;
            align-items: center;
            gap: 8px;
            filter: drop-shadow(0 4px 12px rgba(239,68,68,0.6));
            animation: fxCineDuel 3.3s ease-in-out forwards;
        }
        @keyframes fxCineDuel {
            0%   { left: -60px; opacity: 0; transform: translateY(-50%) scale(0.8); }
            18%  { left: 22%; opacity: 1; transform: translateY(-50%) scale(1.1); }
            35%  { left: 38%; transform: translateY(-64%) rotate(-8deg) scale(1.18); }
            52%  { left: 48%; transform: translateY(-36%) rotate(10deg) scale(1.25); }
            68%  { left: 62%; transform: translateY(-58%) rotate(-6deg) scale(1.15); }
            86%  { left: 84%; opacity: 1; transform: translateY(-50%) scale(1.0); }
            100% { left: 104%; opacity: 0; transform: translateY(-50%) scale(0.85); }
        }
        .fx-spin-slow { animation: fxSpinSlow 3.2s linear infinite; }
        @keyframes fxSpinSlow { to { transform: rotate(360deg); } }
        .fx-badge-cine {
            animation: fxBadgeReveal 0.85s cubic-bezier(0.16, 1, 0.3, 1) 1.4s both;
        }
        @keyframes fxBadgeReveal {
            0%   { opacity: 0; transform: scale(0.4) translateX(-30px); filter: brightness(2.2) blur(2px); }
            65%  { opacity: 1; transform: scale(1.06) translateX(2px); filter: brightness(1.2) blur(0); }
            100% { opacity: 1; transform: scale(1) translateX(0); filter: brightness(1); }
        }
        .fx-icon-btn {
            background: rgba(255,255,255,0.06);
            border: 1px solid rgba(255,255,255,0.14);
            border-radius: 6px;
            padding: 1px 5px;
            font-size: 13px;
            cursor: pointer;
            transition: transform 0.2s, background 0.2s;
        }
        .fx-icon-btn:hover { transform: scale(1.22); background: rgba(250,204,21,0.22); }
    `;
    document.head.appendChild(style);

    const SVGS = {
        gamepad: `<svg width="46" height="32" viewBox="0 0 64 44"><rect x="6" y="10" width="52" height="24" rx="12" fill="#6366f1" stroke="#a5b4fc" stroke-width="2"/><path d="M18 18v8M14 22h8" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/><circle cx="44" cy="19" r="2.5" fill="#f43f5e"/><circle cx="50" cy="23" r="2.5" fill="#facc15"/><circle cx="44" cy="27" r="2.5" fill="#34d399"/><path d="M58 22h14" stroke="#38bdf8" stroke-width="2.5" stroke-dasharray="4 3"/></svg>`,
        banana:  `<svg width="42" height="34" viewBox="0 0 64 52" class="fx-spin-slow"><path d="M14 38C24 44 46 38 52 14c-4 14-20 22-36 18-3-1-5 3-2 6z" fill="#facc15" stroke="#ca8a04" stroke-width="2"/><path d="M50 13l4-3" stroke="#713f12" stroke-width="3" stroke-linecap="round"/></svg>`,
        wind:    `<svg width="52" height="32" viewBox="0 0 72 44"><path d="M6 14h42c5 0 8-3 8-6s-3-5-6-5" fill="none" stroke="#7dd3fc" stroke-width="3" stroke-linecap="round"/><path d="M12 24h48c5 0 8 3 8 6s-3 5-6 5" fill="none" stroke="#bae6fd" stroke-width="2.5" stroke-linecap="round"/><path d="M4 34h32" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/></svg>`,
        cat:     `<svg width="46" height="34" viewBox="0 0 64 48"><path d="M16 18l-3-10 10 6h14l10-6-3 10c4 4 5 12 1 18-5 6-23 6-28 0-4-6-3-14 1-18z" fill="#f472b6"/><circle cx="25" cy="24" r="2.5" fill="#1e293b"/><circle cx="37" cy="24" r="2.5" fill="#1e293b"/><path d="M29 28l2 2 2-2" stroke="#1e293b" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M8 32c-4-4-2-10 3-8" stroke="#f472b6" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`,
        horse:   `<svg width="52" height="36" viewBox="0 0 72 48"><path d="M14 28c6-8 18-10 28-6l10-12 6 4-4 12c4 4 4 10 0 14H16c-4-4-4-8-2-12z" fill="#d97706" stroke="#fbbf24" stroke-width="1.5"/><path d="M18 38l-4 8M28 38l2 8M44 38l-2 8M52 38l4 8" stroke="#b45309" stroke-width="3" stroke-linecap="round"/><circle cx="53" cy="16" r="1.8" fill="#fff"/></svg>`,
        ice:     `<svg width="42" height="34" viewBox="0 0 64 52" class="fx-spin-slow"><path d="M32 4v44M10 26h44M16 10l32 32M48 10L16 42" stroke="#7dd3fc" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="26" r="6" fill="#e0f2fe"/></svg>`,
        squirrel:`<svg width="48" height="34" viewBox="0 0 68 48"><path d="M18 36C6 34 4 14 18 10c8-2 12 6 8 14 6-4 14-2 18 4l6-4 4 6-6 6H18z" fill="#ea580c" stroke="#fdba74" stroke-width="1.5"/><circle cx="48" cy="24" r="1.8" fill="#fff"/><circle cx="58" cy="32" r="4" fill="#a16207"/></svg>`,
        karate:  `<svg width="74" height="36" viewBox="0 0 96 48"><g transform="translate(8,6)"><circle cx="14" cy="8" r="6" fill="#f8fafc"/><path d="M6 16h16l4 14H4z" fill="#f8fafc"/><path d="M6 22h16" stroke="#0f172a" stroke-width="3"/><path d="M22 18l12-4" stroke="#f8fafc" stroke-width="3.5" stroke-linecap="round"/></g><path d="M46 14l4 8 8 2-6 5 2 8-8-4-8 4 2-8-6-5 8-2z" fill="#facc15"/><g transform="translate(56,6)"><circle cx="14" cy="8" r="6" fill="#ef4444"/><path d="M6 16h16l4 14H4z" fill="#ef4444"/><path d="M6 22h16" stroke="#0f172a" stroke-width="3"/><path d="M6 18L-6 14" stroke="#ef4444" stroke-width="3.5" stroke-linecap="round"/></g></svg>`
    };

    const SCENES = {
        'Дмитрий':  { icon: '🎮', svg: SVGS.gamepad,  trail: 'linear-gradient(90deg, transparent, rgba(99,102,241,0.45), rgba(56,189,248,0.35))', sound: 'game' },
        'Баграт':   { icon: '🍌', svg: SVGS.banana,   trail: 'linear-gradient(90deg, transparent, rgba(250,204,21,0.45), rgba(234,179,8,0.25))', sound: 'banana' },
        'Алексей':  { icon: '💨', svg: SVGS.wind,     trail: 'linear-gradient(90deg, transparent, rgba(125,211,252,0.45), rgba(56,189,248,0.25))', sound: 'wind' },
        'Виктория': { icon: '🐱', svg: SVGS.cat,      trail: 'linear-gradient(90deg, transparent, rgba(244,114,182,0.45), rgba(251,113,133,0.3))', sound: 'cat' },
        'Максим':   { icon: '🐎', svg: SVGS.horse,    trail: 'linear-gradient(90deg, transparent, rgba(217,119,6,0.45), rgba(251,191,36,0.25))', sound: 'horse' },
        'Максим03': { icon: '❄️', svg: SVGS.ice,      trail: 'linear-gradient(90deg, transparent, rgba(56,189,248,0.5), rgba(186,230,253,0.35))', sound: 'ice' },
        'Павел':    { icon: '🐿️', svg: SVGS.squirrel, trail: 'linear-gradient(90deg, transparent, rgba(234,88,12,0.45), rgba(245,158,11,0.25))', sound: 'squirrel' },
        'Медет':    { icon: '🥋', svg: SVGS.karate,   trail: 'linear-gradient(90deg, transparent, rgba(239,68,68,0.45), rgba(250,204,21,0.35))', sound: 'karate', karate: true }
    };
    const DEFAULT_SCENE = { icon: '🎄', svg: SVGS.ice, trail: 'linear-gradient(90deg, transparent, rgba(52,211,153,0.4))', sound: 'ice' };
    let actx = null;
    function playCineSound(type) {
        if (window.FX && window.FX.muted) return;
        try {
            actx = actx || new (window.AudioContext || window.webkitAudioContext)();
            if (actx.state === 'suspended') actx.resume();
            const ctx = actx, now = ctx.currentTime + 0.02;

            const playTone = (freq1, freq2, tStart, dur, wave = 'triangle', vol = 0.14) => {
                const o = ctx.createOscillator(), g = ctx.createGain();
                o.type = wave;
                o.frequency.setValueAtTime(freq1, now + tStart);
                if (freq2) o.frequency.exponentialRampToValueAtTime(freq2, now + tStart + dur);
                g.gain.setValueAtTime(0.001, now + tStart);
                g.gain.linearRampToValueAtTime(vol, now + tStart + 0.04);
                g.gain.exponentialRampToValueAtTime(0.001, now + tStart + dur);
                o.connect(g).connect(ctx.destination);
                o.start(now + tStart); o.stop(now + tStart + dur + 0.02);
            };

            if (type === 'game') {
                playTone(440, 440, 0.0, 0.14, 'square', 0.09);
                playTone(554, 554, 0.15, 0.14, 'square', 0.09);
                playTone(659, 659, 0.30, 0.14, 'square', 0.09);
                playTone(880, 1174, 0.45, 0.45, 'triangle', 0.13);
            } else if (type === 'banana') {
                playTone(260, 880, 0.1, 0.45, 'sine', 0.15);
                playTone(880, 190, 0.55, 0.55, 'sine', 0.15);
            } else if (type === 'cat') {
                playTone(460, 840, 0.15, 0.35, 'triangle', 0.16);
                playTone(840, 420, 0.50, 0.55, 'triangle', 0.15);
            } else if (type === 'horse') {
                playTone(140, 90, 0.1, 0.12, 'triangle', 0.18);
                playTone(160, 95, 0.28, 0.12, 'triangle', 0.18);
                playTone(145, 90, 0.46, 0.12, 'triangle', 0.18);
                playTone(340, 720, 0.65, 0.35, 'sawtooth', 0.12);
                playTone(720, 260, 1.0, 0.55, 'sawtooth', 0.12);
            } else if (type === 'karate') {
                playTone(180, 90, 0.3, 0.18, 'sawtooth', 0.16);
                playTone(210, 580, 0.75, 0.25, 'sawtooth', 0.16);
                playTone(580, 160, 1.0, 0.55, 'sawtooth', 0.15);
            } else if (type === 'squirrel') {
                playTone(950, 1350, 0.1, 0.16, 'sine', 0.12);
                playTone(1100, 1550, 0.32, 0.18, 'sine', 0.12);
                playTone(1250, 1750, 0.55, 0.25, 'sine', 0.12);
            } else {
                playTone(587, 880, 0.1, 0.5, 'sine', 0.13);
                playTone(880, 1318, 0.5, 0.7, 'triangle', 0.12);
            }
        } catch (e) {}
    }

    window.FX = {
        muted: false,
        toggleMute() { this.muted = !this.muted; },
        icon(name, onClick) {
            const sc = SCENES[name] || DEFAULT_SCENE;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'fx-icon-btn';
            btn.textContent = sc.icon;
            btn.title = 'Запустить кинематографическую сцену';
            btn.onclick = (e) => { e.stopPropagation(); if (onClick) onClick(); };
            return btn;
        },
        play(name, brk, rowEl) {
            const sc = SCENES[name] || DEFAULT_SCENE;
            playCineSound(sc.sound);

            const row = rowEl || document.querySelector(`tr[data-employee="${name}"]`);
            if (!row) return;
            const lane = row.querySelector('.wrap');
            if (!lane) return;

            lane.classList.add('fx-lane');
            lane.querySelectorAll('.fx-cine-actor, .fx-cine-karate, .fx-cine-trail').forEach(el => el.remove());

            const trail = document.createElement('div');
            trail.className = 'fx-cine-trail';
            trail.style.background = sc.trail;
            lane.appendChild(trail);

            const actor = document.createElement('div');
            actor.className = sc.karate ? 'fx-cine-karate' : 'fx-cine-actor';
            actor.innerHTML = sc.svg;
            lane.appendChild(actor);

            const badges = lane.querySelectorAll('.badge');
            const lastBadge = badges[badges.length - 1];
            if (lastBadge) {
                lastBadge.classList.remove('fx-badge-cine');
                void lastBadge.offsetWidth;
                lastBadge.classList.add('fx-badge-cine');
            }

            setTimeout(() => {
                trail.remove();
                actor.remove();
            }, 3350);
        }
    };
})();
