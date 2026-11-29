// Copia branches y products de PRODUCCION (solo GET) al Supabase LOCAL (supabase start).
// Uso: npm run db:local:seed   (requiere .env.local con credenciales de prod)
const fs = require('fs')
const path = require('path')
const { execSync } = require('child_process')

function loadEnv(file) {
  const out = {}
  for (const l of fs.readFileSync(file, 'utf8').split('\n')) {
    const m = l.match(/^([A-Z0-9_]+)=(.*)$/)
    if (m) out[m[1]] = m[2].replace(/^"|"$/g, '')
  }
  return out
}

const PROMO_ID = 'b8186904-391c-4b5d-9d22-75453a61e2cb' // viene de la migracion 019; se conserva la local
const env = loadEnv(path.join(__dirname, '..', '.env.local'))
const PROD = env.NEXT_PUBLIC_SUPABASE_URL
const PROD_KEY = env.SUPABASE_SERVICE_ROLE_KEY
const status = JSON.parse(execSync('supabase status -o json', { cwd: path.join(__dirname, '..') }).toString())
const LOCAL = status.API_URL
const LOCAL_KEY = status.SERVICE_ROLE_KEY
if (!PROD || /127\.0\.0\.1|localhost/.test(PROD)) throw new Error('.env.local no apunta a prod')

async function main() {
  for (const table of ['branches', 'products']) {
    const r = await fetch(`${PROD}/rest/v1/${table}?select=*`, { headers: { apikey: PROD_KEY } })
    if (!r.ok) throw new Error(`GET prod ${table}: ${r.status}`)
    let rows = await r.json()
    if (table === 'products') rows = rows.filter((p) => p.id !== PROMO_ID)
    const w = await fetch(`${LOCAL}/rest/v1/${table}?on_conflict=id`, {
      method: 'POST',
      headers: { apikey: LOCAL_KEY, Authorization: `Bearer ${LOCAL_KEY}`, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify(rows),
    })
    if (!w.ok) throw new Error(`POST local ${table}: ${w.status} ${await w.text()}`)
    console.log(`${table}: ${rows.length} filas`)
  }
}
main().catch((e) => { console.error(e.message); process.exit(1) })
