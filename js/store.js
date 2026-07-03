// =====================================================================
// e-backweeds · Online Realtime Store
// ---------------------------------------------------------------------
// Talks to our own Node API server (see server.js).
// - Loads state from GET /api/state
// - Saves state with PUT /api/state
// - Receives realtime updates from ALL devices via SSE (/api/events)
//   with an automatic polling fallback if SSE is unavailable.
// Session (which user is logged in) is stored per-device in localStorage.
// The public API is unchanged so UI modules need no edits.
// =====================================================================

const SESSION_KEY = "ebw:session:v1"
const API = "/api/state"

const listeners = new Set()

// ---- unique id -------------------------------------------------------
export function uid(prefix = "id") {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
}

let state = null
let saving = false
let pendingSave = false

function emit() {
  listeners.forEach((fn) => {
    try {
      fn(state)
    } catch (e) {
      console.log("[v0] listener error:", e.message)
    }
  })
}

// ---- server sync -----------------------------------------------------
async function pushState() {
  if (saving) {
    pendingSave = true
    return
  }
  saving = true
  try {
    await fetch(API, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(state),
    })
  } catch (e) {
    console.log("[v0] pushState error:", e.message)
  } finally {
    saving = false
    if (pendingSave) {
      pendingSave = false
      pushState()
    }
  }
}

async function pullState() {
  const res = await fetch(API, { cache: "no-store" })
  state = await res.json()
  emit()
  return state
}

// ---- realtime: SSE with polling fallback ----------------------------
function startRealtime() {
  let usingPoll = false
  const startPolling = () => {
    if (usingPoll) return
    usingPoll = true
    console.log("[v0] realtime: falling back to polling")
    setInterval(async () => {
      try {
        const res = await fetch(API, { cache: "no-store" })
        state = await res.json()
        emit()
      } catch (e) {
        console.log("[v0] poll error:", e.message)
      }
    }, 3000)
  }

  if ("EventSource" in window) {
    try {
      const es = new EventSource("/api/events")
      es.addEventListener("update", (ev) => {
        try {
          state = JSON.parse(ev.data)
          emit()
        } catch (e) {
          console.log("[v0] SSE parse error:", e.message)
        }
      })
      es.onerror = () => {
        // EventSource auto-reconnects; if it truly fails, add polling too.
        if (es.readyState === EventSource.CLOSED) startPolling()
      }
      // safety: if no message within 5s, also poll
      setTimeout(() => {
        if (!state) startPolling()
      }, 5000)
      return
    } catch (e) {
      console.log("[v0] SSE init error:", e.message)
    }
  }
  startPolling()
}

// ---- boot: load initial state, then open realtime -------------------
export const ready = (async () => {
  try {
    await pullState()
  } catch (e) {
    console.log("[v0] initial load error:", e.message)
    state = { users: [], elections: [], tickets: [], messages: [], notifications: [] }
  }
  startRealtime()
  return state
})()

// ---- public API ------------------------------------------------------
export const store = {
  get() {
    return state
  },
  ready,
  /** subscribe to any realtime change. returns unsubscribe fn */
  subscribe(fn) {
    listeners.add(fn)
    return () => listeners.delete(fn)
  },
  /** mutate state, render optimistically, then persist + broadcast */
  update(mutator) {
    if (!state) return
    mutator(state)
    emit()
    pushState()
  },
  async reset() {
    try {
      const res = await fetch("/api/reset", { method: "POST" })
      state = await res.json()
      emit()
    } catch (e) {
      console.log("[v0] reset error:", e.message)
    }
  },

  // ---- session (per-device) ----
  getSessionId() {
    return localStorage.getItem(SESSION_KEY)
  },
  setSession(userId) {
    if (userId) localStorage.setItem(SESSION_KEY, userId)
    else localStorage.removeItem(SESSION_KEY)
    emit()
  },
  currentUser() {
    if (!state) return null
    const id = this.getSessionId()
    if (!id) return null
    return state.users.find((u) => u.id === id) || null
  },

  // ---- collection helpers ----
  userById(id) {
    if (!state) return null
    return state.users.find((u) => u.id === id) || null
  },
  userByName(name) {
    if (!state) return null
    return state.users.find((u) => u.username.toLowerCase() === String(name).toLowerCase()) || null
  },
}
