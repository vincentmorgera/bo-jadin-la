// build-calendar.js — pré-rend le calendrier (grille, dispos, tarifs) dans public/index.html
process.env.TZ = "America/Guadeloupe";
const fs = require("fs");
const DIR = "public", PAGE = `${DIR}/index.html`, MAX_MONTHS_AHEAD = 6;

const read = f => { try { return JSON.parse(fs.readFileSync(`${DIR}/data/${f}`, "utf8")); } catch { return {}; } };
const data = read("bookings.json"), man = read("manual.json"), tar = read("tarifs.json");
const T = { nightly: 56, periods: [], taxPerPersonNight: 2, cleaning: 0, minNights: 1, ...(tar.nightly ? tar : {}) };

const pad = n => String(n).padStart(2, "0");
const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const priceOf = k => (T.periods || []).find(p => k >= p.from && k <= p.to)?.nightly ?? T.nightly;
const today = new Date(), todayKey = key(today);

/* Règles métier (identiques à l'ancien app.js) */
const busy = new Set(), notes = new Map();
const nights = (from, toExcl, fn) => { for (let d = parse(from); key(d) < toExcl; d = addDays(d, 1)) fn(key(d)); };
const block = list => list.forEach(({ start, end, note }) => nights(start, end, k => { busy.add(k); if (note) notes.set(k, note); }));
block(data.bookings || []);                                   // Airbnb
(man.open || []).forEach(({ from, to, note }) =>              // rouvert sur le site uniquement (to inclus)
    nights(from, key(addDays(parse(to), 1)), k => { busy.delete(k); if (note) notes.set(k, note); }));
block(man.bookings || []);                                    // blocages manuels (prioritaires)

/* HTML */
const month = (first, i) => {
    const n = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(), off = (first.getDay() + 6) % 7;
    let h = `<div class="month" data-m="${key(first).slice(0, 7)}"${i > 1 ? " hidden" : ""}>\n`
        + `<h3>${first.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}</h3>\n<div class="grid">`
        + ["L", "M", "M", "J", "V", "S", "D"].map(x => `<div class="wd">${x}</div>`).join("")
        + '<div class="empty"></div>'.repeat(off) + "\n";
    for (let d = 1; d <= n; d++) {
        const k = key(new Date(first.getFullYear(), first.getMonth(), d));
        const past = k < todayKey, booked = !past && busy.has(k), note = !past && notes.get(k);
        const c = ["d", past && "past", booked && "booked", k === todayKey && "today", note && "has-note"].filter(Boolean);
        const free = !past && !booked;
        h += `<button type="button" class="${c.join(" ")}" data-k="${k}"${free ? ` data-p="${priceOf(k)}"` : ""}`
            + `${note ? ` title="${esc(note)}"` : ""}>${d}${free ? `<small>${priceOf(k)} €</small>` : ""}</button>\n`;
    }
    return h + "</div></div>";
};

const months = Array.from({ length: MAX_MONTHS_AHEAD + 1 }, (_, i) => month(new Date(today.getFullYear(), today.getMonth() + i, 1), i));
const grid = `<div class="months" id="months" data-tax="${T.taxPerPersonNight}" data-cleaning="${T.cleaning || 0}" data-min="${T.minNights || 1}">\n${months.join("\n")}\n</div>`;
const updated = data.updated ? "Dernière modification du calendrier le "
    + new Date(data.updated).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" }) : "";

const put = (html, tag, content) => {
    const re = new RegExp(`(<!--${tag}-->)[\\s\\S]*?(<!--/${tag}-->)`);
    if (!re.test(html)) throw new Error(`Marqueur <!--${tag}--> absent de ${PAGE}`);
    return html.replace(re, (_, s, e) => s + content + e);
};
let html = fs.readFileSync(PAGE, "utf8");
html = put(html, "C:months", grid);
html = put(html, "C:updated", esc(updated));
fs.writeFileSync(PAGE, html);
console.log(`Calendrier généré : ${months.length} mois à partir de ${todayKey}`);