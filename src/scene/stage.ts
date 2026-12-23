import * as THREE from 'three'
import lightMap from '../assets/room-light.png'
import { designOf } from '../lib/describe'
import { pileHeightM } from '../config/site'
import { fitArt, knotPitch, weave } from '../lib/art'
import type { Spec } from '../lib/types'
import { createGround } from './ground'
import { createRug } from './rug'
import { Spring } from './spring'

export type View = 'macro' | 'room' | 'plan'
export interface Corners { width: [number, number][]; length: [number, number][]; metre: number }
interface Pose { x: number; y: number; z: number; r: number; yaw: number; pitch: number; fov: number }
interface Options {
  still?: boolean
  reducedMotion?: boolean
  /** Called with the rug's edges in CSS pixels, so labels can follow them. */
  onProject?: (c: Corners) => void
  /** Called each time a rug has been drawn and is ready to show. */
  onWoven?: () => void
}

const RAD = Math.PI / 180
const LIMITS: Record<Exclude<View, 'room'>, { yaw: number; pitch: [number, number]; zoom: [number, number] }> = {
  macro: { yaw: Infinity, pitch: [14, 86], zoom: [0.5, 3.2] },
  plan: { yaw: Infinity, pitch: [22, 89.6], zoom: [0.35, 1.3] },
}

/**
 * The camera that took the room picture, worked out from the rug that lay in it.
 * Pixels are on a 2000 x 1500 frame; the lens is level, so the horizon sits above centre.
 */
export const PHOTO = { w: 2000, h: 1500, focal: 1754, eye: 1.45, x: 999, horizon: 307, crop: [0.5, 0.8] } as const
/** Distance from the camera to the front and back of the 8 x 10 ft rug, and to the wall. */
const FLOOR = { front: 2.48, back: 5.53, wall: 6.55 }
/** The part of the floor covered by the light map: left, right, near and far, in metres. */
const LIT = { x0: -3.2, x1: 3.2, near: 2.05, far: 6.75 }

/** Owns the WebGL scene. React talks to it only through the setters. */
export class RugStage {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(30, 1, 0.02, 60)
  private rug = createRug()
  private ground = createGround()
  private sun = new THREE.DirectionalLight('#FFF7EC', 4)
  private sky = new THREE.DirectionalLight('#F6F6F6', 0)
  private hemi = new THREE.HemisphereLight('#F1F4F8', '#CFC9BF', 1.55)

  private view: View = 'room'
  private spec?: Spec
  private pose = { x: 0, y: 0, z: 0, r: 5, yaw: 0, pitch: 20, fov: 30 } as Pose
  private springs = Object.fromEntries(
    (['x', 'y', 'z', 'r', 'yaw', 'pitch', 'fov'] as const).map((k) => [k, new Spring(this.pose[k], 42)]),
  ) as Record<keyof Pose, Spring>
  private L = new Spring(3, 80)
  private W = new Spring(2.4, 80)
  private silk = new Spring(0.2, 80)
  private fade = new Spring(1, 90)
  private lightX = new Spring(0, 40)
  private lightZ = new Spring(0, 40)
  private drag = { yaw: 0, pitch: 0, zoom: 1 }

  private frame = 0
  private last = 0
  private visible = true
  private samples = 0
  private slow = 0
  private maxSamples: number
  private accum?: THREE.WebGLRenderTarget
  private sample?: THREE.WebGLRenderTarget
  private quadScene = new THREE.Scene()
  private quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private mixMat: THREE.ShaderMaterial
  private showMat: THREE.ShaderMaterial
  private quad: THREE.Mesh
  private size = { w: 1, h: 1 }
  private drawTimer = 0
  private drawn = ''
  private woven = false
  private dead = false

