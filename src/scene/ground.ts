import * as THREE from 'three'

/** Plain ground for the close and flat views, and a soft contact shadow for the room. */
export function createGround() {
  const group = new THREE.Group()
  const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  const plainMat = new THREE.MeshStandardMaterial({ color: '#D9D4CA', roughness: 1 })
  const plain = new THREE.Mesh(plane, plainMat)
  plain.scale.setScalar(60)
  plain.receiveShadow = true

  const MARGIN = 0.3
  const size = { value: new THREE.Vector2(3, 2) }
  const shadowMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uSize: size },
    vertexShader: 'varying vec2 v; uniform vec2 uSize; void main(){ v = position.xz * (uSize + 2. * float(' + MARGIN + ')); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 v; uniform vec2 uSize;
      void main(){ vec2 q = abs(v + vec2(.012, 0.)) - uSize * .5; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.);
        gl_FragColor = vec4(.10, .07, .04, .48 * exp(-max(d, 0.) / .016) + .16 * exp(-max(d, 0.) / .07)); }`,
  })
  const shadow = new THREE.Mesh(plane, shadowMat)
  shadow.position.y = 0.0005
  group.add(plain, shadow)

  return {
    group,
    layout(W: number, L: number) {
      size.value.set(W, L)
      shadow.scale.set(W + MARGIN * 2, 1, L + MARGIN * 2)
    },
    inRoom(on: boolean) { plain.visible = !on; shadow.visible = on },
    dispose() { plane.dispose(); plainMat.dispose(); shadowMat.dispose() },
  }
}
