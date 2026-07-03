// =====================================================================
// e-backweeds · Admin (Yönetici) panel
// =====================================================================
import { store, uid } from "./store.js"
import { ROLE_NAMES, roleBadge, roleMeta, trustColor, hexA } from "./roles.js"
import { esc, timeAgo, countdown, toast, openModal, confirmDialog, avatar } from "./ui.js"

export const ADMIN_TABS = [
  { id: "overview", label: "Genel", icon: "📊" },
  { id: "users", label: "Vatandaşlar", icon: "👥" },
  { id: "elections", label: "Seçim", icon: "🗳️" },
  { id: "tickets", label: "Talepler", icon: "📮" },
  { id: "messages", label: "Başvurular", icon: "💼" },
]

function card(inner, extra = "") {
  return `<div class="glass rounded-3xl p-5 shadow-xl ${extra}">${inner}</div>`
}

function genPassword() {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
  let p = ""
  for (let i = 0; i < 6; i++) p += chars[Math.floor(Math.random() * chars.length)]
  return p
}

export function renderAdminView(el, tab) {
  const map = {
    overview: overviewTab,
    users: usersTab,
    elections: electionsTab,
    tickets: ticketsTab,
    messages: messagesTab,
  }
  ;(map[tab] || overviewTab)(el)
}

// ================= OVERVIEW =========================================
function overviewTab(el) {
  const s = store.get()
  const pendingTickets = s.tickets.filter((t) => t.status === "pending").length
  const pendingMsgs = s.messages.filter((m) => m.status === "pending").length
  const banned = s.users.filter((u) => u.banned).length
  const box = (v, l, c) =>
    `<div class="glass rounded-2xl p-5 text-center"><div class="text-3xl font-extrabold" style="color:${c}">${v}</div><div class="mt-1 text-xs uppercase tracking-wide text-slate-400">${l}</div></div>`
  el.innerHTML = `
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
      ${box(s.users.length, "Vatandaş", "#22d3ee")}
      ${box(s.elections.filter((e) => e.active).length, "Aktif Seçim", "#34d399")}
      ${box(pendingTickets, "Bekleyen Şikayet", "#fbbf24")}
      ${box(pendingMsgs, "Bekleyen Başvuru", "#a78bfa")}
    </div>
    ${card(
      `<h3 class="mb-3 text-base font-bold">Yönetici Özeti</h3>
       <ul class="space-y-2 text-sm text-slate-300">
         <li class="flex justify-between"><span>Yasaklı hesaplar</span><b class="text-rose-300">${banned}</b></li>
         <li class="flex justify-between"><span>Toplam şikayet</span><b>${s.tickets.length}</b></li>
         <li class="flex justify-between"><span>Toplam başvuru</span><b>${s.messages.length}</b></li>
       </ul>`,
      "mt-4",
    )}
    ${card(
      `<div class="flex items-center justify-between"><div><h3 class="text-base font-bold">Tehlikeli Bölge</h3><p class="text-xs text-slate-400">Tüm verileri başlangıç durumuna sıfırla.</p></div>
       <button id="reset-db" class="rounded-xl bg-rose-500/90 px-4 py-2.5 text-xs font-bold text-white hover:brightness-110">Sıfırla</button></div>`,
      "mt-4",
    )}`
  el.querySelector("#reset-db").addEventListener("click", async () => {
    if (await confirmDialog("Emin misin?", "Tüm veriler silinip demo verisiyle değiştirilecek.", { danger: true, okLabel: "Sıfırla" })) {
      store.reset()
      toast("Veritabanı sıfırlandı", "success")
    }
  })
}

