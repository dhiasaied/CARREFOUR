// Procedural packshot painter. Every packaged product gets one cell in a
// shared 4096×3072 texture atlas (16×12 cells), so the whole store renders with a
// handful of materials and draw calls.
import { PRODUCTS, netLabel, unitPriceLabel } from '../data/catalog'
import { ICONS, drawIcon } from './canvasIcons'

export const ATLAS_W = 4096
export const ATLAS_H = 3072 // 16×12 cells → 192 packshots
export const ATLAS_GRID = 16 // columns
export const CELL = 256
const PAD = 4

const ROUND = new Set(['bottle', 'can', 'jar'])

function luminance(hex) {
  const n = parseInt(hex.slice(1), 16)
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    v /= 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16)
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + amt * 255)))
  return '#' + [f((n >> 16) & 255), f((n >> 8) & 255), f(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('')
}

export function fitFont(ctx, text, maxW, size, weight = 800, family = 'Arial, Helvetica, sans-serif') {
  let s = size
  do {
    ctx.font = `${weight} ${s}px ${family}`
    if (ctx.measureText(text).width <= maxW) break
    s *= 0.92
  } while (s > 6)
  return s
}

function wrap(ctx, text, maxW) {
  const words = text.split(' ')
  const lines = []
  let line = ''
  for (const w of words) {
    const t = line ? line + ' ' + w : w
    if (ctx.measureText(t).width > maxW && line) {
      lines.push(line)
      line = w
    } else line = t
  }
  if (line) lines.push(line)
  return lines
}

export function drawCarrefourMark(ctx, x, y, s) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(s / 64, s / 64)
  ctx.fillStyle = '#e30613'
  ctx.beginPath()
  ctx.moveTo(28, 14); ctx.lineTo(8, 32); ctx.lineTo(28, 50); ctx.lineTo(28, 40); ctx.lineTo(19, 32); ctx.lineTo(28, 24)
  ctx.fill()
  ctx.fillStyle = '#0b3a7e'
  ctx.beginPath()
  ctx.moveTo(36, 14); ctx.lineTo(56, 32); ctx.lineTo(36, 50); ctx.lineTo(36, 40); ctx.lineTo(45, 32); ctx.lineTo(36, 24)
  ctx.fill()
  ctx.restore()
}

