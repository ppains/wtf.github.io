// =====================================================================
// e-backweeds · Citizen (Vatandaş) panel
// =====================================================================
import { store, uid } from "./store.js"
import { roleBadge, roleMeta, trustColor, hexA } from "./roles.js"
import { esc, timeAgo, countdown, toast, openModal, avatar, initials } from "./ui.js"

export const CITIZEN_TABS = [
  { id: "profile", label: "Profil", icon: "👤" },
  { id: "election", label: "Seçim", icon: "🗳️" },
  { id: "citizens", label: "Vatandaşlar", icon: "🏙️" },
  { id: "tickets", label: "Talepler", icon: "📮" },
  { id: "contact", label: "İletişim", icon: "💼" },
]

function card(inner, extra = "") {
  return `<div class="glass rounded-3xl p-5 shadow-xl ${extra}">${inner}</div>`
}

// ---------------------------------------------------------------------
export function renderCitizenView(el, tab) {
  const me = store.currentUser()
  if (!me) return
  const map = {
    profile: profileTab,
    election: electionTab,
    citizens: citizensTab,
    tickets: ticketsTab,
    contact: contactTab,
  }
  ;(map[tab] || profileTab)(el, me)
}

// ================= PROFILE ==========================================
function profileTab(el, me) {
  const meta = roleMeta(me.role)
  const tc = trustColor(me.trust)

  el.innerHTML = `
    ${card(`
      <div class="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
        ${avatar(me.username, { size: 76, rgb: meta.rgb })}
        <div class="flex-1 text-center sm:text-left">
          <div class="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <h2 class="text-2xl font-extrabold">${esc(me.username)}</h2>
            ${roleBadge(me.role, { size: "lg" })}
          </div>
          <p class="mt-1 text-sm text-slate-400">${esc(me.bio || "")}</p>
          <div class="mt-4">
            <div class="mb-1 flex items-center justify-between text-xs">
              <span class="font-medium text-slate-400">Güven Yüzdesi</span>
              <span class="font-bold" style="color:${tc}">%${me.trust}</span>
            </div>
            <div class="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
              <div class="h-full rounded-full transition-all" style="width:${me.trust}%;background:${tc}"></div>
            </div>
          </div>
        </div>
      </div>`)}

    <div class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
      ${statBox("Rol", meta.rgb ? `<span class="rgb-text">${meta.label}</span>` : meta.label)}
      ${statBox("Güven", `%${me.trust}`)}
      ${statBox("Sicil Kaydı", me.records.length)}
      ${statBox("Aktif Dava", me.cases.length)}
    </div>

    <div class="mt-4 grid gap-4 lg:grid-cols-2">
      ${card(`
        <div class="mb-3 flex items-center gap-2 text-sm font-bold"><span>📄</span> Adli Sicil Kaydı</div>
        ${
          me.records.length
            ? me.records
                .map(
                  (r) => `<div class="mb-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              <div class="flex items-center justify-between">
                <span class="font-semibold text-rose-300">${esc(r.title)}</span>
                <span class="text-[11px] text-slate-500">${timeAgo(r.date)}</span>
              </div>
              <p class="mt-1 text-xs text-slate-400">${esc(r.note || "")}</p>
            </div>`,
                )
                .join("")
            : `<p class="rounded-2xl border border-emerald-400/20 bg-emerald-400/5 px-4 py-6 text-center text-sm text-emerald-300">Sicilin tertemiz ✓</p>`
        }`)}

      ${card(`
        <div class="mb-3 flex items-center gap-2 text-sm font-bold"><span>⚖️</span> Mahkeme Davaları</div>
        ${
          me.cases.length
            ? me.cases
                .map(
                  (c) => `<div class="mb-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              <div class="flex items-center justify-between">
                <span class="font-semibold text-amber-300">${esc(c.title)}</span>
                <span class="rounded-full bg-amber-400/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300">${esc(c.status)}</span>
              </div>
              <p class="mt-1 text-[11px] text-slate-500">${timeAgo(c.date)}</p>
            </div>`,
                )
                .join("")
            : `<p class="rounded-2xl border border-white/10 bg-white/5 px-4 py-6 text-center text-sm text-slate-400">Aktif dava yok.</p>`
        }`)}
    </div>

    ${
      me.warnings.length
        ? card(
            `<div class="mb-3 flex items-center gap-2 text-sm font-bold text-amber-300"><span>⚠️</span> Uyarılar (${me.warnings.length})</div>` +
              me.warnings
                .map(
                  (w) =>
                    `<div class="mb-2 rounded-2xl border border-amber-400/20 bg-amber-400/5 px-4 py-2 text-xs text-amber-200">${esc(w.reason)} · <span class="text-slate-500">${timeAgo(w.date)}</span></div>`,
                )
                .join(""),
            "mt-4",
          )
        : ""
    }`
}