// ================= USERS ============================================
function usersTab(el) {
  const { users } = store.get()
  el.innerHTML = `
    <div class="mb-3 flex gap-2">
      <input id="au-search" placeholder="Vatandaş ara..." class="min-w-0 flex-1 rounded-xl border-white/10 bg-white/5 px-4 py-3 text-sm outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/30" />
      <button id="au-add" class="shrink-0 rounded-xl bg-primary px-4 py-3 text-xs font-bold text-white hover:brightness-110">+ Vatandaş Ekle</button>
    </div>
    <div id="au-list" class="space-y-3"></div>`
  const list = el.querySelector("#au-list")
  el.querySelector("#au-add").addEventListener("click", createUserModal)
  const draw = (q = "") => {
    list.innerHTML = users
      .filter((u) => u.username.toLowerCase().includes(q.toLowerCase()))
      .map((u) => {
        const meta = roleMeta(u.role)
        return `<div class="glass rounded-2xl p-4">
        <div class="flex items-center gap-3">
          ${avatar(u.username, { size: 44, rgb: meta.rgb })}
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2 font-bold">${esc(u.username)} ${u.banned ? '<span class="rounded bg-rose-500/20 px-1.5 text-[10px] text-rose-300">BANLI</span>' : ""}</div>
            <div class="mt-0.5 flex items-center gap-2">${roleBadge(u.role)}<span class="text-[11px]" style="color:${trustColor(u.trust)}">%${u.trust}</span></div>
          </div>
          <button data-manage="${u.id}" class="rounded-xl bg-primary px-3 py-2 text-xs font-bold text-slate-900 hover:brightness-110">Yönet</button>
        </div>
      </div>`
      })
      .join("")
    list.querySelectorAll("[data-manage]").forEach((b) => b.addEventListener("click", () => manageUser(b.dataset.manage)))
  }
  draw()
  el.querySelector("#au-search").addEventListener("input", (e) => draw(e.target.value))
}

function createUserModal() {
  openModal({
    title: "Yeni Vatandaş Oluştur",
    body: `
      <div class="space-y-3">
        <div>
          <label class="mb-1 block text-xs text-slate-400">Kullanıcı Adı</label>
          <input id="cu-name" placeholder="ör: mavi_kartal" class="w-full rounded-xl border-white/10 bg-white/5 px-4 py-3 text-sm outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/30" />
        </div>
        <div>
          <label class="mb-1 block text-xs text-slate-400">Başlangıç Rolü</label>
          <select id="cu-role" class="w-full rounded-xl border-white/10 bg-white/5 px-4 py-3 text-sm outline-none focus:border-primary/60">
            ${ROLE_NAMES.map((r) => `<option value="${r}" ${r === "Vatandaş" ? "selected" : ""}>${r}</option>`).join("")}
          </select>
        </div>
        <p class="text-[11px] leading-relaxed text-slate-500">Sadece kullanıcı adı gir — sistem otomatik bir şifre üretecek. Bu şifreyi kişiye ilet.</p>
      </div>`,
    actions: [
      { label: "Vazgeç", variant: "ghost", onClick: (c) => c() },
      {
        label: "Oluştur",
        variant: "primary",
        onClick: (close, overlay) => {
          const username = overlay.querySelector("#cu-name").value.trim().replace(/\s+/g, "_")
          const role = overlay.querySelector("#cu-role").value
          if (username.length < 3) return toast("Kullanıcı adı en az 3 karakter olmalı", "error")
          if (store.userByName(username)) return toast("Bu kullanıcı adı zaten alınmış", "error")

          const password = genPassword()
          store.update((s) =>
            s.users.push({
              id: uid("u"),
              username,
              password,
              role,
              isAdmin: false,
              trust: 50,
              bio: "Yeni vatandaş.",
              banned: false,
              warnings: [],
              records: [],
              cases: [],
              votedElectionId: null,
              createdAt: Date.now(),
            }),
          )
          // Note: don't call close() here — openModal() resets the modal
          // root, and the outgoing close animation would otherwise wipe
          // the credentials modal we're about to show.
          showCredentials(username, password)
        },
      },
    ],
  })
}

function showCredentials(username, password) {
  openModal({
    title: "Hesap Oluşturuldu",
    body: `
      <p class="mb-3 text-slate-300"><b class="text-slate-900">${esc(username)}</b> için giriş bilgileri hazır. Bu şifreyi kişiye ilet — tekrar gösterilmeyecek:</p>
      <div class="space-y-2">
        <div class="flex items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3">
          <span class="text-xs text-slate-500">Kullanıcı Adı</span>
          <span class="font-mono text-base font-bold text-slate-900">${esc(username)}</span>
        </div>
        <div class="flex items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-primary/10 px-4 py-4">
          <span class="font-mono text-2xl font-bold tracking-[.35em] text-primary">${esc(password)}</span>
          <button data-copy class="rounded-xl glass px-3 py-2 text-xs font-semibold hover:bg-white/10">Kopyala</button>
        </div>
      </div>`,
    actions: [{ label: "Tamam", variant: "primary", onClick: (c) => c() }],
    onMount: (overlay) => {
      overlay.querySelector("[data-copy]")?.addEventListener("click", () => {
        navigator.clipboard?.writeText(`${username} / ${password}`)
        toast("Giriş bilgileri kopyalandı", "success")
      })
    },
  })
}

