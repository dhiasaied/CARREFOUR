// Crowd simulation: customers, staff, security and robots.
// Pure logic (no Three.js) — the People component renders the result.
import { PRODUCTS, productsOf } from '../data/catalog'
import { NAV, findPath, nearestNode } from './nav'
import { LANES } from './services'
import { KIOSKS } from './layout'
import { ROBOT_DOCK, STAFF_ROOMS, DOCKS } from './backOfHouse'
import { sim, logEvent, recordSale, heatAdd, restock } from './sim'
import { attraction, priceInfo } from '../biz/pricing'
import { useBiz } from '../biz/store'

export const MAX_AGENTS = 160

const SKIN = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac', '#5c3a21', '#d9a066']
const HAIR = ['#2b1d14', '#4e342e', '#1b1b1b', '#a1887f', '#d7b56d', '#8d3a1a', '#bdbdbd', '#e0e0e0']
const SHIRT = ['#1e88e5', '#e53935', '#43a047', '#fdd835', '#8e24aa', '#f5f5f5', '#263238', '#ff7043', '#00897b', '#5d4037', '#90caf9', '#f48fb1', '#9ccc65', '#455a64']
const PANTS = ['#1f3a5f', '#2b2b2b', '#5d6b78', '#c8b593', '#3e2723', '#1565c0', '#6d4c41']

const UNIFORMS = {
  employee: { shirt: '#0b4ea2', pants: '#1b2638', band: '#e30613' },
  manager: { shirt: '#0b4ea2', pants: '#1b2638', band: '#e30613', prop: 'tablet' },
  cashier: { shirt: '#0b4ea2', pants: '#1b2638', band: '#e30613' },
  service: { shirt: '#e30613', pants: '#1b2638', band: '#0b4ea2' },
  security: { shirt: '#1c1c1c', pants: '#1c1c1c', band: '#ffd600', hat: 'cap' },
  cleaner: { shirt: '#546e7a', pants: '#37474f', band: '#ffd600' },
  butcher: { shirt: '#f5f5f5', pants: '#37474f', band: '#8e1b1b', hat: 'toque' },
  chef: { shirt: '#fafafa', pants: '#263238', band: '#e30613', hat: 'toque' },
  pharma: { shirt: '#fafafa', pants: '#455a64', band: '#2e7d32' },
  animator: { shirt: '#ffeb3b', pants: '#e91e63', band: '#00acc1', hat: 'cap' },
  tech: { shirt: '#455a64', pants: '#263238', band: '#ff9800', hat: 'cap' },
}

let seed = 4242
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
const pick = (a) => a[Math.floor(rnd() * a.length)]

function look(kind = 'adult', uniform = null) {
  const female = rnd() < 0.5
  const child = kind === 'child'
  const elderly = kind === 'elderly'
  const u = uniform ? UNIFORMS[uniform] : null
  return {
    female,
    scale: child ? 0.55 + rnd() * 0.15 : (female ? 0.93 : 1.0) * (0.95 + rnd() * 0.1),
    skin: pick(SKIN),
    hair: elderly ? pick(['#bdbdbd', '#e0e0e0', '#9e9e9e']) : pick(HAIR),
    longHair: female && rnd() < 0.75,
    shirt: u ? u.shirt : pick(SHIRT),
    pants: u ? u.pants : pick(PANTS),
    band: u ? u.band : null,
    hat: u?.hat || null,
    elderly,
    child,
  }
}

// ---- Shopping spots generated from the shelf faces ----
function buildSpots(layout) {
  const spots = []
  for (const f of layout.faces) {
    if (f.kind === 'promo' || f.kind === 'endcap') continue
    const pool = productsOf(f.cat).filter((p) => p.shape !== 'fruit').map((p) => p.index)
    if (!pool.length) continue
    for (let s = 1; s < f.length; s += 2.5) {
      const px = f.origin[0] + f.along[0] * s + f.normal[0] * 0.65
      const pz = f.origin[1] + f.along[1] * s + f.normal[1] * 0.65
      spots.push({ x: px, z: pz, yaw: Math.atan2(f.normal[0], f.normal[1]), pool, cat: f.cat, node: nearestNode(px, pz).id })
    }
  }
  for (const t of layout.produce.tables) {
    for (const dz of [-0.5, 0.5]) {
      const pool = PRODUCTS.filter((p) => p.shape === 'fruit').map((p) => p.index)
      spots.push({ x: t.x + 1.25, z: t.z + dz, yaw: Math.PI / 2, pool, cat: 'fruits', node: nearestNode(t.x + 1.25, t.z).id })
    }
  }
  return spots
}

