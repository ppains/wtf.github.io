// =====================================================================
// e-backweeds · Online API server (zero-dependency)
// ---------------------------------------------------------------------
// - Serves static files (HTML/JS/CSS)
// - Persists the whole database to data.json on disk
// - Realtime across ALL devices via Server-Sent Events (SSE)
//     GET  /api/state    -> full db (JSON)
//     PUT  /api/state    -> replace db, persist, broadcast to everyone
//     POST /api/reset    -> reseed db, broadcast
//     GET  /api/events   -> SSE stream, pushes "update" on every change
// =====================================================================
const http = require("http")
const fs = require("fs")
const path = require("path")

const PORT = process.env.PORT || 3000
const ROOT = __dirname
const DATA_FILE = path.join(ROOT, "data.json")

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
}

// ---- seed / default data --------------------------------------------
function uid(prefix = "id") {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
}

function seed() {
  const now = Date.now()
  return {
    users: [
      {
        id: "u_owner",
        username: "lile",
        password: "90190",
        role: "Owner",
        isAdmin: true,
        trust: 100,
        bio: "Şehrin kurucusu ve baş yöneticisi.",
        banned: false,
        warnings: [],
        records: [],
        cases: [],
        votedElectionId: null,
        createdAt: now,
      },
    ],
    elections: [],
    tickets: [],
    messages: [],
    notifications: [],
  }
}

// ---- persistence ----------------------------------------------------
let db
function loadDb() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      db = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"))
      return
    }
  } catch (e) {
    console.log("[v0] data.json read error, reseeding:", e.message)
  }
  db = seed()
  saveDb()
}
function saveDb() {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2))
  } catch (e) {
    console.log("[v0] data.json write error:", e.message)
  }
}
loadDb()

// ---- SSE realtime ---------------------------------------------------
const clients = new Set()
function broadcast() {
  const payload = `event: update\ndata: ${JSON.stringify(db)}\n\n`
  for (const res of clients) {
    try {
      res.write(payload)
    } catch {
      clients.delete(res)
    }
  }
}
// keep-alive pings so proxies don't close idle SSE connections
setInterval(() => {
  for (const res of clients) {
    try {
      res.write(`: ping\n\n`)
    } catch {
      clients.delete(res)
    }
  }
}, 25000)

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = ""
    req.on("data", (c) => {
      data += c
      if (data.length > 8e6) reject(new Error("payload too large"))
    })
    req.on("end", () => resolve(data))
    req.on("error", reject)
  })
}

function json(res, code, obj) {
  res.writeHead(code, { "Content-Type": MIME[".json"], "Cache-Control": "no-store" })
  res.end(JSON.stringify(obj))
}

// ---- server ---------------------------------------------------------
const server = http.createServer(async (req, res) => {
  const urlPath = decodeURIComponent(req.url.split("?")[0])

  // ---------- API ----------
  if (urlPath.startsWith("/api/")) {
    try {
      if (urlPath === "/api/state" && req.method === "GET") {
        return json(res, 200, db)
      }
      if (urlPath === "/api/state" && req.method === "PUT") {
        const body = await readBody(req)
        const next = JSON.parse(body)
        if (next && typeof next === "object" && Array.isArray(next.users)) {
          db = next
          saveDb()
          broadcast()
          return json(res, 200, { ok: true })
        }
        return json(res, 400, { ok: false, error: "invalid state" })
      }
      if (urlPath === "/api/reset" && req.method === "POST") {
        db = seed()
        saveDb()
        broadcast()
        return json(res, 200, db)
      }
      if (urlPath === "/api/events" && req.method === "GET") {
        res.writeHead(200, {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
          Connection: "keep-alive",
          "X-Accel-Buffering": "no",
        })
        res.write(`event: update\ndata: ${JSON.stringify(db)}\n\n`)
        clients.add(res)
        req.on("close", () => clients.delete(res))
        return
      }
      return json(res, 404, { ok: false, error: "not found" })
    } catch (e) {
      return json(res, 500, { ok: false, error: e.message })
    }
  }

  // ---------- static files ----------
  let filePath = urlPath === "/" ? "/index.html" : urlPath
  const safePath = path.normalize(path.join(ROOT, filePath))
  if (!safePath.startsWith(ROOT)) {
    res.writeHead(403)
    return res.end("Forbidden")
  }
  fs.readFile(safePath, (err, data) => {
    if (err) {
      fs.readFile(path.join(ROOT, "index.html"), (e2, home) => {
        if (e2) {
          res.writeHead(404)
          return res.end("Not found")
        }
        res.writeHead(200, { "Content-Type": MIME[".html"] })
        res.end(home)
      })
      return
    }
    const ext = path.extname(safePath).toLowerCase()
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream", "Cache-Control": "no-cache" })
    res.end(data)
  })
})

server.listen(PORT, () => {
  console.log(`[v0] e-backweeds ONLINE server running on http://localhost:${PORT}`)
})
