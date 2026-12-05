/* Monad shop: delguuriin hamtiin kod (supabase, sags, header, nav, baraanii card) */
const sb = supabase.createClient(MONAD.SUPABASE_URL, MONAD.SUPABASE_ANON_KEY);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const money = (n) => Number(n || 0).toLocaleString("en-US") + "₮";
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const SHOP = MONAD.SHOP_NAME || "MONAD STEP";
const LOGO_IMG = MONAD.LOGO_IMAGE || "/img/logo.jpg";
const IG_URL = MONAD.INSTAGRAM_URL || "https://www.instagram.com/monad_step_shop?utm_source=ig_web_button_share_sheet&cnvx=ZDNlZDc0MzIxNw==";

const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
let cart = store.get("monad_cart", {});   // {productId: qty}
let favs = store.get("monad_favs", []);

const ICON = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  box: '<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  cart: '<path d="M3 4h2l2.4 11.2a1 1 0 001 .8h8.8a1 1 0 001-.8L20 8H6"/><circle cx="9" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  heart: '<path d="M12 20s-7-4.4-9-9a5 5 0 019-3 5 5 0 019 3c-2 4.6-9 9-9 9z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  minus: '<path d="M5 12h14"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  truck: '<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>',
  wallet: '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18M16 14.5h2"/>',
  percent: '<circle cx="12" cy="12" r="9"/><path d="M9 15l6-6"/><circle cx="9.3" cy="9.3" r=".7"/><circle cx="14.7" cy="14.7" r=".7"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/>',
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1.1" fill="currentColor" stroke="none"/>',
};
const icon = (n, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON[n] || ""}</svg>`;

function toast(msg) {
  $$(".toast").forEach((t) => t.remove());
  const t = document.createElement("div");
  t.className = "toast"; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2400);
}

/* ---------- Cart ---------- */
const ckey = (id, size) => (size ? `${id}|${size}` : id);
const cparse = (k) => { const [id, size] = k.split("|"); return { id, size: size || "" }; };
const qtyOf = (id) => Object.entries(cart).reduce((s, [k, q]) => s + (cparse(k).id === id ? q : 0), 0);
function cartCount() { return Object.values(cart).reduce((s, q) => s + q, 0); }
function deliveryFee(qty) {
  if (!qty) return 0;
  return qty >= (MONAD.FREE_DELIVERY_QTY ?? 3) ? 0 : (MONAD.DELIVERY_FEE ?? 5000);
}
function updateBadge() {
  const n = cartCount();
  $$(".cart-badge").forEach((b) => { b.textContent = n; b.classList.toggle("hide", n === 0); });
}
function saveCart() { store.set("monad_cart", cart); updateBadge(); }

/* ---------- Holbolt aldaa: yagaad gesniig haruulna ---------- */
function connError(msg) {
  let hint = "Supabase-тэй холбогдож чадсангүй.";
  if (/relation|schema cache|could not find|does not exist/i.test(msg)) hint = "Өгөгдлийн сангийн хүснэгт үүсээгүй байна. Supabase SQL Editor дээр <b>schema.sql</b>, дараа нь <b>seed.sql</b>-ийг ажиллуулна уу.";
  else if (/failed to fetch|network|load failed/i.test(msg)) hint = "Серверт хүрч чадсангүй. <b>config.js</b> доторх URL зөв эсэх, интернэт холболтоо шалгана уу. Файлыг шууд (file://) биш, hosting эсвэл <code>python3 -m http.server</code>-ээр нээнэ.";
  else if (/api key|jwt|invalid/i.test(msg)) hint = "API key буруу байна. <b>config.js</b> доторх SUPABASE_ANON_KEY-г Supabase > Project Settings > API-аас дахин хуулна уу.";
  const el = document.createElement("div");
  el.className = "alert";
  el.innerHTML = `<b>Холболтын алдаа</b><p>${hint}</p><small>${esc(msg)}</small><a href="check.html">Холболтыг шалгах →</a>`;
  (document.querySelector("main") || document.body).prepend(el);
}

/* ---------- Products ---------- */
let _products = null;
async function getProducts(force) {
  if (_products && !force) return _products;
  const { data, error } = await sb.from("products").select("*").eq("active", true).order("created_at", { ascending: false }).order("name");
  if (error) { connError(error.message); return []; }
  _products = data;
  for (const k of Object.keys(cart)) {
    const { id, size } = cparse(k);
    const p = data.find((x) => x.id === id);
    if (!p || (p.sizes?.length && !p.sizes.includes(size))) delete cart[k];
  }
  saveCart();
  return data;
}
const discount = (p) => (p.old_price && Number(p.old_price) > Number(p.price) ? Math.round((1 - p.price / p.old_price) * 100) : 0);

function cardHTML(p) {
  const d = discount(p), out = false, fav = favs.includes(p.id);
  const href = `product.html?id=${p.id}`;
  return `<article class="pcard">
    <a class="pimg" href="${href}">
      ${p.image_url ? `<img src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy">` : `<div class="noimg">Зураггүй</div>`}
      ${d ? `<span class="badge">${icon("percent")}-${d}%</span>` : ""}
      ${out ? `<span class="soldout">Дууссан</span>` : ""}
    </a>
    <div class="pact">
      <button class="fav ${fav ? "on" : ""}" data-fav="${p.id}" aria-label="Дуртай">${icon("heart")}</button>
      <button class="addbtn" data-add="${p.id}" ${out ? "disabled" : ""}>${icon("cart")}<span>Сагслах</span></button>
    </div>
    <a class="pname" href="${href}">${esc(p.name)}</a>
    ${p.sizes?.length ? `<div class="szs">${p.sizes.map((s) => `<i>${esc(s)}</i>`).join("")}</div>` : ""}
    <div class="pprice"><b>${money(p.price)}</b>${d ? `<s>${money(p.old_price)}</s>` : ""}</div>
    <div class="pre">Захиалгаар · ${esc(MONAD.LEAD_TIME || "Захиалснаас 7-14 хоногийн дараа ирнэ")}</div>
  </article>`;
}

function addToCart(id, n = 1, size = "") {
  const p = (_products || []).find((x) => x.id === id);
  if (!p) return false;
  if (p.sizes?.length && !p.sizes.includes(size)) { toast("Размерээ сонгоно уу"); return false; }
  if (qtyOf(id) + n > 20) { toast("Нэг барааг хамгийн ихдээ 20 ширхэг захиална"); return false; }
  const k = ckey(id, size);
  cart[k] = (cart[k] || 0) + n; saveCart();
  return true;
}

/* ---------- Razmer songoh bottom sheet ---------- */
let pickProduct = null, pickSize = "";
function openPicker(p) {
  pickProduct = p; pickSize = "";
  let el = $("#sheet");
  if (!el) {
    document.body.insertAdjacentHTML("beforeend", `<div id="sheet" class="sheet-wrap"><div class="sheet-bg" data-close></div><div class="sheet"><div id="sheetBody"></div></div></div>`);
    el = $("#sheet");
  }
  $("#sheetBody").innerHTML = `
    <div style="display:flex;gap:14px;align-items:center;margin-bottom:14px">
      ${p.image_url ? `<img src="${esc(p.image_url)}" alt="" style="width:72px;height:72px;border-radius:14px;object-fit:cover;border:1px solid var(--line)">` : ""}
      <div style="flex:1;min-width:0"><b>${esc(p.name)}</b><div class="pprice"><b>${money(p.price)}</b></div></div>
      <button class="fav" data-close aria-label="Хаах">✕</button>
    </div>
    <b style="font-size:14px">Размер сонгох</b>
    <div class="sizes">${p.sizes.map((s) => `<button type="button" class="size" data-pick="${esc(s)}">${esc(s)}</button>`).join("")}</div>
    <button class="btn block" id="pickAdd" style="margin-top:16px">${icon("cart")} Сагсанд нэмэх</button>`;
  el.classList.add("open");
}
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-close]")) { $("#sheet")?.classList.remove("open"); return; }
  const pk = e.target.closest("[data-pick]");
  if (pk) { pickSize = pk.dataset.pick; $$("#sheet .size").forEach((b) => b.classList.toggle("on", b === pk)); return; }
  if (e.target.closest("#pickAdd")) {
    if (addToCart(pickProduct.id, 1, pickSize)) { $("#sheet").classList.remove("open"); toast("Сагсанд нэмлээ"); }
  }
});

document.addEventListener("click", (e) => {
  const add = e.target.closest("[data-add]");
  if (add) {
    const p = (_products || []).find((x) => x.id === add.dataset.add);
    if (!p) return;
    if (p.sizes?.length) openPicker(p);
    else if (addToCart(p.id)) toast("Сагсанд нэмлээ");
  }
  const fav = e.target.closest("[data-fav]");
  if (fav) {
    const id = fav.dataset.fav;
    favs = favs.includes(id) ? favs.filter((x) => x !== id) : [...favs, id];
    store.set("monad_favs", favs); fav.classList.toggle("on", favs.includes(id));
  }
});

/* ---------- Layout ---------- */
function layout(active) {
  const items = [
    ["home", "Нүүр", "index.html"], ["box", "Бараа", "products.html"], ["cart", "Сагс", "cart.html"],
    ["user", "Нэвтрэх", "account.html"], ["grid", "Бусад", "more.html"],
  ];
  const keys = ["home", "products", "cart", "account", "more"];
  const logo = `${LOGO_IMG ? `<img src="${esc(LOGO_IMG)}" alt="${esc(SHOP)}" style="width:30px;height:30px;border-radius:8px;object-fit:cover;background:#09090d;vertical-align:middle;margin-right:8px">` : ""}${esc(SHOP)}<i>.</i>SHOP`;
  const badge = `<span class="badgecnt cart-badge hide">0</span>`;
  document.body.insertAdjacentHTML("afterbegin",
    `<header class="top"><div class="top-in">
      <a class="iconbtn" href="more.html" aria-label="Цэс">${icon("menu")}</a>
      <a class="logo" href="index.html" style="display:inline-flex;align-items:center">${logo}</a>
      <nav class="dnav">${items.map((it, i) => `<a href="${it[2]}" class="${keys[i] === active ? "on" : ""}${keys[i] === "account" ? " nav-account" : ""}"><span>${it[1]}</span></a>`).join("")}</nav>
      <div class="top-r">
        <a class="iconbtn" href="${esc(IG_URL)}" target="_blank" rel="noopener noreferrer" aria-label="Instagram">${icon("instagram")}</a>
        <a class="iconbtn" href="products.html?focus=1" aria-label="Хайх">${icon("search")}</a>
        <a class="iconbtn cartlink" href="cart.html" aria-label="Сагс">${icon("cart")}${badge}</a>
      </div></div></header>`);
  document.body.insertAdjacentHTML("beforeend",
    `<footer class="foot">© ${new Date().getFullYear()} ${esc(SHOP)} SHOP · Төлбөрийг QPay-р аюулгүй хүлээн авна</footer>
    <nav class="bnav">${items.map((it, i) =>
      `<a href="${it[2]}" class="${keys[i] === active ? "on" : ""}${keys[i] === "account" ? " nav-account" : ""}">${icon(it[0])}<span>${it[1]}</span>${keys[i] === "cart" ? badge : ""}</a>`).join("")}</nav>`);
  updateBadge();
  sb.auth.getSession().then(({ data: { session } }) => {
    if (session) $$(".nav-account span").forEach((s) => (s.textContent = "Профайл"));
  });
}

/* ---------- Hereglegch (utasnii dugaar + nuuts ug) ---------- */
function normPhone(v) {
  let d = String(v || "").replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("976")) d = d.slice(3);
  return d.length === 8 ? d : null;
}
const phoneEmail = (phone) => `${phone}@phone.monadshop.mn`;
async function getUser() {
  const { data: { session } } = await sb.auth.getSession();
  return session?.user || null;
}