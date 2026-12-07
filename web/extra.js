const AL = { library: 9, masjid: 10, parking: 5, gym: 11, gymnasium: 11, "sports room": 11, futsal: 12, badminton: 13, basketball: 14, volleyball: 14, throwball: 14, ee: 7, "ee building": 7, "ee block": 7, "block 1": 6, "block 2": 7, "block 3": 8 };
const WD = {
    help: "help,madad,examples",
    route: "route,path,rasta,raasta,directions,navigate,reach,how to go,how to get,jana,jaana,pohanchna",
    price: "price,prices,cost,rs,pkr,rupees,under,below,within,cheap,cheaper,cheapest,sasta,sasti,budget,kitne,kitna,kam",
    cheap: "cheap,cheaper,cheapest,sasta,sasti",
    cafe: "cafe,cafes,cafeteria,cafeterias,canteen,canteens,stall,stalls",
    food: "food,menu,eat,hungry,khana,khane,bhook",
    stop: "and,the,for,from,with,can,how,get,are,you,all,any,hai,hain,aur,kya,show,list,find,where,near,kahan,milegi,milta,mujhe,main,food,khana,menu,cafe,cafeteria,canteen,price,under,below,cheap,sasta,kitne,what,when,which,that,this"
};
const EX = ["biryani price", "food under 150", "cheap food", "show cafeterias", "badr canteen menu", "where is the library", "route from Main Gate to Mosque", "biryani kahan milegi", "sasta khana", "main gate se library tak"];
let mem = { f: [], c: [], l: [] };

Object.keys(WD).forEach(k => {
    WD[k] = WD[k].split(",");
});

function favGet() {
    try {
        return Object.assign({ f: [], c: [], l: [] }, JSON.parse(localStorage.getItem("fnFav")));
    } catch (e) {
        return mem;
    }
}

function favSet(v) {
    mem = v;

    try {
        localStorage.setItem("fnFav", JSON.stringify(v));
    } catch (e) {
    }
}

function star(k, id) {
    const on = favGet()[k].includes(id);

    return `<button class="star${on ? " on" : ""}" data-k="${k}" data-id="${id}" aria-label="Favorite">${on ? "★" : "☆"}</button>`;
}

document.addEventListener("click", e => {
    const b = e.target.closest(".star");

    if (!b) {
        return;
    }

    const v = favGet(), k = b.dataset.k, id = +b.dataset.id, i = v[k].indexOf(id);

    if (i < 0) {
        v[k].push(id);
    }
    else {
        v[k].splice(i, 1);
    }

    favSet(v);
    b.classList.toggle("on", i < 0);
    b.textContent = i < 0 ? "★" : "☆";

    if (document.body.dataset.page == "fav") {
        fav();
    }
});

const cafeName = v => (D.C.find(c => c.id == v) || { n: "?" }).n;
const has = (q, w) => (" " + q + " ").includes(" " + w + " ");
const anyW = (q, k) => WD[k].some(w => has(q, w));
const fmatch = (f, t) => (f.n + " " + f.c).toLowerCase().includes(t);
const norm = t => t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const num = q => q.split(" ").map(Number).find(x => x >= 10) || 0;
const term = q => q.split(" ").find(t => t.length >= 3 && !WD.stop.includes(t) && D.F.some(f => fmatch(f, t))) || "";

function places(q) {
    const found = {}, pad = " " + q + " ";

    D.L.forEach((n, i) => {
        const p = pad.indexOf(" " + n.toLowerCase() + " ");

        if (p >= 0) {
            found[i + 1] = p;
        }
    });

    Object.keys(AL).forEach(a => {
        const p = pad.indexOf(" " + a + " ");

        if (p >= 0 && !(AL[a] in found && found[AL[a]] <= p)) {
            found[AL[a]] = p;
        }
    });

    return Object.keys(found).map(Number).sort((x, y) => found[x] - found[y]).map(id => ({ id: id, pos: found[id] }));
}

function ftable(items, note) {
    if (!items.length) {
        return "<p class='mut'>No matching items found.</p>";
    }

    return (note || "") + `<div class="tw"><table><tr><th></th><th>Item</th><th>Category</th><th>Rs.</th><th>Where</th></tr>${items.map(f => `<tr><td>${star("f", f.id)}</td><td>${f.n}</td><td>${f.c}</td><td>${f.p}</td><td>${cafeName(f.v)}</td></tr>`).join("")}</table></div>`;
}

function menuHTML(c) {
    return `<h2>${c.n}</h2><p class="mut">${D.L[c.loc - 1]} &middot; ${c.h} &middot; <a href="cafe.html?id=${c.id}">Open page</a></p>` + ftable(D.F.filter(f => f.v == c.id));
}

function routeHTML(s, t) {
    if (s == t) {
        return `<p>You are already at <b>${D.L[s - 1]}</b>.</p>`;
    }

    const p = bfs(s, t);

    if (!p) {
        return `<p>No route found between ${D.L[s - 1]} and ${D.L[t - 1]}.</p>`;
    }

    let d = 0;

    for (let i = 0; i < p.length - 1; i++) {
        d += dist(p[i], p[i + 1]);
    }

    return `<p><b>${D.L[s - 1]}</b> to <b>${D.L[t - 1]}</b>: <span class="hot">${p.length - 1} connection${p.length > 2 ? "s" : ""}, about ${d} m</span> (estimated)</p><ol>${p.map(x => `<li>${D.L[x - 1]}</li>`).join("")}</ol><p><a href="navigator.html?from=${s}&to=${t}">See it on the map</a></p>`;
}

