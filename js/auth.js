// =====================================================================
// e-backweeds · Authentication (login + register)
// ---------------------------------------------------------------------
// Users can sign in with username/password.
// Everyone can also create a new citizen account and receive a generated password.
// =====================================================================
import { store, uid } from "./store.js"
import { toast, openModal } from "./ui.js"

const ADMIN_USER = "lile"
const ADMIN_PASS = "90190"

function genPassword() {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join("")
}

export function renderAuth(root) {
  root.innerHTML = `
    <div class="min-h-[calc(100dvh-2rem)] flex items-center justify-center py-8">
      <div class="w-full max-w-md rounded-[2rem] border border-white/10 bg-slate-950/70 p-1 shadow-2xl">
        <div class="glass-strong overflow-hidden rounded-[1.75rem] shadow-2xl">
          <div class="px-6 py-6 text-center">
            <div class="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-3xl bg-slate-900/80 text-3xl shadow-xl shadow-cyan-500/10">🏙️</div>
            <h1 class="text-3xl font-extrabold tracking-tight text-slate-100">e-<span class="text-primary">backweeds</span></h1>
            <p class="mt-1 text-sm text-slate-400">Şehir simülasyonu ve e-devlet yönetim paneli.</p>
          </div>

          <div class="border-t border-white/10 px-6 pb-6 pt-4">
            <div class="mb-5 grid grid-cols-2 gap-3">
              <button data-mode="login" class="auth-mode rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-slate-950 transition">Giriş</button>
              <button data-mode="register" class="auth-mode rounded-2xl glass px-4 py-3 text-sm font-semibold text-slate-100 transition hover:bg-white/10">Kayıt</button>
            </div>
            <div id="auth-form"></div>
          </div>
        </div>
      </div>
    </div>`

  const formRoot = root.querySelector("#auth-form")
  const modeButtons = root.querySelectorAll(".auth-mode")

  function renderForm(mode) {
    modeButtons.forEach((btn) => {
      btn.classList.toggle("bg-primary", btn.dataset.mode === mode)
      btn.classList.toggle("text-slate-950", btn.dataset.mode === mode)
      btn.classList.toggle("glass", btn.dataset.mode !== mode)
      btn.classList.toggle("text-slate-100", btn.dataset.mode !== mode)
    })

    if (mode === "register") {
      formRoot.innerHTML = `
        <form data-form="register" class="space-y-4">
          <div>
            <label class="mb-1 block text-xs font-medium text-slate-400">Kullanıcı Adı</label>
            <input name="username" autocomplete="username" required
              class="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-primary/60 focus:ring-2 focus:ring-primary/30"
              placeholder="ör: mavi_kartal" />
          </div>
          <div>
            <label class="mb-1 block text-xs font-medium text-slate-400">Kısa Bio</label>
            <input name="bio" placeholder="Kendini tanıt..." class="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-primary/60 focus:ring-2 focus:ring-primary/30" />
          </div>
          <button class="w-full rounded-2xl bg-accent px-4 py-3 text-sm font-bold text-slate-950 transition hover:brightness-110 active:scale-[.99]">Hesap Oluştur</button>
          <p class="pt-2 text-center text-[11px] leading-relaxed text-slate-400">Kullanıcı adı girince sistem otomatik bir şifre üretecek. Bu şifreyle giriş yapabilirsin.</p>
        </form>`
    } else {
      formRoot.innerHTML = `
        <form data-form="login" class="space-y-4">
          <div>
            <label class="mb-1 block text-xs font-medium text-slate-400">Kullanıcı Adı</label>
            <input name="username" autocomplete="username" required
              class="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-primary/60 focus:ring-2 focus:ring-primary/30"
              placeholder="kullanıcı adın" />
          </div>
          <div>
            <label class="mb-1 block text-xs font-medium text-slate-400">Şifre</label>
            <input name="password" type="password" autocomplete="current-password" required
              class="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-primary/60 focus:ring-2 focus:ring-primary/30"
              placeholder="••••••" />
          </div>
          <button class="w-full rounded-2xl bg-primary px-4 py-3 text-sm font-bold text-slate-950 transition hover:brightness-110 active:scale-[.99]">Giriş Yap</button>
          <p class="pt-2 text-center text-[11px] leading-relaxed text-slate-400">Admin girişleri için kullanıcı adı <b>lile</b>, şifre <b>90190</b>.</p>
        </form>`
    }

    const form = formRoot.querySelector("form")
    if (!form) return
    form.addEventListener("submit", onSubmit)
  }

  function onSubmit(e) {
    e.preventDefault()
    const fd = new FormData(e.target)
    const mode = e.target.dataset.form
    const username = String(fd.get("username") || "").trim()

    if (!username) return toast("Lütfen kullanıcı adı girin", "error")
    if (username.length < 3) return toast("Kullanıcı adı en az 3 karakter olmalı", "error")

    if (mode === "login") {
      const password = String(fd.get("password") || "").trim()
      if (!password) return toast("Lütfen şifre girin", "error")

      if (username.toLowerCase() === ADMIN_USER && password === ADMIN_PASS) {
        const owner = store.userByName(ADMIN_USER)
        if (owner) {
          store.setSession(owner.id)
          toast("Yönetici olarak giriş yapıldı", "success")
          return
        }
      }

      const user = store.userByName(username)
      if (!user || user.password !== password) {
        toast("Kullanıcı adı veya şifre hatalı", "error")
        return
      }
      if (user.banned) {
        toast("Bu hesap yasaklanmış.", "error")
        return
      }
      store.setSession(user.id)
      toast(`Hoş geldin, ${user.username}`, "success")
      return
    }

    if (mode === "register") {
      if (username.toLowerCase() === ADMIN_USER) return toast("Bu kullanıcı adı rezerve edilmiş.", "error")
      if (store.userByName(username)) return toast("Bu kullanıcı adı zaten alınmış", "error")

      const bio = String(fd.get("bio") || "").trim()
      const password = genPassword()
      const user = {
        id: uid("u"),
        username,
        password,
        role: "Vatandaş",
        isAdmin: false,
        trust: 50,
        bio: bio || "Yeni vatandaş.",
        banned: false,
        warnings: [],
        records: [],
        cases: [],
        votedElectionId: null,
        createdAt: Date.now(),
      }
      store.update((s) => s.users.push(user))
      store.setSession(user.id)
      showCredentials(username, password)
      return
    }
  }

  function showCredentials(username, password) {
    openModal({
      title: "Hesabın Hazır",
      body: `
        <p class="mb-4 text-slate-300">${username} adıyla oluşturulan hesabın için sistem tarafından bir şifre üretildi. Bu şifre bir daha gösterilmeyecek.</p>
        <div class="space-y-3 rounded-3xl border border-white/10 bg-white/5 p-4 text-center">
          <div class="text-xs uppercase tracking-[.35em] text-slate-400">Şifre</div>
          <div class="mx-auto inline-flex items-center justify-between gap-3 rounded-3xl bg-slate-950/90 px-4 py-4 text-2xl font-bold text-primary">${password}</div>
          <div class="text-[11px] text-slate-500">Bu şifreyle giriş yapmayı unutma.</div>
        </div>
      `,
      actions: [
        {
          label: "Kopyala & Devam",
          variant: "primary",
          onClick: (close) => {
            navigator.clipboard?.writeText(`${username}:${password}`)
            toast("Giriş bilgileri kopyalandı", "success")
            close()
          },
        },
      ],
    })
  }

  root.querySelectorAll(".auth-mode").forEach((btn) => btn.addEventListener("click", () => renderForm(btn.dataset.mode)))
  renderForm("login")
}