// Simple vector "photography" for the front panel.
function drawIllus(ctx, kind, cx, cy, r, accent) {
  ctx.save()
  ctx.translate(cx, cy)
  const circle = (x, y, rr, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill() }
  const ell = (x, y, rx, ry, rot, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); ctx.fill() }
  // soft glow plate behind every illustration
  const g = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 1.15)
  g.addColorStop(0, 'rgba(255,255,255,0.55)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  circle(0, 0, r * 1.15, g)
  switch (kind) {
    case 'pasta':
      ctx.strokeStyle = '#f2c230'; ctx.lineWidth = r * 0.09; ctx.lineCap = 'round'
      for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(-r * 0.8, i * r * 0.18); ctx.bezierCurveTo(-r * 0.3, i * r * 0.18 - r * 0.25, r * 0.3, i * r * 0.18 + r * 0.25, r * 0.8, i * r * 0.18); ctx.stroke() }
      circle(r * 0.45, -r * 0.55, r * 0.22, '#d32f2f'); ell(r * 0.62, -r * 0.78, r * 0.12, r * 0.05, -0.6, '#2e7d32')
      break
    case 'grain':
      for (let i = 0; i < 26; i++) { const a = i * 2.39, d = Math.sqrt(i / 26) * r * 0.85; ell(Math.cos(a) * d, Math.sin(a) * d, r * 0.14, r * 0.05, a, '#fffdf3') }
      circle(0, 0, r * 0.95, 'rgba(0,0,0,0)')
      break
    case 'tomato': case 'apple': case 'strawberry': case 'peach': case 'orange': case 'lemon': {
      const c = { tomato: '#e53935', apple: '#7cb342', strawberry: '#d81b60', peach: '#ffab76', orange: '#fb8c00', lemon: '#fdd835' }[kind]
      circle(-r * 0.25, r * 0.1, r * 0.55, shade(c, -0.08)); circle(r * 0.28, -r * 0.05, r * 0.6, c)
      circle(r * 0.1, -r * 0.25, r * 0.15, 'rgba(255,255,255,0.45)')
      ell(r * 0.35, -r * 0.7, r * 0.25, r * 0.1, -0.5, '#2e7d32')
      break
    }
    case 'leaf':
      ell(0, 0, r * 0.85, r * 0.38, -0.6, '#43a047'); ctx.strokeStyle = '#c5e1a5'; ctx.lineWidth = r * 0.05
      ctx.beginPath(); ctx.moveTo(-r * 0.6, r * 0.45); ctx.lineTo(r * 0.6, -r * 0.45); ctx.stroke()
      break
    case 'chips':
      for (let i = 0; i < 7; i++) ell(Math.cos(i) * r * 0.45, Math.sin(i * 1.7) * r * 0.4, r * 0.38, r * 0.26, i, i % 2 ? '#f9c74f' : '#f8b13a')
      break
    case 'biscuit':
      for (let i = 0; i < 3; i++) { ctx.fillStyle = '#d9a441'; ctx.fillRect(-r * 0.9 + i * r * 0.6, -r * 0.45, r * 0.55, r * 0.9) }
      ctx.fillStyle = '#b07a22'; for (let i = 0; i < 9; i++) circle(-r * 0.75 + (i % 3) * r * 0.6 + r * 0.12, -r * 0.2 + Math.floor(i / 3) * r * 0.2, r * 0.03, '#b07a22')
      break
    case 'moon':
      circle(0, 0, r * 0.75, '#d4a017'); circle(r * 0.3, -r * 0.2, r * 0.62, '#3e2116')
      break
    case 'hazelnut':
      ell(-r * 0.3, r * 0.1, r * 0.4, r * 0.45, 0.3, '#8d5524'); ell(r * 0.35, 0, r * 0.4, r * 0.45, -0.3, '#a0642b')
      ctx.fillStyle = '#5d3a1a'; ctx.fillRect(-r * 0.9, r * 0.4, r * 1.8, r * 0.35)
      break
    case 'candy':
      ['#ff1744', '#00e5ff', '#ffea00', '#76ff03', '#d500f9'].forEach((c, i) => circle(Math.cos(i * 1.26) * r * 0.5, Math.sin(i * 1.26) * r * 0.5, r * 0.3, c))
      break
    case 'cubes':
      for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#ffffff' : '#eef2f7'; ctx.strokeStyle = accent; ctx.lineWidth = r * 0.03; ctx.fillRect(-r * 0.7 + (i % 2) * r * 0.75, -r * 0.7 + Math.floor(i / 2) * r * 0.75, r * 0.65, r * 0.65); ctx.strokeRect(-r * 0.7 + (i % 2) * r * 0.75, -r * 0.7 + Math.floor(i / 2) * r * 0.75, r * 0.65, r * 0.65) }
      break
    case 'bowl':
      for (let i = 0; i < 14; i++) circle(Math.cos(i * 2.3) * r * 0.5, -r * 0.15 + Math.sin(i * 3.1) * r * 0.15, r * 0.14, i % 2 ? '#6d3a12' : '#c27c2c')
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.9, r * 0.75, 0, 0, Math.PI); ctx.fill()
      ctx.fillStyle = accent; ctx.fillRect(-r * 0.8, r * 0.18, r * 1.6, r * 0.08)
      break
    case 'sun':
      ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = r * 0.08
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55); ctx.lineTo(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95); ctx.stroke() }
      circle(0, 0, r * 0.45, '#ffb300')
      break
    case 'cup':
      ctx.fillStyle = '#ffffff'; ctx.fillRect(-r * 0.5, -r * 0.3, r * 0.9, r * 0.8)
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = r * 0.1; ctx.beginPath(); ctx.arc(r * 0.45, r * 0.1, r * 0.22, -1.2, 1.2); ctx.stroke()
      ell(-r * 0.05, -r * 0.3, r * 0.45, r * 0.1, 0, '#6d4c41')
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = r * 0.05
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-r * 0.3 + i * r * 0.25, -r * 0.45); ctx.quadraticCurveTo(-r * 0.15 + i * r * 0.25, -r * 0.7, -r * 0.3 + i * r * 0.25, -r * 0.9); ctx.stroke() }
      break
    case 'honey':
      for (let i = 0; i < 7; i++) {
        const a = (i / 6) * Math.PI * 2, d = i ? r * 0.5 : 0
        ctx.fillStyle = i % 2 ? '#ffca28' : '#ffb300'; ctx.beginPath()
        for (let k = 0; k < 6; k++) { const b = (k / 6) * Math.PI * 2; ctx.lineTo(Math.cos(a) * d + Math.cos(b) * r * 0.28, Math.sin(a) * d + Math.sin(b) * r * 0.28) }
        ctx.fill()
      }
      break
    case 'mountain':
      ctx.fillStyle = '#0277bd'; ctx.beginPath(); ctx.moveTo(-r, r * 0.6); ctx.lineTo(-r * 0.2, -r * 0.6); ctx.lineTo(r * 0.3, r * 0.1); ctx.lineTo(r * 0.55, -r * 0.2); ctx.lineTo(r, r * 0.6); ctx.fill()
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(-r * 0.42, -r * 0.27); ctx.lineTo(-r * 0.2, -r * 0.6); ctx.lineTo(r * 0.02, -r * 0.27); ctx.fill()
      break
    case 'bubbles':
      for (let i = 0; i < 9; i++) { ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = r * 0.05; ctx.beginPath(); ctx.arc(Math.cos(i * 2.1) * r * 0.55, Math.sin(i * 1.3) * r * 0.55, r * (0.1 + (i % 3) * 0.08), 0, Math.PI * 2); ctx.stroke() }
      break
    case 'wave':
      ctx.strokeStyle = accent; ctx.lineWidth = r * 0.14
      for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.moveTo(-r, i * r * 0.4 - r * 0.1); ctx.bezierCurveTo(-r * 0.3, -r * 0.6 + i * r * 0.4, r * 0.3, r * 0.4 + i * r * 0.4, r, -r * 0.2 + i * r * 0.4); ctx.stroke() }
      break
    case 'flower':
      for (let i = 0; i < 6; i++) ell(Math.cos(i) * r * 0.38, Math.sin(i) * r * 0.38, r * 0.32, r * 0.18, i, '#ffffff')
      circle(0, 0, r * 0.2, '#ffd54f')
      break
    case 'drop':
      ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.moveTo(0, -r * 0.85); ctx.bezierCurveTo(r * 0.7, 0, r * 0.6, r * 0.75, 0, r * 0.75); ctx.bezierCurveTo(-r * 0.6, r * 0.75, -r * 0.7, 0, 0, -r * 0.85); ctx.fill()
      break
    case 'star':
      ctx.fillStyle = '#ffffff'; ctx.beginPath()
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, d = i % 2 ? r * 0.35 : r * 0.85; ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d) }
      ctx.fill()
      break
    case 'cloud':
      circle(-r * 0.4, r * 0.1, r * 0.35, '#ffffff'); circle(0, -r * 0.15, r * 0.45, '#ffffff'); circle(r * 0.45, r * 0.1, r * 0.35, '#ffffff'); ctx.fillStyle = '#ffffff'; ctx.fillRect(-r * 0.4, r * 0.05, r * 0.85, r * 0.4)
      break
    case 'baby':
      circle(0, 0, r * 0.7, '#ffe0c2'); circle(-r * 0.25, -r * 0.1, r * 0.08, '#3e2723'); circle(r * 0.25, -r * 0.1, r * 0.08, '#3e2723')
      ctx.strokeStyle = '#3e2723'; ctx.lineWidth = r * 0.06; ctx.beginPath(); ctx.arc(0, r * 0.12, r * 0.25, 0.3, Math.PI - 0.3); ctx.stroke()
      break
    case 'fish':
      ell(-r * 0.1, 0, r * 0.65, r * 0.3, 0, '#90a4ae'); ctx.fillStyle = '#78909c'; ctx.beginPath(); ctx.moveTo(r * 0.5, 0); ctx.lineTo(r * 0.9, -r * 0.3); ctx.lineTo(r * 0.9, r * 0.3); ctx.fill()
      circle(-r * 0.5, -r * 0.05, r * 0.06, '#263238')
      break
    case 'peas':
      for (let i = 0; i < 12; i++) circle(Math.cos(i * 2.4) * r * 0.55 * Math.sqrt(i / 12), Math.sin(i * 2.4) * r * 0.55 * Math.sqrt(i / 12), r * 0.17, i % 3 ? '#7cb342' : '#ff9800')
      break
    case 'corn':
      ell(0, 0, r * 0.32, r * 0.85, 0.5, '#fdd835'); ctx.fillStyle = '#f9a825'
      for (let i = 0; i < 18; i++) circle(Math.cos(0.5) * 0 + (i % 3 - 1) * r * 0.15 - Math.floor(i / 3) * r * 0.13 + r * 0.35, -r * 0.6 + Math.floor(i / 3) * r * 0.22 + (i % 3) * r * 0.05, r * 0.06, '#f9a825')
      ell(r * 0.35, r * 0.3, r * 0.2, r * 0.7, 0.9, '#7cb342')
      break
    case 'cow':
      ell(0, r * 0.1, r * 0.75, r * 0.45, 0, '#ffffff'); ell(-r * 0.25, 0, r * 0.2, r * 0.12, 0.4, '#212121'); ell(r * 0.3, r * 0.2, r * 0.15, r * 0.1, -0.4, '#212121')
      ctx.fillStyle = '#7cb342'; ctx.fillRect(-r, r * 0.55, r * 2, r * 0.25)
      break
    case 'meat':
      ell(0, 0, r * 0.85, r * 0.55, 0.2, '#b71c1c'); ell(-r * 0.2, -r * 0.1, r * 0.35, r * 0.2, 0.4, '#e57373'); ell(r * 0.35, r * 0.15, r * 0.18, r * 0.1, -0.3, '#fbe9e7')
      break
    case 'chicken':
      ell(0, r * 0.1, r * 0.75, r * 0.5, 0, '#e0a96d'); ell(-r * 0.55, -r * 0.25, r * 0.3, r * 0.15, -0.7, '#d4924f'); ell(r * 0.55, -r * 0.25, r * 0.3, r * 0.15, 0.7, '#d4924f')
      circle(-r * 0.1, -r * 0.1, r * 0.15, 'rgba(255,255,255,0.35)')
      break
    case 'shrimp':
      ctx.strokeStyle = '#ff7043'; ctx.lineWidth = r * 0.3; ctx.lineCap = 'round'
      ctx.beginPath(); ctx.arc(0, 0, r * 0.5, 0.3, Math.PI * 1.6); ctx.stroke()
      ctx.strokeStyle = '#ffccbc'; ctx.lineWidth = r * 0.05
      for (let i = 0; i < 5; i++) { const a = 0.6 + i * 0.45; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.35, Math.sin(a) * r * 0.35); ctx.lineTo(Math.cos(a) * r * 0.65, Math.sin(a) * r * 0.65); ctx.stroke() }
      break
    case 'shell':
      for (let i = 0; i < 4; i++) ell(-r * 0.45 + i * r * 0.3, (i % 2) * r * 0.2, r * 0.32, r * 0.16, 0.6, i % 2 ? '#37474f' : '#263238')
      break
    case 'bread':
      ell(0, 0, r * 0.95, r * 0.4, -0.15, '#c58a3e'); ctx.strokeStyle = '#f3d29b'; ctx.lineWidth = r * 0.07
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * r * 0.3 - r * 0.1, r * 0.15); ctx.lineTo(i * r * 0.3 + r * 0.12, -r * 0.18); ctx.stroke() }
      break
    case 'croissant':
      for (let i = -2; i <= 2; i++) ell(i * r * 0.28, Math.abs(i) * r * 0.12, r * (0.3 - Math.abs(i) * 0.05), r * (0.4 - Math.abs(i) * 0.06), i * 0.4, i % 2 ? '#d99a3d' : '#e9b35a')
      break
    case 'cake':
      ctx.fillStyle = '#e9b35a'; ctx.beginPath(); ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = '#b9792f'; ctx.lineWidth = r * 0.07
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-r * 0.7, -r * 0.5 + i * r * 0.2); ctx.lineTo(r * 0.7, -r * 0.5 + i * r * 0.2); ctx.stroke() }
      break
    case 'pizza':
      circle(0, 0, r * 0.9, '#e9b35a'); circle(0, 0, r * 0.78, '#e53935'); ctx.fillStyle = '#fff3c4'
      for (let i = 0; i < 9; i++) circle(Math.cos(i * 2.2) * r * 0.45, Math.sin(i * 2.2) * r * 0.45, r * 0.16, '#fff3c4')
      break
    case 'fries':
      ctx.fillStyle = '#c62828'; ctx.fillRect(-r * 0.5, 0, r, r * 0.8)
      for (let i = 0; i < 7; i++) { ctx.fillStyle = i % 2 ? '#ffd54f' : '#ffca28'; ctx.fillRect(-r * 0.45 + i * r * 0.13, -r * 0.7 + (i % 3) * r * 0.12, r * 0.1, r * 0.8) }
      break
    case 'icecream':
      ctx.fillStyle = '#d7a86e'; ctx.beginPath(); ctx.moveTo(-r * 0.35, 0); ctx.lineTo(r * 0.35, 0); ctx.lineTo(0, r * 0.9); ctx.fill()
      circle(-r * 0.15, -r * 0.2, r * 0.35, '#fff8e1'); circle(r * 0.2, -r * 0.35, r * 0.32, '#f8bbd0')
      break
    case 'headphones':
      ctx.strokeStyle = '#eeeeee'; ctx.lineWidth = r * 0.12; ctx.beginPath(); ctx.arc(0, r * 0.1, r * 0.6, Math.PI, 0); ctx.stroke()
      ell(-r * 0.6, r * 0.25, r * 0.18, r * 0.3, 0, '#00e5ff'); ell(r * 0.6, r * 0.25, r * 0.18, r * 0.3, 0, '#00e5ff')
      break
    case 'plug':
      ctx.fillStyle = '#eceff1'; ctx.fillRect(-r * 0.25, -r * 0.3, r * 0.5, r * 0.7)
      ctx.fillStyle = '#90a4ae'; ctx.fillRect(-r * 0.15, -r * 0.6, r * 0.3, r * 0.3)
      ctx.strokeStyle = accent; ctx.lineWidth = r * 0.1; ctx.beginPath(); ctx.moveTo(0, r * 0.4); ctx.quadraticCurveTo(r * 0.6, r * 0.9, r * 0.8, r * 0.2); ctx.stroke()
      break
    case 'battery':
      for (let i = 0; i < 3; i++) { ctx.fillStyle = '#424242'; ctx.fillRect(-r * 0.7 + i * r * 0.5, -r * 0.6, r * 0.38, r * 1.2); ctx.fillStyle = accent; ctx.fillRect(-r * 0.7 + i * r * 0.5, -r * 0.6, r * 0.38, r * 0.45); ctx.fillStyle = '#bdbdbd'; ctx.fillRect(-r * 0.6 + i * r * 0.5, -r * 0.72, r * 0.18, r * 0.12) }
      break
    case 'bulb':
      circle(0, -r * 0.2, r * 0.55, '#fff59d'); ctx.fillStyle = '#9e9e9e'; ctx.fillRect(-r * 0.22, r * 0.3, r * 0.44, r * 0.4)
      circle(-r * 0.15, -r * 0.35, r * 0.15, 'rgba(255,255,255,0.8)')
      break
    case 'speaker':
      ctx.fillStyle = '#37474f'; ctx.fillRect(-r * 0.5, -r * 0.75, r, r * 1.5)
      circle(0, -r * 0.35, r * 0.22, accent); circle(0, r * 0.3, r * 0.32, accent); circle(0, r * 0.3, r * 0.12, '#263238')
      break
    case 'candle':
      ctx.fillStyle = '#fff8e1'; ctx.fillRect(-r * 0.35, -r * 0.2, r * 0.7, r * 0.9)
      ell(0, -r * 0.5, r * 0.1, r * 0.22, 0, '#ffb300'); ell(0, -r * 0.45, r * 0.05, r * 0.1, 0, '#fff176')
      break
    case 'frame':
      ctx.fillStyle = accent; ctx.fillRect(-r * 0.7, -r * 0.8, r * 1.4, r * 1.6); ctx.fillStyle = '#b3e5fc'; ctx.fillRect(-r * 0.5, -r * 0.6, r, r * 1.2)
      ctx.fillStyle = '#81c784'; ctx.beginPath(); ctx.moveTo(-r * 0.5, r * 0.6); ctx.lineTo(-r * 0.1, 0); ctx.lineTo(r * 0.5, r * 0.6); ctx.fill()
      break
    case 'dog':
      ell(0, r * 0.1, r * 0.55, r * 0.5, 0, '#d7a86e'); ell(-r * 0.5, -r * 0.05, r * 0.18, r * 0.4, 0.3, '#8d6e63'); ell(r * 0.5, -r * 0.05, r * 0.18, r * 0.4, -0.3, '#8d6e63')
      circle(-r * 0.18, 0, r * 0.07, '#212121'); circle(r * 0.18, 0, r * 0.07, '#212121'); ell(0, r * 0.3, r * 0.14, r * 0.1, 0, '#212121')
      break
    case 'cat':
      ctx.fillStyle = '#9e9e9e'; ctx.beginPath(); ctx.moveTo(-r * 0.55, -r * 0.2); ctx.lineTo(-r * 0.45, -r * 0.75); ctx.lineTo(-r * 0.1, -r * 0.4); ctx.lineTo(r * 0.1, -r * 0.4); ctx.lineTo(r * 0.45, -r * 0.75); ctx.lineTo(r * 0.55, -r * 0.2); ctx.fill()
      circle(0, r * 0.05, r * 0.55, '#9e9e9e'); circle(-r * 0.2, 0, r * 0.08, '#c6ff00'); circle(r * 0.2, 0, r * 0.08, '#c6ff00'); circle(0, r * 0.2, r * 0.05, '#f48fb1')
      break
    case 'paw':
      circle(0, r * 0.25, r * 0.35, accent)
      for (let i = 0; i < 4; i++) circle(-r * 0.45 + i * r * 0.3, -r * 0.3 - (i === 1 || i === 2 ? r * 0.15 : 0), r * 0.15, accent)
      break
    case 'tshirt':
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(-r * 0.3, -r * 0.7); ctx.lineTo(-r * 0.85, -r * 0.4); ctx.lineTo(-r * 0.65, -r * 0.05); ctx.lineTo(-r * 0.45, -r * 0.15); ctx.lineTo(-r * 0.45, r * 0.75); ctx.lineTo(r * 0.45, r * 0.75); ctx.lineTo(r * 0.45, -r * 0.15); ctx.lineTo(r * 0.65, -r * 0.05); ctx.lineTo(r * 0.85, -r * 0.4); ctx.lineTo(r * 0.3, -r * 0.7); ctx.quadraticCurveTo(0, -r * 0.45, -r * 0.3, -r * 0.7); ctx.fill()
      break
    case 'sock':
      ctx.fillStyle = accent; ctx.beginPath(); ctx.moveTo(-r * 0.2, -r * 0.8); ctx.lineTo(r * 0.2, -r * 0.8); ctx.lineTo(r * 0.2, r * 0.2); ctx.quadraticCurveTo(r * 0.2, r * 0.7, -r * 0.4, r * 0.7); ctx.quadraticCurveTo(-r * 0.7, r * 0.5, -r * 0.2, r * 0.25); ctx.fill()
      ctx.fillStyle = '#ffffff'; ctx.fillRect(-r * 0.2, -r * 0.8, r * 0.4, r * 0.15)
      break
    case 'cap':
      ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(0, r * 0.1, r * 0.6, Math.PI, 0); ctx.fill(); ell(r * 0.5, r * 0.12, r * 0.45, r * 0.1, 0, shade(accent, -0.15))
      break
    case 'umbrella':
      ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(0, 0, r * 0.8, Math.PI, 0); ctx.fill()
      ctx.strokeStyle = '#eeeeee'; ctx.lineWidth = r * 0.06; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, r * 0.7); ctx.arc(-r * 0.12, r * 0.7, r * 0.12, 0, Math.PI); ctx.stroke()
      break
    case 'puzzle':
      ['#ef5350', '#42a5f5', '#66bb6a', '#ffca28'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(-r * 0.7 + (i % 2) * r * 0.72, -r * 0.7 + Math.floor(i / 2) * r * 0.72, r * 0.68, r * 0.68); circle(-r * 0.36 + (i % 2) * r * 0.72 + r * 0.34, -r * 0.36 + Math.floor(i / 2) * r * 0.72, r * 0.12, c) })
      break
    case 'car':
      ctx.fillStyle = '#e53935'; ctx.fillRect(-r * 0.8, -r * 0.1, r * 1.6, r * 0.4); ctx.fillRect(-r * 0.4, -r * 0.4, r * 0.8, r * 0.35)
      ctx.fillStyle = '#b3e5fc'; ctx.fillRect(-r * 0.3, -r * 0.33, r * 0.25, r * 0.22); ctx.fillRect(r * 0.05, -r * 0.33, r * 0.25, r * 0.22)
      circle(-r * 0.45, r * 0.35, r * 0.17, '#212121'); circle(r * 0.45, r * 0.35, r * 0.17, '#212121')
      break
    case 'teddy':
      circle(-r * 0.45, -r * 0.5, r * 0.2, '#a1887f'); circle(r * 0.45, -r * 0.5, r * 0.2, '#a1887f'); circle(0, -r * 0.15, r * 0.5, '#a1887f'); circle(0, r * 0.65, r * 0.4, '#a1887f')
      ell(0, 0, r * 0.2, r * 0.14, 0, '#d7ccc8'); circle(-r * 0.17, -r * 0.25, r * 0.06, '#212121'); circle(r * 0.17, -r * 0.25, r * 0.06, '#212121')
      break
    case 'dice':
      for (const [dx, c] of [[-0.35, '#ffffff'], [0.35, '#ffca28']]) {
        ctx.fillStyle = c; ctx.fillRect(dx * r - r * 0.3, -r * 0.3, r * 0.6, r * 0.6)
        for (const [px, py] of [[-0.15, -0.15], [0.15, 0.15], [0, 0]]) circle(dx * r + px * r, py * r, r * 0.06, '#212121')
      }
      break
    case 'ball':
      circle(0, 0, r * 0.8, '#ffffff'); ctx.fillStyle = '#212121'; ctx.beginPath()
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 - Math.PI / 2; ctx.lineTo(Math.cos(a) * r * 0.28, Math.sin(a) * r * 0.28) }
      ctx.fill()
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + Math.PI / 2; circle(Math.cos(a) * r * 0.68, Math.sin(a) * r * 0.68, r * 0.13, '#212121') }
      break
    case 'notebook':
      ctx.fillStyle = '#ffffff'; ctx.fillRect(-r * 0.55, -r * 0.75, r * 1.1, r * 1.5)
      ctx.strokeStyle = '#90caf9'; ctx.lineWidth = r * 0.03
      for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(-r * 0.45, -r * 0.55 + i * r * 0.17); ctx.lineTo(r * 0.5, -r * 0.55 + i * r * 0.17); ctx.stroke() }
      ctx.fillStyle = '#e53935'; ctx.fillRect(-r * 0.35, -r * 0.75, r * 0.03, r * 1.5)
      break
    case 'pencil':
      for (let i = 0; i < 4; i++) {
        ctx.save(); ctx.rotate(-0.5 + i * 0.3)
        ctx.fillStyle = ['#ffca28', '#e53935', '#1e88e5', '#43a047'][i]; ctx.fillRect(-r * 0.07, -r * 0.7, r * 0.14, r * 1.1)
        ctx.fillStyle = '#ffe0b2'; ctx.beginPath(); ctx.moveTo(-r * 0.07, r * 0.4); ctx.lineTo(r * 0.07, r * 0.4); ctx.lineTo(0, r * 0.62); ctx.fill()
        ctx.restore()
      }
      break
    case 'binder':
      ctx.fillStyle = '#ffffff'; ctx.fillRect(-r * 0.35, -r * 0.8, r * 0.7, r * 1.6); circle(0, r * 0.3, r * 0.15, accent); ctx.fillStyle = accent; ctx.fillRect(-r * 0.25, -r * 0.6, r * 0.5, r * 0.3)
      break
    case 'glue':
      ctx.fillStyle = '#ffffff'; ctx.fillRect(-r * 0.25, -r * 0.4, r * 0.5, r * 1.1); ctx.fillStyle = accent; ctx.fillRect(-r * 0.27, -r * 0.75, r * 0.54, r * 0.35)
      break
    case 'paper':
      for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#eceff1' : '#ffffff'; ctx.fillRect(-r * 0.6 + i * r * 0.06, -r * 0.7 + i * r * 0.06, r * 1.1, r * 1.3) }
      break
    case 'plant':
      ctx.fillStyle = '#795548'; ctx.beginPath(); ctx.moveTo(-r * 0.45, r * 0.2); ctx.lineTo(r * 0.45, r * 0.2); ctx.lineTo(r * 0.32, r * 0.85); ctx.lineTo(-r * 0.32, r * 0.85); ctx.fill()
      ell(-r * 0.3, -r * 0.2, r * 0.35, r * 0.15, -0.7, '#7cb342'); ell(r * 0.3, -r * 0.3, r * 0.35, r * 0.15, 0.7, '#8bc34a'); ell(0, -r * 0.55, r * 0.15, r * 0.3, 0, '#689f38')
      break
    case 'glove':
      ctx.fillStyle = accent; ctx.fillRect(-r * 0.4, -r * 0.1, r * 0.8, r * 0.8)
      for (let i = 0; i < 4; i++) ctx.fillRect(-r * 0.4 + i * r * 0.21, -r * 0.65, r * 0.16, r * 0.6)
      ell(-r * 0.55, r * 0.1, r * 0.12, r * 0.3, 0.6, accent)
      break
    case 'tool':
      ctx.save(); ctx.rotate(0.6)
      ctx.fillStyle = '#ff6f00'; ctx.fillRect(-r * 0.12, r * 0.05, r * 0.24, r * 0.7); ctx.fillStyle = '#b0bec5'; ctx.fillRect(-r * 0.04, -r * 0.8, r * 0.08, r * 0.85)
      ctx.restore()
      break
    case 'paint':
      ctx.fillStyle = '#90a4ae'; ctx.fillRect(-r * 0.5, -r * 0.3, r, r * 0.9); ell(0, -r * 0.3, r * 0.5, r * 0.15, 0, '#ffffff')
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(-r * 0.5, -r * 0.3); ctx.quadraticCurveTo(-r * 0.4, r * 0.2, -r * 0.3, -r * 0.1); ctx.quadraticCurveTo(-r * 0.2, r * 0.3, -r * 0.1, -r * 0.3); ctx.fill()
      break
    case 'tape':
      circle(0, 0, r * 0.7, '#ffca28'); circle(0, 0, r * 0.38, '#ffffff'); circle(0, 0, r * 0.3, 'rgba(0,0,0,0)')
      ctx.fillStyle = '#ffca28'; ctx.fillRect(r * 0.4, r * 0.3, r * 0.5, r * 0.18)
      break
    case 'wine':
      ctx.fillStyle = '#4a0e1e'; ctx.beginPath(); ctx.moveTo(-r * 0.1, -r * 0.9); ctx.lineTo(r * 0.1, -r * 0.9); ctx.lineTo(r * 0.1, -r * 0.4); ctx.quadraticCurveTo(r * 0.35, -r * 0.3, r * 0.35, 0); ctx.lineTo(r * 0.35, r * 0.85); ctx.lineTo(-r * 0.35, r * 0.85); ctx.lineTo(-r * 0.35, 0); ctx.quadraticCurveTo(-r * 0.35, -r * 0.3, -r * 0.1, -r * 0.4); ctx.fill()
      ctx.fillStyle = '#f5f0e1'; ctx.fillRect(-r * 0.3, r * 0.1, r * 0.6, r * 0.4)
      ell(r * 0.55, r * 0.3, r * 0.2, r * 0.12, 0, '#8e1b3a')
      break
    case 'pan':
      circle(-r * 0.15, 0, r * 0.6, '#37474f'); circle(-r * 0.15, 0, r * 0.48, '#263238')
      ctx.fillStyle = '#212121'; ctx.save(); ctx.rotate(-0.3); ctx.fillRect(r * 0.4, -r * 0.08, r * 0.6, r * 0.16); ctx.restore()
      break
    case 'kettle':
      ctx.fillStyle = '#eceff1'; ctx.beginPath(); ctx.moveTo(-r * 0.45, r * 0.7); ctx.lineTo(-r * 0.35, -r * 0.4); ctx.lineTo(r * 0.35, -r * 0.4); ctx.lineTo(r * 0.45, r * 0.7); ctx.fill()
      ctx.strokeStyle = '#90a4ae'; ctx.lineWidth = r * 0.1; ctx.beginPath(); ctx.arc(r * 0.45, r * 0.1, r * 0.3, -1.2, 1.2); ctx.stroke()
      ctx.fillStyle = accent; ctx.fillRect(-r * 0.45, r * 0.7, r * 0.9, r * 0.12)
      break
    case 'toaster':
      ctx.fillStyle = '#cfd8dc'; ctx.fillRect(-r * 0.7, -r * 0.3, r * 1.4, r * 0.9)
      ctx.fillStyle = '#263238'; ctx.fillRect(-r * 0.5, -r * 0.32, r * 0.35, r * 0.08); ctx.fillRect(r * 0.15, -r * 0.32, r * 0.35, r * 0.08)
      ctx.fillStyle = '#d7a86e'; ctx.fillRect(-r * 0.48, -r * 0.7, r * 0.3, r * 0.4); ctx.fillRect(r * 0.17, -r * 0.65, r * 0.3, r * 0.35)
      break
    case 'washer':
      ctx.fillStyle = '#fafafa'; ctx.fillRect(-r * 0.7, -r * 0.85, r * 1.4, r * 1.7)
      ctx.fillStyle = '#cfd8dc'; ctx.fillRect(-r * 0.7, -r * 0.85, r * 1.4, r * 0.3)
      circle(0, r * 0.2, r * 0.48, '#90a4ae'); circle(0, r * 0.2, r * 0.36, '#4fc3f7')
      break
    case 'fridge':
      ctx.fillStyle = '#eceff1'; ctx.fillRect(-r * 0.45, -r * 0.9, r * 0.9, r * 1.8)
      ctx.fillStyle = '#b0bec5'; ctx.fillRect(-r * 0.45, -r * 0.3, r * 0.9, r * 0.04); ctx.fillRect(r * 0.3, -r * 0.8, r * 0.05, r * 0.4); ctx.fillRect(r * 0.3, -r * 0.15, r * 0.05, r * 0.5)
      break
    case 'phone':
      ctx.fillStyle = '#212121'; ctx.fillRect(-r * 0.32, -r * 0.8, r * 0.64, r * 1.6)
      { const g = ctx.createLinearGradient(0, -r * 0.7, 0, r * 0.7); g.addColorStop(0, '#7c4dff'); g.addColorStop(1, '#00e5ff'); ctx.fillStyle = g; ctx.fillRect(-r * 0.27, -r * 0.7, r * 0.54, r * 1.4) }
      break
    case 'laptop':
      ctx.fillStyle = '#37474f'; ctx.fillRect(-r * 0.75, -r * 0.6, r * 1.5, r * 0.95)
      ctx.fillStyle = '#29b6f6'; ctx.fillRect(-r * 0.67, -r * 0.52, r * 1.34, r * 0.79)
      ctx.fillStyle = '#90a4ae'; ctx.beginPath(); ctx.moveTo(-r * 0.9, r * 0.45); ctx.lineTo(r * 0.9, r * 0.45); ctx.lineTo(r * 0.75, r * 0.35); ctx.lineTo(-r * 0.75, r * 0.35); ctx.fill()
      break
    case 'mouse':
      ell(0, 0, r * 0.4, r * 0.6, 0, '#eceff1'); ctx.fillStyle = '#90a4ae'; ctx.fillRect(-r * 0.02, -r * 0.6, r * 0.04, r * 0.4)
      break
    case 'tv': {
      ctx.fillStyle = '#111'; ctx.fillRect(-r * 0.95, -r * 0.6, r * 1.9, r * 1.1)
      const g = ctx.createLinearGradient(-r, -r * 0.5, r, r * 0.5); g.addColorStop(0, '#00b0ff'); g.addColorStop(0.5, '#7c4dff'); g.addColorStop(1, '#ff4081')
      ctx.fillStyle = g; ctx.fillRect(-r * 0.88, -r * 0.53, r * 1.76, r * 0.96)
      ctx.fillStyle = '#333'; ctx.fillRect(-r * 0.2, r * 0.5, r * 0.4, r * 0.15)
      break
    }
    case 'watch':
      ctx.fillStyle = '#5d4037'; ctx.fillRect(-r * 0.2, -r * 0.9, r * 0.4, r * 1.8)
      circle(0, 0, r * 0.45, '#d4af37'); circle(0, 0, r * 0.37, '#fafafa')
      ctx.strokeStyle = '#212121'; ctx.lineWidth = r * 0.05; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -r * 0.28); ctx.moveTo(0, 0); ctx.lineTo(r * 0.2, r * 0.05); ctx.stroke()
      break
    case 'ring':
      ctx.strokeStyle = accent; ctx.lineWidth = r * 0.14; ctx.beginPath(); ctx.arc(0, r * 0.15, r * 0.45, 0, Math.PI * 2); ctx.stroke()
      ctx.fillStyle = '#e3f2fd'; ctx.beginPath(); ctx.moveTo(0, -r * 0.65); ctx.lineTo(r * 0.2, -r * 0.42); ctx.lineTo(0, -r * 0.25); ctx.lineTo(-r * 0.2, -r * 0.42); ctx.fill()
      break
    case 'stroller':
      ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(-r * 0.1, -r * 0.1, r * 0.5, Math.PI, 0); ctx.fill(); ctx.fillRect(-r * 0.6, -r * 0.1, r, r * 0.25)
      circle(-r * 0.45, r * 0.55, r * 0.15, '#212121'); circle(r * 0.3, r * 0.55, r * 0.15, '#212121')
      ctx.strokeStyle = '#212121'; ctx.lineWidth = r * 0.06; ctx.beginPath(); ctx.moveTo(r * 0.4, -r * 0.1); ctx.lineTo(r * 0.7, -r * 0.7); ctx.stroke()
      break
    case 'tent':
      ctx.fillStyle = accent; ctx.beginPath(); ctx.moveTo(-r * 0.85, r * 0.6); ctx.lineTo(0, -r * 0.7); ctx.lineTo(r * 0.85, r * 0.6); ctx.fill()
      ctx.fillStyle = '#1b5e20'; ctx.beginPath(); ctx.moveTo(-r * 0.2, r * 0.6); ctx.lineTo(0, -r * 0.1); ctx.lineTo(r * 0.2, r * 0.6); ctx.fill()
      break
    case 'cooler':
      ctx.fillStyle = '#1e88e5'; ctx.fillRect(-r * 0.75, -r * 0.3, r * 1.5, r * 0.9); ctx.fillStyle = '#ffffff'; ctx.fillRect(-r * 0.8, -r * 0.45, r * 1.6, r * 0.2)
      ctx.fillStyle = '#90a4ae'; ctx.fillRect(-r * 0.3, -r * 0.6, r * 0.6, r * 0.1)
      break
    case 'dumbbell':
      ctx.fillStyle = '#9e9e9e'; ctx.fillRect(-r * 0.6, -r * 0.06, r * 1.2, r * 0.12)
      for (const sx of [-1, 1]) { ctx.fillStyle = '#212121'; ctx.fillRect(sx * r * 0.55 - r * 0.12, -r * 0.4, r * 0.24, r * 0.8); ctx.fillStyle = accent; ctx.fillRect(sx * r * 0.8 - r * 0.08, -r * 0.3, r * 0.16, r * 0.6) }
      break
    case 'cheese':
      ctx.fillStyle = '#ffd54f'; ctx.beginPath(); ctx.moveTo(-r * 0.8, r * 0.5); ctx.lineTo(r * 0.8, r * 0.5); ctx.lineTo(r * 0.8, -r * 0.1); ctx.lineTo(-r * 0.8, r * 0.1); ctx.fill()
      ctx.fillStyle = '#d4a017'; ctx.fillRect(-r * 0.8, r * 0.1, r * 1.6, r * 0.06)
      for (let i = 0; i < 4; i++) circle(-r * 0.4 + i * r * 0.3, r * 0.3 + (i % 2) * r * 0.08, r * 0.06, '#f9a825')
      break
    case 'ham':
      ell(0, 0, r * 0.8, r * 0.5, 0.2, '#f48fb1'); ell(r * 0.1, 0, r * 0.55, r * 0.3, 0.2, '#f8bbd0'); ell(-r * 0.6, -r * 0.1, r * 0.15, r * 0.35, 0.2, '#fff3e0')
      break
    case 'potato':
      for (let i = 0; i < 6; i++) ell(Math.cos(i * 1.1) * r * 0.45, Math.sin(i * 1.7) * r * 0.35, r * 0.25, r * 0.18, i, i % 2 ? '#d7a86e' : '#c58a3e')
      break
    case 'nogluten':
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = r * 0.12; ctx.beginPath(); ctx.arc(0, 0, r * 0.75, 0, Math.PI * 2); ctx.stroke()
      ctx.fillStyle = '#f9a825'; for (let i = 0; i < 5; i++) ell(-r * 0.05 + (i % 2 ? r * 0.12 : -r * 0.12), -r * 0.4 + i * r * 0.18, r * 0.1, r * 0.06, i % 2 ? 0.6 : -0.6, '#f9a825')
      ctx.strokeStyle = '#e53935'; ctx.beginPath(); ctx.moveTo(-r * 0.53, -r * 0.53); ctx.lineTo(r * 0.53, r * 0.53); ctx.stroke()
      break
    default:
      circle(0, 0, r * 0.6, accent)
  }
  ctx.restore()
}