function statBox(label, value) {
  return `<div class="glass rounded-2xl px-4 py-3 text-center">
    <div class="text-lg font-extrabold">${value}</div>
    <div class="text-[11px] uppercase tracking-wide text-slate-400">${esc(label)}</div>
  </div>`
}

// ================= ELECTION =========================================
function electionTab(el, me) {
  const { elections } = store.get()
  const active = elections.filter((e) => e.active)
  if (!active.length) {
    el.innerHTML = card(
      `<div class="py-10 text-center text-slate-400"><div class="mb-2 text-4xl">🗳️</div>Şu anda aktif bir seçim bulunmuyor.</div>`,
    )
    return
  }

  el.innerHTML = active
    .map((e) => {
      const total = e.parties.reduce((s, p) => s + p.votes, 0) || 1
      const voted = me.votedElectionId === e.id
      const ended = e.endsAt && e.endsAt < Date.now()
      return card(`
      <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 class="text-lg font-extrabold">${esc(e.title)}</h3>
        <span class="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold ${ended ? "text-rose-300" : "text-emerald-300"}"
          data-countdown="${e.endsAt || ""}">${ended ? "Sona erdi" : "⏳ " + (e.endsAt ? countdown(e.endsAt) : "Süresiz")}</span>
      </div>
      <div class="space-y-3">
        ${e.parties
          .map((p) => {
            const pct = Math.round((p.votes / total) * 100)
            return `<div class="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div class="mb-2 flex items-center justify-between gap-2">
              <div class="flex items-center gap-3">
                <span class="grid h-10 w-10 place-items-center rounded-xl text-xl" style="background:${hexA(p.color, 0.18)}">${esc(p.logo || "🏳️")}</span>
                <div>
                  <div class="font-bold" style="color:${p.color}">${esc(p.name)}</div>
                  <div class="text-[11px] text-slate-400">${p.votes} oy · %${pct}</div>
                </div>
              </div>
              ${
                voted || ended
                  ? ""
                  : `<button data-vote="${e.id}:${p.id}" class="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-slate-900 transition hover:brightness-110 active:scale-95">Oy Ver</button>`
              }
            </div>
            <div class="h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div class="h-full rounded-full transition-all" style="width:${pct}%;background:${p.color}"></div>
            </div>
          </div>`
          })
          .join("")}
      </div>
      <p class="mt-4 text-center text-xs ${voted ? "text-emerald-300" : "text-slate-500"}">
        ${voted ? "✓ Bu seçimde oyunu kullandın (her vatandaş 1 kez oy verebilir)." : ended ? "Bu seçim sona erdi." : "Her vatandaş yalnızca 1 kez oy kullanabilir."}
      </p>`)
    })
    .join("")

  el.querySelectorAll("[data-vote]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const [eid, pid] = btn.dataset.vote.split(":")
      castVote(eid, pid)
    }),
  )
}

