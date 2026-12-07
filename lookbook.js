/* Lookbook: saved looks (from the Studio) and personal inspiration photos. */
(() => {
    'use strict';
    const { $, $$, say, uid, esc } = HP;

    let looks = [], inspo = [], tab = 'looks', activeTag = '';

    const fmt = t => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
    const safeName = s => (s || 'look').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'look';

    /* ---------- tabs ---------- */
    function setTab(t) {
        tab = t;
        $$('.lb-tabs [data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === t ? 'true' : 'false'));
        $('#lb-looks').hidden = t !== 'looks';
        $('#lb-inspo').hidden = t !== 'inspo';
    }
    $('.lb-tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) setTab(b.dataset.tab); });

    /* ---------- my looks ---------- */
    function renderLooks() {
        $('#lb-n-looks').textContent = looks.length;
        const grid = $('#lb-looks-grid');
        if (!looks.length) {
            grid.innerHTML = `<div class="lb-empty"><p>No looks yet.</p><p>Dress the mannequin in the Studio, press <em>Save to lookbook</em>, and it will show up here.</p><a class="hp-btn" href="Studio.html">Open the studio</a></div>`;
            return;
        }
        grid.innerHTML = looks.map(l => `
            <article class="lb-card" data-id="${l.id}">
                <a class="lb-card-img" href="Studio.html#look=${l.id}" title="Open in the studio">
                    <img src="${l.thumb}" alt="Look: ${esc(l.name)}" loading="lazy">
                </a>
                <h3 class="lb-name">${esc(l.name)}</h3>
                <p class="lb-date">${fmt(l.t)}</p>
                <div class="lb-actions">
                    <a class="st-btn" href="Studio.html#look=${l.id}">Edit</a>
                    <a class="st-btn" href="${l.png}" download="${safeName(l.name)}.png">Download</a>
                    <button type="button" class="st-btn" data-act="rename">Rename</button>
                    <button type="button" class="st-btn st-btn--danger" data-act="delete">Delete</button>
                </div>
            </article>`).join('');
    }

    $('#lb-looks-grid').addEventListener('click', async e => {
        const btn = e.target.closest('[data-act]');
        const card = e.target.closest('.lb-card');
        if (!btn || !card) return;
        const look = looks.find(l => l.id === card.dataset.id);
        if (!look) return;

        if (btn.dataset.act === 'delete') {
            if (btn.dataset.armed) {
                try { await HP.store.del('looks', look.id); } catch (err) { /* ignore */ }
                looks = looks.filter(l => l.id !== look.id);
                renderLooks();
            } else {
                btn.dataset.armed = '1';
                btn.textContent = 'Tap again to delete';
                setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = 'Delete'; } }, 3000);
            }
        }

        if (btn.dataset.act === 'rename') {
            const h = $('.lb-name', card);
            const input = document.createElement('input');
            input.type = 'text'; input.value = look.name; input.maxLength = 50; input.className = 'lb-rename';
            input.setAttribute('aria-label', 'Look name');
            h.replaceWith(input);
            input.focus(); input.select();
            let done = false;
            const finish = async save => {
                if (done) return; done = true;
                if (save && input.value.trim()) {
                    look.name = input.value.trim();
                    try { await HP.store.put('looks', look); } catch (err) { say("Couldn't save the new name."); }
                }
                renderLooks();
            };
            input.addEventListener('keydown', ev => { if (ev.key === 'Enter') finish(true); if (ev.key === 'Escape') finish(false); });
            input.addEventListener('blur', () => finish(true));
        }
    });

    /* ---------- inspiration ---------- */
    const allTags = () => Array.from(new Set(inspo.flatMap(p => p.tags || []))).sort();

    function renderInspo() {
        $('#lb-n-inspo').textContent = inspo.length;

        const tags = allTags();
        if (activeTag && !tags.includes(activeTag)) activeTag = '';
        $('#lb-filter').innerHTML = tags.length
            ? `<button type="button" class="lb-chip" data-tag="" aria-pressed="${activeTag === ''}">All</button>` +
              tags.map(t => `<button type="button" class="lb-chip" data-tag="${esc(t)}" aria-pressed="${activeTag === t}">${esc(t)}</button>`).join('')
            : '';

        const shown = activeTag ? inspo.filter(p => (p.tags || []).includes(activeTag)) : inspo;
        const grid = $('#lb-inspo-grid');
        if (!shown.length) {
            grid.innerHTML = inspo.length ? '' : '<p class="lb-empty-line">Nothing here yet. Add photos of looks, fabrics and colours that inspire you.</p>';
            return;
        }
        grid.innerHTML = shown.map(p => `
            <article class="lb-card lb-card--inspo" data-id="${p.id}">
                <button type="button" class="lb-card-img" data-act="view" title="View larger"><img src="${p.src}" alt="${esc(p.caption || p.name)}" loading="lazy"></button>
                <label class="lb-field"><span>Caption</span><input type="text" data-field="caption" value="${esc(p.caption || '')}" maxlength="80" placeholder="What do you like about it?"></label>
                <label class="lb-field"><span>Tags</span><input type="text" data-field="tags" value="${esc((p.tags || []).join(', '))}" maxlength="60" placeholder="wedding, green, linen"></label>
                <div class="lb-actions"><button type="button" class="st-btn st-btn--danger" data-act="delete">Delete</button></div>
            </article>`).join('');
    }

    $('#lb-filter').addEventListener('click', e => {
        const b = e.target.closest('[data-tag]');
        if (b) { activeTag = b.dataset.tag; renderInspo(); }
    });

    $('#lb-inspo-grid').addEventListener('click', async e => {
        const btn = e.target.closest('[data-act]');
        const card = e.target.closest('.lb-card');
        if (!btn || !card) return;
        const p = inspo.find(x => x.id === card.dataset.id);
        if (!p) return;
        if (btn.dataset.act === 'view') {
            $('#lb-view-img').src = p.src; $('#lb-view-img').alt = p.caption || p.name;
            $('#lb-view').showModal();
        }
        if (btn.dataset.act === 'delete') {
            if (btn.dataset.armed) {
                try { await HP.store.del('inspo', p.id); } catch (err) { /* ignore */ }
                inspo = inspo.filter(x => x.id !== p.id);
                renderInspo();
            } else {
                btn.dataset.armed = '1'; btn.textContent = 'Tap again to delete';
                setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = 'Delete'; } }, 3000);
            }
        }
    });
    $('#lb-inspo-grid').addEventListener('change', async e => {
        const f = e.target.closest('[data-field]');
        const card = e.target.closest('.lb-card');
        if (!f || !card) return;
        const p = inspo.find(x => x.id === card.dataset.id);
        if (!p) return;
        if (f.dataset.field === 'caption') p.caption = f.value.trim();
        if (f.dataset.field === 'tags') p.tags = f.value.split(',').map(t => t.trim().toLowerCase()).filter(Boolean).slice(0, 6);
        try { await HP.store.put('inspo', p); } catch (err) { say("Couldn't save that change."); }
        if (f.dataset.field === 'tags') renderInspo();
    });
    $('#lb-view-close').addEventListener('click', () => $('#lb-view').close());

    async function addInspo(files) {
        let n = 0;
        for (const f of files) {
            if (!f.type || !f.type.startsWith('image/')) continue;
            try {
                const { src, w, h } = await HP.fileToImage(f, 1000);
                const p = { id: uid(), name: f.name.replace(/\.[^.]+$/, '').slice(0, 40) || 'Photo', caption: '', tags: [], src, w, h, t: Date.now() };
                inspo.unshift(p); n++;
                try { await HP.store.put('inspo', p); } catch (err) { say('This device is out of storage, so the photo will not be remembered next time.'); }
            } catch (err) { say('Could not read ' + f.name + '.'); }
        }
        if (n) { renderInspo(); say(n === 1 ? 'Photo added.' : n + ' photos added.'); }
    }
    $('#lb-file').addEventListener('change', e => { addInspo(Array.from(e.target.files)); e.target.value = ''; });
    const drop = $('#lb-drop');
    drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('is-over'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('is-over'));
    drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('is-over'); addInspo(Array.from(e.dataTransfer.files)); });

    /* ---------- start ---------- */
    (async () => {
        try { looks = (await HP.store.all('looks')).sort((a, b) => b.t - a.t); } catch (e) { looks = []; }
        try { inspo = (await HP.store.all('inspo')).sort((a, b) => b.t - a.t); } catch (e) { inspo = []; }
        renderLooks(); renderInspo();
        if (location.hash === '#inspiration') setTab('inspo');
    })();
})();