  constructor(canvas: HTMLCanvasElement, private opts: Options = {}) {
    const small = Math.min(window.innerWidth, window.innerHeight) < 600
    this.maxSamples = opts.still ? 160 : small ? 24 : 48
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: !!opts.still })
    this.renderer.toneMapping = THREE.NeutralToneMapping
    this.renderer.toneMappingExposure = 1
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    this.renderer.setPixelRatio(opts.still ? 1 : Math.min(window.devicePixelRatio, small ? 1.5 : 1.75))
    const light = new THREE.TextureLoader().load(lightMap, () => this.wake())
    light.flipY = false
    this.rug.uniforms.uLight.value = light

    for (const l of [this.sun, this.sky]) {
      l.castShadow = true
      l.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048)
      l.shadow.bias = -0.0004
      l.shadow.normalBias = 0.02
      this.scene.add(l, l.target)
    }
    this.sun.shadow.radius = 5
    this.sky.shadow.radius = 3
    this.scene.add(this.hemi, this.rug.group, this.ground.group)

    const vertexShader = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }'
    // Images are averaged and faded with a constant factor, so the canvas can stay see-through in the room.
    const common = {
      vertexShader, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending,
      blendSrc: THREE.ConstantAlphaFactor, blendDst: THREE.OneMinusConstantAlphaFactor,
    } as const
    this.mixMat = new THREE.ShaderMaterial({
      ...common, uniforms: { t: { value: null } }, toneMapped: false,
      fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = min(texture2D(t, vUv), vec4(8.)); }',
    })
    this.showMat = new THREE.ShaderMaterial({
      ...common, uniforms: { t: { value: null } },
      fragmentShader: `uniform sampler2D t; varying vec2 vUv;
        void main(){ vec4 c = texture2D(t, vUv); gl_FragColor = vec4(c.rgb / max(c.a, 1e-4), c.a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb *= c.a; }`,
    })
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mixMat)
    this.quad.frustumCulled = false
    this.quadScene.add(this.quad)
  }

  setSpec(spec: Spec, instant = false) {
    const first = !this.spec
    this.spec = spec
    this.L.target = spec.lengthCm / 100
    this.W.target = spec.widthCm / 100
    this.silk.target = spec.silkPct / 100
    const u = this.rug.uniforms
    u.uPitch.value = knotPitch(spec.knots)
    u.uPile.value = pileHeightM[spec.knots]
    u.uFine.value = spec.knots === 100 ? 1 : 0

    const key = [spec.design, spec.colourway, spec.lengthCm, spec.widthCm].join()
    if (key !== this.drawn) {
      this.drawn = key
      window.clearTimeout(this.drawTimer)
      const redraw = () => weave(spec.design, spec.colourway, spec.widthCm / 100, spec.lengthCm / 100).then((map) => {
        if (this.drawn !== key || this.dead) return
        const fade = this.woven && !this.opts.reducedMotion
        this.rug.setKnots(map, fade)
        this.woven = true
        this.fade.value = fade ? 0 : 1
        this.fade.target = 1
        this.wake()
        this.opts.onWoven?.()
      }).catch((e) => console.warn('The rug could not be drawn.', e))
      if (first || instant) void redraw()
      else this.drawTimer = window.setTimeout(redraw, 60)
    }
    this.aim()
    if (first || instant || this.opts.reducedMotion) this.settle()
    this.wake()
  }

  setView(view: View, instant = false) {
    this.view = view
    this.drag = { yaw: 0, pitch: 0, zoom: 1 }
    this.ground.inRoom(view === 'room')
    this.rug.uniforms.uInRoom.value = view === 'room' ? 1 : 0
    this.renderer.setClearColor('#D9D4CA', view === 'room' ? 0 : 1)
    // Take the short way round after the rug has been spun.
    this.springs.yaw.value %= 360
    this.aim()
    if (instant || this.opts.reducedMotion) this.settle()
    this.wake()
  }

  orbit(dx: number, dy: number) {
    if (this.view === 'room') return
    this.drag.yaw -= dx
    this.drag.pitch += dy
    this.aim(); this.wake()
  }
  zoom(factor: number) {
    if (this.view === 'room') return
    const [a, b] = LIMITS[this.view].zoom
    this.drag.zoom = Math.min(b, Math.max(a, this.drag.zoom * factor))
    this.aim(); this.wake()
  }
  /** Pointer position from -1 to 1. Moves the light, so the sheen travels. */
  hover(x: number, y: number) {
    if (this.view === 'room') return
    this.lightX.target = x
    this.lightZ.target = y
    this.wake()
  }
  resetView() { this.setView(this.view) }

  resize(w: number, h: number) {
    if (!w || !h) return
    this.size = { w, h }
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.accum?.dispose(); this.sample?.dispose()
    this.accum = this.sample = undefined
    this.aim()
    if (!this.last) this.settle()
    this.wake()
  }
  setVisible(v: boolean) { this.visible = v; if (v) this.wake() }

  private aim() {
    if (this.view === 'room' || !this.spec) return
    const L = this.L.target, W = this.W.target, aspect = this.camera.aspect
    const s = this.springs, d = this.drag, lim = LIMITS[this.view]
    const fit = (halfW: number, halfH: number, fov: number) => {
      const t = Math.tan((fov / 2) * RAD)
      return Math.max(halfW / (t * aspect), halfH / t)
    }
    let base: Pose
    if (this.view === 'plan') {
      // Leave about 68 px on each side, so the measurement fits beside the rug on a phone.
      const side = Math.max(1.3, 1 / Math.max(0.4, 1 - 136 / Math.max(1, this.renderer.domElement.clientWidth)))
      base = { x: 0, y: 0, z: 0, r: fit(W / 2 * side + 0.1, L / 2 * 1.24 + 0.1, 18), yaw: 0, pitch: 89.6, fov: 18 }
    } else {
      const design = designOf(this.spec), [sx, sy] = fitArt(design.id, W / L)
      const at = (f: number, k: number, size: number) => Math.min(size / 2 - 0.14, Math.max(0.14 - size / 2, ((f - 0.5) / k) * size))
      base = { x: at(design.focus[0], sx, W), y: 0, z: at(design.focus[1], sy, L), r: fit(0.135, 0.1, 24), yaw: 14, pitch: 44, fov: 24 }
    }
    d.yaw = Math.min(lim.yaw, Math.max(-lim.yaw, d.yaw))
    const pitch = Math.min(lim.pitch[1], Math.max(lim.pitch[0], base.pitch + d.pitch))
    d.pitch = pitch - base.pitch
    s.x.target = base.x; s.y.target = base.y; s.z.target = base.z; s.fov.target = base.fov
    s.r.target = base.r * d.zoom
    s.yaw.target = base.yaw + d.yaw
    s.pitch.target = pitch
  }

  private all() {
    return [...Object.values(this.springs), this.L, this.W, this.silk, this.fade, this.lightX, this.lightZ]
  }
  private settle() { for (const s of this.all()) s.snap() }

  /** Where the middle of the rug lies in the photographed room. Long rugs reach back first, then forward. */
  private depth() {
    const L = this.L.value, back = Math.min(FLOOR.wall, Math.max(FLOOR.back, FLOOR.front - 0.1 + L))
    return L <= FLOOR.back - FLOOR.front ? (FLOOR.front + FLOOR.back) / 2 - (FLOOR.back - FLOOR.front - L) * 0.12 : back - L / 2
  }

  /** Sets the lens. dx and dy shift the picture by part of a pixel, for smoothing. */
  private lens(dx = 0, dy = 0) {
    const cam = this.camera, { w, h } = this.size
    if (this.view !== 'room') {
      cam.clearViewOffset()
      if (dx || dy) cam.setViewOffset(w, h, dx, dy, w, h)
      cam.updateProjectionMatrix()
      return
    }
    // The same crop as `object-fit: cover` on the picture behind.
    const k = Math.max(w / PHOTO.w, h / PHOTO.h)
    const left = (PHOTO.w - w / k) * PHOTO.crop[0] + dx / k, top = (PHOTO.h - h / k) * PHOTO.crop[1] + dy / k
    const n = 0.3, u = n / PHOTO.focal
    cam.projectionMatrix.makePerspective(
      (left - PHOTO.x) * u, (left + w / k - PHOTO.x) * u, (PHOTO.horizon - top) * u, (PHOTO.horizon - top - h / k) * u, n, 40)
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  }

  private apply() {
    const s = this.springs, u = this.rug.uniforms, cam = this.camera
    const W = this.W.value, L = this.L.value
    if (this.view === 'room') {
      const z = this.depth()
      cam.position.set(0, PHOTO.eye, z)
      cam.rotation.set(0, 0, 0)
      u.uLightBox.value.set(LIT.x0 + W / 2, z - LIT.far + L / 2, LIT.x1 - LIT.x0, LIT.far - LIT.near)
    } else {
      const yaw = s.yaw.value * RAD, pitch = s.pitch.value * RAD, r = s.r.value
      cam.fov = s.fov.value
      cam.near = Math.max(0.01, r * 0.03)
      cam.position.set(
        s.x.value + r * Math.cos(pitch) * Math.sin(yaw), s.y.value + r * Math.sin(pitch), s.z.value + r * Math.cos(pitch) * Math.cos(yaw))
      cam.lookAt(s.x.value, s.y.value, s.z.value)
    }
    this.lens()
    cam.updateMatrixWorld()
    u.uSilk.value = this.silk.value
    u.uMix.value = u.uOld.value ? this.fade.value : 1
    this.rug.setSize(W, L)
    this.ground.layout(W, L)
  }

  /** Aims both lights. `soft` is a random point used to blur shadows over many samples. */
  private light(soft?: () => number) {
    const L = this.L.value, W = this.W.value, room = this.view === 'room'
    const reach = Math.max(2.4, L / 2 + 0.6, W / 2 + 0.6)
    const place = (l: THREE.DirectionalLight, x: number, y: number, z: number) => {
      const n = 14 / Math.hypot(x, y, z)
      l.position.set(x * n, y * n, z * n)
      const cam = l.shadow.camera
      cam.left = cam.bottom = -reach; cam.right = cam.top = reach; cam.near = 1; cam.far = 30
      cam.updateProjectionMatrix()
    }
    const j = () => (soft ? (soft() - 0.5) * 0.09 : 0)
    // In the room, daylight comes from the windows on the right. Elsewhere it is a low studio light.
    if (room) place(this.sun, 1 + j(), 0.72 + j(), -0.25 + j())
    else place(this.sun, -1 + this.lightX.value * 0.55 + j(), 0.74 + j(), -0.51 + this.lightZ.value * 0.5 + j())
    this.sun.intensity = room ? 1.45 : 2.0
    if (soft) {
      const a = soft() * Math.PI * 2, y = 0.12 + 0.88 * soft(), q = Math.sqrt(1 - Math.min(1, y * y))
      place(this.sky, Math.cos(a) * q, y, Math.sin(a) * q)
      this.sky.intensity = 2.9
      this.hemi.intensity = 1.1
    } else {
      place(this.sky, 0.45, 1, 0.75)
      this.sky.intensity = 0.8
      this.hemi.intensity = 1.85
    }
  }

  private drawQuad(mat: THREE.ShaderMaterial, tex: THREE.Texture, a: number, target: THREE.WebGLRenderTarget | null) {
    mat.uniforms.t.value = tex
    mat.blendAlpha = a
    this.quad.material = mat
    this.renderer.setRenderTarget(target)
    this.renderer.autoClear = false
    this.renderer.render(this.quadScene, this.quadCam)
    this.renderer.autoClear = true
    this.renderer.setRenderTarget(null)
  }

  /** Once still, average many jittered frames: soft shadows, soft corners, no jagged edges. */
  private refine() {
    const { w, h } = this.size, pr = this.renderer.getPixelRatio()
    const W = Math.floor(w * pr), H = Math.floor(h * pr)
    if (!this.accum || !this.sample) {
      const o = { type: THREE.HalfFloatType }
      this.sample = new THREE.WebGLRenderTarget(W, H, o)
      this.accum = new THREE.WebGLRenderTarget(W, H, { ...o, depthBuffer: false })
    }
    const i = this.samples++
    const halton = (n: number, b: number) => { let f = 1, r = 0; while (n > 0) { f /= b; r += f * (n % b); n = Math.floor(n / b) } return r }
    let dim = 0
    const primes = [5, 7, 11, 13, 17]
    this.lens((halton(i + 1, 2) - 0.5) / pr, (halton(i + 1, 3) - 0.5) / pr)
    this.light(() => halton(i + 1, primes[dim++ % primes.length]))
    this.renderer.setRenderTarget(this.sample)
    this.renderer.render(this.scene, this.camera)
    this.lens()
    this.drawQuad(this.mixMat, this.sample.texture, 1 / (i + 1), this.accum)
  }

  private live() {
    this.light()
    this.renderer.setRenderTarget(null)
    this.renderer.render(this.scene, this.camera)
  }

  private project() {
    if (!this.opts.onProject) return
    const L = this.L.value / 2, W = this.W.value / 2, { w, h } = this.size
    const at = (x: number, z: number): [number, number] => {
      const v = new THREE.Vector3(x, 0, z).project(this.camera)
      return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h]
    }
    const [a, b] = [at(-0.5, 0), at(0.5, 0)]
    this.opts.onProject({
      length: [at(W, -L), at(W, L)], width: [at(-W, L), at(W, L)], metre: Math.hypot(a[0] - b[0], a[1] - b[1]),
    })
  }

  private wake() {
    this.samples = 0
    if (!this.frame && !this.opts.still) { this.last = 0; this.frame = requestAnimationFrame(this.tick) }
  }

  private tick = (now: number) => {
    this.frame = 0
    if (!this.visible || !this.woven) return
    if (this.last) this.watchSpeed(now - this.last)
    const dt = this.last ? Math.min(0.04, (now - this.last) / 1000) : 1 / 60
    this.last = now
    let moving = false
    for (const s of this.all()) moving = s.tick(dt) || moving
    if (moving || this.samples === 0 || !this.maxSamples) {
      this.apply(); this.project(); this.live()
      if (moving) this.samples = 0
      else if (this.maxSamples) this.refine()
    } else {
      this.refine()
      // Fade the refined image in over the live one, so there is no visible switch.
      const a = Math.min(1, this.samples / 14)
      if (a < 1) this.live()
      this.drawQuad(this.showMat, this.accum!.texture, a, null)
    }
    if (moving || this.samples < this.maxSamples) this.frame = requestAnimationFrame(this.tick)
  }

  /** On a weak GPU, first drop resolution, then give up refining, so controls stay quick. */
  private watchSpeed(ms: number) {
    this.slow = ms > 70 && ms < 5000 ? this.slow + 1 : Math.max(0, this.slow - 0.5)
    if (this.slow < 4) return
    this.slow = 0
    if (this.renderer.getPixelRatio() > 1) {
      this.renderer.setPixelRatio(1)
      this.accum?.dispose(); this.sample?.dispose()
      this.accum = this.sample = undefined
      this.samples = 0
    } else this.maxSamples = 0
  }

  /** Renders one finished frame straight away. */
  renderStill(samples = this.maxSamples) {
    this.samples = 0
    this.apply()
    while (this.samples < samples) this.refine()
    this.drawQuad(this.showMat, this.accum!.texture, 1, null)
  }

  dispose() {
    this.dead = true
    cancelAnimationFrame(this.frame)
    window.clearTimeout(this.drawTimer)
    this.rug.dispose(); this.ground.dispose()
    this.accum?.dispose(); this.sample?.dispose()
    this.mixMat.dispose(); this.showMat.dispose(); this.quad.geometry.dispose()
    this.renderer.dispose()
  }
}
