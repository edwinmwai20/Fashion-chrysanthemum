/* Play page: style roulette, guess the decade, fabric match. */
(() => {
    'use strict';
    const { $, $$, esc } = HP;
    const C = window.HPCloset;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const store = {
        get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
        set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
    };
    const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

    /* =====================================================================
       Style roulette
       ===================================================================== */
    const SEGMENTS = [
        ['One stripe', 'Wear exactly one stripe or check', 'citrus'],
        ['Opposites', 'Colour-block with two opposite colours', 'bold'],
        ['One colour', 'Go head to toe in one colour family', 'soft'],
        ['Hat or wrap', 'Add a head wrap or a hat', 'heritage'],
        ['Mix fabrics', 'Mix two different fabrics or patterns', 'earth'],
        ['Bold accessory', 'Make a statement with one bold accessory', 'studio'],
        ['Layer long', 'Layer something long over something short', 'mono'],
        ['Wax print', 'Try a wax print and keep everything else plain', 'heritage']
    ];
    const FILLS = ['#ffb81c', '#e4eaee', '#f3b8c6', '#a9ba9d', '#bfe0f0', '#f28c28', '#d4a29c', '#c9ced6'];
    const wheel = $('#pl-wheel');
    const seg = 360 / SEGMENTS.length;
    const pt = (deg, r) => [Math.cos(deg * Math.PI / 180) * r, Math.sin(deg * Math.PI / 180) * r];

    wheel.innerHTML = '<g id="pl-spinner">' + SEGMENTS.map((s, i) => {
        const a0 = i * seg, a1 = (i + 1) * seg, mid = a0 + seg / 2;
        const [x0, y0] = pt(a0, 100), [x1, y1] = pt(a1, 100);
        return `<path d="M0 0 L${x0.toFixed(2)} ${y0.toFixed(2)} A100 100 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z" fill="${FILLS[i]}" stroke="#0e1438" stroke-width="1.5"/>` +
               `<text transform="rotate(${mid}) translate(34 0)" dominant-baseline="middle" font-family="Big Shoulders Display, Arial Narrow, Impact, sans-serif" font-weight="800" font-size="11" fill="#0e1438">${esc(s[0])}</text>`;
    }).join('') + '<circle r="9" fill="#0e1438"/></g>';

    // shrink any label that would run past the rim, now and again once the web font has loaded
    const fitLabels = () => $$('#pl-wheel text').forEach(t => {
        t.setAttribute('font-size', '11');
        const len = t.getComputedTextLength();
        if (len > 62) t.setAttribute('font-size', (11 * 62 / len).toFixed(2));
    });
    fitLabels();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitLabels);

    const spinner = $('#pl-spinner');
    let rot = 0, spinning = false;
    spinner.style.transformOrigin = '0 0';
    spinner.style.transition = reduce ? 'none' : 'transform 4.2s cubic-bezier(.12,.7,.1,1)';

    function showResult(i) {
        const [, text, mood] = SEGMENTS[i];
        const pal = C.PALETTES[mood];
        const href = `Studio.html#challenge=${encodeURIComponent(text)}&mood=${mood}`;
        $('#pl-result').innerHTML = `
            <p class="pl-result-label">Your challenge</p>
            <p class="pl-result-text">${esc(text)}</p>
            <p class="pl-result-label">Your palette: ${esc(pal.name)}</p>
            <div class="pl-swatches">${pal.colours.map(c => `<span class="pl-sw" style="--c:${c}" title="${c}"></span>`).join('')}</div>
            <a class="hp-btn" href="${href}">Take it to the studio</a>`;
        spinning = false;
        $('#pl-spin').disabled = false;
    }
    $('#pl-spin').addEventListener('click', () => {
        if (spinning) return;
        spinning = true;
        $('#pl-spin').disabled = true;
        rot += 360 * 5 + Math.random() * 360;
        spinner.style.transform = `rotate(${rot}deg)`;
        // the pointer sits at the top (270 degrees in wheel coordinates)
        const done = () => {
            const theta = (((270 - rot) % 360) + 360) % 360;
            showResult(Math.floor(theta / seg));
        };
        if (reduce) done(); else setTimeout(done, 4300);
    });

    /* =====================================================================
       Guess the decade
       ===================================================================== */
    const DECADES = ['1920s', '1950s', '1960s', '1970s', '1980s', '1990s', '2000s'];
    const QUESTIONS = [
        ['Hemlines rose, waists dropped, and straight beaded dresses replaced the corset.', '1920s'],
        ['A famous 1947 collection brought back nipped waists and full skirts.', '1950s'],
        ['Mini skirts, shift dresses and bold geometric prints put youth culture first.', '1960s'],
        ['Bell-bottoms, bohemian prints, platform shoes and lots of denim.', '1970s'],
        ['Padded shoulders, saturated colour and big accessories meant ambition.', '1980s'],
        ['Slip dresses, clean tailoring and worn-in flannel pushed back against excess.', '1990s'],
        ['Low-rise jeans, denim on denim, tiny bags and visible logos.', '2000s']
    ];
    const dq = $('#dq-box');
    let dqOrder = [], dqI = 0, dqScore = 0;

    function dqStart() { dqOrder = shuffle(QUESTIONS); dqI = 0; dqScore = 0; dqAsk(); }
    function dqAsk() {
        if (dqI >= dqOrder.length) return dqEnd();
        const [text, answer] = dqOrder[dqI];
        const opts = shuffle([answer, ...shuffle(DECADES.filter(d => d !== answer)).slice(0, 3)]);
        dq.innerHTML = `
            <p class="pl-q-step">Question ${dqI + 1} of ${dqOrder.length}. Score: ${dqScore}</p>
            <h3 class="pl-q-text">${esc(text)}</h3>
            <ul class="pl-q-opts">${opts.map(o => `<li><button type="button" data-o="${o}">${o}</button></li>`).join('')}</ul>
            <p class="pl-q-feedback" id="dq-fb"></p>`;
    }
    function dqEnd() {
        const best = Math.max(+store.get('hp-best-decade') || 0, dqScore);
        store.set('hp-best-decade', String(best));
        dq.innerHTML = `
            <h3 class="pl-q-text">You got ${dqScore} of ${dqOrder.length}</h3>
            <p>Best score on this device: ${best} of ${dqOrder.length}.</p>
            <div class="st-row"><button type="button" class="hp-btn" id="dq-again">Play again</button>
            <a class="hp-btn hp-btn--ghost" href="Studio.html#challenge=${encodeURIComponent('Dress like your favourite decade')}">Dress like a decade in the studio</a></div>`;
    }
    dq.addEventListener('click', e => {
        if (e.target.id === 'dq-again') { dqStart(); return; }
        if (e.target.id === 'dq-next') { dqI++; dqAsk(); return; }
        const b = e.target.closest('[data-o]');
        if (!b || b.disabled) return;
        const answer = dqOrder[dqI][1];
        const right = b.dataset.o === answer;
        if (right) dqScore++;
        $$('[data-o]', dq).forEach(x => {
            x.disabled = true;
            if (x.dataset.o === answer) x.classList.add('is-right');
            else if (x === b) x.classList.add('is-wrong');
        });
        $('#dq-fb').innerHTML = (right ? 'Correct. ' : `Not quite. It was the ${answer}. `) +
            `<button type="button" class="hp-btn" id="dq-next">${dqI + 1 >= dqOrder.length ? 'See my score' : 'Next question'}</button>`;
        const next = $('#dq-next'); if (next) next.focus();
    });
    dqStart();

    /* =====================================================================
       Fabric match
       ===================================================================== */
    const FACES = [
        ['stripes', '#e85d8a', '#1a2570', 'pink stripes'],
        ['checks', '#a9ba9d', '#f4f1ea', 'green checks'],
        ['dots', '#ffb81c', '#1a2570', 'yellow dots'],
        ['wax', '#f28c28', '#1a2570', 'orange wax print'],
        ['chevron', '#7b3f8c', '#f4f1ea', 'purple chevron'],
        ['wax', '#1a2570', '#ffb81c', 'blue and gold wax print']
    ];
    const grid = $('#mm-grid'), status = $('#mm-status');
    let first = null, lock = false, moves = 0, matched = 0;

    function mmNew() {
        first = null; lock = false; moves = 0; matched = 0;
        const deck = shuffle([...FACES, ...FACES].map((f, i) => ({ f, id: i })));
        grid.innerHTML = deck.map((c, i) => {
            const [pat, c1, c2, name] = c.f;
            const pd = C.patternDefs('mm' + i, pat, c1, c2, 0.9);
            return `<button type="button" class="pl-card" data-name="${esc(name)}" aria-label="Card ${i + 1}, face down">
                <span class="pl-card-in">
                    <span class="pl-card-face pl-card-back" aria-hidden="true">C</span>
                    <span class="pl-card-face pl-card-front" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice"><defs>${pd.defs}</defs><rect width="100" height="100" fill="${pd.fill}"/></svg></span>
                </span></button>`;
        }).join('');
        status.textContent = 'Moves: 0';
    }
    const setFlip = (card, on, i) => {
        card.classList.toggle('is-flipped', on);
        const n = Array.from(grid.children).indexOf(card) + 1;
        card.setAttribute('aria-label', on ? `Card ${n}: ${card.dataset.name}` : `Card ${n}, face down`);
    };
    grid.addEventListener('click', e => {
        const card = e.target.closest('.pl-card');
        if (!card || lock || card.classList.contains('is-flipped') || card.classList.contains('is-matched')) return;
        setFlip(card, true);
        if (!first) { first = card; return; }
        moves++;
        status.textContent = 'Moves: ' + moves;
        if (first.dataset.name === card.dataset.name) {
            first.classList.add('is-matched'); card.classList.add('is-matched');
            first = null; matched++;
            if (matched === FACES.length) {
                const best = Math.min(+store.get('hp-best-memory') || 999, moves);
                store.set('hp-best-memory', String(best));
                status.textContent = `Done in ${moves} moves. Best on this device: ${best}.`;
            }
        } else {
            lock = true;
            const a = first; first = null;
            setTimeout(() => { setFlip(a, false); setFlip(card, false); lock = false; }, reduce ? 500 : 850);
        }
    });
    $('#mm-new').addEventListener('click', mmNew);
    mmNew();
})();