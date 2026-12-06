const $ = id => document.getElementById(id);
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
const XY = [[70,64],[38,64],[38,6],[70,6],[16,64],[54,34],[92,38],[84,18],[28,22],[60,10],[8,12],[8,28],[8,46],[52,56]];
let D;

const csv = async f => (await (await fetch("../data/" + f)).text()).trim().split(/\r?\n/).slice(1).map(l => l.split(","));

async function load() {
    const [l, r, c, f] = await Promise.all(["locations.csv", "routes.csv", "cafeterias.csv", "food.csv"].map(csv));

    D = {
        L: l.map(x => x[1]),
        R: r.map(x => x.map(Number)),
        C: c.map(x => ({ id: +x[0], n: x[1], loc: +x[2], h: x[3] })),
        F: f.map(x => ({ id: +x[0], n: x[1], c: x[2], p: +x[3], v: +x[4] }))
    };
}

const dist = (a, b) => {
    const r = D.R.find(x => (x[0] == a && x[1] == b) || (x[0] == b && x[1] == a));

    return r ? r[2] : 0;
};

function bfs(s, t) {
    const par = {}, seen = { [s]: 1 }, q = [s];

    while (q.length && !seen[t]) {
        const c = q.shift();

        for (let n = 1; n <= D.L.length; n++) {
            if (!seen[n] && dist(c, n) > 0) {
                seen[n] = 1;
                par[n] = c;
                q.push(n);
            }
        }
    }

    if (!seen[t]) {
        return null;
    }

    const p = [t];

    while (p[0] != s) {
        p.unshift(par[p[0]]);
    }

    return p;
}

function home() {
    $("gal").innerHTML = D.L.map(n => `<figure><img src="images/areas/${slug(n)}.jpg" alt="${n}" loading="lazy" onerror="this.parentNode.remove()"><figcaption>${n}</figcaption></figure>`).join("");
    $("cards").innerHTML = D.C.map(c => `<a class="card" href="cafe.html?id=${c.id}"><h3>${c.n}</h3><p>${D.L[c.loc - 1]} &middot; ${c.h}</p><p class="mut">${D.F.filter(f => f.v == c.id).length} items</p></a>`).join("");
}

function cafe() {
    const id = +new URLSearchParams(location.search).get("id");
    const c = D.C.find(x => x.id == id);

    if (!c) {
        $("cafe").textContent = "Cafe not found.";

        return;
    }

    document.title = c.n;

    const items = D.F.filter(f => f.v == id);
    const cats = [...new Set(items.map(f => f.c))];

    $("cafe").innerHTML = `<div class="stage" id="stage"><video id="vid" autoplay muted loop playsinline poster="images/cafe-${id}.jpg"><source src="videos/cafe-${id}.mp4" type="video/mp4"></video><div class="steam"><i></i><i></i><i></i></div><h1>${c.n}</h1></div>
<p>${D.L[c.loc - 1]} &middot; Open ${c.h} &middot; <a href="navigator.html?from=1&to=${c.loc}">Route from Main Gate</a></p>
<div class="row"><input id="q" placeholder="Search this menu"><select id="cat"><option value="">All categories</option>${cats.map(x => `<option>${x}</option>`).join("")}</select><select id="srt"><option value="">Menu order</option><option value="p">Price: low to high</option></select></div>
<div class="tw" id="menu"></div>`;

    const v = $("vid");

    v.onplaying = () => $("stage").classList.add("ok");
    v.querySelector("source").onerror = () => v.remove();

    const draw = () => {
        const k = $("q").value.trim().toLowerCase();
        const ct = $("cat").value;
        let r = items.filter(f => (!k || (f.n + " " + f.c).toLowerCase().includes(k)) && (!ct || f.c == ct));

        if ($("srt").value == "p") {
            r = r.slice().sort((a, b) => a.p - b.p);
        }

        $("menu").innerHTML = r.length
            ? `<table><tr><th>Item</th><th>Category</th><th>Rs.</th></tr>${r.map(f => `<tr><td>${f.n}</td><td>${f.c}</td><td>${f.p}</td></tr>`).join("")}</table>`
            : "<p class='mut'>No items found.</p>";
    };

    ["q", "cat", "srt"].forEach(i => $(i).oninput = draw);
    draw();
}

function nav() {
    const q = new URLSearchParams(location.search);

    ["a", "b"].forEach(i => $(i).innerHTML = D.L.map((n, k) => `<option value="${k + 1}">${n}</option>`).join(""));
    $("a").value = q.get("from") || 1;
    $("b").value = q.get("to") || 9;
    $("swap").onclick = () => {
        const t = $("a").value;

        $("a").value = $("b").value;
        $("b").value = t;
        show();
    };
    $("go").onclick = show;
    ["a", "b"].forEach(i => $(i).onchange = show);
    show();
}

function show() {
    const s = +$("a").value, t = +$("b").value;

    if (s == t) {
        $("res").innerHTML = "<p>You are already there.</p>";

        return;
    }

    const p = bfs(s, t);

    if (!p) {
        $("res").innerHTML = "<p>No route found between these places.</p>";

        return;
    }

    let d = 0;

    for (let i = 0; i < p.length - 1; i++) {
        d += dist(p[i], p[i + 1]);
    }

    const pt = x => XY[x - 1] || [50, 35];
    const path = "M" + p.map(x => pt(x).join(" ")).join(" L");
    const edges = D.R.map(r => `<line x1="${pt(r[0])[0]}" y1="${pt(r[0])[1]}" x2="${pt(r[1])[0]}" y2="${pt(r[1])[1]}" stroke="#c5ccc8" stroke-width=".6"/>`).join("");
    const nodes = D.L.map((n, i) => `<circle cx="${pt(i + 1)[0]}" cy="${pt(i + 1)[1]}" r="1.7" fill="${p.includes(i + 1) ? "#e2662d" : "#17604a"}"/><text x="${pt(i + 1)[0]}" y="${pt(i + 1)[1] + 4.6}" font-size="2.7" text-anchor="middle">${n}</text>`).join("");
    const here = D.C.filter(c => c.loc == t);

    $("res").innerHTML = `<div class="res"><div>
<h2 style="margin-top:0">${p.length - 1} connection${p.length > 2 ? "s" : ""}, about ${d} m</h2>
<p class="mut">Distances are estimated.</p>
<ol>${p.map(x => `<li>${D.L[x - 1]}</li>`).join("")}</ol>
${here.length ? `<p>Food here: ${here.map(c => `<a href="cafe.html?id=${c.id}">${c.n}</a>`).join(", ")}</p>` : ""}
<img class="dest" src="images/areas/${slug(D.L[t - 1])}.jpg" alt="" onerror="this.remove()">
</div>
<svg viewBox="-4 -2 108 74" role="img" aria-label="Campus graph">${edges}<path class="route" pathLength="1" d="${path}"/>${nodes}<circle r="2" fill="#e2662d" stroke="#fff" stroke-width=".5"><animateMotion dur="4s" repeatCount="indefinite" path="${path}"/></circle></svg></div>`;
}

load()
    .then(() => ({ home, cafe, nav })[document.body.dataset.page]())
    .catch(() => document.body.insertAdjacentHTML("afterbegin", "<p style='padding:20px'>Could not load the data files. Open this page with Live Server from the project folder.</p>"));