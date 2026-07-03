// =====================================================================
// e-backweeds · Roles / Prestige system
// =====================================================================

export const ROLES = {
  Vatandaş: { label: "Vatandaş", color: "#94a3b8", weight: 0 },
  VIP: { label: "VIP", color: "#38bdf8", weight: 1 },
  "VIP+": { label: "VIP+", color: "#22d3ee", weight: 2 },
  MVP: { label: "MVP", color: "#34d399", weight: 3 },
  "MVP+": { label: "MVP+", color: "#fbbf24", weight: 4 },
  Owner: { label: "Owner", color: "#f472b6", weight: 5, rgb: true },
}

export const ROLE_NAMES = Object.keys(ROLES)

export function roleMeta(role) {
  return ROLES[role] || ROLES["Vatandaş"]
}

/** Returns HTML for a role badge. Owner gets the RGB glow animation. */
export function roleBadge(role, { size = "sm" } = {}) {
  const meta = roleMeta(role)
  const pad = size === "lg" ? "px-3 py-1 text-sm" : "px-2 py-0.5 text-xs"
  if (meta.rgb) {
    return `<span class="rgb-text inline-flex items-center gap-1 rounded-full border border-white/20 ${pad} font-extrabold uppercase tracking-wide">★ ${meta.label}</span>`
  }
  return `<span class="inline-flex items-center gap-1 rounded-full ${pad} font-semibold uppercase tracking-wide"
    style="color:${meta.color};background:${hexA(meta.color, 0.14)};border:1px solid ${hexA(meta.color, 0.35)}">${meta.label}</span>`
}

/** trust bar color by value */
export function trustColor(v) {
  if (v >= 75) return "#34d399"
  if (v >= 45) return "#fbbf24"
  return "#fb7185"
}

export function hexA(hex, a) {
  const h = hex.replace("#", "")
  const n = parseInt(
    h.length === 3
      ? h
          .split("")
          .map((c) => c + c)
          .join("")
      : h,
    16,
  )
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  return `rgba(${r},${g},${b},${a})`
}