function manageUser(id) {
  const u = store.userById(id)
  if (!u) return
  openModal({
    title: `Yönet · ${u.username}`,
    body: `
      <div class="space-y-4">
        <div>
          <label class="mb-1 block text-xs text-slate-400">Rol / Prestij</label>
          <select id="mu-role" class="w-full rounded-xl border-white/10 bg-white/5 px-4 py-3 text-sm outline-none focus:border-primary/60">
            ${ROLE_NAMES.map((r) => `<option value="${r}" ${u.role === r ? "selected" : ""}>${r}</option>`).join("")}
          </select>
        </div>
        <div>
          <label class="mb-1 flex justify-between text-xs text-slate-400"><span>Güven Yüzdesi</span><span id="mu-tval" class="font-bold text-primary">%${u.trust}</span></label>
          <input id="mu-trust" type="range" min="0" max="100" value="${u.trust}" class="w-full accent-cyan-400" />
        </div>
        <label class="flex items-center gap-2 text-sm"><input id="mu-admin" type="checkbox" ${u.isAdmin ? "checked" : ""} class="h-4 w-4 rounded accent-cyan-400" /> Yönetici yetkisi</label>

        <div class="grid grid-cols-2 gap-2 pt-1">
          <button id="mu-warn" class="rounded-xl bg-amber-400/15 px-3 py-2.5 text-xs font-bold text-amber-300 hover:bg-amber-400/25">⚠️ Uyarı Ver</button>
          <button id="mu-record" class="rounded-xl bg-rose-400/15 px-3 py-2.5 text-xs font-bold text-rose-300 hover:bg-rose-400/25">📄 Sicil Ekle</button>
          <button id="mu-case" class="rounded-xl bg-sky-400/15 px-3 py-2.5 text-xs font-bold text-sky-300 hover:bg-sky-400/25">⚖️ Dava Aç</button>
          <button id="mu-ban" class="rounded-xl px-3 py-2.5 text-xs font-bold ${u.banned ? "bg-emerald-400/15 text-emerald-300 hover:bg-emerald-400/25" : "bg-rose-500/20 text-rose-300 hover:bg-rose-500/30"}">${u.banned ? "✓ Ban Kaldır" : "⛔ Banla"}</button>
        </div>
      </div>`,
    actions: [
      { label: "Vazgeç", variant: "ghost", onClick: (c) => c() },
      {
        label: "Kaydet",
        variant: "primary",
        onClick: (close, overlay) => {
          const role = overlay.querySelector("#mu-role").value
          const trust = parseInt(overlay.querySelector("#mu-trust").value, 10)
          const isAdmin = overlay.querySelector("#mu-admin").checked
          store.update((s) => {
            const x = s.users.find((y) => y.id === id)
            x.role = role
            x.trust = trust
            x.isAdmin = isAdmin
          })
          toast("Kullanıcı güncellendi", "success")
          close()
        },
      },
    ],
    onMount: (overlay, close) => {
      const trustInput = overlay.querySelector("#mu-trust")
      trustInput.addEventListener("input", () => (overlay.querySelector("#mu-tval").textContent = "%" + trustInput.value))

      overlay.querySelector("#mu-warn").addEventListener("click", () => {
        const reason = prompt("Uyarı sebebi:")
        if (!reason) return
        store.update((s) => s.users.find((y) => y.id === id).warnings.push({ id: uid("w"), reason, date: Date.now() }))
        toast("Uyarı eklendi", "warn")
        close()
      })
      overlay.querySelector("#mu-record").addEventListener("click", () => {
        const title = prompt("Sicil kaydı başlığı:")
        if (!title) return
        const note = prompt("Not (opsiyonel):") || ""
        store.update((s) => s.users.find((y) => y.id === id).records.push({ id: uid("rec"), title, note, date: Date.now() }))
        toast("Sicil kaydı eklendi", "error")
        close()
      })
      overlay.querySelector("#mu-case").addEventListener("click", () => {
        const title = prompt("Dava başlığı:")
        if (!title) return
        store.update((s) => s.users.find((y) => y.id === id).cases.push({ id: uid("case"), title, status: "Görülüyor", date: Date.now() }))
        toast("Dava açıldı", "info")
        close()
      })
      overlay.querySelector("#mu-ban").addEventListener("click", async () => {
        const ban = !u.banned
        if (await confirmDialog(ban ? "Banla" : "Ban Kaldır", `${u.username} ${ban ? "yasaklanacak" : "yasağı kaldırılacak"}.`, { danger: ban, okLabel: ban ? "Banla" : "Kaldır" })) {
          store.update((s) => (s.users.find((y) => y.id === id).banned = ban))
          toast(ban ? "Kullanıcı yasaklandı" : "Yasak kaldırıldı", ban ? "error" : "success")
          close()
        }
      })
    },
  })
}

