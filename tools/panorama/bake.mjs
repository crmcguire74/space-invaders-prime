// 🔥 Bakes panoramas and planet maps with the GPU in Chrome.  Usage: node tools/panorama/bake.mjs [name ...] [--w=8192]
import { chromium } from 'playwright-core'
import { writeFile, mkdir } from 'node:fs/promises'
import { panoramas, planets } from './shaders.mjs'
const args = process.argv.slice(2), only = args.filter(a => !a.startsWith('--')), W = +(args.find(a => a.startsWith('--w='))?.slice(4) ?? 8192)
const OUT = args.find(a => a.startsWith('--out='))?.slice(6) ?? 'public/assets'
const want = n => !only.length || only.includes(n)
const jobs = [
  ...Object.entries(panoramas).filter(([n]) => want(n)).map(([n, src]) => ({ file: `${OUT}/panoramas/${n}.webp`, half: `${OUT}/panoramas/${n}_4k.webp`, src, w: W, q: .9 })),
  ...Object.entries(planets).filter(([n]) => want(n)).flatMap(([n, p]) => p.maps.map(m => ({ file: `${OUT}/textures/planet_${n}_${m}.webp`, src: p.src(m), w: Math.min(p.size, W), q: m === 'normal' ? .92 : .88 }))),
]
await Promise.all(['panoramas', 'textures'].map(d => mkdir(`${OUT}/${d}`, { recursive: true })))
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'] })
const page = await browser.newPage()
for (const j of jobs) {
  const t = Date.now()
  const r = await page.evaluate(async ({ src, w, q, half }) => {
    const h = w / 2, T = 512, gl = Object.assign(document.createElement('canvas'), { width: T, height: T }).getContext('webgl2', { preserveDrawingBuffer: true })
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x }
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 v=vec2(gl_VertexID%2*4-1,gl_VertexID/2*4-1);gl_Position=vec4(v,0,1);}')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, src)); gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); gl.useProgram(p); gl.bindVertexArray(gl.createVertexArray())
    const cv = Object.assign(document.createElement('canvas'), { width: w, height: h }), c = cv.getContext('2d')
    gl.uniform2f(gl.getUniformLocation(p, 'res'), w, h)
    for (let y = 0; y < h; y += T) { for (let x = 0; x < w; x += T) { gl.uniform2f(gl.getUniformLocation(p, 'off'), x, h - T - y); gl.drawArrays(gl.TRIANGLES, 0, 3); c.drawImage(gl.canvas, x, y) } await new Promise(r => setTimeout(r)) }
    const out = async (c, q) => { const b = await new Promise(r => c.toBlob(r, 'image/webp', q)); const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s) }
    const small = half && Object.assign(document.createElement('canvas'), { width: 4096, height: 2048 }); if (small) { const s = small.getContext('2d'); s.imageSmoothingQuality = 'high'; s.drawImage(cv, 0, 0, 4096, 2048) }
    return { full: await out(cv, q), half: small && await out(small, q), gpu: info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL) }
  }, j).catch(e => ({ err: e.message.slice(0, 600) }))
  if (r.err) { console.log('❌', j.file, r.err); continue }
  await writeFile(j.file, Buffer.from(r.full, 'base64')); if (r.half && W > 4096) await writeFile(j.half, Buffer.from(r.half, 'base64'))
  console.log('🌌', j.file, `${((Date.now() - t) / 1000).toFixed(1)}s`, `${(r.full.length * .75 / 1e6).toFixed(1)}MB`, j === jobs[0] ? r.gpu : '')
}
await browser.close()