const EXIT_NODES = ['doorsOut']
const PARK_NODES = NAV.nodes.filter((n) => n.id.startsWith('p')).map((n) => n.id)
const MAIN_NODES = NAV.nodes.filter((n) => /^(m|w)\d+[BCF]$/.test(n.id)).map((n) => n.id)

function pathPoints(fromX, fromZ, toId, finalPoint) {
  const a = nearestNode(fromX, fromZ)
  const nodes = findPath(a.id, toId) || [NAV.byId.get(toId)]
  const pts = nodes.map((n) => ({ x: n.x, z: n.z }))
  if (finalPoint) pts.push(finalPoint)
  return pts
}

export function createCrowd(layout, { maxShoppers = 44 } = {}) {
  const agents = Array.from({ length: MAX_AGENTS }, (_, id) => ({ id, alive: false }))
  const spots = buildSpots(layout)
  let spawnT = 0
  let laneT = 0
  let heatT = 0

  const alloc = () => agents.find((a) => !a.alive)

  function spawn(props) {
    const a = alloc()
    if (!a) return null
    Object.assign(a, {
      alive: true, x: 0, z: 0, yaw: 0, speed: 1.15, path: null, pi: 0, state: 'idle', t: 0, anim: 'idle', phase: rnd() * 10,
      prop: 'none', queue: null, parent: null, child: null, home: null, sit: false, talkTo: null, wait: 0, targets: 0, lane: null,
    }, props)
    return a
  }

  function go(a, toId, final, state) {
    a.path = pathPoints(a.x, a.z, toId, final)
    a.pi = 0
    if (state) a.state = state
  }

  // ---- Staff & fixtures ----
  const post = (role, x, z, yaw, uniform, anim = 'idle', extra = {}) => spawn({ role, x, z, yaw, look: look('adult', uniform), anim, home: { x, z, yaw }, state: 'post', ...extra })
  post('security', 2.2, 32.2, 0, 'security', 'guard')
  post('security', 8.9, 32.2, 0, 'security', 'guard')
  post('security', 12.4, 14.4, Math.PI / 2, 'security', 'guard')
  post('security', 16.4, 16.6, -Math.PI / 2, 'security', 'sit', { sit: true })
  post('service', 11.9, 20.0, Math.PI / 2, 'service', 'talkIdle')
  post('service', 11.9, 21.2, Math.PI / 2, 'service', 'idle')
  post('pharma', -16.3, 20.2, 0, 'pharma', 'talkIdle')
  for (const [x] of [[-12.3], [-8.8], [-5.8]]) post('service', x, 20.5, 0, 'employee', 'sit', { sit: true })
  for (const x of [-14.9, -9.4, -6.4]) post('service', x, 28.1, 0, 'employee', 'talkIdle')
  post('service', 15.6, 22.15, Math.PI, 'chef', 'idle')
  post('service', 17.35, 28.6, Math.PI / 2, 'chef', 'talkIdle')
  post('butcher', -1.6, -26.2, Math.PI, 'butcher', 'cook')
  post('butcher', 2.2, -26.2, Math.PI, 'butcher', 'idle')
  for (const x of [-42.8, -37.1, -31.4, -25.7]) post('butcher', x, -26.2, Math.PI, 'butcher', x > -27 ? 'cook' : 'talkIdle')
  post('chef', -26.4, 9.0, Math.PI, 'chef', 'cook')
  post('hostess', -12.2, 7.35, 0, 'employee', 'talkIdle')
  post('animator', 11.5, 24.4, Math.PI / 2, 'animator', 'cheer')
  for (let i = 0; i < 3; i++) post('kid', 10.6 + i * 0.7, 23.5 + (i % 2) * 0.8, rnd() * 6, null, 'dance', { look: look('child') })
  post('supervisor', -9, 9.9, 0, 'manager', 'idle', { prop: 'tablet' })
  post('drive', -25.6, 42.8, Math.PI / 2, 'employee', 'idle', { prop: 'cage' })
  post('baker', 16.3, 9.2, -Math.PI / 2, 'employee', 'restock')
  // Back office
  const room = Object.fromEntries(STAFF_ROOMS.map((r) => [r.id, r]))
  const mid = (r) => (r.x0 + r.x1) / 2
  post('office', mid(room.direction), -29.85, Math.PI, 'service', 'sit', { sit: true })
  post('office', mid(room.admin) - 2, -30.5, Math.PI, 'employee', 'sit', { sit: true })
  post('office', mid(room.admin) + 2, -28.4, Math.PI, 'employee', 'sit', { sit: true })
  post('office', mid(room.stocks) - 1.6, -30.4, Math.PI, 'manager', 'sit', { sit: true })
  post('office', mid(room.informatique) + 1, -31.5, Math.PI, 'employee', 'inspect')
  post('office', mid(room.repos) + 1.2, -31.1, 0, 'employee', 'talkIdle')
  post('office', mid(room.reunion) - 0.5, -31.4, 0, 'manager', 'sit', { sit: true })
  post('office', mid(room.reunion) + 0.5, -29.4, Math.PI, 'employee', 'sit', { sit: true })
  post('docker', DOCKS[1] + 1.5, -46.0, Math.PI, 'employee', 'carry')

  // Walking staff
  const walker = (role, uniform, prop, nodes) => spawn({ role, look: look('adult', uniform), prop, state: 'roam', roam: nodes, ...randomNodePos(nodes) })
  walker('manager', 'manager', 'tablet', MAIN_NODES)
  walker('manager', 'manager', 'tablet', MAIN_NODES)
  walker('restocker', 'employee', 'cage', MAIN_NODES)
  walker('restocker', 'employee', 'cage', MAIN_NODES)
  walker('cleaner', 'cleaner', 'trolley', MAIN_NODES)
  walker('cleaner', 'cleaner', 'trolley', NAV.nodes.filter((n) => n.id.startsWith('g')).map((n) => n.id))
  walker('patrol', 'security', 'none', MAIN_NODES)
  walker('waste', 'employee', 'cage', ['staffOut', 'k_e', 'recycle', 'k_entry', 'freight'].filter((id) => NAV.byId.has(id)))
  // Robots
  spawn({ role: 'robotClean', look: { scale: 1 }, state: 'roam', roam: MAIN_NODES, speed: 0.55, ...randomNodePos(MAIN_NODES) })
  spawn({ role: 'robotClean', look: { scale: 1 }, state: 'roam', roam: NAV.nodes.filter((n) => n.id.startsWith('w')).map((n) => n.id), speed: 0.55, ...randomNodePos(MAIN_NODES) })
  const restockBot = spawn({ role: 'robotStock', look: { scale: 1 }, state: 'dock', x: ROBOT_DOCK.x, z: ROBOT_DOCK.z - 0.3, yaw: Math.PI, speed: 0.9 })
  spawn({ role: 'robotScan', look: { scale: 1 }, state: 'roam', roam: MAIN_NODES, speed: 0.45, ...randomNodePos(MAIN_NODES) })

  function randomNodePos(list) {
    const n = NAV.byId.get(pick(list))
    return { x: n.x + (rnd() - 0.5), z: n.z + (rnd() - 0.5) }
  }

  // ---- Cashiers follow lane state ----
  const cashiers = LANES.map(() => null)
  function syncCashiers() {
    LANES.forEach((l, i) => {
      if (sim.lanesOpen[i] && !cashiers[i]) cashiers[i] = post('cashier', l.x + 0.68, 10.95, Math.PI / 2, 'cashier', 'sit', { sit: true, lane: i })
      if (!sim.lanesOpen[i] && cashiers[i] && !sim.queues['lane' + l.number].length) {
        cashiers[i].alive = false
        cashiers[i] = null
      }
    })
  }
  syncCashiers()

  // ---- Customers ----
  function newShopper(inside) {
    const old = rnd() < 0.15
    const a = spawn({ role: 'shopper', look: look(old ? 'elderly' : 'adult'), speed: old ? 0.75 + rnd() * 0.15 : 1.0 + rnd() * 0.35, targets: 2 + Math.floor(rnd() * 4) })
    if (!a) return
    const r = rnd()
    a.prop = r < 0.6 ? 'cart' : r < 0.9 ? 'basket' : 'none'
    if (inside) {
      const s = pick(spots)
      a.x = s.x
      a.z = s.z
      a.yaw = s.yaw
      a.state = 'shop'
      a.t = rnd() * 3
    } else {
      const n = NAV.byId.get(pick(PARK_NODES))
      a.x = n.x + (rnd() - 0.5) * 3
      a.z = n.z + (rnd() - 0.5) * 2
      go(a, 'entIn', null, 'enter')
    }
    if (rnd() < 0.18 && a.prop !== 'basket') {
      const c = spawn({ role: 'child', look: look('child'), parent: a.id, x: a.x - 0.6, z: a.z + 0.4, state: 'follow', speed: a.speed })
      if (c) a.child = c.id
    }
    sim.visitors++
  }

  function checkoutFor() {
    const options = []
    LANES.forEach((l, i) => sim.lanesOpen[i] && options.push({ key: 'lane' + l.number, kind: 'lane', l, i }))
    KIOSKS.forEach((k) => options.push({ key: 'kiosk' + k.number, kind: 'kiosk', k }))
    options.sort((p, q) => sim.queues[p.key].length - sim.queues[q.key].length + (rnd() - 0.5) * 0.8)
    return options[0]
  }

  function queueSpot(key, idx) {
    if (key.startsWith('lane')) {
      const l = LANES.find((x) => 'lane' + x.number === key)
      return { x: l.x - 0.8, z: 11.0 - 0.95 * idx, yaw: idx === 0 ? -Math.PI / 2 : Math.PI }
    }
    const k = KIOSKS.find((x) => 'kiosk' + x.number === key)
    return { x: k.x, z: idx === 0 ? 10.3 : 9.4 - 0.95 * (idx - 1), yaw: Math.PI }
  }

  function leaveQueue(a) {
    if (!a.queue) return
    const q = sim.queues[a.queue]
    const i = q.indexOf(a.id)
    if (i >= 0) q.splice(i, 1)
    a.queue = null
  }

  function nextTarget(a) {
    if (a.targets <= 0) {
      const c = checkoutFor()
      a.queue = c.key
      sim.queues[c.key].push(a.id)
      const idx = sim.queues[c.key].length - 1
      const s = queueSpot(c.key, idx)
      go(a, c.kind === 'lane' ? `lane${c.l.number}F` : `${'kiosk' + c.k.number}F`, { x: s.x, z: s.z }, 'toQueue')
      return
    }
    a.targets--
    const s = weightedSpot()
    a.spot = s
    go(a, s.node, { x: s.x, z: s.z }, 'toSpot')
  }

  // Promotions attract shoppers: spots are weighted by the best offer on their shelf.
  let weights = null
  let weightsAt = 0
  function weightedSpot() {
    const now = performance.now()
    if (!weights || now - weightsAt > 2500) {
      weightsAt = now
      weights = spots.map((sp) => sp.pool.reduce((m, i) => Math.max(m, attraction(PRODUCTS[i])), 1))
      weights.total = weights.reduce((a, b) => a + b, 0)
    }
    let r = rnd() * weights.total
    for (let i = 0; i < spots.length; i++) {
      r -= weights[i]
      if (r <= 0) return spots[i]
    }
    return spots[spots.length - 1]
  }

  // Pre-populate the store so it is alive from the first frame
  for (let i = 0; i < Math.round(maxShoppers * 0.75); i++) newShopper(true)

  function exitStore(a) {
    leaveQueue(a)
    a.prop = a.prop === 'cart' ? 'cart' : 'bags'
    const from = a.lane
    go(a, from || 'doorsOut', null, 'exit')
    if (from) a.path.push(...pathPoints(NAV.byId.get(from).x, NAV.byId.get(from).z, pick(PARK_NODES)))
    else a.path.push(...pathPoints(5.5, 36.2, pick(PARK_NODES)))
  }

  function evacuate(a) {
    leaveQueue(a)
    a.sit = false
    a.state = 'evacuate'
    const exits = ['doorsOut', 'exitWout', 'exitGout', 'exitBout'].filter((id) => NAV.byId.has(id))
    let best = exits[0]
    let bd = Infinity
    for (const id of exits) {
      const n = NAV.byId.get(id)
      const d = Math.hypot(n.x - a.x, n.z - a.z)
      if (d < bd) { bd = d; best = id }
    }
    a.path = pathPoints(a.x, a.z, best)
    const tail = findPath(best, 'assembly')
    if (tail) a.path.push(...tail.map((n) => ({ x: n.x, z: n.z })))
    a.path.push({ x: -10 + (rnd() - 0.5) * 4, z: 45.5 + (rnd() - 0.5) * 3 })
    a.pi = 0
  }

  // ---- Guard response to an EAS alarm ----
  function callGuard(x, z) {
    let g = null
    let bd = Infinity
    for (const a of agents) {
      if (!a.alive || (a.role !== 'security' && a.role !== 'patrol') || a.sit) continue
      const d = Math.hypot(a.x - x, a.z - z)
      if (d < bd) { bd = d; g = a }
    }
    if (!g) return
    g.state = 'respond'
    g.path = pathPoints(g.x, g.z, nearestNode(x, z).id, { x: x + 0.9, z: z - 0.4 })
    g.pi = 0
  }

  // ---- Per-frame update ----
  function moveAlong(a, dt, player) {
    const p = a.path[a.pi]
    const dx = p.x - a.x
    const dz = p.z - a.z
    const d = Math.hypot(dx, dz)
    // courtesy: pause when the shopper (player) blocks the way
    const px = player.x - a.x
    const pz = player.z - a.z
    const pd = Math.hypot(px, pz)
    if (pd < 1.1 && (px * dx + pz * dz) > 0 && a.wait < 2.5) {
      a.wait += dt
      a.anim = 'idle'
      return false
    }
    a.wait = Math.max(0, a.wait - dt)
    const step = a.speed * dt
    if (d <= step) {
      a.x = p.x
      a.z = p.z
      a.pi++
      if (a.pi >= a.path.length) {
        a.path = null
        return true
      }
    } else {
      a.x += (dx / d) * step
      a.z += (dz / d) * step
      const target = Math.atan2(-dx, -dz)
      let dy = target - a.yaw
      dy = Math.atan2(Math.sin(dy), Math.cos(dy))
      a.yaw += dy * Math.min(1, dt * 8)
    }
    a.anim = a.prop === 'cart' ? 'push' : a.prop === 'cage' || a.prop === 'trolley' ? 'push' : 'walk'
    return false
  }

  function update(dt, player) {
    const fire = sim.alarm?.type === 'fire'
    // spawn customers according to the opening hours
    spawnT -= dt
    const h = sim.time
    sim.open = h >= 8.5 && h < 21
    const curve = sim.open ? 0.35 + 0.65 * Math.max(Math.exp(-((h - 12) ** 2) / 3), Math.exp(-((h - 18) ** 2) / 3)) : 0
    const target = Math.round(maxShoppers * curve)
    const shoppers = agents.filter((a) => a.alive && a.role === 'shopper').length
    if (!fire && spawnT <= 0 && shoppers < target) {
      newShopper(false)
      spawnT = 1.2 + rnd() * 1.5
    }

    // smart checkout management (queue detection)
    laneT -= dt
    if (laneT <= 0) {
      laneT = 4
      const open = LANES.map((l, i) => (sim.lanesOpen[i] ? sim.queues['lane' + l.number].length : null)).filter((v) => v !== null)
      const avg = open.reduce((s, v) => s + v, 0) / Math.max(1, open.length)
      sim.queueHistory.push(avg)
      if (sim.queueHistory.length > 60) sim.queueHistory.shift()
      if (sim.autoLanes) {
        const closed = sim.lanesOpen.indexOf(false)
        const openCount = sim.lanesOpen.filter(Boolean).length
        if (avg > 2.2 && closed >= 0 && openCount < (sim.maxLanes ?? LANES.length)) {
          sim.lanesOpen[closed] = true
          sim.onLaneOpen?.(LANES[closed].number)
          logEvent('checkout', `File d’attente détectée (${avg.toFixed(1)} clients/caisse) → ouverture caisse ${LANES[closed].number}`, 'warn')
        } else if (avg < 0.5 && open.length > 2) {
          const i = sim.lanesOpen.lastIndexOf(true)
          if (!sim.queues['lane' + LANES[i].number].length) {
            sim.lanesOpen[i] = false
            logEvent('checkout', `Affluence faible → fermeture caisse ${LANES[i].number}`)
          }
        }
      }
      syncCashiers()
    }

    // robot restocking tasks
    if (restockBot.state === 'dock') {
      const task = sim.restockTasks.find((t) => t.status === 'queued')
      if (task) {
        const loc = layout.productSpots[task.idx]
        if (loc) {
          task.status = 'enroute'
          restockBot.task = task
          go(restockBot, nearestNode(loc.x, loc.z).id, { x: loc.x, z: loc.z }, 'toShelf')
        } else task.status = 'done'
      }
    }
    sim.restockTasks = sim.restockTasks.filter((t) => t.status !== 'done' || sim.restockTasks.length < 30)

    heatT += dt
    const sampleHeat = heatT > 1
    if (sampleHeat) heatT = 0

    const easAlarm = sim.alarm?.type === 'eas' ? sim.alarm : null
    for (const a of agents) {
      if (!a.alive) continue
      a.phase += dt
      if (easAlarm && a.role === 'shopper' && a.lookedAt !== easAlarm.since && !a.path && a.state !== 'pay' && Math.hypot(a.x - (easAlarm.x ?? 0), a.z - (easAlarm.z ?? 0)) < 14) {
        a.lookedAt = easAlarm.since
        a.prevState = a.state
        a.state = 'look'
        a.t = 3
        a.yaw = Math.atan2(-((easAlarm.x ?? 0) - a.x), -((easAlarm.z ?? 0) - a.z))
      }
      if (sampleHeat && (a.role === 'shopper' || a.role === 'child')) heatAdd(a.x, a.z)
      if (fire && a.state !== 'evacuate' && a.state !== 'assembled' && !a.role.startsWith('robot') && a.role !== 'child') evacuate(a)
      if (!fire && a.state === 'assembled') {
        // alarm lifted: staff go back to their posts, customers leave
        if (a.home) { a.state = 'return'; go(a, nearestNode(a.home.x, a.home.z).id, { x: a.home.x, z: a.home.z }) }
        else if (a.role === 'shopper') { a.alive = false; if (a.child != null) agents[a.child].alive = false }
        else { a.state = 'roam' }
      }

      if (a.role === 'child') {
        const p = agents[a.parent]
        if (!p?.alive) { a.alive = false; continue }
        const ox = Math.cos(p.yaw) * 0.55 + Math.sin(p.yaw) * 0.35
        const oz = -Math.sin(p.yaw) * 0.55 + Math.cos(p.yaw) * 0.35
        const tx = p.x - ox
        const tz = p.z - oz
        const d = Math.hypot(tx - a.x, tz - a.z)
        if (d > 0.08) {
          const s = Math.min(d, Math.max(p.speed, d) * dt * 1.4)
          a.x += ((tx - a.x) / d) * s
          a.z += ((tz - a.z) / d) * s
          a.anim = 'walk'
        } else a.anim = p.anim === 'talk' ? 'idle' : 'idle'
        a.yaw += (p.yaw - a.yaw) * Math.min(1, dt * 5)
        continue
      }

      if (a.path) {
        const done = moveAlong(a, dt, player)
        if (!done) continue
        onArrive(a)
        continue
      }

      a.t -= dt
      switch (a.state) {
        case 'shop':
          a.anim = 'idle'
          // closing time: finish shopping and head to the checkouts
          if (sim.time >= 20.75 && a.targets > 0) a.targets = 0
          if (a.t <= 0) nextTarget(a)
          break
        case 'pick':
          a.anim = 'pick'
          if (a.t <= 0) {
            const s = a.spot
            const ok = s.pool.filter((i) => sim.stock[i] > 0 && !sim.blocked?.has(i))
            if (!ok.length) {
              // out of stock: visible disappointment, sometimes a complaint at the desk
              a.state = 'shrug'
              a.t = 2.4
              sim.lostSales = (sim.lostSales || 0) + 1
              if (rnd() < 0.25) {
                const name = PRODUCTS[s.pool[0]].name
                useBiz.getState().addComplaint({ customer: 'Client en rayon', subject: `Produit introuvable en rayon : ${name}`, channel: 'Magasin', priority: 'Normale', text: 'Signalé automatiquement par le personnel.' })
              }
              break
            }
            const idx = pick(ok)
            recordSale(idx, 1, 'magasin', priceInfo(PRODUCTS[idx]).price)
            // chance to meet someone and chat
            const other = agents.find((o) => o.alive && o !== a && o.role === 'shopper' && o.state === 'pick' && Math.hypot(o.x - a.x, o.z - a.z) < 2.6)
            if (other && rnd() < 0.35) {
              for (const [p, q] of [[a, other], [other, a]]) {
                p.state = 'chat'
                p.t = 5 + rnd() * 4
                p.yaw = Math.atan2(-(q.x - p.x), -(q.z - p.z))
              }
            } else {
              a.state = 'shop'
              a.t = 0.3
            }
          }
          break
        case 'shrug':
          a.anim = 'shrug'
          if (a.t <= 0) { a.state = 'shop'; a.t = 0.2 }
          break
        case 'look':
          a.anim = 'look'
          if (a.t <= 0) { a.state = a.prevState || 'shop'; a.t = 0.2 }
          break
        case 'working':
          a.anim = a.role === 'cleaner' ? 'mop' : 'work'
          if (a.t <= 0) {
            a.mission?.onDone?.()
            a.mission = null
            if (a.role === 'tech') go(a, 'staffOut', null, 'leave')
            else if (a.home) go(a, nearestNode(a.home.x, a.home.z).id, { x: a.home.x, z: a.home.z }, 'return')
            else a.state = 'roam'
          }
          break
        case 'chat':
          a.anim = 'talk'
          if (a.t <= 0) { a.state = 'shop'; a.t = 0.2 }
          break
        case 'queue': {
          const q = sim.queues[a.queue]
          const idx = q.indexOf(a.id)
          const s = queueSpot(a.queue, idx)
          if (Math.hypot(s.x - a.x, s.z - a.z) > 0.15) {
            a.path = [{ x: s.x, z: s.z }]
            a.pi = 0
            break
          }
          a.yaw = s.yaw
          a.waitQ = (a.waitQ || 0) + dt
          a.anim = a.waitQ > 25 ? 'impatient' : 'idle'
          // long wait at the back of a queue: some shoppers give up
          if (a.waitQ > 70 && idx > 2 && rnd() < dt * 0.05) {
            logEvent('checkout', 'Client parti sans payer après une longue attente (panier abandonné)', 'warn')
            sim.abandoned = (sim.abandoned || 0) + 1
            leaveQueue(a)
            a.lane = null
            exitStore(a)
            break
          }
          if (idx === 0) {
            a.state = 'pay'
            a.t = a.queue.startsWith('lane') ? 8 + rnd() * 6 : 12 + rnd() * 8
          }
          break
        }
        case 'pay':
          a.anim = 'pay'
          if (a.t <= 0) {
            sim.tickets++
            sim.onTicket?.(a.queue)
            const key = a.queue
            a.lane = key.startsWith('lane') ? `${key}E` : 'kioskExitG'
            if (key.startsWith('kiosk')) a.lane = 'kioskExitG'
            exitStore(a)
          }
          break
        case 'post':
          a.anim = a.anim || 'idle'
          if (a.role === 'security' && !a.sit) a.yaw = a.home.yaw + Math.sin(a.phase * 0.3) * 0.6
          break
        case 'roam':
          a.anim = a.role === 'manager' ? 'inspect' : a.role === 'restocker' ? 'restock' : 'idle'
          if (a.t <= 0) {
            go(a, pick(a.roam))
            a.t = a.role.startsWith('robot') ? 0.5 : 4 + rnd() * 8
          }
          break
        case 'restocking':
          a.anim = 'idle'
          if (a.t <= 0) {
            restock(a.task.idx)
            a.task.status = 'done'
            a.task = null
            go(a, 'robotDock', { x: ROBOT_DOCK.x, z: ROBOT_DOCK.z - 0.3 }, 'toDock')
          }
          break
        case 'talkPlayer':
          a.anim = 'talk'
          a.yaw = Math.atan2(-(player.x - a.x), -(player.z - a.z))
          if (a.t <= 0) {
            a.state = 'return'
            if (a.home) go(a, nearestNode(a.home.x, a.home.z).id, { x: a.home.x, z: a.home.z })
            else a.state = 'roam'
          }
          break
        default:
          break
      }
    }
  }

  function onArrive(a) {
    switch (a.state) {
      case 'enter':
        a.state = 'shop'
        a.t = 0.5
        break
      case 'toSpot':
        a.state = 'pick'
        a.yaw = a.spot.yaw + Math.PI
        a.t = 2 + rnd() * 3
        break
      case 'toQueue':
        a.state = 'queue'
        break
      case 'exit':
        a.alive = false
        if (a.child != null) agents[a.child].alive = false
        break
      case 'evacuate':
        a.state = 'assembled'
        a.anim = 'idle'
        break
      case 'respond':
        a.state = 'talkPlayer'
        a.t = 7
        break
      case 'return':
        a.state = a.roam ? 'roam' : 'post'
        if (a.home) a.yaw = a.home.yaw
        break
      case 'toShelf':
        a.state = 'restocking'
        a.task.status = 'restocking'
        a.t = 6
        break
      case 'toMission':
        a.state = 'working'
        a.t = a.mission?.seconds ?? 6
        if (a.mission) a.yaw = Math.atan2(-(a.mission.x - a.x), -(a.mission.z - a.z))
        break
      case 'leave':
        a.alive = false
        break
      case 'toDock':
        a.state = 'dock'
        a.yaw = Math.PI
        break
      case 'queue':
        break
      default:
        if (a.roam) a.state = 'roam'
    }
  }

  /**
   * Send a member of staff to (x, z) for `seconds`, then call onDone.
   * kind: 'security' | 'cleaner' | 'tech' (spawned from the staff door) | 'manager'
   */
  function dispatch(kind, x, z, seconds, onDone) {
    let ag = null
    if (kind === 'tech') {
      ag = spawn({ role: 'tech', look: look('adult', 'tech'), x: 16.25, z: -28, state: 'idle', prop: 'trolley', speed: 1.3 })
    } else {
      let bd = Infinity
      for (const a of agents) {
        if (!a.alive || a.mission || a.sit || a.path) continue
        const ok = kind === 'security' ? a.role === 'security' || a.role === 'patrol' : kind === 'cleaner' ? a.role === 'cleaner' : a.role === 'manager'
        if (!ok) continue
        const d = Math.hypot(a.x - x, a.z - z)
        if (d < bd) { bd = d; ag = a }
      }
    }
    if (!ag) {
      onDone?.()
      return null
    }
    ag.mission = { x, z, seconds, onDone }
    ag.path = pathPoints(ag.x, ag.z, nearestNode(x, z).id, { x: x + 0.7, z: z + 0.5 })
    ag.pi = 0
    ag.state = 'toMission'
    return ag
  }

  /** People within r metres (for the soundscape and the HUD). */
  function near(x, z, r = 12) {
    let n = 0
    let paying = 0
    for (const a of agents) {
      if (!a.alive || a.role.startsWith('robot')) continue
      if (Math.abs(a.x - x) < r && Math.abs(a.z - z) < r) {
        n++
        if (a.state === 'pay') paying++
      }
    }
    return { n, paying }
  }

  return {
    agents,
    update,
    callGuard,
    dispatch,
    near,
    talkTo(a, player) {
      if (!a.alive || a.role.startsWith('robot')) return
      if (a.path) return
      a.prevState = a.state
      a.state = a.home ? 'talkPlayer' : a.state
      if (a.home) a.t = 5
      a.yaw = Math.atan2(-(player.x - a.x), -(player.z - a.z))
    },
  }
}
