/* Chrysanthemums home page: interactive parts.
   Load AFTER carousel.js. Needs no libraries. */
(() => {
    'use strict';

    const $  = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
    const root = document.documentElement;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior = reduce ? 'auto' : 'smooth';

    const store = {
        get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
        set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage blocked: ignore */ } },
        del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
    };

    /* ---------- colour helpers ---------- */
    const hexToRgb = hex => {
        const h = hex.replace('#', '');
        const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    };
    const luminance = hex => {
        const [r, g, b] = hexToRgb(hex).map(v => {
            v /= 255;
            return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a, b) => {
        const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
        return (hi + 0.05) / (lo + 0.05);
    };
    const INK = '#0e1438';
    const readable = bg => (contrast(bg, INK) >= contrast(bg, '#ffffff') ? INK : '#ffffff');

    const hexToHsl = hex => {
        let [r, g, b] = hexToRgb(hex).map(v => v / 255);
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        let h = 0, s = 0;
        const l = (max + min) / 2;
        if (max !== min) {
            const d = max - min;
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
            if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
            else if (max === g) h = (b - r) / d + 2;
            else h = (r - g) / d + 4;
            h *= 60;
        }
        return [h, s * 100, l * 100];
    };
    const hslToHex = (h, s, l) => {
        h = ((h % 360) + 360) % 360;
        s = Math.max(0, Math.min(100, s)) / 100;
        l = Math.max(0, Math.min(100, l)) / 100;
        const k = n => (n + h / 30) % 12;
        const a = s * Math.min(l, 1 - l);
        const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
        return '#' + [f(0), f(8), f(4)].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
    };

    /* ---------- toast + copy ---------- */
    const toast = document.createElement('div');
    toast.className = 'hp-toast';
    toast.setAttribute('role', 'status');
    document.body.appendChild(toast);
    let toastTimer;
    const say = msg => {
        toast.textContent = msg;
        toast.classList.add('is-on');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove('is-on'), 1800);
    };
    const copyHex = hex => {
        const done = () => say('Copied ' + hex.toUpperCase());
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(hex.toUpperCase()).then(done, done);
        } else { done(); }
    };

    const chip = (name, hex, extra = '') =>
        `<button type="button" class="hp-chip" data-hex="${hex}" ${extra} style="--c:${hex}" title="Copy ${hex.toUpperCase()}">
            <span class="hp-chip-cloth"></span>
            <span class="hp-chip-name">${name}</span>
            <span class="hp-chip-hex">${hex.toUpperCase()}</span>
        </button>`;

    /* ---------- site accent (set by the colour lab) ---------- */
    const setAccent = hex => {
        root.style.setProperty('--hp-accent', hex);
        root.style.setProperty('--hp-on-accent', readable(hex));
    };
    const resetAccent = () => {
        root.style.removeProperty('--hp-accent');
        root.style.removeProperty('--hp-on-accent');
    };
    const savedAccent = store.get('hp-accent');
    if (savedAccent && /^#[0-9a-f]{6}$/i.test(savedAccent)) setAccent(savedAccent);

    /* ---------- scroll progress + back to top ---------- */
    const bar = $('.hp-progress span');
    const topBtn = $('.hp-top');
    let ticking = false;
    const onScroll = () => {
        const max = root.scrollHeight - window.innerHeight;
        const p = max > 0 ? window.scrollY / max : 0;
        if (bar) bar.style.setProperty('--p', p.toFixed(4));
        if (topBtn) topBtn.classList.toggle('is-on', window.scrollY > 700);
        ticking = false;
    };
    window.addEventListener('scroll', () => {
        if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
    }, { passive: true });
    onScroll();
    if (topBtn) topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior }));

    /* =====================================================================
       Moods
       ===================================================================== */
    const MOODS = {
        soft: {
            name: 'Soft tailoring',
            img: 'images/pexels-cottonbro-10617828.jpg',
            alt: 'Two women in pink and sage blazers against a plain gray wall',
            caption: 'Pink & sage',
            bg: '#f3b8c6',
            desc: 'Sharp shoulders, gentle colours. Soft tailoring keeps the structure of a power suit but swaps the severity for sugared pink and cool sage, so the outfit feels confident without shouting.',
            swatches: [['Blush', '#f3b8c6'], ['Sage', '#a9ba9d'], ['Stone', '#d9d4c7']],
            pieces: ['Relaxed blazer', 'Straight-leg trousers', 'Fine-knit shell', 'Gold or pearl studs'],
            tip: 'Keep both colours at a similar softness so neither one bosses the other, then let one metal, gold or silver, tie it together.'
        },
        citrus: {
            name: 'Citrus & stripes',
            img: 'images/pexels-cottonbro-10619460.jpg',
            alt: 'Two women in an orange suit and a striped top standing in a garden',
            caption: 'Citrus & stripes',
            bg: '#f28c28',
            desc: 'Orange is the bravest colour on the wheel. A matching suit turns it into a statement, and a striped top underneath adds rhythm, so the whole look feels playful instead of loud.',
            swatches: [['Tangerine', '#f28c28'], ['Cream', '#fff1dc'], ['Ink navy', '#1f2f4a']],
            pieces: ['Single-colour suit', 'Striped top', 'Tan loafers or white sneakers', 'Oversized sunglasses'],
            tip: 'When one strong colour covers the whole outfit, break it up with a pattern at the neckline and keep the shoes neutral.'
        },
        earth: {
            name: 'Earth tones',
            img: 'images/pexels-polina-kovaleva-5886031.jpg',
            alt: 'Two women leaning into each other against a caramel-tan backdrop',
            caption: 'Earth tones',
            bg: '#c9a27e',
            desc: 'Corduroy, linen and cotton in clay, rust, rose and cream. Earth tones flatter nearly every skin tone and mix with each other without effort.',
            swatches: [['Caramel', '#c9a27e'], ['Dusty rose', '#d4a29c'], ['Rust', '#b5603c'], ['Blue-grey', '#7f93a1']],
            pieces: ['Corduroy shirt-dress', 'Striped cotton shirt', 'High-waisted trousers', 'Hoop earrings'],
            tip: 'Layer tones that sit next to each other on the wheel, then add one cool note, like blue-grey, so the palette does not go flat.'
        },
        studio: {
            name: 'Studio contrast',
            img: 'images/pexels-leoacevedo-3261143.jpg',
            alt: 'A man and a woman posing back to back against a dark studio backdrop',
            caption: 'Back to back',
            bg: '#2c2c30',
            desc: 'Against a charcoal backdrop, texture does the talking: suede, checks, ripped denim, crisp cotton. Muted olive and cream stand out without any bright colour at all.',
            swatches: [['Olive grey', '#6e7260'], ['Cream', '#efe5cf'], ['Chestnut', '#7a5233'], ['Charcoal', '#2c2c30']],
            pieces: ['Button-up shirts', 'Checked high-waisted trousers', 'Suede boots', 'Wide belt'],
            tip: 'In a neutral palette, vary the texture. Matte cotton next to suede or corduroy gives the depth that colour normally would.'
        },
        heritage: {
            name: 'African glance',
            img: 'images/pexels-abubakar-mamman-2148132108-36707408.jpg',
            alt: 'Person wearing African attire',
            caption: 'African attire',
            bg: '#1f6b4d',
            desc: 'African attire carries identity, community and ceremony in every pattern. Today those prints and cuts blend with modern tailoring while keeping their traditional beauty.',
            swatches: [['Gold', '#d9a521'], ['Forest', '#1f6b4d'], ['Brick', '#8c2f28'], ['Indigo', '#1d2a6b']],
            pieces: ['Printed fabrics', 'Head wraps', 'Tailored kaftans', 'Beaded jewellery'],
            tip: 'Let the fabric be the star. Keep accessories simple, and repeat one colour from the print in your shoes or bag.'
        }
    };
    const ORDER = ['soft', 'citrus', 'earth', 'studio', 'heritage'];

    const moodSection = $('#moods');
    const namesBox = $('.hp-mood-names');
    const mImg = $('#mood-img'), mCap = $('#mood-caption'), mDesc = $('#mood-desc');
    const mSw = $('#mood-swatches'), mPieces = $('#mood-pieces'), mTip = $('#mood-tip');
    const mPanel = $('#mood-panel');
    let currentMood = 'soft';

    if (moodSection && namesBox) {
        namesBox.innerHTML = ORDER.map(k =>
            `<button type="button" role="tab" id="tab-${k}" data-mood="${k}" aria-selected="false" aria-controls="mood-panel" tabindex="-1">${MOODS[k].name}</button>`
        ).join('');

        const retrigger = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

        const selectMood = (key, { focus = false, animate = true } = {}) => {
            const m = MOODS[key];
            if (!m) return;
            currentMood = key;

            $$('button', namesBox).forEach(b => {
                const on = b.dataset.mood === key;
                b.setAttribute('aria-selected', on ? 'true' : 'false');
                b.tabIndex = on ? 0 : -1;
                if (on && focus) b.focus();
            });
            mPanel.setAttribute('aria-labelledby', 'tab-' + key);

            moodSection.style.setProperty('--m-bg', m.bg);
            moodSection.style.setProperty('--m-fg', readable(m.bg));

            mImg.src = m.img;
            mImg.alt = m.alt;
            mCap.textContent = m.caption;
            mDesc.textContent = m.desc;
            mSw.innerHTML = m.swatches.map(([n, h]) => chip(n, h)).join('');
            mPieces.innerHTML = m.pieces.map(p => `<li>${p}</li>`).join('');
            mTip.textContent = m.tip;

            if (animate && !reduce) {
                retrigger(mImg, 'is-swap');
                retrigger(mPanel, 'is-swap');
            }
        };

        namesBox.addEventListener('click', e => {
            const b = e.target.closest('button[data-mood]');
            if (b) selectMood(b.dataset.mood);
        });
        namesBox.addEventListener('keydown', e => {
            const i = ORDER.indexOf(currentMood);
            let n = null;
            if (e.key === 'ArrowDown' || e.key === 'ArrowRight') n = (i + 1) % ORDER.length;
            if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') n = (i - 1 + ORDER.length) % ORDER.length;
            if (e.key === 'Home') n = 0;
            if (e.key === 'End') n = ORDER.length - 1;
            if (n !== null) { e.preventDefault(); selectMood(ORDER[n], { focus: true }); }
        });

        mSw.addEventListener('click', e => {
            const c = e.target.closest('.hp-chip');
            if (c) copyHex(c.dataset.hex);
        });

        // photo tilts slightly toward the pointer
        const photo = $('.hp-mood-photo');
        if (photo && !reduce && window.matchMedia('(hover: hover)').matches) {
            photo.addEventListener('pointermove', e => {
                const r = photo.getBoundingClientRect();
                const x = (e.clientX - r.left) / r.width - 0.5;
                const y = (e.clientY - r.top) / r.height - 0.5;
                mImg.style.setProperty('--ry', (x * 7).toFixed(2) + 'deg');
                mImg.style.setProperty('--rx', (-y * 7).toFixed(2) + 'deg');
            });
            photo.addEventListener('pointerleave', () => {
                mImg.style.setProperty('--ry', '0deg');
                mImg.style.setProperty('--rx', '0deg');
            });
        }

        // gallery photos and quiz results jump to a mood
        const goMood = key => {
            selectMood(key);
            moodSection.scrollIntoView({ behavior, block: 'start' });
        };
        $$('[data-goto-mood]').forEach(a => a.addEventListener('click', e => {
            e.preventDefault();
            goMood(a.dataset.gotoMood);
        }));

        selectMood('soft', { animate: false });

        /* palette from the current mood -> colour lab */
        const toLab = $('#mood-to-lab');
        if (toLab) toLab.addEventListener('click', () => {
            const m = MOODS[currentMood];
            labState.hex = m.swatches[0][1];
            labInput.value = labState.hex;
            renderLab();
            $('#outfit-lab').scrollIntoView({ behavior, block: 'start' });
        });

        window.__hpGoMood = goMood;
    }

    /* =====================================================================
       Outfit lab
       ===================================================================== */
    const PRESETS = [
        ['Rose', '#e85d8a'], ['Tangerine', '#f28c28'], ['Sage', '#7a9e7e'],
        ['Cobalt', '#2f4bd0'], ['Plum', '#7b3f8c'], ['Caramel', '#c9a27e']
    ];
    const ROLES = ['Lead', 'Partner', 'Accent', 'Support', 'Neutral'];
    const TIPS = {
        complementary: 'Opposites on the colour wheel make the boldest pairing. Let one colour lead and use the other in small amounts, like a bag or shoes.',
        analogous: 'Neighbouring colours blend calmly. Good for a head-to-toe look that feels rich without being loud.',
        triadic: 'Three colours spaced evenly around the wheel. Keep one dominant and use the other two as accents.',
        mono: 'One colour in lighter and darker shades. Mix different fabrics so the outfit does not look flat.'
    };
    const OPTS = {
        top:    [['blazer', 'Blazer'], ['tee', 'Tee'], ['dress', 'Dress']],
        bottom: [['trousers', 'Trousers'], ['skirt', 'Skirt'], ['shorts', 'Shorts']],
        shoes:  [['sneakers', 'Sneakers'], ['boots', 'Boots'], ['heels', 'Heels']],
        bag:    [['tote', 'Tote'], ['clutch', 'Clutch'], ['none', 'No bag']],
        hat:    [['none', 'No hat'], ['beanie', 'Beanie'], ['wide', 'Wide brim']]
    };
    const GROUP_NAMES = { top: 'Top', bottom: 'Bottom', shoes: 'Shoes', bag: 'Bag', hat: 'Hat' };

    const labPresets = $('#lab-presets');
    const labInput = $('#lab-color');
    const labBuild = $('#lab-build');
    const labSvg = $('#lab-svg');
    const labState = { hex: '#e85d8a', mode: 'complementary', top: 'blazer', bottom: 'trousers', shoes: 'sneakers', bag: 'tote', hat: 'none' };

    const makePalette = (hex, mode) => {
        const [h, s, l] = hexToHsl(hex);
        const neutral = hslToHex(h, Math.min(s, 14), 92);
        switch (mode) {
            case 'analogous':
                return [hex, hslToHex(h + 30, s, l), hslToHex(h - 30, s, l), hslToHex(h + 15, s, Math.min(l + 22, 88)), neutral];
            case 'triadic':
                return [hex, hslToHex(h + 120, s, l), hslToHex(h + 240, s, l), hslToHex(h, s, Math.min(l + 24, 90)), neutral];
            case 'mono':
                return [hex, hslToHex(h, s, Math.max(l - 26, 12)), hslToHex(h, s, Math.min(l + 26, 90)), hslToHex(h, Math.max(s - 25, 8), Math.min(l + 12, 85)), neutral];
            default:
                return [hex, hslToHex(h + 180, s, l), hslToHex(h, s, Math.min(l + 24, 90)), hslToHex(h + 180, s, Math.max(l - 18, 14)), neutral];
        }
    };

    /* the drawing: a plain mannequin dressed in the chosen pieces and colours */
    const MAN = '#c9ced6';
    const shoeSvg = (kind, cx, c) => {
        if (kind === 'boots') return `<path d="M${cx - 15} 262 H${cx + 15} V300 L${cx + 27} 306 V318 H${cx - 23} V300 L${cx - 15} 296 Z" fill="${c}"/>`;
        if (kind === 'heels') return `<path d="M${cx - 14} 302 H${cx + 14} Q${cx + 22} 302 ${cx + 22} 310 Q${cx + 22} 316 ${cx + 14} 316 H${cx - 14} Q${cx - 22} 316 ${cx - 22} 310 Q${cx - 22} 302 ${cx - 14} 302 Z" fill="${c}"/><rect x="${cx - 2}" y="316" width="4" height="9" fill="${c}"/>`;
        return `<rect x="${cx - 24}" y="302" width="50" height="15" rx="7" fill="${c}"/><rect x="${cx - 24}" y="313" width="50" height="5" rx="2.5" fill="#fff"/>`;
    };

    const outfitSvg = (p, s) => {
        const [c0, c1, c2, c3, c4] = p;
        let g = '';
        // mannequin body
        g += `<ellipse cx="100" cy="17" rx="14" ry="16" fill="${MAN}"/><rect x="94" y="28" width="12" height="14" fill="${MAN}"/>`;
        g += `<path d="M72 38 H128 L146 66 L142 200 H58 L54 66 Z" fill="${MAN}"/>`;
        g += `<rect x="66" y="198" width="22" height="108" fill="${MAN}"/><rect x="112" y="198" width="22" height="108" fill="${MAN}"/>`;
        g += `<path d="M52 66 L30 196 L48 200 L62 104 Z" fill="${MAN}"/><path d="M148 66 L170 196 L152 200 L138 104 Z" fill="${MAN}"/>`;

        // bottoms (hidden under a dress)
        if (s.top !== 'dress') {
            if (s.bottom === 'skirt')  g += `<path d="M54 198 L146 198 L172 270 L28 270 Z" fill="${c1}"/>`;
            else if (s.bottom === 'shorts') g += `<path d="M52 198 L148 198 L144 252 L106 252 L100 226 L94 252 L56 252 Z" fill="${c1}"/>`;
            else g += `<path d="M52 198 L148 198 L142 300 L108 300 L100 230 L92 300 L58 300 Z" fill="${c1}"/>`;
        }

        // tops
        if (s.top === 'tee') {
            g += `<path d="M70 38 Q100 58 130 38 L168 66 L152 98 L146 90 L148 200 L52 200 L54 90 L48 98 L32 66 Z" fill="${c0}"/><path d="M80 40 Q100 58 120 40" fill="none" stroke="${c3}" stroke-width="3"/>`;
        } else if (s.top === 'dress') {
            g += `<path d="M72 38 Q100 56 128 38 L146 64 L138 124 L172 262 L28 262 L62 124 L54 64 Z" fill="${c0}"/><rect x="60" y="120" width="80" height="6" fill="${c2}"/>`;
        } else {
            g += `<path d="M44 74 L28 204 L50 208 L60 112 Z" fill="${c0}"/><path d="M156 74 L172 204 L150 208 L140 112 Z" fill="${c0}"/>`;
            g += `<path d="M70 40 H130 L116 150 H84 Z" fill="${c4}"/>`;
            g += `<path d="M62 34 L88 40 L100 150 L100 202 L50 202 L42 72 Z" fill="${c0}"/><path d="M138 34 L112 40 L100 150 L100 202 L150 202 L158 72 Z" fill="${c0}"/>`;
            g += `<circle cx="95" cy="168" r="3" fill="${c3}"/><circle cx="105" cy="168" r="3" fill="${c3}"/>`;
        }

        // shoes
        g += shoeSvg(s.shoes, 77, c2) + shoeSvg(s.shoes, 123, c2);

        // bag
        if (s.bag === 'tote') g += `<path d="M163 150 C163 126 189 126 189 150" fill="none" stroke="${c2}" stroke-width="3"/><rect x="154" y="148" width="44" height="38" rx="4" fill="${c2}"/>`;
        if (s.bag === 'clutch') g += `<rect x="6" y="190" width="42" height="24" rx="4" fill="${c2}"/><circle cx="27" cy="202" r="3" fill="${c3}"/>`;

        // hat
        if (s.hat === 'beanie') g += `<path d="M85 14 Q84 -6 100 -6 Q116 -6 115 14 Z" fill="${c2}"/><rect x="84" y="9" width="32" height="6" fill="${c3}"/><circle cx="100" cy="-8" r="5" fill="${c3}"/>`;
        if (s.hat === 'wide') g += `<path d="M87 10 Q87 -8 100 -8 Q113 -8 113 10 Z" fill="${c2}"/><ellipse cx="100" cy="10" rx="40" ry="7" fill="${c2}"/><rect x="87" y="4" width="26" height="5" fill="${c3}"/>`;
        return g;
    };

    const outfitName = s => {
        const word = (grp, key) => OPTS[grp].find(o => o[0] === key)[1].toLowerCase();
        const parts = [word('top', s.top)];
        if (s.top !== 'dress') parts.push(word('bottom', s.bottom));
        parts.push(word('shoes', s.shoes));
        if (s.bag !== 'none') parts.push(word('bag', s.bag));
        if (s.hat !== 'none') parts.push(word('hat', s.hat));
        return parts.join(', ');
    };

    function buildOptions() {
        labBuild.innerHTML = Object.keys(OPTS).map(grp => `
            <fieldset class="hp-opt-group" data-grp="${grp}">
                <legend>${GROUP_NAMES[grp]}</legend>
                <div class="hp-opts">
                    ${OPTS[grp].map(([k, t]) => `<button type="button" data-grp="${grp}" data-k="${k}" aria-pressed="false">${t}</button>`).join('')}
                </div>
            </fieldset>`).join('');
    }

    function renderLab() {
        if (!labPresets) return;
        const pal = makePalette(labState.hex, labState.mode);

        $$('.hp-chip', labPresets).forEach(c =>
            c.setAttribute('aria-pressed', c.dataset.hex.toLowerCase() === labState.hex.toLowerCase() ? 'true' : 'false'));
        $$('#lab-modes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === labState.mode ? 'true' : 'false'));
        $$('button[data-grp]', labBuild).forEach(b => {
            b.setAttribute('aria-pressed', labState[b.dataset.grp] === b.dataset.k ? 'true' : 'false');
            b.disabled = b.dataset.grp === 'bottom' && labState.top === 'dress';
        });
        $('#lab-tip').textContent = TIPS[labState.mode];
        $('#lab-palette').innerHTML = pal.map((c, i) => `<li>${chip(ROLES[i], c)}</li>`).join('');

        labSvg.innerHTML = outfitSvg(pal, labState);
        labSvg.setAttribute('aria-label', 'Outfit drawing: ' + outfitName(labState));
    }

    if (labPresets) {
        labPresets.innerHTML = PRESETS.map(([n, h]) => chip(n, h, 'aria-pressed="false"')).join('');
        buildOptions();

        labPresets.addEventListener('click', e => {
            const c = e.target.closest('.hp-chip');
            if (!c) return;
            labState.hex = c.dataset.hex;
            labInput.value = labState.hex;
            renderLab();
        });
        labInput.addEventListener('input', () => { labState.hex = labInput.value; renderLab(); });
        $('#lab-modes').addEventListener('click', e => {
            const b = e.target.closest('button[data-mode]');
            if (b) { labState.mode = b.dataset.mode; renderLab(); }
        });
        labBuild.addEventListener('click', e => {
            const b = e.target.closest('button[data-grp]');
            if (b && !b.disabled) { labState[b.dataset.grp] = b.dataset.k; renderLab(); }
        });
        $('#lab-palette').addEventListener('click', e => {
            const c = e.target.closest('.hp-chip');
            if (c) copyHex(c.dataset.hex);
        });
        $('#lab-shuffle').addEventListener('click', () => {
            const pick = arr => arr[Math.floor(Math.random() * arr.length)];
            Object.keys(OPTS).forEach(g => { labState[g] = pick(OPTS[g])[0]; });
            labState.mode = pick(['complementary', 'analogous', 'triadic', 'mono']);
            labState.hex = hslToHex(Math.random() * 360, 55 + Math.random() * 25, 42 + Math.random() * 16);
            labInput.value = labState.hex;
            renderLab();
        });
        $('#lab-apply').addEventListener('click', () => {
            setAccent(labState.hex);
            store.set('hp-accent', labState.hex);
            say('Site colour changed to ' + labState.hex.toUpperCase());
        });
        $('#lab-reset').addEventListener('click', () => {
            resetAccent();
            store.del('hp-accent');
            say('Site colour reset');
        });
        renderLab();
    }

    /* =====================================================================
       Mood board: pin photos, drag them, shuffle
       ===================================================================== */
    const BOARD_PHOTOS = [
        ['pexels-giovanna-kamimura-399616174-33367716.jpg', 'Fashion editorial hero image'],
        ['pexels-cottonbro-10617828.jpg', 'Two women in pink and sage blazers against a plain gray wall'],
        ['pexels-cottonbro-10619460.jpg', 'Two women in an orange suit and a striped top standing in a garden'],
        ['pexels-cottonbro-7871183.jpg', 'Two women in an orange suit and a striped top standing in a garden'],
        ['pexels-lapushkina-11970052.jpg', 'Fashion editorial hero image'],
        ['pexels-gabby-k-7691041.jpg', 'Two women in pink and sage blazers'],
        ['pexels-rulomx-11588270.jpg', 'Two women in an orange suit and striped top'],
        ['pexels-leoacevedo-3261143.jpg', 'A man and a woman posing back to back against a dark studio backdrop'],
        ['pexels-polina-kovaleva-5886031.jpg', 'Two women leaning into each other against a caramel-tan backdrop'],
        ['pexels-abubakar-mamman-2148132108-36707408.jpg', 'Person wearing African attire']
    ];
    const MAX_PINS = 8;
    const board = $('#board');
    const tilesBox = $('#board-tiles');

    if (board && tilesBox) {
        let pins = [];            // [{i, l, t, r}]  l/t are percentages of the board
        let zTop = 10;
        let uploads = [];         // photos the visitor added (shared with the lookbook)

        // a pin key is 'b:<n>' for a site photo and 'u:<id>' for the visitor's own
        const info = key => {
            if (typeof key === 'string' && key.startsWith('u:')) {
                const u = uploads.find(x => 'u:' + x.id === key);
                return u ? [u.src, u.caption || u.name || 'Your photo'] : null;
            }
            const b = BOARD_PHOTOS[+String(key).slice(2)];
            return b ? ['images/' + b[0], b[1]] : null;
        };
        const drawTiles = () => {
            tilesBox.innerHTML = uploads.map(u =>
                `<button type="button" class="hp-tile hp-tile--own" data-i="u:${u.id}" aria-pressed="false" title="Pin or unpin your photo">
                    <img src="${u.src}" alt="${HP.esc(u.caption || u.name || 'Your photo')}">
                </button>`).join('') +
                BOARD_PHOTOS.map(([f, alt], i) =>
                `<button type="button" class="hp-tile" data-i="b:${i}" aria-pressed="false" title="Pin or unpin this photo">
                    <img src="images/${f}" alt="${alt}" loading="lazy">
                </button>`).join('');
        };
        drawTiles();

        const save = () => store.set('hp-board', JSON.stringify(pins));
        const rnd = (a, b) => a + Math.random() * (b - a);

        const limits = el => {
            const br = board.getBoundingClientRect();
            const pw = (parseFloat(getComputedStyle(board).getPropertyValue('--pw')) || 21) / 100;
            const w = el ? el.offsetWidth : br.width * pw;
            const h = el ? el.offsetHeight : br.width * pw * 1.33 + 28;
            return { maxL: Math.max(0, 100 - (w / br.width) * 100), maxT: Math.max(0, 100 - (h / br.height) * 100) };
        };

        const place = i => {
            const { maxL, maxT } = limits(null);
            return { i, l: rnd(0, maxL), t: rnd(0, maxT), r: rnd(-7, 7) };
        };

        const render = () => {
            board.innerHTML = '';
            pins.forEach(p => {
                const inf = info(p.i);
                if (!inf) return;   // own photo still loading
                const [src, alt] = inf;
                const el = document.createElement('figure');
                el.className = 'hp-pin';
                el.tabIndex = 0;
                el.dataset.i = p.i;
                el.setAttribute('aria-label', 'Pinned photo: ' + alt + '. Use arrow keys to move, Delete to remove.');
                el.style.left = p.l + '%';
                el.style.top = p.t + '%';
                el.style.setProperty('--rot', p.r + 'deg');
                el.style.zIndex = p.z || 1;
                el.innerHTML = `<img src="${src}" alt=""><button type="button" class="hp-pin-x" aria-label="Remove this photo">&times;</button>`;
                board.appendChild(el);
            });
            // keep every pin inside the board (the board changes size between screens)
            $$('.hp-pin', board).forEach(el => {
                const p = pins.find(q => q.i === el.dataset.i);
                if (!p) return;
                const { maxL, maxT } = limits(el);
                p.l = Math.min(p.l, maxL); p.t = Math.min(p.t, maxT);
                el.style.left = p.l + '%'; el.style.top = p.t + '%';
            });
            board.toggleAttribute('data-empty', pins.length === 0);
            $$('.hp-tile', tilesBox).forEach(t => t.setAttribute('aria-pressed', pins.some(p => p.i === t.dataset.i) ? 'true' : 'false'));
            $('#board-count').textContent = pins.length
                ? `${pins.filter(p => info(p.i)).length} of ${MAX_PINS} photos pinned.`
                : 'Nothing pinned yet.';
        };

        const toggle = i => {
            const at = pins.findIndex(p => p.i === i);
            if (at >= 0) pins.splice(at, 1);
            else if (pins.length >= MAX_PINS) { say('The board is full. Remove a photo first.'); return; }
            else pins.push({ ...place(i), z: ++zTop });
            save(); render();
        };

        tilesBox.addEventListener('click', e => {
            const t = e.target.closest('.hp-tile');
            if (t) toggle(t.dataset.i);
        });

        // drag
        let drag = null;
        board.addEventListener('pointerdown', e => {
            const x = e.target.closest('.hp-pin-x');
            const el = e.target.closest('.hp-pin');
            if (x && el) { toggle(el.dataset.i); return; }
            if (!el) return;
            const br = board.getBoundingClientRect();
            const er = el.getBoundingClientRect();
            drag = { el, dx: e.clientX - er.left, dy: e.clientY - er.top, br };
            el.setPointerCapture(e.pointerId);
            el.classList.add('is-drag');
            el.style.zIndex = ++zTop;
            const p = pins.find(q => q.i === el.dataset.i);
            if (p) p.z = zTop;
        });
        board.addEventListener('pointermove', e => {
            if (!drag) return;
            const { el, dx, dy, br } = drag;
            const { maxL, maxT } = limits(el);
            const l = Math.min(maxL, Math.max(0, ((e.clientX - dx - br.left) / br.width) * 100));
            const t = Math.min(maxT, Math.max(0, ((e.clientY - dy - br.top) / br.height) * 100));
            el.style.left = l + '%';
            el.style.top = t + '%';
            const p = pins.find(q => q.i === el.dataset.i);
            if (p) { p.l = l; p.t = t; }
        });
        const endDrag = () => { if (drag) { drag.el.classList.remove('is-drag'); drag = null; save(); } };
        board.addEventListener('pointerup', endDrag);
        board.addEventListener('pointercancel', endDrag);

        // keyboard: arrows move, Delete removes
        board.addEventListener('keydown', e => {
            const el = e.target.closest('.hp-pin');
            if (!el) return;
            const p = pins.find(q => q.i === el.dataset.i);
            if (!p) return;
            const { maxL, maxT } = limits(el);
            const step = e.shiftKey ? 6 : 2;
            let used = true;
            if (e.key === 'ArrowLeft') p.l = Math.max(0, p.l - step);
            else if (e.key === 'ArrowRight') p.l = Math.min(maxL, p.l + step);
            else if (e.key === 'ArrowUp') p.t = Math.max(0, p.t - step);
            else if (e.key === 'ArrowDown') p.t = Math.min(maxT, p.t + step);
            else if (e.key === 'Delete' || e.key === 'Backspace') { toggle(p.i); board.focus(); }
            else used = false;
            if (used) { e.preventDefault(); el.style.left = p.l + '%'; el.style.top = p.t + '%'; save(); }
        });

        $('#board-shuffle').addEventListener('click', () => {
            pins = pins.map(p => ({ ...place(p.i), z: p.z }));
            save(); render();
        });
        $('#board-clear').addEventListener('click', () => { pins = []; save(); render(); });

        // restore a saved board
        try {
            const saved = JSON.parse(store.get('hp-board') || '[]');
            if (Array.isArray(saved)) {
                pins = saved.map(p => p && (Number.isInteger(p.i) ? { ...p, i: 'b:' + p.i } : p))
                    .filter(p => p && typeof p.i === 'string' && (p.i.startsWith('u:') || info(p.i))).slice(0, MAX_PINS)
                    .map(p => ({ i: p.i, l: +p.l || 0, t: +p.t || 0, r: +p.r || 0, z: +p.z || 1 }));
                zTop = Math.max(10, ...pins.map(p => p.z));
            }
        } catch (err) { pins = []; }
        render();

        // add your own photos
        const loadUploads = async () => {
            if (!window.HP || !HP.store) return;
            try { uploads = (await HP.store.all('inspo')).sort((a, b) => b.t - a.t).slice(0, 24); } catch (e) { uploads = []; }
            pins = pins.filter(p => !p.i.startsWith('u:') || info(p.i));
            drawTiles(); render();
        };
        const fileIn = $('#board-file');
        if (fileIn && window.HP && HP.store) {
            fileIn.addEventListener('change', async () => {
                const files = Array.from(fileIn.files || []).filter(f => /^image\//.test(f.type));
                let n = 0;
                for (const f of files) {
                    try {
                        const { src, w, h } = await HP.fileToImage(f, 800);
                        const rec = { id: HP.uid(), name: f.name.replace(/\.[^.]+$/, ''), caption: '', tags: [], src, w, h, t: Date.now() };
                        try { await HP.store.put('inspo', rec); } catch (e) { say('Out of storage on this device. The photo will not be kept.'); }
                        uploads.unshift(rec); n++;
                    } catch (e) { say("Couldn't read " + f.name); }
                }
                fileIn.value = '';
                if (n) { drawTiles(); render(); say(n === 1 ? 'Photo added. Tap it to pin it.' : n + ' photos added. Tap them to pin.'); }
            });
            loadUploads();
        } else if (fileIn) { fileIn.closest('.hp-board-add').hidden = true; }
    }

    /* =====================================================================
       Decades: drag, buttons, snap
       ===================================================================== */
    const track = $('#eras-track');
    if (track) {
        const step = () => Math.max(260, track.clientWidth * 0.8);
        $('#eras-prev').addEventListener('click', () => track.scrollBy({ left: -step(), behavior }));
        $('#eras-next').addEventListener('click', () => track.scrollBy({ left: step(), behavior }));

        let down = false, startX = 0, startLeft = 0, moved = false;
        track.addEventListener('pointerdown', e => {
            if (e.pointerType !== 'mouse') return;
            down = true; moved = false;
            startX = e.clientX; startLeft = track.scrollLeft;
        });
        track.addEventListener('pointermove', e => {
            if (!down) return;
            const dx = e.clientX - startX;
            if (!moved && Math.abs(dx) > 4) { moved = true; track.classList.add('is-drag'); track.setPointerCapture(e.pointerId); }
            if (moved) track.scrollLeft = startLeft - dx;
        });
        const end = () => { down = false; track.classList.remove('is-drag'); };
        track.addEventListener('pointerup', end);
        track.addEventListener('pointercancel', end);
        track.addEventListener('keydown', e => {
            if (e.key === 'ArrowRight') { e.preventDefault(); track.scrollBy({ left: 200, behavior }); }
            if (e.key === 'ArrowLeft')  { e.preventDefault(); track.scrollBy({ left: -200, behavior }); }
        });
    }

    /* =====================================================================
       Glossary words in the intro open the matching entry
       ===================================================================== */
    $$('[data-gloss]').forEach(b => b.addEventListener('click', () => {
        const d = document.getElementById('gl-' + b.dataset.gloss);
        if (!d) return;
        d.open = true;
        d.scrollIntoView({ behavior, block: 'center' });
        d.classList.remove('is-flash'); void d.offsetWidth; d.classList.add('is-flash');
        const s = $('summary', d);
        if (s) s.focus({ preventScroll: true });
    }));

    /* =====================================================================
       Quiz
       ===================================================================== */
    const QUIZ = [
        { q: 'It is Saturday. What are you doing?', a: [
            ['Brunch with friends, everything pastel', 'soft'],
            ['Wandering a busy street market', 'citrus'],
            ['Coffee, a bookshop and a slow walk', 'earth'],
            ['A wedding or festival with family', 'heritage']
        ]},
        { q: 'Pick a fabric.', a: [
            ['Corduroy', 'earth'],
            ['Crisp suiting', 'studio'],
            ['Bright cotton', 'citrus'],
            ['Soft crepe', 'soft']
        ]},
        { q: 'What is your wardrobe\'s strength?', a: [
            ['Prints with a story', 'heritage'],
            ['Great basics in good textures', 'studio'],
            ['One pastel blazer that goes with everything', 'soft'],
            ['Warm neutrals that all match', 'earth']
        ]}
    ];
    const quizBox = $('#quiz-box');
    let qi = 0, scores = {};

    const renderQuiz = () => {
        if (!quizBox) return;
        if (qi < QUIZ.length) {
            const item = QUIZ[qi];
            quizBox.innerHTML = `
                <p class="hp-quiz-step">Question ${qi + 1} of ${QUIZ.length}</p>
                <h3 class="hp-quiz-q">${item.q}</h3>
                <ul class="hp-quiz-opts">
                    ${item.a.map(([t, k]) => `<li><button type="button" data-k="${k}">${t}</button></li>`).join('')}
                </ul>`;
        } else {
            const best = ORDER.reduce((a, k) => ((scores[k] || 0) > (scores[a] || 0) ? k : a), ORDER[0]);
            const m = MOODS[best];
            quizBox.innerHTML = `
                <div class="hp-quiz-result">
                    <img src="${m.img}" alt="${m.alt}">
                    <div>
                        <p class="hp-quiz-step">Your mood</p>
                        <h3 class="hp-quiz-q">${m.name}</h3>
                        <p>${m.desc}</p>
                        <div class="hp-quiz-actions">
                            <button type="button" class="hp-btn" data-see="${best}">See this mood</button>
                            <button type="button" class="hp-btn hp-btn--ghost" data-again>Start again</button>
                        </div>
                    </div>
                </div>`;
        }
    };
    if (quizBox) {
        quizBox.addEventListener('click', e => {
            const opt = e.target.closest('button[data-k]');
            if (opt) { scores[opt.dataset.k] = (scores[opt.dataset.k] || 0) + 1; qi++; renderQuiz(); return; }
            const see = e.target.closest('button[data-see]');
            if (see && window.__hpGoMood) { window.__hpGoMood(see.dataset.see); return; }
            if (e.target.closest('button[data-again]')) { qi = 0; scores = {}; renderQuiz(); }
        });
        renderQuiz();
    }
})();
