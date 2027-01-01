// 📋 One menu description, two renderers: HTML on a screen, a canvas panel in the cockpit for VR
import * as THREE from 'three'
import { wrap } from './hud.js'
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

export const createMenu = (root, onPick) => {
  let model = null
  root.addEventListener('click', e => { const b = e.target.closest('[data-id]'); b && !b.disabled && onPick(b.dataset.id) })
  // 🖥 HTML
  const html = m => `
    ${m.kicker ? `<p class="kicker">${esc(m.kicker)}</p>` : ''}${m.logo ? '<h1>Space Invaders <b>Prime</b></h1>' : `<h2>${esc(m.title)}</h2>`}
    ${(m.body ?? []).map(p => `<p class="body">${esc(p)}</p>`).join('')}
    ${m.goals ? `<h3>Your mission</h3><ol class="goals">${m.goals.map(([t, d]) => `<li><strong>${esc(t)}</strong> ${esc(d)}</li>`).join('')}</ol>` : ''}
    ${m.choice ? `<h3>${esc(m.choice.label)}</h3><div class="choice${m.choice.options.length > 2 ? ' three' : ''}" role="radiogroup">${m.choice.options.map(o => `<button data-id="${o.id}" role="radio" aria-checked="${o.on}"><strong>${esc(o.label)}</strong><small>${esc(o.note)}</small></button>`).join('')}</div>` : ''}
    ${m.stats ? `<div class="stats">${m.stats.map(([k, v]) => `<div><b>${esc(v)}</b>${esc(k)}</div>`).join('')}</div>` : ''}
    ${m.plan ? `<ol class="plan">${m.plan.map(t => `<li><button data-id="${t.id}" ${t.locked ? 'disabled' : ''}><time>${t.time}</time><strong>${esc(t.label)}</strong><span>${esc(t.note)}</span></button></li>`).join('')}</ol>` : ''}
    ${m.loading != null ? `<div class="load"><i style="width:${m.loading * 100}%"></i></div>` : ''}
    ${m.items?.length ? `<div class="items">${m.items.map((i, n) => `<button data-id="${i.id}" class="${n === 0 && !m.flat ? 'main' : ''}">${esc(i.label)}${i.note ? `<small>${esc(i.note)}</small>` : ''}</button>`).join('')}</div>` : ''}
    ${m.keys ? `<h3>Controls</h3><div class="keys">${m.keys.map(([k, v]) => `<span><b>${esc(k)}</b> ${esc(v)}</span>`).join('')}</div>` : ''}`

  // 🥽 Canvas panel
  const W = 1200, H = 900, c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d'), t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.65), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthTest: false, fog: false }))
  panel.position.set(0, .12, -2); panel.renderOrder = 80; panel.visible = false
  let zones = [], hover = null
  const write = (s, x, y, px, color, w = 600, align = 'left') => { g.font = `${w} ${px}px Oxanium, sans-serif`; g.fillStyle = color; g.textAlign = align; g.fillText(s, x, y) }
  const paint = () => {
    g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(4,9,14,.93)'; g.beginPath(); g.roundRect(0, 0, W, H, 14); g.fill(); g.textBaseline = 'alphabetic'; zones = []
    if (!model) { t.needsUpdate = true; return }
    let y = 92; const x = 64
    if (model.kicker) { write(model.kicker, x, y - 18, 28, '#ffb25c'); y += 42 }
    write(model.logo ? 'Space Invaders Prime' : model.title, x, y, 66, '#eef3f6', 800); y += 58
    ;(model.goals ? [] : model.body ?? []).forEach(p => { g.font = '400 29px Oxanium, sans-serif'; wrap(g, p, W - x * 2).forEach(l => { write(l, x, y, 29, '#b9c5cd', 400); y += 39 }); y += 10 })
    model.goals?.forEach(([t, d]) => { write(t, x, y + 6, 29, '#ffb25c', 700); y += 36; write(d, x, y + 2, 25, '#eef3f6', 400); y += 42 })
    if (model.keys) { const ks = model.keys.slice(0, 14); g.font = '400 23px Oxanium, sans-serif'; ks.forEach(([k, v], i) => { const kx = x + (i % 2) * 540, ky = y + 14 + Math.floor(i / 2) * 32; write(k, kx, ky, 23, '#eef3f6', 700); const w = g.measureText(k).width; write(v, kx + w + 12, ky, 23, '#a9b6bf', 400) }); y += 14 + Math.ceil(ks.length / 2) * 32 }
    if (model.stats) { model.stats.forEach(([k, v], i) => { write(String(v), x + i * 270, y + 30, 48, '#eef3f6', 700); write(k, x + i * 270, y + 64, 24, '#a9b6bf', 400) }); y += 96 }
    const row = (id, label, note, time, off, main, rx, rw, rh) => {
      const on = hover === id && !off; g.fillStyle = on ? '#ffb25c' : main ? 'rgba(255,178,92,.28)' : 'rgba(238,243,246,.1)'; g.beginPath(); g.roundRect(rx, y, rw, rh, 6); g.fill()
      const ink = on ? '#1b0f02' : off ? 'rgba(238,243,246,.35)' : '#eef3f6'; const b = y + rh / 2 + 11; if (time) write(time, rx + 20, b, 27, on ? ink : off ? ink : '#ffb25c'); const lx = rx + (time ? 150 : 24); g.font = '600 31px Oxanium, sans-serif'; const lw = g.measureText(label).width; g.font = '400 23px Oxanium, sans-serif'; const under = note && lx + lw + 24 + g.measureText(note).width > rx + rw - 22 // a long note goes below the label
      write(label, lx, under ? b - 13 : b, 31, ink, 600); if (note) under ? write(note, lx, b + 15, 21, ink, 400) : write(note, rx + rw - 22, b, 23, ink, 400, 'right'); if (!off) zones.push({ id, x: rx, y, w: rw, h: rh })
    }
    model.plan?.forEach(p => { row(p.id, p.label, p.note, p.time, p.locked, false, x, W - x * 2, 62); y += 70 })
    if (model.choice) { write(model.choice.label, x, y + 22, 27, '#ffb25c', 700); y += 40; model.choice.options.forEach(o => { row(o.id, o.label, o.on ? `${o.note}   ✓` : o.note, null, false, o.on, x, W - x * 2, 60); y += 68 }) }
    if (model.loading != null) { g.fillStyle = 'rgba(238,243,246,.16)'; g.fillRect(x, y + 20, 600, 6); g.fillStyle = '#ffb25c'; g.fillRect(x, y + 20, 600 * model.loading, 6) }
    const items = (model.items ?? []).filter(i => !i.flatOnly), two = items.length > (model.keys ? 1 : 3), rw = two ? (W - x * 2 - 20) / 2 : W - x * 2
    y = Math.min(y + 14, H - 40 - Math.ceil(items.length / (two ? 2 : 1)) * 92)
    items.forEach((i, n) => { row(i.id, i.label, i.note, null, false, n === 0 && !model.flat, two && n % 2 ? x + rw + 20 : x, rw, 80); if (!two || n % 2) y += 92 })
    t.needsUpdate = true
  }
  const ray = new THREE.Raycaster(), cursor = new THREE.Mesh(new THREE.RingGeometry(.008, .014, 20), new THREE.MeshBasicMaterial({ color: '#ffb25c', depthTest: false, transparent: true, toneMapped: false, fog: false })); cursor.renderOrder = 81; panel.add(cursor)
  // 👉 Point a controller at the panel. Returns true while over a button
  const point = (origin, dir, press) => {
    if (!model || !panel.visible) return false
    ray.set(origin, dir); const h = ray.intersectObject(panel, false)[0]; cursor.visible = !!h
    const px = h && { x: h.uv.x * W, y: (1 - h.uv.y) * H }, z = px && zones.find(k => px.x > k.x && px.x < k.x + k.w && px.y > k.y && px.y < k.y + k.h)
    if (h) cursor.position.set((h.uv.x - .5) * 2.2, (h.uv.y - .5) * 1.65, .004)
    if ((z?.id ?? null) !== hover) { hover = z?.id ?? null; paint() }
    if (press && z) onPick(z.id)
    return !!z
  }
  const show = m => { model = m; hover = null; root.innerHTML = m ? html(m) : ''; root.classList.toggle('dense', !!m?.goals); root.scrollTop = 0; paint() }
  // 📐 In the headset the panel floats just inside the windscreen, at arm's length
  panel.position.set(0, .03, -.66); panel.scale.setScalar(.33)
  const vr = on => { panel.visible = on && !!model; root.style.visibility = on ? 'hidden' : '' }
  return Object.freeze({ show, vr, point, panel, progress: v => { const b = root.querySelector('.load i'); if (b) b.style.width = v * 100 + '%' }, get model() { return model }, zone: id => { const z = zones.find(k => k.id === id); return z && { x: ((z.x + z.w / 2) / W - .5) * 2.2 * panel.scale.x, y: (.5 - (z.y + z.h / 2) / H) * 1.65 * panel.scale.y } }, buttons: () => [...root.querySelectorAll('button:not(:disabled)')] })
}