function drawNutri(ctx, x, y, w, grade) {
  const cols = ['#038141', '#85bb2f', '#fecb02', '#ee8100', '#e63e11']
  const letters = 'ABCDE'
  const cw = w / 5
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(x - cw * 0.15, y - cw * 0.35, w + cw * 0.3, cw * 1.7)
  for (let i = 0; i < 5; i++) {
    const sel = letters[i] === grade
    ctx.fillStyle = cols[i]
    const hh = sel ? cw * 1.35 : cw
    ctx.fillRect(x + i * cw, y + (sel ? -cw * 0.18 : 0), cw, hh)
    ctx.fillStyle = '#ffffff'
    ctx.font = `900 ${cw * (sel ? 0.95 : 0.65)}px Arial`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(letters[i], x + i * cw + cw / 2, y + (sel ? cw * 0.5 : cw / 2))
  }
}

/** Paint one packshot into a square cell, compensating for the packaging's aspect ratio. */
export function drawPackshot(ctx, prod, x, y, size) {
  const [w, h] = prod.dims
  const round = ROUND.has(prod.shape)
  const faceW = round ? Math.PI * w : w
  const a = faceW / h
  const vw = 512 * Math.max(1, a)
  const vh = 512 * Math.max(1, 1 / a)
  const { bg, accent } = prod.colors
  const bg2 = prod.colors.bg2 || shade(bg, -0.12)
  const text = prod.colors.text || (luminance(bg) > 0.45 ? '#1a1a1a' : '#ffffff')

  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, size, size)
  ctx.clip()
  ctx.fillStyle = bg
  ctx.fillRect(x, y, size, size)
  ctx.translate(x + PAD, y + PAD)
  ctx.scale((size - PAD * 2) / vw, (size - PAD * 2) / vh)

  // Vertical label band in normalised height (v=0 bottom of the pack).
  let v0 = 0
  let v1 = 1
  if (prod.shape === 'bottle') {
    v0 = 0.14; v1 = 0.6
    const glass = prod.colors.cap ? shade(bg, 0.25) : shade(bg, 0.2)
    const gg = ctx.createLinearGradient(0, 0, vw, 0)
    gg.addColorStop(0, shade(glass, -0.1)); gg.addColorStop(0.5, glass); gg.addColorStop(1, shade(glass, -0.1))
    ctx.fillStyle = gg
    ctx.fillRect(0, 0, vw, vh)
    ctx.fillStyle = prod.colors.cap || accent
    ctx.fillRect(0, 0, vw, vh * 0.115)
    ctx.fillStyle = 'rgba(255,255,255,0.25)'
    ctx.fillRect(0, vh * 0.11, vw, vh * 0.012)
  } else if (prod.shape === 'jar') {
    v0 = 0.08; v1 = 0.8
    ctx.fillStyle = shade(bg, -0.2)
    ctx.fillRect(0, 0, vw, vh)
    ctx.fillStyle = prod.colors.cap || accent
    ctx.fillRect(0, 0, vw, vh * 0.16)
    ctx.fillStyle = 'rgba(0,0,0,0.15)'
    for (let i = 0; i < 40; i++) ctx.fillRect((i / 40) * vw, 0, vw * 0.006, vh * 0.16)
  }
  const ly = (1 - v1) * vh
  const lh = (v1 - v0) * vh

  // Label background with a subtle vertical gradient and diagonal motif.
  const lg = ctx.createLinearGradient(0, ly, 0, ly + lh)
  lg.addColorStop(0, bg)
  lg.addColorStop(1, bg2)
  ctx.fillStyle = lg
  ctx.fillRect(0, ly, vw, lh)
  ctx.save()
  ctx.beginPath(); ctx.rect(0, ly, vw, lh); ctx.clip()
  ctx.globalAlpha = 0.12
  ctx.strokeStyle = accent
  ctx.lineWidth = 18
  for (let i = -vh; i < vw + vh; i += 70) { ctx.beginPath(); ctx.moveTo(i, ly + lh); ctx.lineTo(i + lh * 0.7, ly); ctx.stroke() }
  ctx.restore()
  // Accent band at the bottom of the label (also used for sides/top of boxes).
  ctx.fillStyle = accent
  ctx.fillRect(0, ly + lh - lh * 0.07, vw, lh * 0.07)

  // Front panel (centre of the unwrapped cylinder, or the whole box face).
  const pw = round ? Math.min(vw * 0.42, lh * 1.25) : vw
  const px = (vw - pw) / 2
  const U = Math.min(pw, lh)
  const pad = U * 0.06
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'

  // Brand line
  const isHouse = prod.brand.startsWith('Carrefour') || prod.brand === 'Simpl'
  let bx = px + pad
  const brandSize = U * 0.13
  if (isHouse) {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(px + pad * 0.6, ly + pad * 0.6, brandSize * 1.25, brandSize * 1.25)
    drawCarrefourMark(ctx, px + pad * 0.65, ly + pad * 0.65, brandSize * 1.15)
    bx += brandSize * 1.4
  }
  ctx.fillStyle = text
  const bs = fitFont(ctx, prod.brand.toUpperCase(), px + pw - pad - bx, brandSize, 900)
  ctx.font = `900 ${bs}px Arial, Helvetica, sans-serif`
  ctx.fillText(prod.brand.toUpperCase(), bx, ly + pad + brandSize * 0.95)

  // Illustration
  const illR = Math.min(pw * 0.3, lh * 0.22)
  drawIllus(ctx, prod.illus, px + pw / 2, ly + lh * 0.42, illR, accent)

  // Name (max 2 lines)
  ctx.fillStyle = text
  let ns = U * 0.135
  ctx.font = `800 ${ns}px Arial, Helvetica, sans-serif`
  let lines = wrap(ctx, prod.name, pw - pad * 2)
  while (lines.length > 2 && ns > 8) {
    ns *= 0.9
    ctx.font = `800 ${ns}px Arial, Helvetica, sans-serif`
    lines = wrap(ctx, prod.name, pw - pad * 2)
  }
  lines.slice(0, 2).forEach((l, i) => {
    const s = fitFont(ctx, l, pw - pad * 2, ns, 800)
    ctx.font = `800 ${s}px Arial, Helvetica, sans-serif`
    ctx.fillText(l, px + pad, ly + lh * 0.7 + i * ns * 1.08)
  })

  // Net quantity + Nutri-Score + Bio badge
  const net = netLabel(prod)
  if (net) {
    ctx.font = `700 ${U * 0.09}px Arial, Helvetica, sans-serif`
    ctx.fillStyle = text
    ctx.fillText(net, px + pad, ly + lh * 0.9)
  }
  if (prod.nutri) drawNutri(ctx, px + pw - pad - U * 0.4, ly + lh * 0.84, U * 0.4, prod.nutri)
  if (prod.brand.includes('Bio')) {
    ctx.fillStyle = '#2e7d32'
    ctx.beginPath(); ctx.arc(px + pw - pad - U * 0.1, ly + pad + U * 0.28, U * 0.09, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.font = `900 ${U * 0.07}px Arial`
    ctx.fillText('BIO', px + pw - pad - U * 0.1, ly + pad + U * 0.305)
    ctx.textAlign = 'left'
  }
  // Back-of-pack barcode on cylinders (visible when rotating) and box edges
  if (round) {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(vw * 0.03, ly + lh * 0.55, vw * 0.12, lh * 0.25)
    ctx.fillStyle = '#111'
    for (let i = 0; i < 26; i++) ctx.fillRect(vw * 0.04 + i * vw * 0.0038, ly + lh * 0.58, vw * (i % 3 ? 0.0015 : 0.0028), lh * 0.17)
  }
  // Specular sheen across plastic/metal packs
  const sheen = ctx.createLinearGradient(0, 0, vw, 0)
  sheen.addColorStop(0, 'rgba(0,0,0,0.12)')
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.06)')
  sheen.addColorStop(1, 'rgba(0,0,0,0.12)')
  ctx.fillStyle = sheen
  ctx.fillRect(0, ly, vw, lh)
  ctx.restore()
}

