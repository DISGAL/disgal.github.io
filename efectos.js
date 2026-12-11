// Efectos visuales: dulces repartidos por la página, parallax, estallido de dulces al agregar,
// producto que vuela al pedido, buscador que "escribe" ejemplos y apariciones al hacer scroll.
// Usa $, $$, QUIETO y FOTOS de app.js.

const PALETA = ["#FF5FA2", "#FF9A3C", "#E8414B", "#3CCB7F", "#FFC93C", "#8B6CF0", "#1AA0B8", "#2A2C86", "#5CC8F0"];
const TIPOS = [ // símbolo del sprite, viewBox, ancho mín/máx en px, frecuencia
  { id: "lenteja", vb: "0 0 20 20", min: 12, max: 18, peso: 22 },
  { id: "chispa", vb: "0 0 20 6", min: 14, max: 22, peso: 16 },
  { id: "caramelo", vb: "0 0 64 32", min: 34, max: 46, peso: 15 },
  { id: "osito", vb: "0 0 40 48", min: 20, max: 28, peso: 13 },
  { id: "poroto", vb: "0 0 40 24", min: 22, max: 30, peso: 10 },
  { id: "chupete", vb: "0 0 40 64", min: 16, max: 24, peso: 9 },
  { id: "brillo", vb: "0 0 20 20", min: 12, max: 18, peso: 9 },
  { id: "bombon", vb: "0 0 40 40", min: 20, max: 26, peso: 6 },
];
const svgDulce = (t) => `<svg viewBox="${t.vb}" aria-hidden="true"><use href="#dc-${t.id}"/></svg>`;

