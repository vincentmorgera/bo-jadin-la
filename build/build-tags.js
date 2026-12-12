const fs = require('fs');

const r = JSON.parse(fs.readFileSync('public/data/reviews.json', 'utf8'));
const esc = s => String(s ?? '').replace(/[&<>"]/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fr = v => String(v).replace('.', ',');
const monthFr = d => /^\d{4}-\d{2}/.test(d)
    ? new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, 1)
        .toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
    : d;
const srcName = s => String(s || '').toLowerCase() === 'google' ? 'Google' : 'Airbnb';

const list = (r.testimonials || []).slice()
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

const total = (r.count || 0) + ((r.google || {}).count || 0);
const parts = {
    rating: r.rating ? `<span class="rate">${fr(r.rating)} ★ <small>${total} avis Airbnb et Google</small></span>` : '',
    tags: (r.tags || []).map(t => `<span>${esc(t)}</span>`).join(''),
    quotes: list.map((t, i) =>
        `<blockquote${i >= 3 ? ' hidden' : ''}><div class="rev-text">“${esc(t.text)}”</div>` +
        `<cite>${esc(t.author)}${t.date ? ' · ' + esc(monthFr(t.date)) : ''} · ${srcName(t.source)}</cite></blockquote>`
    ).join('\n')
};

let page = fs.readFileSync('public/index.html', 'utf8');
for (const [k, html] of Object.entries(parts)) {
    page = page.replace(
        new RegExp(`<!--R:${k}-->[\\s\\S]*?<!--/R:${k}-->`),
        () => `<!--R:${k}-->${html}<!--/R:${k}-->`
    );
}
if (list.length) {
    page = page.replace('<section id="avis" class="wrap reveal" hidden>', '<section id="avis" class="wrap reveal">');
}
fs.writeFileSync('public/index.html', page);