/* The closet: original vector garments, fabrics and palettes.
   Everything here is drawn in code, so there are no licence worries. */
(() => {
    'use strict';

    const SEAM = 'rgba(14,20,56,.38)';

    /* ---------- fabrics (patterns) ---------- */
    const PATTERNS = [
        ['solid', 'Solid'], ['stripes', 'Stripes'], ['checks', 'Checks'],
        ['dots', 'Dots'], ['wax', 'Wax print'], ['chevron', 'Chevron']
    ];

    function patternDefs(id, pat, c1, c2, ps = 1) {
        const pid = 'p-' + id;
        const tf = `patternTransform="scale(${ps})"`;
        const open = (w, h) => `<pattern id="${pid}" width="${w}" height="${h}" patternUnits="userSpaceOnUse" ${tf}>`;
        switch (pat) {
            case 'stripes':
                return { fill: `url(#${pid})`, defs: `${open(16, 16)}<rect width="16" height="16" fill="${c1}"/><rect width="16" height="6" fill="${c2}"/></pattern>` };
            case 'checks':
                return { fill: `url(#${pid})`, defs: `${open(26, 26)}<rect width="26" height="26" fill="${c1}"/><rect width="26" height="11" fill="${c2}" opacity=".55"/><rect width="11" height="26" fill="${c2}" opacity=".55"/></pattern>` };
            case 'dots':
                return { fill: `url(#${pid})`, defs: `${open(20, 20)}<rect width="20" height="20" fill="${c1}"/><circle cx="10" cy="10" r="3.8" fill="${c2}"/></pattern>` };
            case 'wax':
                return { fill: `url(#${pid})`, defs: `${open(56, 56)}<rect width="56" height="56" fill="${c1}"/><circle cx="28" cy="28" r="24" fill="${c2}"/><circle cx="28" cy="28" r="17" fill="${c1}"/><circle cx="28" cy="28" r="10" fill="${c2}"/><circle cx="28" cy="28" r="4" fill="${c1}"/><circle cx="0" cy="0" r="10" fill="${c2}"/><circle cx="56" cy="0" r="10" fill="${c2}"/><circle cx="0" cy="56" r="10" fill="${c2}"/><circle cx="56" cy="56" r="10" fill="${c2}"/><circle cx="0" cy="0" r="4" fill="${c1}"/><circle cx="56" cy="0" r="4" fill="${c1}"/><circle cx="0" cy="56" r="4" fill="${c1}"/><circle cx="56" cy="56" r="4" fill="${c1}"/></pattern>` };
            case 'chevron':
                return { fill: `url(#${pid})`, defs: `${open(28, 18)}<rect width="28" height="18" fill="${c1}"/><path d="M0 9 L14 0 L28 9 L28 15 L14 6 L0 15 Z" fill="${c2}"/></pattern>` };
            default:
                return { fill: c1, defs: '' };
        }
    }

    /* ---------- drawing helpers ---------- */
    const P = (d, fill) => `<path d="${d}" fill="${fill}" stroke="${SEAM}" stroke-width="2" stroke-linejoin="round"/>`;
    const L = (d, col, w = 3) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const Ci = (cx, cy, r, fill) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${SEAM}" stroke-width="1.5"/>`;
    const pair = inner => inner + `<g transform="translate(98 0) scale(-1 1)">${inner}</g>`;

    /* ---------- the mannequin (viewBox 0 -14 220 344) ---------- */
    const MANNEQUIN_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -14 220 344" width="100%" height="100%"><g fill="#c9ced6"><ellipse cx="100" cy="17" rx="14" ry="16"/><rect x="94" y="28" width="12" height="14"/><path d="M72 38 H128 L146 66 L142 200 H58 L54 66 Z"/><rect x="66" y="198" width="22" height="108"/><rect x="112" y="198" width="22" height="108"/><path d="M52 66 L30 196 L48 200 L62 104 Z"/><path d="M148 66 L170 196 L152 200 L138 104 Z"/></g></svg>`;
    const MS = 360 / 220;                 // mannequin units -> stage pixels
    const M0 = { x: 120, y: 110 };        // where the mannequin's top-left sits on the 600x800 stage

    /* ---------- garments ---------- */
    const G = {};
    // add(key, label, category, viewBox[w,h], width in mannequin units, centre [x,y] in mannequin units, default colours, draw)
    const add = (key, label, cat, vb, mw, at, c, draw) => { G[key] = { key, label, cat, vb, mw, at, c, draw }; };

    /* Tops */
    add('tee', 'T-shirt', 'Tops', [200, 190], 124, [100, 100], ['#f4f1ea', '#1a2570'], (B, T) =>
        P('M60 8 Q100 32 140 8 L196 44 L172 86 L152 74 L152 186 L48 186 L48 74 L28 86 L4 44 Z', B) +
        L('M62 10 Q100 36 138 10', T, 7));
    add('shirt', 'Button shirt', 'Tops', [200, 230], 128, [100, 114], ['#bfe0f0', '#1a2570'], (B, T) =>
        P('M58 8 L84 14 L100 30 L116 14 L142 8 L196 52 L176 100 L154 86 L154 226 L46 226 L46 86 L24 100 L4 52 Z', B) +
        P('M84 14 L100 30 L88 42 L68 24 Z', T) + P('M116 14 L100 30 L112 42 L132 24 Z', T) +
        L('M100 32 V226', SEAM, 2) + Ci(100, 70, 3, T) + Ci(100, 110, 3, T) + Ci(100, 150, 3, T) + Ci(100, 190, 3, T));
    add('crop', 'Crop top', 'Tops', [200, 120], 112, [100, 78], ['#ffb81c', '#1a2570'], (B, T) =>
        P('M64 8 Q100 30 136 8 L192 36 L172 70 L152 60 L152 116 L48 116 L48 60 L28 70 L8 36 Z', B) +
        L('M66 10 Q100 34 134 10', T, 6));
    add('hoodie', 'Hoodie', 'Tops', [200, 230], 134, [100, 117], ['#8e9aa6', '#e85d8a'], (B, T) =>
        P('M58 14 L84 20 L116 20 L142 14 L198 58 L186 168 L156 162 L154 226 L46 226 L44 162 L14 168 L2 58 Z', B) +
        P('M70 16 Q100 -8 130 16 Q120 46 100 52 Q80 46 70 16 Z', T) +
        L('M90 52 V86 M110 52 V86', '#fff', 3) +
        `<path d="M64 162 H136 L142 204 H58 Z" fill="none" stroke="${SEAM}" stroke-width="2"/>`);

    /* Layers */
    add('blazer', 'Blazer', 'Layers', [200, 250], 132, [100, 122], ['#f3b8c6', '#7a3b52'], (B, T) =>
        P('M26 74 L4 232 L36 240 L48 128 Z', B) + P('M174 74 L196 232 L164 240 L152 128 Z', B) +
        `<path d="M84 14 L116 14 L100 120 Z" fill="#f6f2ea"/>` +
        P('M54 8 L84 14 L100 120 L100 244 L38 244 L26 74 Z', B) + P('M146 8 L116 14 L100 120 L100 244 L162 244 L174 74 Z', B) +
        P('M84 14 L100 120 L66 62 Z', T) + P('M116 14 L100 120 L134 62 Z', T) +
        Ci(92, 170, 3.5, T) + Ci(108, 170, 3.5, T));
    add('bomber', 'Bomber jacket', 'Layers', [200, 190], 128, [100, 101], ['#2f7d5b', '#f4f1ea'], (B, T) =>
        P('M56 8 L84 14 L116 14 L144 8 L198 52 L188 150 L160 144 L158 176 L42 176 L40 144 L12 150 L2 52 Z', B) +
        P('M84 14 Q100 36 116 14 L112 8 Q100 22 88 8 Z', T) + P('M42 164 H158 V182 H42 Z', T) +
        P('M12 150 L40 144 L42 160 L14 166 Z', T) + P('M188 150 L160 144 L158 160 L186 166 Z', T) +
        L('M100 30 V176', SEAM, 2));
    add('coat', 'Long coat', 'Layers', [220, 380], 138, [100, 159], ['#c9a27e', '#5a3a22'], (B, T) =>
        P('M28 80 L6 290 L40 298 L54 140 Z', B) + P('M192 80 L214 290 L180 298 L166 140 Z', B) +
        P('M62 8 L92 16 L108 372 L38 372 L28 80 Z', B) + P('M158 8 L128 16 L112 372 L182 372 L192 80 Z', B) +
        P('M92 16 L108 150 L70 80 Z', T) + P('M128 16 L112 150 L150 80 Z', T) +
        P('M40 172 H180 V188 H40 Z', T));

    /* Bottoms */
    add('trousers', 'Trousers', 'Bottoms', [160, 176], 98, [100, 252], ['#2c2c30', '#e85d8a'], (B, T) =>
        P('M8 6 H152 L142 170 H92 L80 70 L68 170 H18 Z', B) + P('M8 6 H152 V22 H8 Z', T));
    add('widelegs', 'Wide-leg trousers', 'Bottoms', [180, 176], 110, [100, 252], ['#7f93a1', '#1a2570'], (B, T) =>
        P('M12 6 H168 L178 170 H96 L90 64 L84 170 H2 Z', B) + P('M12 6 H168 V22 H12 Z', T));
    add('shorts', 'Shorts', 'Bottoms', [160, 100], 98, [100, 229], ['#2f4bd0', '#f4f1ea'], (B, T) =>
        P('M8 6 H152 L146 94 H92 L80 36 L68 94 H14 Z', B) + P('M8 6 H152 V20 H8 Z', T));
    add('miniskirt', 'Mini skirt', 'Bottoms', [180, 90], 106, [100, 225], ['#e85d8a', '#1a2570'], (B, T) =>
        P('M26 6 H154 L176 84 H4 Z', B) + P('M26 6 H154 V18 H26 Z', T));
    add('midiskirt', 'Midi skirt', 'Bottoms', [180, 190], 118, [100, 260], ['#a9ba9d', '#4a5d44'], (B, T) =>
        P('M26 6 H154 L178 184 H2 Z', B) + P('M26 6 H154 V20 H26 Z', T) +
        L('M60 22 L40 180 M90 22 V184 M120 22 L140 180', SEAM, 2));

    /* Dresses */
    add('aline', 'A-line dress', 'Dresses', [200, 310], 130, [100, 140], ['#e85d8a', '#ffb81c'], (B, T) =>
        P('M62 8 Q100 36 138 8 L158 40 L148 104 L198 304 H2 L52 104 L42 40 Z', B) + P('M50 98 H150 V112 H50 Z', T));
    add('slip', 'Slip dress', 'Dresses', [160, 320], 100, [100, 140], ['#7b3f8c', '#d4a29c'], (B, T) =>
        L('M44 34 L52 2 M116 34 L108 2', T, 5) +
        P('M44 34 Q80 54 116 34 L122 74 L130 134 L154 314 H6 L30 134 L38 74 Z', B));

    /* Shoes (a pair each) */
    add('sneakers', 'Sneakers', 'Shoes', [100, 34], 100, [100, 311], ['#f4f1ea', '#e85d8a'], (B, T) =>
        pair(P('M2 10 Q2 3 10 3 H30 Q46 6 46 20 V26 H2 Z', B) + P('M2 24 H46 V30 Q46 32 44 32 H4 Q2 32 2 30 Z', T)));
    add('boots', 'Boots', 'Shoes', [100, 84], 100, [100, 280], ['#5a3a22', '#2c2c30'], (B, T) =>
        pair(P('M10 2 H36 V46 L46 54 V74 Q46 78 40 78 H6 Q2 78 2 74 V56 L10 48 Z', B) + P('M2 74 H46 V82 H2 Z', T)));
    add('heels', 'Heels', 'Shoes', [100, 42], 100, [100, 313], ['#c8362b', '#2c2c30'], (B, T) =>
        pair(P('M4 6 H30 Q46 8 46 22 Q46 30 40 30 H8 Q2 30 2 24 Z', B) + P('M32 30 H37 V41 H32 Z', T)));
    add('sandals', 'Sandals', 'Shoes', [100, 34], 100, [100, 311], ['#d9a521', '#5a3a22'], (B, T) =>
        pair(P('M2 22 Q2 18 8 18 H44 Q46 18 46 22 V30 H2 Z', T) + P('M8 18 L12 6 H36 L40 18 Z', B)));

    /* Bags */
    add('tote', 'Tote bag', 'Bags', [120, 130], 50, [170, 170], ['#c9a27e', '#5a3a22'], (B, T) =>
        L('M34 40 C34 -2 86 -2 86 40', T, 6) + P('M6 38 H114 L106 126 H14 Z', B));
    add('handbag', 'Handbag', 'Bags', [140, 110], 46, [172, 178], ['#8c2f28', '#ffb81c'], (B, T) =>
        L('M44 28 C44 -2 96 -2 96 28', T, 5) +
        P('M6 30 Q6 20 18 20 H122 Q134 20 134 30 V96 Q134 106 122 106 H18 Q6 106 6 96 Z', B) +
        P('M6 44 H134 V30 Q134 20 122 20 H18 Q6 20 6 30 Z', T) + Ci(70, 50, 5, '#fff'));
    add('clutch', 'Clutch', 'Bags', [110, 64], 42, [24, 208], ['#1a2570', '#ffb81c'], (B, T) =>
        P('M6 14 Q6 8 14 8 H96 Q104 8 104 14 V54 Q104 60 96 60 H14 Q6 60 6 54 Z', B) +
        P('M6 14 L55 38 L104 14 Q104 8 96 8 H14 Q6 8 6 14 Z', T));

    /* Hats */
    add('beanie', 'Beanie', 'Hats', [120, 86], 38, [100, 3], ['#e85d8a', '#f4f1ea'], (B, T) =>
        P('M8 72 Q8 8 60 8 Q112 8 112 72 Z', B) + P('M4 58 H116 V78 H4 Z', T) + Ci(60, 6, 9, T));
    add('cap', 'Cap', 'Hats', [150, 80], 48, [104, 4], ['#2f4bd0', '#f4f1ea'], (B, T) =>
        P('M18 72 Q18 6 72 6 Q116 6 116 72 Z', B) + P('M64 62 H146 Q150 78 126 78 H64 Z', T) + Ci(72, 6, 5, T));
    add('widehat', 'Wide-brim hat', 'Hats', [200, 70], 88, [100, 6], ['#d9b779', '#5a3a22'], (B, T) =>
        `<ellipse cx="100" cy="44" rx="96" ry="18" fill="${B}" stroke="${SEAM}" stroke-width="2"/>` +
        P('M62 42 Q62 4 100 4 Q138 4 138 42 Z', B) + P('M62 32 H138 V44 H62 Z', T));
    add('headwrap', 'Head wrap', 'Hats', [170, 120], 72, [100, -1], ['#ffb81c', '#1a2570'], (B, T) =>
        P('M8 92 Q4 30 56 20 Q90 -4 130 16 Q166 30 162 92 Q86 112 8 92 Z', B) +
        L('M20 80 Q80 56 150 76', SEAM, 3) + L('M30 52 Q90 30 140 50', SEAM, 3) +
        P('M112 26 Q166 -2 164 44 Q140 52 112 26 Z', T));

    /* Extras */
    add('sunglasses', 'Sunglasses', 'Extras', [150, 50], 44, [100, 18], ['#2c2c30', '#1a2570'], (B, T) =>
        `<path d="M6 8 H62 V30 Q62 44 48 44 H20 Q6 44 6 30 Z" fill="${T}" opacity=".9" stroke="${B}" stroke-width="4" stroke-linejoin="round"/>` +
        `<path d="M144 8 H88 V30 Q88 44 102 44 H130 Q144 44 144 30 Z" fill="${T}" opacity=".9" stroke="${B}" stroke-width="4" stroke-linejoin="round"/>` +
        L('M62 16 Q75 8 88 16', B, 4));
    add('scarf', 'Scarf', 'Extras', [150, 120], 58, [100, 52], ['#c8362b', '#f4f1ea'], (B, T) =>
        P('M6 22 Q75 -8 144 22 L130 52 Q75 28 20 52 Z', B) + P('M70 40 L112 46 L104 116 L60 108 Z', B) +
        P('M62 90 L106 96 L104 116 L60 108 Z', T));
    add('belt', 'Belt', 'Extras', [150, 26], 94, [100, 128], ['#5a3a22', '#d9a521'], (B, T) =>
        P('M0 4 H150 V22 H0 Z', B) + P('M62 0 H88 V26 H62 Z', T) + `<rect x="70" y="7" width="10" height="12" fill="none" stroke="${B}" stroke-width="2"/>`);
    add('necklace', 'Necklace', 'Extras', [100, 76], 38, [100, 54], ['#d9a521', '#e85d8a'], (B, T, c1) =>
        L('M10 6 Q50 84 90 6', c1, 4) + Ci(50, 56, 9, T));
    add('hoops', 'Hoop earrings', 'Extras', [110, 60], 44, [100, 28], ['#d9a521', '#e85d8a'], (B, T, c1) =>
        `<circle cx="22" cy="30" r="16" fill="none" stroke="${c1}" stroke-width="5"/><circle cx="88" cy="30" r="16" fill="none" stroke="${c1}" stroke-width="5"/>`);

    const CATS = ['Tops', 'Layers', 'Bottoms', 'Dresses', 'Shoes', 'Bags', 'Hats', 'Extras'];
    // drawing order: lower numbers sit underneath
    const RANK = { Bottoms: 1, Dresses: 2, Tops: 3, Layers: 4, Shoes: 5, Bags: 6, Extras: 7, Hats: 8 };

    /* ---------- palettes (match the moods on the home page) ---------- */
    const PALETTES = {
        soft:     { name: 'Soft tailoring',   colours: ['#f3b8c6', '#a9ba9d', '#d9d4c7', '#7a3b52'] },
        citrus:   { name: 'Citrus & stripes', colours: ['#f28c28', '#fff1dc', '#1f2f4a', '#ffb81c'] },
        earth:    { name: 'Earth tones',      colours: ['#c9a27e', '#d4a29c', '#b5603c', '#7f93a1'] },
        studio:   { name: 'Studio contrast',  colours: ['#6e7260', '#efe5cf', '#7a5233', '#2c2c30'] },
        heritage: { name: 'African glance',   colours: ['#d9a521', '#1f6b4d', '#8c2f28', '#1d2a6b'] },
        bold:     { name: 'Bold and bright',  colours: ['#e85d8a', '#2f4bd0', '#ffb81c', '#1a2570'] },
        mono:     { name: 'All neutrals',     colours: ['#2c2c30', '#f4f1ea', '#8a8f96', '#c9ced6'] }
    };

    /* ---------- svg for one item. size = px for width/height, or '100%' ---------- */
    function svgMarkup(it, size = '100%') {
        const g = G[it.type];
        if (!g) return '';
        const pd = patternDefs(it.id || ('x' + it.type), it.pat || 'solid', it.c1, it.c2, it.ps || 1);
        const wh = typeof size === 'number' ? `width="${size}" height="${Math.round(size * g.vb[1] / g.vb[0])}"` : 'width="100%" height="100%"';
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${g.vb[0]} ${g.vb[1]}" ${wh} overflow="visible"><defs>${pd.defs}</defs>${g.draw(pd.fill, it.c2, it.c1, it.c2)}</svg>`;
    }

    window.HPCloset = { G, CATS, RANK, PATTERNS, PALETTES, MANNEQUIN_SVG, MS, M0, svgMarkup, patternDefs };
})();