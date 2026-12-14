/* Style Studio: dress-up canvas.
   Needs hp-common.js and closet-data.js loaded first. */
(() => {
    'use strict';
    const { $, $$, say, uid, esc } = HP;
    const C = window.HPCloset;
    const W = 600, H = 800;           // the stage is always 600 x 800 inside; CSS scales it to fit
    const BGS = ['#e4eaee', '#ffffff', '#f3b8c6', '#a9ba9d', '#f28c28', '#bfe0f0', '#2c2c30', '#1a2570'];
    const CHALLENGES = [
        'Wear exactly one stripe or check',
        'Colour-block with two opposite colours',
        'Go head to toe in one colour family',
        'Add a head wrap or a hat',
        'Mix two different fabrics or patterns',
        'Dress for a wedding in earth tones',
        'Build an outfit with only three colours',
        'Make a statement with one bold accessory',
        'Layer something long over something short',
        'Try a wax print and keep everything else plain'
    ];

    const state = { bg: '#e4eaee', bgImg: null, base: 'mannequin', baseImg: null, items: [] };
    let selId = null, photos = [], tab = 'Tops', currentLookId = null, currentLookName = '';
    const past = [], future = [];

    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const normDeg = a => ((a + 540) % 360) - 180;
    const sel = () => state.items.find(i => i.id === selId);

    /* ---------- build the stage ---------- */
    const world = $('#st-world'), wrap = $('#st-wrap');
    world.innerHTML =
        '<div class="st-bgimg" id="st-bgimg"></div>' +
        '<div class="st-base" id="st-base"></div>' +
        '<div class="st-layer" id="st-layer"></div>' +
        '<div class="st-sel" id="st-sel" hidden><span class="st-h st-h-rot" title="Turn"></span><span class="st-h st-h-scl" title="Resize"></span></div>';
    const bgImgEl = $('#st-bgimg'), baseEl = $('#st-base'), layer = $('#st-layer'), selEl = $('#st-sel');

    let k = 1;
    const fit = () => {
        k = wrap.clientWidth / W || 1;
        world.style.transform = `scale(${k})`;
        world.style.setProperty('--inv', String(1 / k));
    };
    new ResizeObserver(fit).observe(wrap);
    fit();
    const toWorld = e => {
        const r = world.getBoundingClientRect();
        return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k };
    };

    /* ---------- history ---------- */
    const snap = () => ({ bg: state.bg, bgImg: state.bgImg, base: state.base, baseImg: state.baseImg, items: state.items.map(i => ({ ...i })) });
    const restore = s => {
        state.bg = s.bg; state.bgImg = s.bgImg; state.base = s.base; state.baseImg = s.baseImg;
        state.items = s.items.map(i => ({ ...i }));
        if (!sel()) selId = null;
        renderAll();
    };
    const commit = () => { past.push(snap()); if (past.length > 80) past.shift(); future.length = 0; updateUndo(); };
    const undo = () => { if (!past.length) return; future.push(snap()); restore(past.pop()); updateUndo(); };
    const redo = () => { if (!future.length) return; past.push(snap()); restore(future.pop()); updateUndo(); };
    const updateUndo = () => { $('#st-undo').disabled = !past.length; $('#st-redo').disabled = !future.length; };

    /* ---------- rendering ---------- */
    const placeEl = (el, it) => {
        el.style.left = (it.x - it.w / 2) + 'px';
        el.style.top = (it.y - it.h / 2) + 'px';
        el.style.width = it.w + 'px';
        el.style.height = it.h + 'px';
        el.style.transform = `rotate(${it.rot}deg) scaleX(${it.flip})`;
    };
    const makeEl = it => {
        const el = document.createElement('div');
        el.className = 'st-item';
        el.dataset.id = it.id;
        if (it.kind === 'svg') el.innerHTML = C.svgMarkup(it);
        else {
            const im = document.createElement('img');
            im.src = it.src; im.alt = ''; im.draggable = false;
            el.appendChild(im);
        }
        placeEl(el, it);
        return el;
    };
    const elOf = it => layer.querySelector(`[data-id="${it.id}"]`);
    const refreshSvg = it => { const el = elOf(it); if (el && it.kind === 'svg') el.innerHTML = C.svgMarkup(it); };

    function renderBackdrop() {
        world.style.background = state.bg;
        bgImgEl.style.backgroundImage = state.bgImg ? `url("${state.bgImg}")` : 'none';
        $$('#st-bgs .st-bgsw[data-c]').forEach(b => b.setAttribute('aria-pressed', !state.bgImg && b.dataset.c === state.bg ? 'true' : 'false'));
        const clr = $('#st-bg-clear'); if (clr) clr.hidden = !state.bgImg;
    }
    function renderBase() {
        if (state.base === 'mannequin') baseEl.innerHTML = C.MANNEQUIN_SVG;
        else if (state.base === 'photo' && state.baseImg) baseEl.innerHTML = `<img src="${state.baseImg}" alt="" draggable="false">`;
        else baseEl.innerHTML = '';
        baseEl.className = 'st-base st-base--' + state.base;
        $$('[data-base]').forEach(b => b.setAttribute('aria-pressed', b.dataset.base === state.base ? 'true' : 'false'));
    }
    const renderItems = () => { layer.replaceChildren(...state.items.map(makeEl)); };
    function renderSel() {
        const it = sel();
        if (!it) { selEl.hidden = true; return; }
        selEl.hidden = false;
        selEl.style.left = (it.x - it.w / 2) + 'px';
        selEl.style.top = (it.y - it.h / 2) + 'px';
        selEl.style.width = it.w + 'px';
        selEl.style.height = it.h + 'px';
        selEl.style.transform = `rotate(${it.rot}deg)`;
    }

    const insp = $('#st-inspector');
    function renderInspector() {
        const it = sel();
        insp.classList.toggle('is-empty', !it);
        if (!it) return;
        insp.classList.toggle('is-img', it.kind === 'img');
        $('#in-title').textContent = it.kind === 'svg' ? C.G[it.type].label : (it.name || 'Photo');
        $('#in-size').value = Math.round(it.w);
        $('#in-rot').value = Math.round(it.rot);
        if (it.kind === 'svg') {
            $('#in-c1').value = it.c1;
            $('#in-c2').value = it.c2;
            $('#in-ps').value = it.ps || 1;
            $('#in-ps-wrap').hidden = (it.pat || 'solid') === 'solid';
            $('#in-pats').innerHTML = C.PATTERNS.map(([key, label]) => {
                const pd = C.patternDefs('pv-' + key, key, it.c1, it.c2, 0.6);
                return `<button type="button" class="st-pat" data-pat="${key}" aria-pressed="${(it.pat || 'solid') === key}" title="${label}">
                    <svg viewBox="0 0 44 30" width="44" height="30" aria-hidden="true"><defs>${pd.defs}</defs><rect width="44" height="30" fill="${pd.fill}"/></svg>
                    <span>${label}</span></button>`;
            }).join('');
        }
    }

    function renderAll() {
        renderBackdrop(); renderBase(); renderItems(); renderSel(); renderInspector();
        $('#st-hint').hidden = state.items.length > 0;
        updateUndo();
    }

    function select(id) { selId = id; renderSel(); renderInspector(); }

    /* ---------- adding things ---------- */
    const rankOf = it => (it.kind === 'svg' ? C.RANK[C.G[it.type].cat] : 99);
    function insertByRank(it) {
        const r = rankOf(it);
        let idx = -1;
        state.items.forEach((x, i) => { if (x.kind === 'svg' && rankOf(x) <= r) idx = i; });
        if (idx >= 0) { state.items.splice(idx + 1, 0, it); return; }
        const firstHigher = state.items.findIndex(x => x.kind === 'svg' && rankOf(x) > r);
        if (firstHigher >= 0) state.items.splice(firstHigher, 0, it); else state.items.push(it);
    }
    function newGarment(key, pos) {
        const g = C.G[key];
        const w = g.mw * C.MS, h = w * g.vb[1] / g.vb[0];
        return {
            id: uid(), kind: 'svg', type: key,
            x: pos ? pos.x : C.M0.x + g.at[0] * C.MS,
            y: pos ? pos.y : C.M0.y + (g.at[1] + 14) * C.MS,
            w, h, rot: 0, flip: 1, c1: g.c[0], c2: g.c[1], pat: 'solid', ps: 1
        };
    }
    // on phones the closet sits below the stage, so bring the stage back into view
    function nudgeStage() {
        if (!window.matchMedia('(max-width: 760px)').matches) return;
        const r = $('#st-wrap').getBoundingClientRect();
        if (r.top < 0 || r.bottom > innerHeight) $('#st-wrap').scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    function addGarment(key, pos) {
        commit();
        const it = newGarment(key, pos);
        insertByRank(it);
        selId = it.id;
        renderAll();
        nudgeStage();
    }
    function addPhotoItem(p, pos) {
        commit();
        const s = Math.min(1, 340 / Math.max(p.w, p.h));
        const it = { id: uid(), kind: 'img', src: p.src, pid: p.id, name: p.name, x: pos ? pos.x : W / 2, y: pos ? pos.y : H / 2, w: p.w * s, h: p.h * s, rot: 0, flip: 1 };
        state.items.push(it);
        selId = it.id;
        renderAll();
        nudgeStage();
    }

    /* ---------- pointer: move, resize, turn ---------- */
    let gesture = null;
    world.addEventListener('pointerdown', e => {
        if (e.button !== undefined && e.button !== 0) return;
        const handle = e.target.closest('.st-h');
        const el = e.target.closest('.st-item');
        const p = toWorld(e);
        if (handle && sel()) {
            const it = sel();
            gesture = { type: handle.classList.contains('st-h-rot') ? 'rot' : 'scl', it, cx: it.x, cy: it.y, d0: Math.hypot(p.x - it.x, p.y - it.y) || 1, w0: it.w, h0: it.h };
        } else if (el) {
            select(el.dataset.id);
            const it = sel();
            gesture = { type: 'move', it, dx: p.x - it.x, dy: p.y - it.y };
        } else { select(null); return; }
        gesture.sx = e.clientX; gesture.sy = e.clientY; gesture.started = false;
        world.setPointerCapture(e.pointerId);
        world.focus({ preventScroll: true });
        e.preventDefault();
    });
    world.addEventListener('pointermove', e => {
        if (!gesture) return;
        const g = gesture, it = g.it;
        if (!g.started) {
            if (Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < 3) return;
            commit(); g.started = true;
        }
        const p = toWorld(e);
        if (g.type === 'move') { it.x = clamp(p.x - g.dx, 0, W); it.y = clamp(p.y - g.dy, 0, H); }
        else if (g.type === 'scl') { const s = clamp(Math.hypot(p.x - g.cx, p.y - g.cy) / g.d0, 0.2, 6); it.w = g.w0 * s; it.h = g.h0 * s; }
        else { let a = Math.atan2(p.y - g.cy, p.x - g.cx) * 180 / Math.PI + 90; if (e.shiftKey) a = Math.round(a / 15) * 15; it.rot = normDeg(a); }
        const el = elOf(it); if (el) placeEl(el, it);
        renderSel();
    });
    const endGesture = () => { if (gesture && gesture.started) renderInspector(); gesture = null; };
    world.addEventListener('pointerup', endGesture);
    world.addEventListener('pointercancel', endGesture);

    /* ---------- keyboard ---------- */
    let lastKeyCommit = 0;
    const softCommit = () => { const n = Date.now(); if (n - lastKeyCommit > 600) { commit(); } lastKeyCommit = n; };
    const refreshOne = it => { const el = elOf(it); if (el) placeEl(el, it); renderSel(); renderInspector(); };
    function scaleSel(f) {
        const it = sel(); if (!it) return;
        // keep the proportions: limit the factor so neither side goes out of range
        f = clamp(f, Math.max(16 / it.w, 16 / it.h), Math.min(900 / it.w, 1200 / it.h));
        softCommit(); it.w *= f; it.h *= f; refreshOne(it);
    }
    function rotateSel(d) { const it = sel(); if (!it) return; softCommit(); it.rot = normDeg(it.rot + d); refreshOne(it); }
    function flipSel() { const it = sel(); if (!it) return; commit(); it.flip *= -1; refreshOne(it); }
    function nudge(dx, dy) { const it = sel(); if (!it) return; softCommit(); it.x = clamp(it.x + dx, 0, W); it.y = clamp(it.y + dy, 0, H); refreshOne(it); }
    function removeSel() { const it = sel(); if (!it) return; commit(); state.items = state.items.filter(i => i !== it); selId = null; renderAll(); }
    function moveZ(where) {
        const it = sel(); if (!it) return;
        commit();
        const a = state.items, i = a.indexOf(it);
        a.splice(i, 1);
        const n = where === 'front' ? a.length : where === 'back' ? 0 : where === 'fwd' ? Math.min(a.length, i + 1) : Math.max(0, i - 1);
        a.splice(n, 0, it);
        renderItems(); renderSel();
    }
    function duplicateSel() {
        const it = sel(); if (!it) return;
        commit();
        const copy = { ...it, id: uid(), x: clamp(it.x + 26, 0, W), y: clamp(it.y + 26, 0, H) };
        state.items.splice(state.items.indexOf(it) + 1, 0, copy);
        selId = copy.id;
        renderAll();
    }

    world.addEventListener('keydown', e => {
        const mod = e.ctrlKey || e.metaKey;
        if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
        if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
        if (mod && e.key.toLowerCase() === 'd') { e.preventDefault(); duplicateSel(); return; }
        if (!sel()) return;
        const s = e.shiftKey ? 10 : 2;
        let used = true;
        switch (e.key) {
            case 'ArrowLeft': nudge(-s, 0); break;
            case 'ArrowRight': nudge(s, 0); break;
            case 'ArrowUp': nudge(0, -s); break;
            case 'ArrowDown': nudge(0, s); break;
            case '+': case '=': scaleSel(1.05); break;
            case '-': case '_': scaleSel(0.95); break;
            case '[': moveZ('bwd'); break;
            case ']': moveZ('fwd'); break;
            case 'r': case 'R': rotateSel(15); break;
            case 'f': case 'F': flipSel(); break;
            case 'Delete': case 'Backspace': removeSel(); break;
            case 'Escape': select(null); break;
            default: used = false;
        }
        if (used) e.preventDefault();
    });

    /* ---------- inspector wiring ---------- */
    function bindInput(id, apply, afterEach) {
        const el = $(id);
        let armed = true;
        el.addEventListener('input', () => {
            const it = sel(); if (!it) return;
            if (armed) { commit(); armed = false; }
            apply(it, el.value);
            if (afterEach) afterEach(it);
        });
        el.addEventListener('change', () => { armed = true; });
    }
    bindInput('#in-c1', (it, v) => { it.c1 = v; }, it => { refreshSvg(it); renderInspector(); });
    bindInput('#in-c2', (it, v) => { it.c2 = v; }, it => { refreshSvg(it); renderInspector(); });
    bindInput('#in-ps', (it, v) => { it.ps = +v; }, it => refreshSvg(it));
    bindInput('#in-size', (it, v) => { const r = it.h / it.w; it.w = +v; it.h = +v * r; }, it => { const el = elOf(it); if (el) placeEl(el, it); renderSel(); });
    bindInput('#in-rot', (it, v) => { it.rot = +v; }, it => { const el = elOf(it); if (el) placeEl(el, it); renderSel(); });

    $('#in-pats').addEventListener('click', e => {
        const b = e.target.closest('[data-pat]'); const it = sel();
        if (!b || !it) return;
        commit(); it.pat = b.dataset.pat; refreshSvg(it); renderInspector();
    });
    $('#in-front').addEventListener('click', () => moveZ('front'));
    $('#in-fwd').addEventListener('click', () => moveZ('fwd'));
    $('#in-bwd').addEventListener('click', () => moveZ('bwd'));
    $('#in-back').addEventListener('click', () => moveZ('back'));
    $('#in-flip').addEventListener('click', flipSel);
    $('#in-dup').addEventListener('click', duplicateSel);
    $('#in-del').addEventListener('click', removeSel);
    $('#in-cut').addEventListener('click', () => { const it = sel(); if (it && it.kind === 'img') openCut(it.src, it.name || 'Photo', it.id); });

    /* ---------- toolbar ---------- */
    $('#st-undo').addEventListener('click', undo);
    $('#st-redo').addEventListener('click', redo);
    $('#st-clear').addEventListener('click', () => { if (!state.items.length) return; commit(); state.items = []; selId = null; renderAll(); });

    const moodSel = $('#st-mood');
    Object.keys(C.PALETTES).forEach(key => {
        const o = document.createElement('option');
        o.value = key; o.textContent = C.PALETTES[key].name;
        moodSel.appendChild(o);
    });
    function applyPalette(key) {
        const pal = C.PALETTES[key]; if (!pal) return;
        if (!state.items.some(i => i.kind === 'svg')) { say('Add some clothes first, then dress them in a mood.'); return; }
        commit();
        let n = 0;
        state.items.forEach(it => {
            if (it.kind !== 'svg') return;
            it.c1 = pal.colours[n % pal.colours.length];
            it.c2 = pal.colours[(n + 2) % pal.colours.length];
            n++;
        });
        renderAll();
        say('Dressed in: ' + pal.name);
    }
    moodSel.addEventListener('change', () => { if (moodSel.value) applyPalette(moodSel.value); moodSel.value = ''; });

    function surprise() {
        commit();
        state.items = state.items.filter(i => i.kind !== 'svg');
        const pick = a => a[Math.floor(Math.random() * a.length)];
        const of = cat => Object.keys(C.G).filter(key => C.G[key].cat === cat);
        const pal = C.PALETTES[pick(Object.keys(C.PALETTES))].colours;
        const pats = C.PATTERNS.map(p => p[0]).filter(p => p !== 'solid');
        let n = 0;
        const put = (key, canPattern) => {
            const it = newGarment(key);
            it.c1 = pal[n % pal.length]; it.c2 = pal[(n + 2) % pal.length]; n++;
            if (canPattern && Math.random() < 0.4) it.pat = pick(pats);
            insertByRank(it);
        };
        if (Math.random() < 0.35) put(pick(of('Dresses')), true);
        else { put(pick(of('Tops')), true); put(pick(of('Bottoms')), true); }
        if (Math.random() < 0.4) put(pick(of('Layers')), false);
        put(pick(of('Shoes')), false);
        if (Math.random() < 0.6) put(pick(of('Bags')), false);
        if (Math.random() < 0.45) put(pick(of('Hats')), Math.random() < 0.3);
        if (Math.random() < 0.7) put(pick(of('Extras')), false);
        selId = null;
        renderAll();
        say('Surprise! Try "Dress in a mood" to change all the colours at once.');
    }
    $('#st-surprise').addEventListener('click', surprise);

    /* base + backdrop */
    $$('[data-base]').forEach(b => b.addEventListener('click', () => {
        const want = b.dataset.base;
        if (want === 'photo' && !state.baseImg) {
            tab = 'My photos'; renderCloset();
            say('Add a full-length photo of yourself, then press "Model" on it.');
            return;
        }
        commit(); state.base = want; renderBase();
    }));
    const bgsBox = $('#st-bgs');
    bgsBox.innerHTML = BGS.map(c => `<button type="button" class="st-bgsw" data-c="${c}" style="--c:${c}" aria-label="Backdrop ${c}" aria-pressed="false"></button>`).join('') +
        '<label class="st-bgsw st-bgsw--custom" title="Pick a backdrop colour"><input type="color" id="st-bg-custom" aria-label="Custom backdrop colour" value="#e4eaee"></label>' +
        '<button type="button" class="st-btn" id="st-bg-clear" hidden>Remove backdrop photo</button>';
    bgsBox.addEventListener('click', e => {
        const b = e.target.closest('.st-bgsw[data-c]');
        if (b) { commit(); state.bg = b.dataset.c; state.bgImg = null; renderBackdrop(); }
        if (e.target.closest('#st-bg-clear')) { commit(); state.bgImg = null; renderBackdrop(); }
    });
    let bgArmed = true;
    $('#st-bg-custom').addEventListener('input', e => { if (bgArmed) { commit(); bgArmed = false; } state.bg = e.target.value; state.bgImg = null; renderBackdrop(); });
    $('#st-bg-custom').addEventListener('change', () => { bgArmed = true; });

    /* ---------- closet ---------- */
    const tabsEl = $('#st-tabs'), bodyEl = $('#st-closet-body');
    const TABS = [...C.CATS, 'My photos'];

    function renderCloset() {
        tabsEl.innerHTML = TABS.map(t => `<button type="button" role="tab" data-tab="${t}" aria-selected="${t === tab}">${t}</button>`).join('');
        if (tab === 'My photos') renderPhotosTab(); else renderGarments();
    }
    function renderGarments() {
        const keys = Object.keys(C.G).filter(key => C.G[key].cat === tab);
        bodyEl.innerHTML = '<div class="st-grid">' + keys.map(key => {
            const g = C.G[key];
            const svg = C.svgMarkup({ id: 'th-' + key, type: key, c1: g.c[0], c2: g.c[1], pat: 'solid', ps: 1 });
            return `<button type="button" class="st-th" draggable="true" data-g="${key}" title="Add ${esc(g.label)}"><span class="st-th-img">${svg}</span><span class="st-th-name">${esc(g.label)}</span></button>`;
        }).join('') + '</div><p class="st-muted">Click a piece to add it, or drag it onto the stage.</p>';
    }
    function photoCard(p) {
        const n = esc(p.name);
        return `<figure class="st-photo" data-id="${p.id}">
            <button type="button" class="st-photo-img" data-act="add" draggable="true" title="Add to the stage"><img src="${p.src}" alt="${n}"></button>
            <figcaption>${n}</figcaption>
            <div class="st-photo-actions">
                <button type="button" data-act="cut">Cut out</button>
                <button type="button" data-act="model">Model</button>
                <button type="button" data-act="backdrop">Backdrop</button>
                <button type="button" data-act="del" aria-label="Delete ${n}">Delete</button>
            </div></figure>`;
    }
    function renderPhotosTab() {
        bodyEl.innerHTML = `
            <label class="st-drop" id="st-drop">
                <input type="file" accept="image/*" multiple id="st-file" class="sr-only">
                <strong>Add your photos</strong>
                <span>Choose files, or drop them here. They stay on this device.</span>
            </label>
            <div class="st-url">
                <input type="url" id="st-url" placeholder="Or paste a picture address" aria-label="Picture address">
                <button type="button" class="st-btn" id="st-url-add">Add</button>
            </div>
            <details class="st-find">
                <summary>Where to find clothing pictures</summary>
                <p>Pictures of clothes laid flat on a plain background are the easiest to cut out.</p>
                <ul>
                    <li><a href="https://www.pexels.com/search/flat%20lay%20clothes/" target="_blank" rel="noopener">Pexels: flat-lay clothes</a></li>
                    <li><a href="https://unsplash.com/s/photos/flat-lay-clothes" target="_blank" rel="noopener">Unsplash: flat-lay clothes</a></li>
                    <li><a href="https://pixabay.com/images/search/clothing/" target="_blank" rel="noopener">Pixabay: clothing</a></li>
                </ul>
                <p>Save the picture, add it here, then press <em>Cut out</em>. Each site has its own licence, so read it first. Photos showing people or brand logos may need permission. Your own photos are always the safest.</p>
            </details>
            <p class="st-muted">Press <em>Model</em> on a full-length photo of yourself to dress that instead of the mannequin. Press <em>Backdrop</em> to use a photo behind the outfit.</p>
            <div class="st-photos">${photos.length ? photos.map(photoCard).join('') : '<p class="st-muted">No photos yet.</p>'}</div>`;
    }

    tabsEl.addEventListener('click', e => {
        const b = e.target.closest('[data-tab]');
        if (b) { tab = b.dataset.tab; renderCloset(); }
    });

    bodyEl.addEventListener('click', e => {
        const g = e.target.closest('[data-g]');
        if (g) { addGarment(g.dataset.g); return; }
        if (e.target.closest('#st-url-add')) { const u = $('#st-url'); addUrl(u.value.trim()); u.value = ''; return; }
        const card = e.target.closest('.st-photo');
        const act = e.target.closest('[data-act]');
        if (!card || !act) return;
        const p = photos.find(x => x.id === card.dataset.id);
        if (!p) return;
        switch (act.dataset.act) {
            case 'add': addPhotoItem(p); break;
            case 'cut': openCut(p.src, p.name, null); break;
            case 'model': commit(); state.base = 'photo'; state.baseImg = p.src; renderBase(); say('Now dressing your photo. Add clothes from the other tabs.'); break;
            case 'backdrop': commit(); state.bgImg = p.src; renderBackdrop(); break;
            case 'del': deletePhoto(p); break;
        }
    });
    bodyEl.addEventListener('keydown', e => { if ((e.key === 'Enter') && e.target.id === 'st-url') { addUrl(e.target.value.trim()); e.target.value = ''; } });
    bodyEl.addEventListener('change', e => { if (e.target.id === 'st-file') { ingest(Array.from(e.target.files)); e.target.value = ''; } });
    bodyEl.addEventListener('dragover', e => { if (e.target.closest('#st-drop')) { e.preventDefault(); e.target.closest('#st-drop').classList.add('is-over'); } });
    bodyEl.addEventListener('dragleave', e => { const d = e.target.closest('#st-drop'); if (d) d.classList.remove('is-over'); });
    bodyEl.addEventListener('drop', e => {
        const d = e.target.closest('#st-drop');
        if (!d) return;
        e.preventDefault(); d.classList.remove('is-over');
        ingest(Array.from(e.dataTransfer.files));
    });
    bodyEl.addEventListener('dragstart', e => {
        const g = e.target.closest('[data-g]');
        if (g) { e.dataTransfer.setData('text/plain', 'g:' + g.dataset.g); e.dataTransfer.effectAllowed = 'copy'; return; }
        const card = e.target.closest('.st-photo');
        if (card) { e.dataTransfer.setData('text/plain', 'p:' + card.dataset.id); e.dataTransfer.effectAllowed = 'copy'; }
    });

    /* stage accepts drops from the closet and files from the computer */
    wrap.addEventListener('dragover', e => { e.preventDefault(); wrap.classList.add('is-over'); });
    wrap.addEventListener('dragleave', () => wrap.classList.remove('is-over'));
    wrap.addEventListener('drop', async e => {
        e.preventDefault(); wrap.classList.remove('is-over');
        const pos = toWorld(e);
        if (e.dataTransfer.files && e.dataTransfer.files.length) { await ingest(Array.from(e.dataTransfer.files), { stage: true, pos }); return; }
        const d = e.dataTransfer.getData('text/plain') || '';
        if (d.startsWith('g:')) addGarment(d.slice(2), pos);
        else if (d.startsWith('p:')) { const p = photos.find(x => x.id === d.slice(2)); if (p) addPhotoItem(p, pos); }
    });

    /* ---------- photos ---------- */
    async function ingest(files, opts = {}) {
        let added = 0;
        for (const f of files) {
            if (!f.type || !f.type.startsWith('image/')) continue;
            try {
                const { src, w, h } = await HP.fileToImage(f, 900);
                const p = { id: uid(), name: f.name.replace(/\.[^.]+$/, '').slice(0, 40) || 'Photo', src, w, h, t: Date.now() };
                photos.unshift(p);
                added++;
                try { await HP.store.put('photos', p); } catch (err) { say('This device is out of storage, so the photo will not be remembered next time.'); }
                if (opts.stage) addPhotoItem(p, opts.pos);
            } catch (err) { say('Could not read ' + f.name + '.'); }
        }
        if (added) { tab = 'My photos'; renderCloset(); }
    }
    async function deletePhoto(p) {
        photos = photos.filter(x => x.id !== p.id);
        try { await HP.store.del('photos', p.id); } catch (e) { /* ignore */ }
        renderCloset();
    }
    async function addUrl(url) {
        if (!/^https?:\/\//i.test(url)) { say('Paste an address that starts with http or https.'); return; }
        try {
            const img = await HP.loadImage(url);
            const s = Math.min(1, 340 / Math.max(img.naturalWidth, img.naturalHeight));
            commit();
            const it = { id: uid(), kind: 'img', src: url, ext: true, name: 'Web picture', x: W / 2, y: H / 2, w: img.naturalWidth * s, h: img.naturalHeight * s, rot: 0, flip: 1 };
            state.items.push(it); selId = it.id; renderAll();
        } catch (e) { say("That picture couldn't be loaded. Download it and add the file instead."); }
    }

    /* ---------- cut-out dialog ---------- */
    const cutDlg = $('#st-cut-dlg'), cutCv = $('#st-cut-canvas'), cutTol = $('#st-cut-tol');
    let cut = null;
    async function openCut(src, name, itemId) {
        try {
            const img = await HP.loadImage(src, /^https?:/i.test(src));
            cut = { img, key: null, name, itemId, out: null };
            cutDlg.showModal();
            runCut();
        } catch (e) { say("This picture can't be edited. Download it and add the file instead."); }
    }
    function runCut() {
        if (!cut) return;
        try {
            const out = HP.cutout(cut.img, +cutTol.value, cut.key);
            cut.out = out;
            cutCv.width = out.width; cutCv.height = out.height;
            const x = cutCv.getContext('2d');
            x.clearRect(0, 0, out.width, out.height);
            x.drawImage(out, 0, 0);
        } catch (e) { say("This picture can't be edited. Download it and add the file instead."); cutDlg.close(); }
    }
    cutTol.addEventListener('input', runCut);
    $('#st-cut-auto').addEventListener('click', () => { if (cut) { cut.key = null; runCut(); } });
    $('#st-cut-cancel').addEventListener('click', () => cutDlg.close());
    cutCv.addEventListener('click', e => {
        if (!cut) return;
        const r = cutCv.getBoundingClientRect();
        const w = cut.img.naturalWidth || cut.img.width, h = cut.img.naturalHeight || cut.img.height;
        const px = clamp(Math.floor((e.clientX - r.left) / r.width * w), 0, w - 1);
        const py = clamp(Math.floor((e.clientY - r.top) / r.height * h), 0, h - 1);
        const t = document.createElement('canvas'); t.width = w; t.height = h;
        const x = t.getContext('2d', { willReadFrequently: true });
        x.drawImage(cut.img, 0, 0);
        const d = x.getImageData(px, py, 1, 1).data;
        cut.key = [d[0], d[1], d[2]];
        runCut();
    });
    $('#st-cut-use').addEventListener('click', async () => {
        if (!cut || !cut.out) return;
        const src = cut.out.toDataURL('image/png');
        const p = { id: uid(), name: (cut.name || 'Photo').replace(/ \(cut out\)$/, '') + ' (cut out)', src, w: cut.out.width, h: cut.out.height, t: Date.now() };
        photos.unshift(p);
        try { await HP.store.put('photos', p); } catch (e) { say('This device is out of storage, so the cut-out will not be remembered next time.'); }
        const target = cut.itemId && state.items.find(i => i.id === cut.itemId);
        if (target) { commit(); target.src = src; target.ext = false; renderAll(); }
        else addPhotoItem(p);
        cutDlg.close();
        if (tab === 'My photos') renderCloset();
    });

    /* ---------- export ---------- */
    const svgImage = svg => HP.loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
    const coverDraw = (x, im, dx, dy, dw, dh) => {
        const s = Math.max(dw / im.width, dh / im.height), w = im.width * s, h = im.height * s;
        x.drawImage(im, dx + (dw - w) / 2, dy + (dh - h) / 2, w, h);
    };
    async function renderCanvas(scale = 1) {
        const cv = document.createElement('canvas');
        cv.width = W * scale; cv.height = H * scale;
        const x = cv.getContext('2d');
        x.scale(scale, scale);
        x.fillStyle = state.bg; x.fillRect(0, 0, W, H);
        if (state.bgImg) coverDraw(x, await HP.loadImage(state.bgImg), 0, 0, W, H);
        if (state.base === 'mannequin') {
            const im = await svgImage(C.MANNEQUIN_SVG.replace('width="100%" height="100%"', 'width="360" height="563"'));
            x.drawImage(im, C.M0.x, C.M0.y, 360, 563);
        } else if (state.base === 'photo' && state.baseImg) {
            coverDraw(x, await HP.loadImage(state.baseImg), 0, 0, W, H);
        }
        let skipped = 0;
        for (const it of state.items) {
            try {
                const im = it.kind === 'svg' ? await svgImage(C.svgMarkup(it, Math.round(it.w * scale))) : await HP.loadImage(it.src, !!it.ext);
                x.save();
                x.translate(it.x, it.y);
                x.rotate(it.rot * Math.PI / 180);
                x.scale(it.flip, 1);
                x.drawImage(im, -it.w / 2, -it.h / 2, it.w, it.h);
                x.restore();
            } catch (e) { skipped++; }
        }
        return { cv, skipped };
    }

    const saveDlg = $('#st-save-dlg'), saveName = $('#st-save-name');
    $('#st-save').addEventListener('click', () => {
        if (!state.items.length) { say('Add something to the stage first.'); return; }
        saveName.value = currentLookId ? currentLookName : '';
        saveDlg.showModal();
        saveName.focus();
    });
    $('#st-save-form').addEventListener('submit', e => {
        const v = e.submitter && e.submitter.value;
        if (v === 'save') saveLook(saveName.value.trim());
    });
    async function saveLook(name) {
        try {
            const { cv, skipped } = await renderCanvas(1);
            const th = document.createElement('canvas');
            th.width = 300; th.height = 400;
            th.getContext('2d').drawImage(cv, 0, 0, 300, 400);
            const look = { id: currentLookId || uid(), name: name || 'Untitled look', t: Date.now(), thumb: th.toDataURL('image/jpeg', 0.82), png: cv.toDataURL('image/png'), state: snap() };
            await HP.store.put('looks', look);
            currentLookId = look.id; currentLookName = look.name;
            say(skipped ? 'Saved, but a picture from the web was left out of the image.' : 'Saved to your lookbook.');
        } catch (e) { say("Couldn't save this look. If it uses a picture from the web, download that picture and add the file instead."); }
    }
    $('#st-download').addEventListener('click', async () => {
        if (!state.items.length && state.base === 'none') { say('Nothing to download yet.'); return; }
        try {
            const { cv, skipped } = await renderCanvas(2);
            cv.toBlob(b => {
                if (!b) { say("Couldn't make the picture."); return; }
                const a = document.createElement('a');
                a.href = URL.createObjectURL(b);
                a.download = 'my-look.png';
                document.body.appendChild(a); a.click(); a.remove();
                setTimeout(() => URL.revokeObjectURL(a.href), 3000);
                if (skipped) say('Downloaded. A picture from the web was left out because its website does not allow copying.');
            }, 'image/png');
        } catch (e) { say("Couldn't make the picture. If it uses a picture from the web, download that picture and add the file instead."); }
    });

    /* ---------- challenge ---------- */
    const chText = $('#st-challenge-text');
    let chIndex = Math.floor(Date.now() / 86400000) % CHALLENGES.length;
    const showChallenge = () => { chText.textContent = CHALLENGES[chIndex]; };
    $('#st-challenge-new').addEventListener('click', () => { chIndex = (chIndex + 1 + Math.floor(Math.random() * (CHALLENGES.length - 1))) % CHALLENGES.length; showChallenge(); });

    /* ---------- start ---------- */
    (async () => {
        showChallenge();
        renderCloset();
        renderAll();
        try { photos = (await HP.store.all('photos')).sort((a, b) => b.t - a.t); } catch (e) { photos = []; }
        if (tab === 'My photos') renderCloset();

        const params = new URLSearchParams(location.hash.slice(1));
        if (params.get('challenge')) chText.textContent = params.get('challenge');
        if (params.get('look')) {
            try {
                const look = await HP.store.get('looks', params.get('look'));
                if (look && look.state) { currentLookId = look.id; currentLookName = look.name; restore(look.state); past.length = 0; updateUndo(); say('Opened "' + look.name + '". Saving again will update it.'); }
                else say('That look could not be found on this device.');
            } catch (e) { say('That look could not be opened.'); }
        } else if (params.get('mood') && C.PALETTES[params.get('mood')]) {
            surprise(); applyPalette(params.get('mood'));
        }
    })();
})();