// azar con semilla: los dulces quedan siempre en el mismo lugar
function rng(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function tipoAlAzar(r) {
  let x = r() * TIPOS.reduce((s, t) => s + t.peso, 0);
  return TIPOS.find((t) => (x -= t.peso) < 0) || TIPOS[0];
}

function crearDulce(r, foto) {
  const el = document.createElement("span");
  el.className = "dulce";
  if (foto) {
    el.innerHTML = `<img src="img/prod/${FOTOS[(r() * FOTOS.length) | 0]}.webp" alt="" loading="lazy">`;
    el._w = 46 + r() * 22;
  } else {
    const t = tipoAlAzar(r);
    el.innerHTML = svgDulce(t);
    el.style.color = PALETA[(r() * PALETA.length) | 0];
    el._w = t.min + r() * (t.max - t.min);
  }
  el.style.width = el._w.toFixed(0) + "px";
  el.style.setProperty("--r", (r() * 70 - 35).toFixed(0) + "deg");
  el.style.animationDuration = (5 + r() * 5).toFixed(1) + "s";
  el.style.animationDelay = (-r() * 8).toFixed(1) + "s";
  el._v = r() * 0.2 - 0.05; // velocidad de parallax
  return el;
}

// "libre": dulces en toda la sección menos sobre el texto ([data-evitar]).
// "bordes": dulces en los márgenes, de arriba a abajo de la sección.
const capas = new Map();
function sembrar(sec) {
  capas.get(sec)?.remove();
  const capa = document.createElement("div");
  capa.className = "dulces";
  capa.setAttribute("aria-hidden", "true");
  const r = rng([...(sec.id || "x")].reduce((s, c) => s * 31 + c.charCodeAt(0), 7));
  const caja = sec.getBoundingClientRect();
  const W = caja.width, H = caja.height, movil = W < 760;
  const margen = Math.max(16, (W - Math.min(1160, W - 32)) / 2);

  if (sec.dataset.dulces === "libre") {
    const evitar = [...sec.querySelectorAll("[data-evitar]")].map((el) => {
      const a = el.getBoundingClientRect();
      return { x: a.left - caja.left - 24, y: a.top - caja.top - 24, w: a.width + 48, h: a.height + 48 };
    });
    const n = Math.min(movil ? 12 : 30, Math.round((W * H) / (movil ? 26000 : 32000)));
    for (let i = 0; i < n; i++) {
      const el = crearDulce(r, false);
      let x, y, k = 0, choca;
      do {
        x = r() * (W - el._w); y = r() * (H - el._w); k++;
        choca = evitar.some((a) => x + el._w > a.x && x < a.x + a.w && y + el._w > a.y && y < a.y + a.h);
      } while (choca && k < 15);
      if (choca) continue;
      el.style.left = x.toFixed(0) + "px";
      el.style.top = y.toFixed(0) + "px";
      el._y = y;
      capa.append(el);
    }
  } else {
    const paso = movil ? 230 : 160;
    let izq = r() < 0.5;
    for (let y = 30 + r() * 60; y < H - 40; y += paso * (0.7 + r() * 0.6)) {
      const el = crearDulce(r, !movil && margen >= 100 && r() < 0.2);
      const w = el._w;
      // con margen ancho van dentro del margen; si no, asoman desde el borde de la pantalla
      const x = margen > w + 24 ? 12 + r() * (margen - w - 24) : -w * 0.45 + r() * Math.max(4, margen - w * 0.6);
      el.style[izq ? "left" : "right"] = x.toFixed(0) + "px";
      el.style.top = y.toFixed(0) + "px";
      el._y = y;
      capa.append(el);
      if (r() < 0.75) izq = !izq;
    }
  }
  sec.prepend(capa);
  capa._top = caja.top + scrollY;
  capas.set(sec, capa);
}

// parallax: cada dulce se desplaza un poco distinto al hacer scroll
let pendiente = false;
function parallax() {
  pendiente = false;
  const medio = scrollY + innerHeight / 2, lim = innerHeight * 1.5;
  for (const capa of capas.values()) {
    for (const el of capa.children) {
      const d = medio - (capa._top + el._y);
      if (d > -lim && d < lim) el.style.translate = `0 ${(d * el._v).toFixed(1)}px`;
    }
  }
}
if (!QUIETO) addEventListener("scroll", () => { if (!pendiente) { pendiente = true; requestAnimationFrame(parallax); } }, { passive: true });

// se vuelven a repartir si cambia el alto de una sección (filtros, fotos que cargan, giro de pantalla)
let tSembrar;
const ro = new ResizeObserver(() => {
  clearTimeout(tSembrar);
  tSembrar = setTimeout(() => { $$("[data-dulces]").forEach(sembrar); if (!QUIETO) parallax(); }, 250);
});
$$("[data-dulces]").forEach((s) => ro.observe(s));

// estallido de dulces al agregar al pedido
function estallido(x, y) {
  if (QUIETO) return;
  const chicos = TIPOS.filter((t) => ["lenteja", "chispa", "brillo", "osito", "poroto"].includes(t.id));
  for (let i = 0; i < 14; i++) {
    const t = chicos[i % chicos.length];
    const w = t.id === "chispa" ? 15 : 10 + Math.random() * 8;
    const el = document.createElement("span");
    el.className = "chispazo";
    el.innerHTML = svgDulce(t);
    el.style.cssText = `width:${w}px;left:${x - w / 2}px;top:${y - w / 2}px;color:${PALETA[(Math.random() * PALETA.length) | 0]}`;
    document.body.append(el);
    const ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.5;
    const dist = 45 + Math.random() * 75, giro = Math.random() * 360 - 180;
    const dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist;
    el.animate([
      { transform: "translate(0,0) scale(.2)", opacity: 1 },
      { transform: `translate(${dx}px,${dy}px) scale(1) rotate(${giro}deg)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx * 1.2}px,${dy + 55}px) scale(.7) rotate(${giro * 1.5}deg)`, opacity: 0 },
    ], { duration: 750 + Math.random() * 350, easing: "cubic-bezier(.2,.7,.3,1)" }).onfinish = () => el.remove();
  }
}

// el producto "vuela" desde el botón + hasta el botón del pedido
function volar(src, desde, hacia) {
  const saltar = () => { hacia.classList.remove("salta"); void hacia.offsetWidth; hacia.classList.add("salta"); };
  if (!src || QUIETO) return saltar();
  const a = desde.getBoundingClientRect(), z = hacia.getBoundingClientRect();
  // si el botón del pedido aún está entrando, apunta a donde va a quedar
  const enCamino = parseFloat((getComputedStyle(hacia).translate || "0 0").split(" ")[1]) || 0;
  const f = document.createElement("img");
  f.src = src; f.className = "vuela"; f.alt = "";
  f.style.left = a.left + a.width / 2 - 35 + "px";
  f.style.top = a.top + a.height / 2 - 35 + "px";
  document.body.append(f);
  const dx = z.left + z.width / 2 - (a.left + a.width / 2);
  const dy = z.top - enCamino + z.height / 2 - (a.top + a.height / 2);
  f.animate([
    { transform: "translate(0,0) scale(.4)", opacity: 0 },
    { transform: `translate(${dx * 0.35}px,${dy * 0.35 - 90}px) scale(1.1)`, opacity: 1, offset: 0.35 },
    { transform: `translate(${dx}px,${dy}px) scale(.25)`, opacity: 0.6 },
  ], { duration: 780, easing: "cubic-bezier(.5,0,.3,1)" }).onfinish = () => { f.remove(); saltar(); };
}

// los productos de la portada siguen el mouse
const hero = $(".hero");
hero.addEventListener("pointermove", (e) => {
  if (QUIETO || e.pointerType !== "mouse") return;
  const r = hero.getBoundingClientRect();
  hero.style.setProperty("--mx", (((e.clientX - r.left) / r.width - 0.5) * 2).toFixed(3));
  hero.style.setProperty("--my", (((e.clientY - r.top) / r.height - 0.5) * 2).toFixed(3));
});
hero.addEventListener("pointerleave", () => { hero.style.setProperty("--mx", 0); hero.style.setProperty("--my", 0); });

// el buscador grande va escribiendo ejemplos mientras está vacío
(function escribirEjemplos(input, frases) {
  if (QUIETO) return;
  let i = 0, j = 0, borrando = false;
  const paso = () => {
    let espera = 75;
    if (document.activeElement !== input && !input.value) {
      const f = frases[i];
      if (!borrando) { j++; if (j >= f.length) { borrando = true; espera = 1600; } }
      else { j--; espera = 35; if (j <= 0) { borrando = false; i = (i + 1) % frases.length; espera = 350; } }
      input.placeholder = "Prueba: " + f.slice(0, j);
    }
    setTimeout(paso, espera);
  };
  paso();
})($("#qBig"), ["Bon o Bon", "Mogul ositos", "Rocklets", "5131305", "Alfajor", "Selz cracker", "BigTime"]);

// aparecer al hacer scroll
const ojo = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add("visto"); ojo.unobserve(e.target); }
}), { threshold: 0.12 });
$$(".reveal").forEach((el) => ojo.observe(el));
