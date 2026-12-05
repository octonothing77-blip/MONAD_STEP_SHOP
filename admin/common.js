// Admin hamtiin kod: Supabase client, sidebar, aiulgui baidliin shalgalt
const sb = supabase.createClient(MONAD.SUPABASE_URL, MONAD.SUPABASE_ANON_KEY);
const $ = (id) => document.getElementById(id);
const money = (n) => Number(n || 0).toLocaleString("en-US") + "₮";
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const STATUS = { pending: "Төлбөр хүлээж буй", paid: "Төлөгдсөн", confirmed: "Баталгаажсан", cancelled: "Цуцлагдсан" };
const ADMIN_HOME = "dashboard.html";

const AI = {
  dash: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  orders: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  box: '<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  store: '<path d="M4 9l1.5-5h13L20 9"/><path d="M4 9a2.7 2.7 0 005.3 0 2.7 2.7 0 005.4 0A2.7 2.7 0 0020 9v11H4z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  money: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 016 0v2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  alert: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/>',
};
const aicon = (n) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${AI[n] || ""}</svg>`;

function toast(msg) {
  document.querySelectorAll(".toast").forEach((t) => t.remove());
  const t = document.createElement("div");
  t.className = "toast"; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2800);
}

// Nevtersen admin eseh? state: none | notadmin | error | ok
async function adminStatus() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return { state: "none" };
  const { data, error } = await sb.from("admins").select("user_id").eq("user_id", session.user.id).maybeSingle();
  if (error) return { state: "error", user: session.user, error };
  return data ? { state: "ok", user: session.user } : { state: "notadmin", user: session.user };
}
async function currentAdmin() { const s = await adminStatus(); return s.state === "ok" ? s.user : null; }

// Dotood huudas: admin bish bol login ruu shidne, admin bol sidebar + topbar gargana
async function requireAdmin(active, title, subtitle) {
  const user = await currentAdmin();
  if (!user) { location.replace("index.html"); return null; }
  const nav = [["dashboard", "Хяналтын самбар", "dashboard.html", "dash"], ["orders", "Захиалгууд", "orders.html", "orders"], ["products", "Бараа", "products.html", "box"]];
  $("side").innerHTML = `
    <div class="brand"><div class="dot">M</div><div>MONAD<small>ADMIN</small></div></div>
    <nav class="nav">
      ${nav.map((n) => `<a href="${n[2]}" class="${n[0] === active ? "on" : ""}">${aicon(n[3])}<span>${n[1]}</span>${n[0] === "orders" ? `<b class="cnt hide" id="navCnt"></b>` : ""}</a>`).join("")}
      <a href="../index.html" target="_blank">${aicon("store")}<span>Дэлгүүр харах</span></a>
    </nav>
    <div class="side-foot"><span class="muted">Нэвтэрсэн</span><b>${esc(user.email)}</b>
      <button class="btn dark sm" id="logout">Гарах</button></div>`;
  $("topbar").innerHTML = `<button class="burger" id="burger" aria-label="Цэс">${aicon("menu")}</button>
    <div><h1>${esc(title)}</h1><p>${esc(subtitle || "")}</p></div>
    <div class="who"><span class="muted small">${new Date().toLocaleDateString("mn-MN", { year: "numeric", month: "long", day: "numeric" })}</span><span class="avatar">${esc((user.email || "A")[0].toUpperCase())}</span></div>`;
  $("burger").onclick = () => { $("side").classList.toggle("open"); $("scrim").classList.toggle("open"); };
  $("scrim").onclick = () => { $("side").classList.remove("open"); $("scrim").classList.remove("open"); };
  $("logout").onclick = async () => { await sb.auth.signOut(); location.replace("index.html"); };
  // "Batlah" hulijuj bui (paid) zahialgiin too
  sb.from("orders").select("id", { count: "exact", head: true }).eq("status", "paid").then(({ count }) => {
    if (count) { $("navCnt").textContent = count; $("navCnt").classList.remove("hide"); }
  });
  return user;
}