/** Atlas rect (offsetU, offsetV, scaleU, scaleV) for a product index. */
export function cellRect(i, grid = ATLAS_GRID, atlasW = ATLAS_W, atlasH = ATLAS_H, cw = CELL, ch = CELL, pad = PAD) {
  const col = i % grid
  const row = Math.floor(i / grid)
  const x = col * cw + pad
  const y = row * ch + pad
  return [x / atlasW, 1 - (y + ch - pad * 2) / atlasH, (cw - pad * 2) / atlasW, (ch - pad * 2) / atlasH]
}

export function buildProductAtlas() {
  const canvas = document.createElement('canvas')
  canvas.width = ATLAS_W
  canvas.height = ATLAS_H
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#888'
  ctx.fillRect(0, 0, ATLAS_W, ATLAS_H)
  for (const prod of PRODUCTS) {
    if (prod.shape === 'fruit') continue
    const col = prod.index % ATLAS_GRID
    const row = Math.floor(prod.index / ATLAS_GRID)
    drawPackshot(ctx, prod, col * CELL, row * CELL, CELL)
  }
  return canvas
}

// ---- Electronic shelf labels (e-paper ESL): 8×24 cells of 256×128 in a 2048×3072 atlas ----
export const TAG_W = 256
export const TAG_H = 128