// ================= ELECTIONS ========================================
function electionsTab(el) {
  const { elections } = store.get()
  el.innerHTML = `
    ${card(`<div class="flex items-center justify-between"><h3 class="text-base font-bold">Seçim Yönetimi</h3>
      <button id="new-election" class="rounded-xl bg-accent px-4 py-2.5 text-xs font-bold text-slate-900 hover:brightness-110">+ Yeni Seçim</button></div>`)}
    <div class="mt-4 space-y-4">
      ${
        elections.length
          ? elections
              .map((e) => {
                const total = e.parties.reduce((a, p) => a + p.votes, 0) || 1
                return card(`
        <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 class="font-bold">${esc(e.title)}</h4>
            <span class="text-xs ${e.active ? "text-emerald-300" : "text-slate-500"}">${e.active ? "🟢 Aktif" : "⚪ Kapalı"} · ${e.endsAt ? countdown(e.endsAt) : "süresiz"}</span>
          </div>
          <div class="flex gap-2">
            <button data-add-party="${e.id}" class="rounded-lg glass px-3 py-1.5 text-xs font-semibold hover:bg-white/10">+ Parti</button>
            <button data-toggle="${e.id}" class="rounded-lg px-3 py-1.5 text-xs font-semibold ${e.active ? "bg-rose-500/20 text-rose-300" : "bg-emerald-500/20 text-emerald-300"}">${e.active ? "Bitir" : "Başlat"}</button>
            <button data-del-election="${e.id}" class="rounded-lg bg-white/5 px-3 py-1.5 text-xs text-slate-400 hover:text-rose-300">Sil</button>
          </div>
        </div>
        <div class="space-y-2">
          ${e.parties
            .map((p) => {
              const pct = Math.round((p.votes / total) * 100)
              return `<div class="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2">
              <span class="grid h-8 w-8 place-items-center rounded-lg" style="background:${hexA(p.color, 0.2)}">${esc(p.logo || "🏳️")}</span>
              <div class="min-w-0 flex-1">
                <div class="flex justify-between text-xs"><b style="color:${p.color}">${esc(p.name)}</b><span class="text-slate-400">${p.votes} oy · %${pct}</span></div>
                <div class="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10"><div class="h-full rounded-full" style="width:${pct}%;background:${p.color}"></div></div>
              </div>
              <button data-del-party="${e.id}:${p.id}" class="text-xs text-slate-500 hover:text-rose-300">✕</button>
            </div>`
            })
            .join("")}
        </div>`)
              })
              .join("")
          : card(`<p class="py-8 text-center text-sm text-slate-400">Henüz seçim oluşturulmadı.</p>`)
      }
    </div>`

  el.querySelector("#new-election").addEventListener("click", newElectionModal)
  el.querySelectorAll("[data-toggle]").forEach((b) =>
    b.addEventListener("click", () => {
      store.update((s) => {
        const e = s.elections.find((x) => x.id === b.dataset.toggle)
        e.active = !e.active
      })
      toast("Seçim durumu güncellendi", "info")
    }),
  )
  el.querySelectorAll("[data-add-party]").forEach((b) =>
    b.addEventListener("click", () => addPartyModal(b.dataset.addParty)),
  )
  el.querySelectorAll("[data-del-party]").forEach((b) =>
    b.addEventListener("click", () => {
      const [eid, pid] = b.dataset.delParty.split(":")
      store.update((s) => {
        const e = s.elections.find((x) => x.id === eid)
        e.parties = e.parties.filter((p) => p.id !== pid)
      })
      toast("Parti silindi", "info")
    }),
  )
  el.querySelectorAll("[data-del-election]").forEach((b) =>
    b.addEventListener("click", async () => {
      if (await confirmDialog("Seçimi sil", "Bu seçim tamamen silinecek.", { danger: true, okLabel: "Sil" })) {
        store.update((s) => (s.elections = s.elections.filter((e) => e.id !== b.dataset.delElection)))
        toast("Seçim silindi", "info")
      }
    }),
  )
}

