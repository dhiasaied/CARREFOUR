// Paint Lucide vector icons onto canvas textures (signage, shelf labels, ads),
// so 3D signage uses the same professional icon set as the HTML interface.
// Only the icons painted on textures are imported (keeps the bundle small);
// add a name here when a sign, label or ad needs a new one.
import {
  Accessibility, ArrowUp, Ban, BellRing, Bike, Camera, Car, CarFront, Cctv, CigaretteOff, ConciergeBell, CreditCard, Drumstick, FireExtinguisher,
  Fuel, Info, KeyRound, Landmark, Lock, Map, Motorbike, Package, Pill, Plane, PlugZap, Radar, Sandwich, ScanBarcode, ShieldCheck, ShoppingBag,
  ShoppingCart, Smartphone, Sprout, SquareParking, Ticket, Toilet, Truck, Tv, Users, UtensilsCrossed, Zap,
} from 'lucide'

export const ICONS = {
  Accessibility, ArrowUp, Ban, BellRing, Bike, Camera, Car, CarFront, Cctv, CigaretteOff, ConciergeBell, CreditCard, Drumstick, FireExtinguisher,
  Fuel, Info, KeyRound, Landmark, Lock, Map, Motorbike, Package, Pill, Plane, PlugZap, Radar, Sandwich, ScanBarcode, ShieldCheck, ShoppingBag,
  ShoppingCart, Smartphone, Sprout, SquareParking, Ticket, Toilet, Truck, Tv, Users, UtensilsCrossed, Zap,
}

function pts(s) {
  return s.trim().split(/[\s,]+/).map(Number)
}

/** Draw a Lucide icon node list into a size×size box at (x, y). */
export function drawIcon(ctx, node, x, y, size, color = '#ffffff', strokeWidth = 2) {
  if (!node) return
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 24, size / 24)
  ctx.strokeStyle = color
  ctx.lineWidth = strokeWidth
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const [tag, a] of node) {
    const p = new Path2D()
    if (tag === 'path') p.addPath(new Path2D(a.d))
    else if (tag === 'circle') p.arc(+a.cx, +a.cy, +a.r, 0, Math.PI * 2)
    else if (tag === 'ellipse') p.ellipse(+a.cx, +a.cy, +a.rx, +a.ry, 0, 0, Math.PI * 2)
    else if (tag === 'rect') {
      const r = +(a.rx || 0)
      if (p.roundRect) p.roundRect(+a.x, +a.y, +a.width, +a.height, r)
      else p.rect(+a.x, +a.y, +a.width, +a.height)
    } else if (tag === 'line') {
      p.moveTo(+a.x1, +a.y1)
      p.lineTo(+a.x2, +a.y2)
    } else if (tag === 'polyline' || tag === 'polygon') {
      const v = pts(a.points)
      p.moveTo(v[0], v[1])
      for (let i = 2; i < v.length; i += 2) p.lineTo(v[i], v[i + 1])
      if (tag === 'polygon') p.closePath()
    }
    ctx.stroke(p)
  }
  ctx.restore()
}