function castVote(eid, pid) {
  const me = store.currentUser()
  if (me.votedElectionId === eid) return toast("Zaten oy kullandın", "warn")
  store.update((s) => {
    const e = s.elections.find((x) => x.id === eid)
    if (!e || !e.active) return
    if (e.endsAt && e.endsAt < Date.now()) return
    const p = e.parties.find((x) => x.id === pid)
    if (!p) return
    p.votes += 1
    const u = s.users.find((x) => x.id === me.id)
    u.votedElectionId = eid
  })
  toast("Oyun kaydedildi", "success")
}

// ================= CITIZENS =========================================
function citizensTab(el, me) {
  const { users } = store.get()
  el.innerHTML = `
    <div class="mb-3">
      <input id="cz-search" placeholder="Vatandaş ara..." class="w-full rounded-xl border-white/10 bg-white/5 px-4 py-3 text-sm outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/30" />
    </div>
    <div id="cz-list" class="grid gap-3 sm:grid-cols-2"></div>`

  const list = el.querySelector("#cz-list")
  const draw = (q = "") => {
    const items = users.filter((u) => u.username.toLowerCase().includes(q.toLowerCase()))
    list.innerHTML = items
      .map((u) => {
        const meta = roleMeta(u.role)
        return `<div class="glass flex items-center gap-3 rounded-2xl p-4">
        ${avatar(u.username, { size: 44, rgb: meta.rgb })}
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2 truncate font-bold">${esc(u.username)} ${u.banned ? '<span class="text-[10px] text-rose-400">BANLI</span>' : ""}</div>
          <div class="mt-0.5">${roleBadge(u.role)}</div>
        </div>
        <button data-inspect="${u.id}" class="rounded-xl glass px-3 py-2 text-xs font-semibold hover:bg-white/10">İncele</button>
      </div>`
      })
      .join("")
    list.querySelectorAll("[data-inspect]").forEach((b) =>
      b.addEventListener("click", () => inspectCitizen(b.dataset.inspect)),
    )
  }
  draw()
  el.querySelector("#cz-search").addEventListener("input", (e) => draw(e.target.value))
}

export function inspectCitizen(id) {
  const u = store.userById(id)
  if (!u) return
  const meta = roleMeta(u.role)
  const tc = trustColor(u.trust)
  openModal({
    title: "Vatandaş Profili",
    body: `
      <div class="flex items-center gap-4">
        ${avatar(u.username, { size: 60, rgb: meta.rgb })}
        <div>
          <div class="flex items-center gap-2 text-lg font-bold">${esc(u.username)}</div>
          <div class="mt-1">${roleBadge(u.role, { size: "lg" })}</div>
        </div>
      </div>
      <p class="mt-3 text-slate-400">${esc(u.bio || "")}</p>
      <div class="mt-4">
        <div class="mb-1 flex justify-between text-xs"><span class="text-slate-400">Güven / Prestij</span><span style="color:${tc}" class="font-bold">%${u.trust}</span></div>
        <div class="h-2.5 w-full overflow-hidden rounded-full bg-white/10"><div class="h-full rounded-full" style="width:${u.trust}%;background:${tc}"></div></div>
      </div>
      <div class="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
        <div class="rounded-xl bg-white/5 py-3"><div class="text-base font-bold">${u.records.length}</div><div class="text-slate-500">Sicil</div></div>
        <div class="rounded-xl bg-white/5 py-3"><div class="text-base font-bold">${u.cases.length}</div><div class="text-slate-500">Dava</div></div>
        <div class="rounded-xl bg-white/5 py-3"><div class="text-base font-bold">${u.warnings.length}</div><div class="text-slate-500">Uyarı</div></div>
      </div>
      <div class="mt-3 text-center text-[11px] text-slate-500">Yetki: ${u.isAdmin ? "Yönetici" : "Vatandaş"} · Katılım ${timeAgo(u.createdAt)}</div>`,
    actions: [{ label: "Kapat", variant: "ghost", onClick: (c) => c() }],
  })
}