export function tagRect(i) {
  return cellRect(i, 8, 2048, 3072, TAG_W, TAG_H, 2)
}

export function buildTagAtlas(canvas = document.createElement('canvas'), priceOf = (p) => ({ price: p.price, base: p.price, label: '' })) {
  canvas.width = 2048
  canvas.height = 3072
  const ctx = canvas.getContext('2d')
  for (const prod of PRODUCTS) {
    if (prod.index >= 192) continue
    const x = (prod.index % 8) * TAG_W
    const y = Math.floor(prod.index / 8) * TAG_H
    const pi = priceOf(prod)
    const promo = prod.promo || !!pi.label
    // grey plastic bezel + e-paper screen
    ctx.fillStyle = '#5f6670'
    ctx.fillRect(x, y, TAG_W, TAG_H)
    ctx.fillStyle = '#e9ebe4'
    ctx.fillRect(x + 6, y + 6, TAG_W - 12, TAG_H - 12)
    if (promo) {
      ctx.fillStyle = '#c4161c'
      ctx.fillRect(x + 6, y + 6, TAG_W - 12, 24)
      ctx.fillStyle = '#e9ebe4'
      ctx.font = '900 17px Arial'
      ctx.textAlign = 'left'
      ctx.fillText(pi.label ? `PROMO · ${pi.label.toUpperCase()}` : 'PROMO · PRIX BAS', x + 14, y + 24)
    }
    ctx.fillStyle = '#1d1f22'
    ctx.textAlign = 'left'
    fitFont(ctx, prod.name, TAG_W - 46, 17, 700)
    ctx.fillText(prod.name, x + 14, y + (promo ? 48 : 30))
    const [eu, ce] = pi.price.toFixed(2).split('.')
    if (pi.price < pi.base) {
      // struck-through former price
      ctx.fillStyle = '#4a4f55'; ctx.font = '700 18px Arial'
      const old = pi.base.toFixed(2).replace('.', ',') + ' €'
      ctx.fillText(old, x + 160, y + 72)
      ctx.fillRect(x + 158, y + 66, ctx.measureText(old).width + 4, 2)
    }
    ctx.fillStyle = promo ? '#c4161c' : '#1d1f22'
    ctx.font = `900 ${eu.length > 2 ? 48 : 58}px Arial`
    ctx.fillText(eu, x + 14, y + 110)
    const ew = ctx.measureText(eu).width
    ctx.font = '900 30px Arial'
    ctx.fillText(',' + ce + ' €', x + 16 + ew, y + 90)
    ctx.fillStyle = '#4a4f55'
    ctx.font = '600 14px Arial'
    ctx.fillText(unitPriceLabel(prod), x + 18 + ew, y + 112)
    if (prod.antivol) drawIcon(ctx, ICONS.Lock, x + 196, y + 34, 18, '#1d1f22', 2.4)
    // NFC mark + status LED (green = synced with the store server)
    ctx.strokeStyle = '#4a4f55'; ctx.lineWidth = 2
    for (let k = 1; k <= 3; k++) { ctx.beginPath(); ctx.arc(x + 214, y + 96, k * 5, -0.8, 0.8); ctx.stroke() }
    ctx.fillStyle = '#20c05c'
    ctx.beginPath(); ctx.arc(x + 236, y + 16, 5, 0, Math.PI * 2); ctx.fill()
  }
  return canvas
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

export function buildFloorTexture() {
  const S = 1024
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = S
  const ctx = canvas.getContext('2d')
  const tiles = 4
  const ts = S / tiles
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < tiles; i++) {
    for (let j = 0; j < tiles; j++) {
      const v = 226 + Math.floor(rnd() * 10)
      ctx.fillStyle = `rgb(${v},${v + 1},${v + 3})`
      ctx.fillRect(i * ts, j * ts, ts, ts)
      // terrazzo speckles
      for (let k = 0; k < 260; k++) {
        const c = 150 + Math.floor(rnd() * 80)
        ctx.fillStyle = `rgba(${c},${c},${c + 6},${0.25 + rnd() * 0.35})`
        ctx.fillRect(i * ts + rnd() * ts, j * ts + rnd() * ts, 1 + rnd() * 3, 1 + rnd() * 3)
      }
    }
  }
  ctx.strokeStyle = 'rgba(150,156,165,0.9)'
  ctx.lineWidth = 3
  for (let i = 0; i <= tiles; i++) {
    ctx.beginPath(); ctx.moveTo(i * ts, 0); ctx.lineTo(i * ts, S); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(0, i * ts); ctx.lineTo(S, i * ts); ctx.stroke()
  }
  return canvas
}

export function buildKioskScreen() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 384
  const ctx = canvas.getContext('2d')
  const g = ctx.createLinearGradient(0, 0, 0, 384)
  g.addColorStop(0, '#1a5bb5'); g.addColorStop(1, '#0b3a7e')
  ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 384)
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 512, 60)
  drawCarrefourMark(ctx, 14, 6, 48)
  ctx.fillStyle = '#0b3a7e'; ctx.font = '900 34px Arial'; ctx.textBaseline = 'middle'; ctx.fillText('Carrefour', 70, 32)
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.font = '800 36px Arial'
  ctx.fillText('Scannez votre', 256, 150)
  ctx.fillText('premier article', 256, 194)
  roundRect(ctx, 136, 250, 240, 70, 35); ctx.fillStyle = '#e30613'; ctx.fill()
  ctx.fillStyle = '#ffffff'; ctx.font = '800 30px Arial'; ctx.fillText('PAYER', 256, 286)
  return canvas
}