function intent(q) {
    if (!q) {
        return "unknown request";
    }

    if (anyW(q, "help")) {
        return "help";
    }

    if (anyW(q, "route") || (has(q, "from") && has(q, "to")) || (has(q, "se") && has(q, "tak"))) {
        return "route help";
    }

    const pl = places(q);

    if (anyW(q, "price") || (num(q) && !pl.length)) {
        return "price search";
    }

    if (anyW(q, "cafe")) {
        return "cafeteria search";
    }

    if (pl.length) {
        return "location search";
    }

    if (term(q) || anyW(q, "food")) {
        return "food search";
    }

    return "unknown request";
}

function answer(raw) {
    const q = norm(raw);

    if (!q) {
        return "<p>Please type a question. Try help.</p>";
    }

    const it = intent(q), pl = places(q);
    const head = `<p class="mut">Understood: <b>${it}</b></p>`;

    if (it == "help") {
        return head + "<p>Try: <i>biryani price</i>, <i>food under 150</i>, <i>cheap food</i>, <i>show cafeterias</i>, <i>badr canteen menu</i>, <i>where is the library</i>, <i>route from Main Gate to Mosque</i>.</p><p>Roman Urdu: <i>biryani kahan milegi</i>, <i>sasta khana</i>, <i>biryani kitne ka hai</i>, <i>main gate se library tak</i>.</p>";
    }

    if (it == "route help") {
        if (pl.length < 2) {
            return head + "<p>I need two places. Try: route from Main Gate to Library</p>";
        }

        let s = pl[0], e = pl[1];
        const fp = (" " + q + " ").indexOf(" from ");

        if (fp >= 0 && s.pos < fp) {
            [s, e] = [e, s];
        }

        return head + routeHTML(s.id, e.id);
    }

    if (it == "price search") {
        let b = num(q), note = "";
        const t = term(q);

        if (!b && anyW(q, "cheap")) {
            b = 100;
            note = "<p class='mut'>Cheap means Rs. 100 or less.</p>";
        }

        return head + ftable(D.F.filter(f => b ? (f.p <= b && (!t || fmatch(f, t))) : (t && fmatch(f, t))), note);
    }

    if (it == "cafeteria search") {
        const hit = D.C.filter(c => has(q, c.n.toLowerCase()));

        return head + (hit.length ? hit.map(menuHTML).join("") : `<div class="cards">${D.C.map(c => `<a class="card" href="cafe.html?id=${c.id}"><h3>${c.n}</h3><p>${D.L[c.loc - 1]} &middot; ${c.h}</p></a>`).join("")}</div>`);
    }

    if (it == "location search") {
        const id = pl[0].id;
        const near = D.L.map((n, i) => i + 1).filter(i => i != id && dist(id, i) > 0).map(i => D.L[i - 1]);

        return head + `<p>Found: <b>${D.L[id - 1]}</b> ${star("l", id)}</p><p>Directly connected to: ${near.join(", ") || "nothing listed"}</p>`;
    }

    if (it == "food search") {
        const t = term(q);

        return head + ftable(t ? D.F.filter(f => fmatch(f, t)) : D.F);
    }

    return head + "<p>Sorry, I did not understand that. I only know a small set of English and Roman Urdu phrases. Type help for examples.</p>";
}

function assist() {
    $("ac").innerHTML = EX.map(x => `<button>${x}</button>`).join("");
    $("ac").onclick = e => {
        if (e.target.tagName == "BUTTON") {
            $("aq").value = e.target.textContent;
            $("ag").click();
        }
    };
    $("ag").onclick = () => {
        $("out").innerHTML = answer($("aq").value);
    };
    $("aq").onkeydown = e => {
        if (e.key == "Enter") {
            $("ag").click();
        }
    };
}

function fav() {
    const v = favGet(), foods = D.F.filter(f => v.f.includes(f.id));
    let h = "";

    if (foods.length) {
        h += "<h2>Food</h2>" + ftable(foods);
    }

    if (v.c.length) {
        h += "<h2>Cafes</h2><div class='cards'>" + v.c.map(id => {
            const c = D.C.find(x => x.id == id);

            return c ? `<div class="card"><h3><a href="cafe.html?id=${c.id}">${c.n}</a> ${star("c", c.id)}</h3><p>${D.L[c.loc - 1]} &middot; ${c.h}</p></div>` : "";
        }).join("") + "</div>";
    }

    if (v.l.length) {
        h += "<h2>Places</h2><ul>" + v.l.map(id => `<li>${star("l", id)} ${D.L[id - 1]} &middot; <a href="navigator.html?from=1&to=${id}">Route from Main Gate</a></li>`).join("") + "</ul>";
    }

    $("fv").innerHTML = h || "<p class='mut'>No favorites yet. Tap a star on a menu item, a cafe page, or a place in the navigator.</p>";
}