function newElectionModal() {
  openModal({
    title: "Yeni Seçim Başlat",
    body: `
      <div class="space-y-3">
        <input id="el-title" placeholder="Seçim başlığı" class="w-full rounded-xl border-white/10 bg-white/5 px-4 py-3 text-sm outline-none focus:border-primary/60" />
        <div>
          <label class="mb-1 block text-xs text-slate-400">Süre (saat) — geri sayım</label>
          <input id="el-hours" type="number" min="1" value="72" class="w-full rounded-xl border-white/10 bg-white/5 px-4 py-3 text-sm outline-none focus:border-primary/60" />
        </div>
      </div>`,
    actions: [
      { label: "Vazgeç", variant: "ghost", onClick: (c) => c() },
      {
        label: "Oluştur",
        variant: "primary",
        onClick: (close, overlay) => {
          const title = overlay.querySelector("#el-title").value.trim()
          const hours = parseInt(overlay.querySelector("#el-hours").value, 10) || 72
          if (!title) return toast("Başlık zorunlu", "error")
          store.update((s) =>
            s.elections.push({
              id: uid("e"),
              title,
              active: true,
              endsAt: Date.now() + hours * 3600000,
              parties: [],
            }),
          )
          toast("Seçim başlatıldı", "success")
          close()
        },
      },
    ],
  })
}

function addPartyModal(eid) {
  const swatches = ["#22d3ee", "#34d399", "#fbbf24", "#fb7185", "#38bdf8", "#a78bfa", "#f472b6", "#f97316"]
  openModal({
    title: "Parti Ekle",
    body: `
      <div class="space-y-3">
        <input id="pt-name" placeholder="Parti adı" class="w-full rounded-xl border-white/10 bg-white/5 px-4 py-3 text-sm outline-none focus:border-primary/60" />
        <input id="pt-logo" maxlength="2" placeholder="Logo (emoji, ör: 🌊)" class="w-full rounded-xl border-white/10 bg-white/5 px-4 py-3 text-center text-lg outline-none focus:border-primary/60" />
        <div>
          <label class="mb-2 block text-xs text-slate-400">Renk seç</label>
          <div id="pt-colors" class="flex flex-wrap gap-2">
            ${swatches.map((c, i) => `<button data-color="${c}" class="h-9 w-9 rounded-full ring-2 ring-offset-2 ring-offset-slate-900 ${i === 0 ? "ring-white" : "ring-transparent"}" style="background:${c}"></button>`).join("")}
          </div>
        </div>
      </div>`,
    actions: [
      { label: "Vazgeç", variant: "ghost", onClick: (c) => c() },
      {
        label: "Ekle",
        variant: "primary",
        onClick: (close, overlay) => {
          const name = overlay.querySelector("#pt-name").value.trim()
          const logo = overlay.querySelector("#pt-logo").value.trim() || "🏳️"
          const color = overlay.dataset.color || swatches[0]
          if (!name) return toast("Parti adı zorunlu", "error")
          store.update((s) => {
            const e = s.elections.find((x) => x.id === eid)
            e.parties.push({ id: uid("p"), name, color, logo, votes: 0 })
          })
          toast("Parti eklendi", "success")
          close()
        },
      },
    ],
    onMount: (overlay) => {
      overlay.dataset.color = swatches[0]
      overlay.querySelectorAll("[data-color]").forEach((b) =>
        b.addEventListener("click", () => {
          overlay.dataset.color = b.dataset.color
          overlay.querySelectorAll("[data-color]").forEach((x) => x.classList.replace("ring-white", "ring-transparent"))
          b.classList.replace("ring-transparent", "ring-white")
        }),
      )
    },
  })
}

