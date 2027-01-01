// 🥽 WebXR: session, seated recentring, pointer rays and haptics
import * as THREE from 'three'
import { V } from '../core/math.js'

export const createXR = ({ renderer, rig, onStart, onEnd, onBlur }) => {
  const s = { session: null, base: null, want: 0, press: false }
  const supported = () => navigator.xr?.isSessionSupported?.('immersive-vr').catch(() => false) ?? Promise.resolve(false)
  const line = new THREE.BufferGeometry().setFromPoints([V(), V(0, 0, -2.4)])
  const rays = [0, 1].map(i => { const c = renderer.xr.getController(i); c.add(new THREE.Line(line, new THREE.LineBasicMaterial({ color: '#ffb25c', transparent: true, opacity: .7, toneMapped: false, fog: false }))); c.addEventListener('selectstart', () => { s.press = c }); c.addEventListener('connected', e => { c.userData.side = e.data.handedness }); c.visible = false; rig.add(c); return c })

  const start = async () => {
    const session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'layers'] })
    renderer.xr.setReferenceSpaceType('local'); renderer.xr.setFramebufferScaleFactor(1); renderer.xr.setFoveation(1)
    await renderer.xr.setSession(session); s.session = session; s.base = renderer.xr.getReferenceSpace(); s.want = 3
    session.addEventListener('end', () => { s.session = null; renderer.xr.setReferenceSpaceType('local'); onEnd() })
    session.addEventListener('visibilitychange', () => session.visibilityState !== 'visible' && onBlur())
    onStart()
  }
  // 🎯 Put the pilot's eyes exactly where the cockpit expects them, whatever height or direction they sit
  const recenter = frame => {
    const pose = frame?.getViewerPose(s.base); if (!pose) return false
    const { position: p, orientation: o } = pose.transform, yaw = new THREE.Euler().setFromQuaternion(new THREE.Quaternion(o.x, o.y, o.z, o.w), 'YXZ').y, q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw)
    renderer.xr.setReferenceSpace(s.base.getOffsetReferenceSpace(new XRRigidTransform({ x: p.x, y: p.y, z: p.z }, { x: q.x, y: q.y, z: q.z, w: q.w }))); return true
  }
  const tick = frame => { if (s.want > 0 && --s.want === 0 && !recenter(frame)) s.want = 5 }
  // 👉 One hand points at a time. Pulling the other trigger swaps hands
  const point = (menu, active) => {
    const press = s.press; s.press = false; if (press) s.hand = press
    const c = s.hand ?? rays.find(r => r.userData.side === 'right') ?? rays[1]; rays.forEach(r => { r.children[0].visible = active && r === c }); if (!active || !c.visible) return
    menu.point(c.getWorldPosition(V()), V(0, 0, -1).applyQuaternion(c.getWorldQuaternion(new THREE.Quaternion())), !!press)
  }
  const buzz = (k, ms, hand) => s.session?.inputSources && [...s.session.inputSources].filter(i => !hand || i.handedness === hand).forEach(i => i.gamepad?.hapticActuators?.[0]?.pulse?.(Math.min(1, k), ms))
  return Object.freeze({ supported, start, tick, point, buzz, recenter: () => { s.want = 1 }, stop: () => s.session?.end(), get session() { return s.session } })
}
