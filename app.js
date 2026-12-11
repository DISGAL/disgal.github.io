// Catálogo y pedido de Disgal. Los productos vienen de data.js (generado del PDF con herramientas/extraer.py).
const WHATSAPP = "56954115077"; // número con código de país (Chile = 56)

const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);
const QUIETO = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clp = (n) => "$" + n.toLocaleString("es-CL");
const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const waLink = (txt) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(txt)}`;
// "BON O BON" -> "Bon o Bon", "DOS EN UNO" -> "Dos en Uno"
const titulo = (s) => s.toLowerCase().replace(/(^|\s)(\S)/g, (m, a, b) => a + b.toUpperCase())
  .replace(/ (O|Y|En|De|La)(?= )/g, (m) => m.toLowerCase()).replace("Bigtime", "BigTime");

// color y fotos de cada categoría (en el orden de la portada del catálogo)
const CATS = {
  Caramelos: { c: "#E2408A", bg: "#FFE6F1", bg2: "#FFC9E0", fotos: ["ositos", "tiburon", "jelly"] },
  Chocolates: { c: "#B4462C", bg: "#FFEDE5", bg2: "#F9D2C1", fotos: ["rocklets", "chubi", "bonobon"] },
  Galletas: { c: "#D9730F", bg: "#FFF2E0", bg2: "#FFDBB0", fotos: ["conquista", "selz", "chockiss"] },
  Chicles: { c: "#0E9E95", bg: "#DDF7F3", bg2: "#B8ECE4", fotos: ["grosso", "bazooka", "bigtime"] },
  Alfajores: { c: "#5646CC", bg: "#EEEBFF", bg2: "#D6CFFF", fotos: ["alfajor2", "alfajor3", "alfajor"] },
};
const colorDe = (cat) => CATS[cat] || CATS.Caramelos;

// cada producto con id único (algunos no traen código en el PDF)
const productos = [];
CATALOGO.forEach((g, gi) => g.items.forEach((it, ii) => {
  it.id = `${gi}-${ii}`;
  it.g = g;
  it.busca = norm(`${it.n} ${g.marca} ${g.cat} ${it.c}`);
  productos.push(it);
}));
const porId = Object.fromEntries(productos.map((p) => [p.id, p]));

let pedido = {};
try { pedido = JSON.parse(localStorage.getItem("disgal-pedido")) || {}; } catch {}
for (const id in pedido) if (!porId[id]) delete pedido[id]; // limpia ids de un catálogo anterior

// ---------- portada del catálogo ----------
const flecha = `<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`;
$("#cats").innerHTML = Object.entries(CATS).map(([c, k], i) => {
  const n = productos.filter((p) => p.g.cat === c).length;
  // marcas sin repetir variantes ("Selz Cracker" ya está en "Selz")
  const marcas = [];
  CATALOGO.filter((g) => g.cat === c).map((g) => titulo(g.marca))
    .forEach((m) => { if (!marcas.some((x) => m.startsWith(x))) marcas.push(m); });
  return `<button type="button" class="cat${i < 2 ? " grande" : ""} reveal" data-cat="${c}" style="--c:${k.c};--bg:${k.bg};--bg2:${k.bg2};--dl:${i * 70}ms">
    <span class="cat-txt"><b>${c}</b><span class="cnt">${n} productos</span>
      <span class="marcas">${marcas.slice(0, 4).join(" · ")}${marcas.length > 4 ? " y más" : ""}</span></span>
    <span class="cat-imgs" aria-hidden="true">${k.fotos.map((f) => `<img src="img/prod/${f}.webp" alt="" loading="lazy">`).join("")}</span>
    <span class="ir" aria-hidden="true">${flecha}</span>
  </button>`;
}).join("");

// ---------- filtros ----------
let cat = "Todo", q = "";
const categorias = ["Todo", ...new Set(CATALOGO.map((g) => g.cat))];
$("#chips").innerHTML = categorias.map((c) => {
  const n = c === "Todo" ? productos.length : productos.filter((p) => p.g.cat === c).length;
  return `<button class="chip" role="tab" aria-selected="${c === cat}" data-cat="${c}">${c}<span>${n}</span></button>`;
}).join("");

function elegirCat(c) {
  cat = c;
  $$(".chip").forEach((x) => x.setAttribute("aria-selected", x.dataset.cat === c));
  pintar();
}
function irALista() {
  const y = $("#lista").getBoundingClientRect().top + scrollY - $(".top").offsetHeight - $("#filtros").offsetHeight - 8;
  scrollTo({ top: y, behavior: QUIETO ? "auto" : "smooth" });
}
$("#chips").addEventListener("click", (e) => {
  const b = e.target.closest(".chip");
  if (b) { elegirCat(b.dataset.cat); irALista(); }
});
$("#cats").addEventListener("click", (e) => {
  const b = e.target.closest(".cat");
  if (b) { elegirCat(b.dataset.cat); irALista(); }
});

// las dos cajas de búsqueda comparten el mismo texto
let tq;
function buscar(v, desde) {
  q = v;
  if (desde !== $("#q")) $("#q").value = v;
  if (desde !== $("#qBig")) $("#qBig").value = v;
  if (desde === $("#qBig") && cat !== "Todo") elegirCat("Todo");
  clearTimeout(tq);
  tq = setTimeout(pintar, 120);
  sugerir();
}
$("#q").addEventListener("input", (e) => buscar(e.target.value, e.target));
$("#qBig").addEventListener("input", (e) => buscar(e.target.value, e.target));
$("#qBig").addEventListener("focus", sugerir);
$("#qBig").addEventListener("keydown", (e) => { if (e.key === "Escape") cerrarSug(); });
$("#formBig").addEventListener("submit", (e) => {
  e.preventDefault();
  cerrarSug();
  $("#qBig").blur();
  clearTimeout(tq); pintar(); irALista();
});
$$(".populares button").forEach((b) => b.addEventListener("click", () => {
  buscar(b.textContent, null);
  if (cat !== "Todo") elegirCat("Todo");
  clearTimeout(tq); pintar(); cerrarSug(); irALista();
}));
document.addEventListener("click", (e) => { if (!e.target.closest(".buscar-box")) cerrarSug(); });

const terminos = (v) => norm(v).split(/\s+/).filter(Boolean);
function resaltar(txt, terms) {
  let h = esc(txt);
  terms.forEach((w) => {
    const i = norm(h).indexOf(w);
    if (w.length > 1 && i >= 0) h = h.slice(0, i) + "<mark>" + h.slice(i, i + w.length) + "</mark>" + h.slice(i + w.length);
  });
  return h;
}
const botonAdd = (p) => `<button type="button" class="add${pedido[p.id] ? " en" : ""}" data-id="${p.id}" aria-label="Agregar ${esc(p.n)} al pedido">${pedido[p.id] || "+"}</button>`;

// resultados al instante bajo el buscador grande
function sugerir() {
  const box = $("#sug"), v = $("#qBig").value.trim();
  if (document.activeElement !== $("#qBig") || !v) return cerrarSug();
  const terms = terminos(v);
  const res = productos.filter((p) => terms.every((w) => p.busca.includes(w)))
    .sort((a, b) => (b.c === v) - (a.c === v)); // código exacto primero
  box.innerHTML = res.length
    ? res.slice(0, 6).map((p) => `<li>
        <img src="${p.g.img}" alt="">
        <span class="s-n">${resaltar(p.n, terms)}<small>${esc(p.f)}${p.c ? " · " + resaltar(p.c, terms) : ""}</small></span>
        <span class="s-p">${p.p ? clp(p.p) : "Consultar"}</span>
        ${botonAdd(p)}
      </li>`).join("") + `<li class="s-todos"><button type="submit">${res.length === 1 ? "Ver el resultado" : `Ver los ${res.length} resultados`} en el catálogo ↓</button></li>`
    : `<li class="s-nada">No encontramos “${esc(v)}”. <a href="${waLink("Hola Disgal, busco: " + v)}" target="_blank" rel="noopener">Pregúntanos por WhatsApp</a></li>`;
  box.hidden = false;
}
function cerrarSug() { $("#sug").hidden = true; }

// ---------- lista ----------
function pintar() {
  const terms = terminos(q);
  const vis = [];
  CATALOGO.forEach((g) => {
    if (cat !== "Todo" && g.cat !== cat) return;
    const items = g.items.filter((it) => terms.every((w) => it.busca.includes(w)));
    if (items.length) vis.push([g, items]);
  });
  const porCat = {};
  vis.forEach(([g, items]) => (porCat[g.cat] = (porCat[g.cat] || 0) + items.length));

  let html = "", ultima = "", total = 0;
  vis.forEach(([g, items], gi) => {
    const k = colorDe(g.cat);
    total += items.length;
    if (g.cat !== ultima) {
      html += `<h3 class="cat-titulo" style="--c:${k.c}">${g.cat}<small>${porCat[g.cat]}</small></h3>`;
      ultima = g.cat;
    }
    html += `<article class="grupo" style="--tint:${k.bg};--c:${k.c};animation-delay:${Math.min(gi, 6) * 50}ms">
      <div class="g-img"><span class="marca"><i>///</i>${esc(g.marca)}</span>${g.img ? `<img src="${g.img}" alt="${esc(titulo(g.marca))}" loading="lazy">` : ""}</div>
      <ul class="items">${items.map((it) => `
        <li class="item">
          <span class="i-n">${resaltar(it.n, terms)}</span>
          <span class="i-f">${esc(it.f)}</span>
          <span class="i-c">${it.c ? resaltar(it.c, terms) : ""}</span>
          <span class="i-p${it.p ? "" : " consultar"}">${it.p ? clp(it.p) : "Consultar"}</span>
          ${botonAdd(it)}
        </li>`).join("")}</ul>
    </article>`;
  });
  $("#lista").innerHTML = html || `<p class="vacio">No encontramos “${esc(q)}”. Prueba con otra palabra o <a href="${waLink("Hola Disgal, busco: " + q)}" target="_blank" rel="noopener">pregúntanos por WhatsApp</a>.</p>`;
  $("#conteo").textContent = `${total} productos`;
}

// ---------- pedido ----------
$("#cliente").value = localStorage.getItem("disgal-cliente") || "";
$("#comuna").value = localStorage.getItem("disgal-comuna") || "";

document.addEventListener("click", (e) => {
  const b = e.target.closest(".add");
  if (b) agregar(b.dataset.id, b);
});
function agregar(id, b) {
  pedido[id] = (pedido[id] || 0) + 1;
  guardar();
  syncBotones();
  b.classList.remove("pulso"); void b.offsetWidth; b.classList.add("pulso");
  const r = b.getBoundingClientRect();
  estallido(r.left + r.width / 2, r.top + r.height / 2);
  volar(porId[id].g.img, b, $("#carritoBtn"));
  avisar(`${porId[id].n} agregado`);
}

// refleja el pedido en todos los botones + sin volver a dibujar la lista
function syncBotones() {
  $$(".add").forEach((b) => {
    const n = pedido[b.dataset.id];
    b.classList.toggle("en", !!n);
    b.textContent = n || "+";
  });
}

let tt;
function avisar(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("ver");
  clearTimeout(tt);
  tt = setTimeout(() => t.classList.remove("ver"), 1800);
}

const totalPedido = () => Object.entries(pedido).reduce((s, [id, n]) => s + porId[id].p * n, 0);
function texto() {
  const cli = $("#cliente").value.trim(), com = $("#comuna").value.trim();
  const lineas = Object.entries(pedido).map(([id, n]) => {
    const p = porId[id];
    return `• ${n} x ${p.n} (${p.f})${p.c ? " cód. " + p.c : ""}`;
  });
  return `Hola Disgal, quiero hacer este pedido:\n${cli ? "Cliente: " + cli + "\n" : ""}${com ? "Comuna: " + com + "\n" : ""}\n${lineas.join("\n")}\n\nTotal referencial: ${clp(totalPedido())}`;
}

function guardar() {
  for (const id in pedido) if (!(pedido[id] > 0)) delete pedido[id];
  localStorage.setItem("disgal-pedido", JSON.stringify(pedido));
  const ids = Object.keys(pedido);
  $("#carritoN").textContent = ids.reduce((s, id) => s + pedido[id], 0);
  $("#carritoBtn").dataset.vacio = !ids.length;
  $("#carLista").innerHTML = ids.length ? ids.map((id) => {
    const p = porId[id];
    return `<li><img src="${p.g.img}" alt=""><span class="c-n">${esc(p.n)}</span>
      <small>${esc(p.f)}${p.c ? " · " + p.c : ""} · ${p.p ? clp(p.p) : "Consultar"}</small>
      <span class="qty"><button data-d="-1" data-id="${id}" aria-label="Quitar uno">−</button><input data-id="${id}" inputmode="numeric" value="${pedido[id]}" aria-label="Cantidad"><button data-d="1" data-id="${id}" aria-label="Agregar uno">+</button></span></li>`;
  }).join("") : `<li class="car-vacio"><svg viewBox="0 0 64 32" aria-hidden="true"><use href="#dc-caramelo"/></svg>Tu pedido está vacío.<br>Agrega productos con el botón +.</li>`;
  $("#total").textContent = clp(totalPedido());
  $("#enviar").href = waLink(texto());
}

$("#carLista").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-d]");
  if (!b) return;
  pedido[b.dataset.id] += +b.dataset.d;
  guardar(); syncBotones();
});
$("#carLista").addEventListener("change", (e) => {
  if (!e.target.dataset.id) return;
  pedido[e.target.dataset.id] = Math.max(0, parseInt(e.target.value, 10) || 0);
  guardar(); syncBotones();
});
["cliente", "comuna"].forEach((k) => $("#" + k).addEventListener("input", (e) => {
  localStorage.setItem("disgal-" + k, e.target.value);
  $("#enviar").href = waLink(texto());
}));

const abrir = (si) => {
  $("#carrito").classList.toggle("ver", si);
  $("#velo").classList.toggle("ver", si);
  $("#carrito").setAttribute("aria-hidden", !si);
  if (si) $("#cerrar").focus({ preventScroll: true });
};
$("#carritoBtn").onclick = () => abrir(true);
$("#cerrar").onclick = $("#velo").onclick = () => abrir(false);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") abrir(false); });
$("#vaciar").onclick = () => { if (confirm("¿Vaciar el pedido?")) { pedido = {}; guardar(); syncBotones(); abrir(false); } };
$("#copiar").onclick = async (e) => {
  await navigator.clipboard.writeText(texto());
  e.target.textContent = "¡Copiado!";
  setTimeout(() => (e.target.textContent = "Copiar pedido"), 1500);
};

// ---------- contenido fijo ----------
$$("[data-wa]").forEach((a) => {
  a.href = waLink(a.dataset.wa || "Hola Disgal, quiero información.");
  a.target = "_blank"; a.rel = "noopener";
});

const FOTOS = ["bonobon", "ositos", "rocklets", "morf", "bigtime", "alfajor", "chubi", "chockiss", "sapito", "jelly", "grosso", "tifanys", "alka", "tiburon", "butter", "conquista", "selz", "dosenuno", "rocklets2", "bonblanco", "bazooka", "bigultra", "alfajor2", "alfajor3"];
$("#cinta").innerHTML = [...FOTOS, ...FOTOS].map((f) => `<img src="img/prod/${f}.webp" alt="" loading="lazy">`).join("");

const MARCAS = [["BON O BON", "bonobon"], ["MOGUL", "ositos"], ["ROCKLETS", "rocklets"], ["MORF", "morf"], ["BIGTIME", "bigtime"], ["ALKA", "alka"], ["CHUBI", "chubi"], ["SELZ", "selz"], ["TIFANY'S", "tifanys"], ["GROSSO", "grosso"], ["BUTTER TOFFEES", "butter"], ["SAPITO", "sapito"]];
const tira = (lista) => lista.map(([n, f]) => `<span>${n}</span><img src="img/prod/${f}.webp" alt=""><i>///</i>`).join("");
$$("[data-tape]").forEach((el, i) => {
  const l = i ? [...MARCAS].reverse() : MARCAS;
  el.innerHTML = tira(l) + tira(l);
});

$("#nProd").textContent = productos.length;
$("#anio").textContent = new Date().getFullYear();

pintar();
guardar();