// ================= TICKETS ==========================================
function ticketsTab(el) {
  const { tickets } = store.get()
  const sorted = [...tickets].sort((a, b) => b.createdAt - a.createdAt)
  el.innerHTML = sorted.length
    ? sorted
        .map((t) => {
          const by = store.userById(t.by)
          return card(`
        <div class="flex items-center justify-between gap-2">
          <span class="font-bold">${esc(t.title)}</span>
          <span class="rounded-full px-2 py-0.5 text-[11px] font-semibold ${
            t.status === "approved"
              ? "bg-emerald-400/15 text-emerald-300"
              : t.status === "rejected"
                ? "bg-rose-400/15 text-rose-300"
                : "bg-amber-400/15 text-amber-300"
          }">${t.status === "approved" ? "Onaylı" : t.status === "rejected" ? "Reddedildi" : "Beklemede"}</span>
        </div>
        <p class="mt-1 text-xs text-slate-400">Şikayetçi: <b class="text-slate-300">${esc(by?.username || "?")}</b> → Hedef: <b class="text-slate-300">${esc(t.target || "-")}</b> · ${timeAgo(t.createdAt)}</p>
        <p class="mt-2 text-sm text-slate-300">${esc(t.detail)}</p>
        ${t.evidence ? `<a href="${esc(t.evidence)}" target="_blank" rel="noopener" class="mt-2 inline-block text-xs text-primary underline">📎 Kanıtı görüntüle</a>` : ""}
        ${
          t.status === "pending"
            ? `<div class="mt-3 flex gap-2">
              <button data-approve="${t.id}" class="flex-1 rounded-xl bg-emerald-500/90 py-2 text-xs font-bold text-white hover:brightness-110">Onayla</button>
              <button data-reject="${t.id}" class="flex-1 rounded-xl bg-rose-500/90 py-2 text-xs font-bold text-white hover:brightness-110">Reddet</button>
            </div>`
            : ""
        }`, "mb-3")
        })
        .join("")
    : card(`<p class="py-8 text-center text-sm text-slate-400">Şikayet bulunmuyor.</p>`)

  const decide = (id, status) => {
    store.update((s) => (s.tickets.find((t) => t.id === id).status = status))
    toast(status === "approved" ? "Şikayet onaylandı" : "Şikayet reddedildi", status === "approved" ? "success" : "error")
  }
  el.querySelectorAll("[data-approve]").forEach((b) => b.addEventListener("click", () => decide(b.dataset.approve, "approved")))
  el.querySelectorAll("[data-reject]").forEach((b) => b.addEventListener("click", () => decide(b.dataset.reject, "rejected")))
}

// ================= MESSAGES / JOB APPS ==============================
function messagesTab(el) {
  const { messages } = store.get()
  const sorted = [...messages].sort((a, b) => b.createdAt - a.createdAt)
  el.innerHTML = sorted.length
    ? sorted
        .map((m) =>
          card(`
      <div class="flex items-center justify-between gap-2">
        <span class="font-bold">${esc(m.subject)}</span>
        <span class="rounded-full px-2 py-0.5 text-[11px] font-semibold ${
          m.status === "approved" ? "bg-emerald-400/15 text-emerald-300" : m.status === "rejected" ? "bg-rose-400/15 text-rose-300" : "bg-amber-400/15 text-amber-300"
        }">${m.status === "approved" ? "Kabul" : m.status === "rejected" ? "Red" : "Beklemede"}</span>
      </div>
      <p class="mt-1 text-xs text-slate-400">Gönderen: <b class="text-slate-300">${esc(m.byName)}</b> · ${timeAgo(m.createdAt)}</p>
      <p class="mt-2 text-sm text-slate-300">${esc(m.body)}</p>
      ${m.reply ? `<div class="mt-2 rounded-xl border border-primary/30 bg-primary/10 px-3 py-2 text-xs text-primary">Yanıtın: ${esc(m.reply)}</div>` : ""}
      <div class="mt-3 flex gap-2">
        <button data-reply="${m.id}" class="flex-1 rounded-xl glass py-2 text-xs font-bold hover:bg-white/10">Yanıtla</button>
        <button data-accept="${m.id}" class="flex-1 rounded-xl bg-emerald-500/90 py-2 text-xs font-bold text-white hover:brightness-110">Kabul</button>
        <button data-decline="${m.id}" class="flex-1 rounded-xl bg-rose-500/90 py-2 text-xs font-bold text-white hover:brightness-110">Red</button>
      </div>`, "mb-3"),
        )
        .join("")
    : card(`<p class="py-8 text-center text-sm text-slate-400">Başvuru bulunmuyor.</p>`)

  const setStatus = (id, status) => {
    store.update((s) => (s.messages.find((m) => m.id === id).status = status))
    toast(status === "approved" ? "Başvuru kabul edildi" : "Başvuru reddedildi", status === "approved" ? "success" : "error")
  }
  el.querySelectorAll("[data-accept]").forEach((b) => b.addEventListener("click", () => setStatus(b.dataset.accept, "approved")))
  el.querySelectorAll("[data-decline]").forEach((b) => b.addEventListener("click", () => setStatus(b.dataset.decline, "rejected")))
  el.querySelectorAll("[data-reply]").forEach((b) =>
    b.addEventListener("click", () => {
      const reply = prompt("Yanıtın:")
      if (!reply) return
      store.update((s) => (s.messages.find((m) => m.id === b.dataset.reply).reply = reply))
      toast("Yanıt gönderildi", "success")
    }),
  )
}