// ================= TICKETS (complaints) =============================
function ticketsTab(el, me) {
  const { tickets } = store.get()
  const mine = tickets.filter((t) => t.by === me.id)
  el.innerHTML = `
    ${card(`
      <div class="flex items-center justify-between gap-3">
        <div>
          <h3 class="text-base font-bold">Şikayet & Talep</h3>
          <p class="text-xs text-slate-400">Kanıt yükleyerek bir vatandaşı şikayet et.</p>
        </div>
        <button id="new-ticket" class="rounded-xl bg-danger px-4 py-2.5 text-xs font-bold text-white transition hover:brightness-110">+ Yeni Şikayet</button>
      </div>`)}
    <div class="mt-4 space-y-3">
      ${
        mine.length
          ? mine
              .map((t) => ticketRow(t))
              .join("")
          : card(`<p class="py-8 text-center text-sm text-slate-400">Henüz oluşturduğun bir talep yok.</p>`)
      }
    </div>`

  el.querySelector("#new-ticket").addEventListener("click", () => newTicketModal(me))
}

function ticketRow(t) {
  const badge = {
    pending: '<span class="rounded-full bg-amber-400/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300">Beklemede</span>',
    approved: '<span class="rounded-full bg-emerald-400/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">Onaylandı</span>',
    rejected: '<span class="rounded-full bg-rose-400/15 px-2 py-0.5 text-[11px] font-semibold text-rose-300">Reddedildi</span>',
  }[t.status]
  return `<div class="glass rounded-2xl p-4">
    <div class="flex items-center justify-between gap-2">
      <span class="font-semibold">${esc(t.title)}</span>${badge}
    </div>
    <p class="mt-1 text-xs text-slate-400">Hedef: <b class="text-slate-300">${esc(t.target || "-")}</b> · ${timeAgo(t.createdAt)}</p>
    <p class="mt-2 text-sm text-slate-300">${esc(t.detail)}</p>
    ${t.evidence ? `<a href="${esc(t.evidence)}" target="_blank" rel="noopener" class="mt-2 inline-block text-xs text-primary underline">📎 Kanıtı görüntüle</a>` : ""}
  </div>`
}

function newTicketModal(me) {
  openModal({
    title: "Yeni Şikayet Oluştur",
    body: `
      <div class="space-y-3">
        <input id="tk-title" placeholder="Başlık" class="w-full rounded-xl border-white/10 bg-white/5 px-4 py-3 text-sm outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/30" />
        <input id="tk-target" placeholder="Şikayet edilen vatandaş (kullanıcı adı)" class="w-full rounded-xl border-white/10 bg-white/5 px-4 py-3 text-sm outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/30" />
        <textarea id="tk-detail" rows="3" placeholder="Açıklama / olayın detayı" class="w-full rounded-xl border-white/10 bg-white/5 px-4 py-3 text-sm outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/30"></textarea>
        <div>
          <label class="mb-1 block text-xs text-slate-400">Kanıt (dosya seç veya URL yapıştır)</label>
          <input id="tk-file" type="file" accept="image/*" class="mb-2 w-full text-xs text-slate-400 file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-slate-200" />
          <input id="tk-url" placeholder="https://..." class="w-full rounded-xl border-white/10 bg-white/5 px-4 py-3 text-sm outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/30" />
        </div>
      </div>`,
    actions: [
      { label: "Vazgeç", variant: "ghost", onClick: (c) => c() },
      {
        label: "Gönder",
        variant: "danger",
        onClick: (close, overlay) => {
          const title = overlay.querySelector("#tk-title").value.trim()
          const target = overlay.querySelector("#tk-target").value.trim()
          const detail = overlay.querySelector("#tk-detail").value.trim()
          const url = overlay.querySelector("#tk-url").value.trim()
          const file = overlay.querySelector("#tk-file").files[0]
          if (!title || !detail) return toast("Başlık ve açıklama zorunlu", "error")

          const submit = (evidence) => {
            store.update((s) =>
              s.tickets.push({
                id: uid("t"),
                type: "complaint",
                title,
                by: me.id,
                target,
                detail,
                evidence: evidence || "",
                status: "pending",
                createdAt: Date.now(),
              }),
            )
            toast("Şikayetin yetkililere iletildi", "success")
            close()
          }
          if (file) {
            const reader = new FileReader()
            reader.onload = () => submit(reader.result)
            reader.readAsDataURL(file)
          } else submit(url)
        },
      },
    ],
  })
}

