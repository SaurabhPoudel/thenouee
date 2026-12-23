/** Critically damped spring: settles fast, never overshoots into a wobble. */
export class Spring {
  value: number
  target: number
  velocity = 0
  constructor(value: number, private stiffness = 90) {
    this.value = this.target = value
  }
  snap(v = this.target) { this.value = this.target = v; this.velocity = 0 }
  /** Advances by dt seconds. Returns true while still moving. */
  tick(dt: number) {
    const w = Math.sqrt(this.stiffness)
    const x = this.value - this.target
    const e = Math.exp(-w * dt)
    const k = (this.velocity + w * x) * dt
    this.value = this.target + (x + k) * e
    this.velocity = (this.velocity - w * k) * e
    if (Math.abs(this.value - this.target) < 1e-4 && Math.abs(this.velocity) < 1e-3) { this.snap(); return false }
    return true
  }
}
