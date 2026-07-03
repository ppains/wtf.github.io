// =====================================================================
// e-backweeds · UI helpers (toast, modal, formatting, icons)
// =====================================================================

// ---- safe html escape -----------------------------------------------
export function esc(str) {
  return String(str ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  )
}

export function initials(name) {
  return String(name || "?")
    .trim()
    .slice(0, 2)
    .toUpperCase()
}

export function timeAgo(ts) {
  const s = Math.floor((Date.now() - ts) / 1000)
  if (s < 60) return "az önce"
  const m = Math.floor(s / 60)
  if (m < 60) return `${m} dk önce`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} sa önce`
  const d = Math.floor(h / 24)
  return `${d} gün önce`
}

export function countdown(endsAt) {
  const diff = endsAt - Date.now()
  if (diff <= 0) return "Sona erdi"
  const d = Math.floor(diff / 86400000)
  const h = Math.floor((diff % 86400000) / 3600000)
  const m = Math.floor((diff % 3600000) / 60000)
  const s = Math.floor((diff % 60000) / 1000)
  if (d > 0) return `${d}g ${h}s ${m}dk`
  return `${h}s ${m}dk ${s}sn`
}

// ---- toast -----------------------------------------------------------
export function toast(message, type = "info") {
  const root = document.getElementById("toast-root")
  const colors = {
    info: "border-primary/40 text-primary",
    success: "border-emerald-400/40 text-emerald-300",
    error: "border-rose-400/40 text-rose-300",
    warn: "border-amber-400/40 text-amber-300",
  }
  const el = document.createElement("div")
  el.className = `glass-strong pointer-events-auto animate-floatUp rounded-2xl border ${colors[type] || colors.info} px-4 py-3 text-sm font-medium shadow-2xl max-w-sm w-full text-center`
  el.textContent = message
  root.appendChild(el)
  setTimeout(() => {
    el.style.transition = "opacity .3s, transform .3s"
    el.style.opacity = "0"
    el.style.transform = "translateY(-8px)"
    setTimeout(() => el.remove(), 300)
  }, 2600)
}

// ---- modal -----------------------------------------------------------
// openModal({ title, body(html), actions:[{label,variant,onClick(close)}] })
export function openModal({ title = "", body = "", actions = [], onMount } = {}) {
  const root = document.getElementById("modal-root")
  root.innerHTML = ""

  const overlay = document.createElement("div")
  overlay.className =
    "fixed inset-0 z-[90] flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"

  const actionsHtml = actions
    .map((a, i) => {
      const variants = {
        primary: "bg-primary text-slate-900 hover:brightness-110",
        ghost: "glass text-slate-200 hover:bg-white/10",
        danger: "bg-rose-500 text-white hover:brightness-110",
      }
      return `<button data-act="${i}" class="flex-1 rounded-xl px-4 py-3 text-sm font-semibold transition ${variants[a.variant] || variants.ghost}">${esc(a.label)}</button>`
    })
    .join("")

  overlay.innerHTML = `
    <div class="glass-strong animate-floatUp w-full max-w-lg rounded-t-3xl sm:rounded-3xl border-white/12 shadow-2xl">
      <div class="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
        <h3 class="text-base font-bold text-slate-100">${esc(title)}</h3>
        <button data-close class="grid h-9 w-9 place-items-center rounded-full glass text-slate-300 hover:text-white" aria-label="Kapat">✕</button>
      </div>
      <div class="max-h-[65vh] overflow-y-auto px-5 py-4 text-sm text-slate-200" data-body>${body}</div>
      ${actions.length ? `<div class="flex gap-2 border-t border-white/10 px-5 py-4">${actionsHtml}</div>` : ""}
    </div>`

  root.appendChild(overlay)

  const close = () => {
    overlay.style.transition = "opacity .2s"
    overlay.style.opacity = "0"
    setTimeout(() => (root.innerHTML = ""), 180)
  }

  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) close()
  })
  overlay.querySelector("[data-close]").addEventListener("click", close)
  actions.forEach((a, i) => {
    const btn = overlay.querySelector(`[data-act="${i}"]`)
    if (btn) btn.addEventListener("click", () => a.onClick && a.onClick(close, overlay))
  })

  if (onMount) onMount(overlay, close)
  return close
}

/** promise-based confirm */
export function confirmDialog(title, message, { danger = false, okLabel = "Onayla" } = {}) {
  return new Promise((resolve) => {
    openModal({
      title,
      body: `<p class="text-slate-300 leading-relaxed">${esc(message)}</p>`,
      actions: [
        { label: "Vazgeç", variant: "ghost", onClick: (close) => (close(), resolve(false)) },
        { label: okLabel, variant: danger ? "danger" : "primary", onClick: (close) => (close(), resolve(true)) },
      ],
    })
  })
}

// avatar block
export function avatar(name, { size = 40, rgb = false } = {}) {
  const ring = rgb ? "rgb-ring" : ""
  return `<div class="${ring} grid place-items-center rounded-full bg-gradient-to-br from-sky-400 to-blue-600 font-bold text-white"
    style="width:${size}px;height:${size}px;font-size:${size / 2.6}px">${esc(initials(name))}</div>`
}