// ================= CONTACT / JOB ====================================
function contactTab(el, me) {
  const { messages } = store.get()
  const mine = messages.filter((m) => m.by === me.id)
  el.innerHTML = `
    ${card(`
      <div class="flex items-center justify-between gap-3">
        <div>
          <h3 class="text-base font-bold">İş Başvurusu & İletişim</h3>
          <p class="text-xs text-slate-400">Yetkililere / adminlere özel mesaj gönder.</p>
        </div>
        <button id="new-msg" class="rounded-xl bg-accent px-4 py-2.5 text-xs font-bold text-slate-900 transition hover:brightness-110">+ Başvuru</button>
      </div>`)}
    <div class="mt-4 space-y-3">
      ${
        mine.length
          ? mine
              .map(
                (m) => `<div class="glass rounded-2xl p-4">
        <div class="flex items-center justify-between gap-2">
          <span class="font-semibold">${esc(m.subject)}</span>
          <span class="rounded-full px-2 py-0.5 text-[11px] font-semibold ${
            m.status === "approved"
              ? "bg-emerald-400/15 text-emerald-300"
              : m.status === "rejected"
                ? "bg-rose-400/15 text-rose-300"
                : "bg-amber-400/15 text-amber-300"
          }">${m.status === "approved" ? "Kabul" : m.status === "rejected" ? "Red" : "Beklemede"}</span>
        </div>
        <p class="mt-2 text-sm text-slate-300">${esc(m.body)}</p>
        ${m.reply ? `<div class="mt-2 rounded-xl border border-primary/30 bg-primary/10 px-3 py-2 text-xs text-primary">Yanıt: ${esc(m.reply)}</div>` : ""}
        <p class="mt-1 text-[11px] text-slate-500">${timeAgo(m.createdAt)}</p>
      </div>`,
              )
              .join("")
          : card(`<p class="py-8 text-center text-sm text-slate-400">Henüz gönderdiğin bir başvuru yok.</p>`)
      }
    </div>`

  el.querySelector("#new-msg").addEventListener("click", () => newMessageModal(me))
}

function newMessageModal(me) {
  openModal({
    title: "Yeni Başvuru / Mesaj",
    body: `
      <div class="space-y-3">
        <input id="ms-sub" placeholder="Konu (ör: Zabıta pozisyonu başvurusu)" class="w-full rounded-xl border-white/10 bg-white/5 px-4 py-3 text-sm outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/30" />
        <textarea id="ms-body" rows="4" placeholder="Mesajın..." class="w-full rounded-xl border-white/10 bg-white/5 px-4 py-3 text-sm outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/30"></textarea>
      </div>`,
    actions: [
      { label: "Vazgeç", variant: "ghost", onClick: (c) => c() },
      {
        label: "Gönder",
        variant: "primary",
        onClick: (close, overlay) => {
          const subject = overlay.querySelector("#ms-sub").value.trim()
          const body = overlay.querySelector("#ms-body").value.trim()
          if (!subject || !body) return toast("Konu ve mesaj zorunlu", "error")
          store.update((s) =>
            s.messages.push({
              id: uid("m"),
              type: "job",
              subject,
              body,
              by: me.id,
              byName: me.username,
              status: "pending",
              reply: "",
              createdAt: Date.now(),
            }),
          )
          toast("Başvurun gönderildi", "success")
          close()
        },
      },
    ],
  })
}
