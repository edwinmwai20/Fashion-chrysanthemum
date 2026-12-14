/* Shared helpers for the Studio, Lookbook and Play pages (and the home mood board).
   Load this before the page's own script. */
(() => {
    'use strict';
    const HP = (window.HP = window.HP || {});

    HP.$ = (s, r = document) => r.querySelector(s);
    HP.$$ = (s, r = document) => Array.from(r.querySelectorAll(s));
    HP.uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-3);
    HP.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    /* ---------- colour ---------- */
    const lum = hex => {
        const n = parseInt(hex.replace('#', ''), 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
            .map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); })
            .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
    };
    const contrast = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
    HP.readable = bg => (contrast(bg, '#0e1438') >= contrast(bg, '#ffffff') ? '#0e1438' : '#ffffff');

    // site colour chosen in the outfit lab on the home page
    try {
        const a = localStorage.getItem('hp-accent');
        if (a && /^#[0-9a-f]{6}$/i.test(a)) {
            document.documentElement.style.setProperty('--hp-accent', a);
            document.documentElement.style.setProperty('--hp-on-accent', HP.readable(a));
        }
    } catch (e) { /* storage blocked */ }

    /* ---------- toast ---------- */
    let toastEl, toastTimer;
    HP.say = msg => {
        if (!toastEl) {
            toastEl = document.createElement('div');
            toastEl.className = 'hp-toast';
            toastEl.setAttribute('role', 'status');
            document.body.appendChild(toastEl);
        }
        toastEl.textContent = msg;
        toastEl.classList.add('is-on');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove('is-on'), 2600);
    };

    /* ---------- storage: IndexedDB with an in-memory fallback ---------- */
    const mem = { photos: new Map(), looks: new Map(), inspo: new Map() };
    let dbp = null, dbFailed = false;
    const openDb = () => {
        if (dbFailed) return Promise.reject(new Error('no db'));
        if (dbp) return dbp;
        dbp = new Promise((res, rej) => {
            try {
                const r = indexedDB.open('chrysanthemums', 1);
                r.onupgradeneeded = () => {
                    ['photos', 'looks', 'inspo'].forEach(s => {
                        if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: 'id' });
                    });
                };
                r.onsuccess = () => res(r.result);
                r.onerror = () => rej(r.error);
                r.onblocked = () => rej(new Error('blocked'));
            } catch (e) { rej(e); }
        });
        return dbp;
    };
    const run = async (store, mode, fn, memFn) => {
        let db;
        try { db = await openDb(); } catch (e) { dbFailed = true; return memFn(mem[store]); }
        return new Promise((res, rej) => {
            const t = db.transaction(store, mode);
            const req = fn(t.objectStore(store));
            t.oncomplete = () => res(req ? req.result : undefined);
            t.onerror = () => rej(t.error);
            t.onabort = () => rej(t.error);
        });
    };
    HP.store = {
        all: s => run(s, 'readonly', st => st.getAll(), m => Array.from(m.values())),
        get: (s, id) => run(s, 'readonly', st => st.get(id), m => m.get(id)),
        put: (s, v) => run(s, 'readwrite', st => st.put(v), m => { m.set(v.id, v); }),
        del: (s, id) => run(s, 'readwrite', st => st.delete(id), m => { m.delete(id); }),
        clear: s => run(s, 'readwrite', st => st.clear(), m => { m.clear(); })
    };

    /* ---------- images ---------- */
    HP.loadImage = (src, cors) => new Promise((res, rej) => {
        const i = new Image();
        if (cors) i.crossOrigin = 'anonymous';
        i.onload = () => res(i);
        i.onerror = () => rej(new Error('image failed to load'));
        i.src = src;
    });

    // read a file, shrink it so it stays light, return a data URL
    HP.fileToImage = async (file, maxPx = 900) => {
        const url = URL.createObjectURL(file);
        try {
            const img = await HP.loadImage(url);
            const nw = img.naturalWidth || 300, nh = img.naturalHeight || 300;
            const s = Math.min(1, maxPx / Math.max(nw, nh));
            const w = Math.max(1, Math.round(nw * s)), h = Math.max(1, Math.round(nh * s));
            const c = document.createElement('canvas');
            c.width = w; c.height = h;
            c.getContext('2d').drawImage(img, 0, 0, w, h);
            const keepAlpha = /png|webp|gif|svg/.test(file.type);
            return { src: c.toDataURL(keepAlpha ? 'image/png' : 'image/jpeg', 0.9), w, h };
        } finally { URL.revokeObjectURL(url); }
    };

    // find the most common colour around the edge (usually the backdrop)
    HP.edgeColour = (data, w, h) => {
        const bins = new Map();
        const add = (x, y) => {
            const i = (y * w + x) * 4;
            const key = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4);
            const b = bins.get(key) || [0, 0, 0, 0];
            b[0] += data[i]; b[1] += data[i + 1]; b[2] += data[i + 2]; b[3]++;
            bins.set(key, b);
        };
        for (let x = 0; x < w; x++) { add(x, 0); add(x, h - 1); }
        for (let y = 1; y < h - 1; y++) { add(0, y); add(w - 1, y); }
        let best = null;
        bins.forEach(b => { if (!best || b[3] > best[3]) best = b; });
        return best ? [best[0] / best[3], best[1] / best[3], best[2] / best[3]] : [255, 255, 255];
    };

    // remove a plain backdrop: flood-fill from the edges through pixels close to the backdrop colour
    HP.cutout = (img, tol = 38, key = null) => {
        const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(img, 0, 0);
        const id = x.getImageData(0, 0, w, h), d = id.data;
        const [kr, kg, kb] = key || HP.edgeColour(d, w, h);
        const lim = Math.pow(tol * 2.2, 2);
        const close = p => {
            const i = p * 4;
            if (d[i + 3] < 8) return true;
            const dr = d[i] - kr, dg = d[i + 1] - kg, db = d[i + 2] - kb;
            return dr * dr + dg * dg + db * db <= lim;
        };
        const seen = new Uint8Array(w * h);
        const q = new Int32Array(w * h);
        let head = 0, tail = 0;
        const push = p => { if (!seen[p] && close(p)) { seen[p] = 1; q[tail++] = p; } };
        for (let i = 0; i < w; i++) { push(i); push((h - 1) * w + i); }
        for (let j = 0; j < h; j++) { push(j * w); push(j * w + w - 1); }
        while (head < tail) {
            const p = q[head++];
            const px = p % w;
            if (px > 0) push(p - 1);
            if (px < w - 1) push(p + 1);
            if (p >= w) push(p - w);
            if (p < w * (h - 1)) push(p + w);
        }
        for (let p = 0; p < w * h; p++) {
            if (seen[p]) { d[p * 4 + 3] = 0; continue; }
            // soften the edge: pixels touching the removed area become half see-through
            const px = p % w;
            if ((px > 0 && seen[p - 1]) || (px < w - 1 && seen[p + 1]) || (p >= w && seen[p - w]) || (p < w * (h - 1) && seen[p + w])) {
                d[p * 4 + 3] = Math.min(d[p * 4 + 3], 150);
            }
        }
        x.putImageData(id, 0, 0);
        return c;
    };
})();

/* Phone menu: the Menu button opens and closes the main navigation. */
(() => {
    'use strict';
    const start = () => {
        const btn = document.querySelector('.nav-toggle');
        const nav = document.getElementById('site-nav');
        const bar = document.querySelector('.navbar');
        if (!btn || !nav || !bar) return;
        const set = open => {
            if (open) {
                // the dropdown needs a positioned parent; only add one if the navbar has none
                if (getComputedStyle(bar).position === 'static') bar.style.position = 'relative';
                // match the dropdown to the navbar colour
                const bg = getComputedStyle(bar).backgroundColor;
                if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') nav.style.setProperty('--nav-bg', bg);
            }
            nav.classList.toggle('is-open', open);
            btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        };
        btn.addEventListener('click', () => set(!nav.classList.contains('is-open')));
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('is-open')) { set(false); btn.focus(); } });
        document.addEventListener('click', e => { if (nav.classList.contains('is-open') && !bar.contains(e.target)) set(false); });
        nav.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
        window.addEventListener('resize', () => { if (innerWidth > 900) set(false); });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();