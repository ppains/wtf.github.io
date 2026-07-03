// =====================================================================
// e-backweeds · App entry / router
// =====================================================================
import { store } from "./store.js"
import { roleBadge, roleMeta, trustColor } from "./roles.js"
import { avatar, toast, countdown } from "./ui.js"
import { renderAuth } from "./auth.js"
import { CITIZEN_TABS, renderCitizenView } from "./citizen.js"
import { ADMIN_TABS, renderAdminView } from "./admin.js"

const root = document.getElementById("app")

const ui = {
  view: "citizen", // citizen | admin
  citizenTab: "profile",
  adminTab: "overview",
}

function currentTabs() {
  return ui.view === "admin" ? ADMIN_TABS : CITIZEN_TABS
}
function activeTab() {
  return ui.view === "admin" ? ui.adminTab : ui.citizenTab
}
function setTab(id) {
  if (ui.view === "admin") ui.adminTab = id
  else ui.citizenTab = id
  renderContent()
  highlightNav()
}

// ---- main render -----------------------------------------------------
function render() {
  // Wait for the online database to load
  if (!store.get()) {
    root.innerHTML = `
      <div class="flex flex-1 items-center justify-center">
        <div class="glass-strong flex flex-col items-center gap-3 rounded-3xl px-8 py-7 shadow-2xl">
          <div class="h-8 w-8 animate-spin rounded-full border-2 border-primary/30 border-t-primary"></div>
          <p class="text-sm font-medium text-slate-400">Sunucuya bağlanılıyor…</p>
        </div>
      </div>`
    return
  }

  const me = store.currentUser()

  if (!me) {
    ui.view = "citizen"
    ui.citizenTab = "profile"
    renderAuth(root)
    return
  }

  // banned safety
  if (me.banned) {
    store.setSession(null)
    toast("Hesabın yasaklandı.", "error")
    return
  }

  // non-admins can never be in admin view
  if (ui.view === "admin" && !me.isAdmin) ui.view = "citizen"

  const meta = roleMeta(me.role)
  root.innerHTML = `
    <header class="glass-strong sticky top-3 z-40 mb-4 flex items-center gap-3 rounded-3xl px-4 py-3 shadow-2xl">
      <div class="flex items-center gap-2">
        <div class="grid h-9 w-9 place-items-center rounded-2xl bg-primary/15 text-lg">🏙️</div>
        <div class="hidden sm:block">
          <div class="text-sm font-extrabold leading-none">e-<span class="text-primary">backweeds</span></div>
          <div class="text-[10px] uppercase tracking-widest text-slate-500">${ui.view === "admin" ? "Yönetici Paneli" : "Vatandaş Paneli"}</div>
        </div>
      </div>

      <div class="ml-auto flex items-center gap-2">
        ${
          me.isAdmin
            ? `<button id="view-toggle" class="rounded-xl px-3 py-2 text-xs font-bold transition ${
                ui.view === "admin" ? "bg-primary text-slate-900" : "glass text-slate-200 hover:bg-white/10"
              }">${ui.view === "admin" ? "Vatandaş Görünümü" : "Admin Panel"}</button>`
            : ""
        }
        <div class="flex items-center gap-2 rounded-2xl glass px-2.5 py-1.5">
          ${avatar(me.username, { size: 30, rgb: meta.rgb })}
          <div class="hidden text-right sm:block">
            <div class="text-xs font-bold leading-none">${me.username}</div>
            <div class="mt-0.5 text-[10px]" style="color:${trustColor(me.trust)}">%${me.trust}</div>
          </div>
        </div>
        <button id="logout" class="grid h-9 w-9 place-items-center rounded-xl glass text-slate-300 hover:text-rose-300" title="Çıkış">⏻</button>
      </div>
    </header>

    <nav id="nav" class="no-scrollbar mb-4 flex gap-2 overflow-x-auto pb-1"></nav>

    <main id="view" class="flex-1"></main>`

  // header actions
  const toggle = root.querySelector("#view-toggle")
  if (toggle)
    toggle.addEventListener("click", () => {
      ui.view = ui.view === "admin" ? "citizen" : "admin"
      render()
    })
  root.querySelector("#logout").addEventListener("click", () => {
    store.setSession(null)
    toast("Çıkış yapıldı", "info")
  })

  renderNav()
  renderContent()
}

function renderNav() {
  const nav = root.querySelector("#nav")
  if (!nav) return
  nav.innerHTML = currentTabs()
    .map(
      (t) =>
        `<button data-tab="${t.id}" class="nav-pill flex shrink-0 items-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-semibold transition">
          <span>${t.icon}</span><span>${t.label}</span>
        </button>`,
    )
    .join("")
  nav.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => setTab(b.dataset.tab)))
  highlightNav()
}

function highlightNav() {
  const nav = root.querySelector("#nav")
  if (!nav) return
  nav.querySelectorAll(".nav-pill").forEach((b) => {
    const on = b.dataset.tab === activeTab()
    b.classList.toggle("bg-primary", on)
    b.classList.toggle("text-slate-900", on)
    b.classList.toggle("glass", !on)
    b.classList.toggle("text-slate-300", !on)
  })
}

function renderContent() {
  const view = root.querySelector("#view")
  if (!view) return
  if (ui.view === "admin") renderAdminView(view, ui.adminTab)
  else renderCitizenView(view, ui.citizenTab)
}

// ---- realtime subscription ------------------------------------------
// Re-render on any store change (local action OR change from another tab)
store.subscribe(() => render())

// ---- live countdown ticker ------------------------------------------
setInterval(() => {
  document.querySelectorAll("[data-countdown]").forEach((el) => {
    const ends = parseInt(el.dataset.countdown, 10)
    if (!ends) return
    el.textContent = ends < Date.now() ? "Sona erdi" : "⏳ " + countdown(ends)
  })
}, 1000)

// ---- boot -----------------------------------------------------------
render() // shows the connecting spinner first
store.ready.then(() => {
  render()
  console.log("[v0] e-backweeds online, database loaded")
})
