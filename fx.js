(function () {
    const style = document.createElement('style');
    style.textContent = `
        .fx-lane {
            position: relative;
            overflow: hidden;
            min-height: 38px;
            border-radius: 10px;
            padding: 2px 0;
        }
        .fx-runner {
            position: absolute;
            top: 50%;
            left: -70px;
            transform: translateY(-50%);
            font-size: 24px;
            line-height: 1;
            z-index: 15;
            pointer-events: none;
            display: flex;
            align-items: center;
            gap: 4px;
            filter: drop-shadow(0 2px 6px rgba(0,0,0,0.65));
            animation: fxRunAcross 1.4s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .fx-trail {
            position: absolute;
            top: 50%;
            left: 0;
            height: 30px;
            transform: translateY(-50%);
            border-radius: 8px;
            z-index: 10;
            pointer-events: none;
            animation: fxTrailWipe 1.4s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        @keyframes fxRunAcross {
            0%   { left: -60px; transform: translateY(-50%) scale(0.8); }
            15%  { transform: translateY(-64%) scale(1.12); }
            30%  { transform: translateY(-40%) scale(1.0); }
            45%  { transform: translateY(-62%) scale(1.1); }
            60%  { transform: translateY(-44%) scale(1.0); }
            75%  { transform: translateY(-58%) scale(1.06); }
            90%  { opacity: 1; }
            100% { left: 103%; transform: translateY(-50%) scale(0.9); opacity: 0; }
        }
        @keyframes fxTrailWipe {
            0%   { width: 0%; opacity: 0.9; }
            75%  { width: 100%; opacity: 0.75; }
            100% { width: 100%; opacity: 0; }
        }
        .fx-fight-arena {
            position: absolute;
            top: 50%;
            left: 0%;
            transform: translateY(-50%);
            display: flex;
            align-items: center;
            gap: 6px;
            font-size: 24px;
            z-index: 15;
            pointer-events: none;
            animation: fxKarateMove 1.5s ease-in-out forwards;
        }
        @keyframes fxKarateMove {
            0%   { left: -20px; opacity: 0; transform: translateY(-50%) scale(0.75); }
            15%  { opacity: 1; transform: translateY(-50%) scale(1.15); }
            30%  { left: 24%; transform: translateY(-68%) rotate(-14deg); }
            50%  { left: 46%; transform: translateY(-32%) rotate(16deg) scale(1.28); }
            70%  { left: 68%; transform: translateY(-62%) rotate(-12deg); }
            90%  { left: 88%; opacity: 1; }
            100% { left: 102%; opacity: 0; transform: translateY(-50%) scale(0.85); }
        }
        .fx-badge-pop {
            animation: fxBadgeAppear 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) both;
        }
        @keyframes fxBadgeAppear {
            0%   { opacity: 0; transform: scale(0.25) translateX(-28px); filter: brightness(2); }
            70%  { opacity: 1; transform: scale(1.08) translateX(2px); }
            100% { opacity: 1; transform: scale(1) translateX(0); filter: brightness(1); }
        }
        .fx-icon-btn {
            background: rgba(255,255,255,0.06);
            border: 1px solid rgba(255,255,255,0.14);
            border-radius: 6px;
            padding: 1px 5px;
            font-size: 13px;
            cursor: pointer;
            transition: transform 0.15s, background 0.15s;
        }
        .fx-icon-btn:hover { transform: scale(1.22); background: rgba(250,204,21,0.2); }
    `;
    document.head.appendChild(style);

    const SCENES = {
        'Дмитрий':  { icon: '🎮', runner: '👾🎮⚡⭐', trail: 'linear-gradient(90deg, transparent, rgba(139,92,246,0.5), rgba(56,189,248,0.35))', sound: 'game' },
        'Баграт':   { icon: '🍌', runner: '💨🍌🍌', trail: 'linear-gradient(90deg, transparent, rgba(250,204,21,0.5), rgba(234,179,8,0.25))', sound: 'banana' },
        'Алексей':  { icon: '💨', runner: '🌪️💨💨⚡', trail: 'linear-gradient(90deg, transparent, rgba(148,163,184,0.5), rgba(56,189,248,0.3))', sound: 'wind' },
        'Виктория': { icon: '🐱', runner: '🐾🐱💖✨', trail: 'linear-gradient(90deg, transparent, rgba(244,114,182,0.45), rgba(251,113,133,0.3))', sound: 'cat' },
        'Максим':   { icon: '🐎', runner: '💨🐎🌾', trail: 'linear-gradient(90deg, transparent, rgba(217,119,6,0.5), rgba(251,191,36,0.25))', sound: 'horse' },
        'Максим03': { icon: '❄️', runner: '🧊❄️🌨️✨', trail: 'linear-gradient(90deg, transparent, rgba(56,189,248,0.55), rgba(186,230,253,0.35))', sound: 'ice' },
        'Павел':    { icon: '🐿️', runner: '🌰🐿️🥜💨', trail: 'linear-gradient(90deg, transparent, rgba(180,83,9,0.5), rgba(245,158,11,0.25))', sound: 'squirrel' },
        'Медет':    { icon: '🥋', runner: '🥋💥🥋', trail: 'linear-gradient(90deg, transparent, rgba(239,68,68,0.5), rgba(250,204,21,0.35))', sound: 'karate', karate: true }
    };
    const DEFAULT_SCENE = { icon: '🎄', runner: '❄️🛷✨', trail: 'linear-gradient(90deg, transparent, rgba(52,211,153,0.4))', sound: 'ice' };
    let actx = null;
    function playSceneSound(type) {
        if (window.FX && window.FX.muted) return;
        try {
            actx = actx || new (window.AudioContext || window.webkitAudioContext)();
            if (actx.state === 'suspended') actx.resume();
            const ctx = actx, now = ctx.currentTime + 0.01;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);

            if (type === 'game') {
                osc.type = 'square';
                osc.frequency.setValueAtTime(523, now);
                osc.frequency.setValueAtTime(659, now + 0.08);
                osc.frequency.setValueAtTime(784, now + 0.16);
                osc.frequency.setValueAtTime(1046, now + 0.24);
                gain.gain.setValueAtTime(0.11, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
                osc.start(now); osc.stop(now + 0.47);
            } else if (type === 'banana') {
                osc.type = 'sine';
                osc.frequency.setValueAtTime(280, now);
                osc.frequency.exponentialRampToValueAtTime(920, now + 0.22);
                osc.frequency.exponentialRampToValueAtTime(190, now + 0.45);
                gain.gain.setValueAtTime(0.16, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
                osc.start(now); osc.stop(now + 0.5);
            } else if (type === 'cat') {
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(520, now);
                osc.frequency.exponentialRampToValueAtTime(860, now + 0.16);
                osc.frequency.exponentialRampToValueAtTime(480, now + 0.48);
                gain.gain.setValueAtTime(0.16, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
                osc.start(now); osc.stop(now + 0.54);
            } else if (type === 'horse') {
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(320, now);
                osc.frequency.exponentialRampToValueAtTime(680, now + 0.18);
                osc.frequency.exponentialRampToValueAtTime(240, now + 0.55);
                gain.gain.setValueAtTime(0.14, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
                osc.start(now); osc.stop(now + 0.62);
            } else if (type === 'karate') {
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(220, now);
                osc.frequency.exponentialRampToValueAtTime(580, now + 0.12);
                osc.frequency.setValueAtTime(540, now + 0.25);
                osc.frequency.exponentialRampToValueAtTime(180, now + 0.45);
                gain.gain.setValueAtTime(0.16, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
                osc.start(now); osc.stop(now + 0.5);
            } else if (type === 'squirrel') {
                osc.type = 'sine';
                osc.frequency.setValueAtTime(980, now);
                osc.frequency.setValueAtTime(1320, now + 0.09);
                osc.frequency.setValueAtTime(1150, now + 0.18);
                osc.frequency.setValueAtTime(1480, now + 0.27);
                gain.gain.setValueAtTime(0.12, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
                osc.start(now); osc.stop(now + 0.42);
            } else {
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(660, now);
                osc.frequency.exponentialRampToValueAtTime(1180, now + 0.35);
                gain.gain.setValueAtTime(0.14, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
                osc.start(now); osc.stop(now + 0.58);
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
            btn.title = 'Запустить анимацию на дорожке';
            btn.onclick = (e) => { e.stopPropagation(); if (onClick) onClick(); };
            return btn;
        },
        play(name, brk, rowEl) {
            const sc = SCENES[name] || DEFAULT_SCENE;
            playSceneSound(sc.sound);

            const row = rowEl || document.querySelector(`tr[data-employee="${name}"]`);
            if (!row) return;
            const lane = row.querySelector('.wrap');
            if (!lane) return;

            lane.classList.add('fx-lane');
            lane.querySelectorAll('.fx-runner, .fx-fight-arena, .fx-trail').forEach(el => el.remove());

            const trail = document.createElement('div');
            trail.className = 'fx-trail';
            trail.style.background = sc.trail;
            lane.appendChild(trail);

            const actor = document.createElement('div');
            actor.className = sc.karate ? 'fx-fight-arena' : 'fx-runner';
            actor.textContent = sc.runner;
            lane.appendChild(actor);

            const badges = lane.querySelectorAll('.badge');
            const lastBadge = badges[badges.length - 1];
            if (lastBadge) {
                lastBadge.classList.remove('fx-badge-pop');
                void lastBadge.offsetWidth;
                lastBadge.classList.add('fx-badge-pop');
            }

            setTimeout(() => {
                trail.remove();
                actor.remove();
            }, 1550);
        }
    };
})();
