import * as THREE from 'three'
import { knotPitch, type KnotMap } from '../lib/art'

const SHELLS = 26

/**
 * The rug is a stack of thin layers. Each fragment asks "is there yarn here at
 * this height?", which gives real pile, carved relief and soft edges up close.
 * From further away the individual tufts fade out and the knot map takes over.
 */
export function createRug() {
  const geo = new THREE.InstancedBufferGeometry()
  const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  geo.index = plane.index
  geo.setAttribute('position', plane.getAttribute('position'))
  geo.setAttribute('normal', plane.getAttribute('normal'))
  geo.setAttribute('uv', plane.getAttribute('uv'))
  // Top layer first, so the depth test can reject what it hides.
  geo.setAttribute('aLayer', new THREE.InstancedBufferAttribute(
    Float32Array.from({ length: SHELLS }, (_, i) => 1 - i / (SHELLS - 1)), 1))
  geo.instanceCount = SHELLS

  const u = {
    uSize: { value: new THREE.Vector2(2.4, 3) },
    uPile: { value: 0.009 },
    uPitch: { value: knotPitch(100) },
    uSilk: { value: 0.2 },
    uFine: { value: 1 },
    uMap: { value: null as THREE.Texture | null },
    uTexel: { value: new THREE.Vector2(1 / 512, 1 / 512) },
    /** The previous rug, while a new one fades in over it. */
    uOld: { value: null as THREE.Texture | null },
    uMix: { value: 1 },
    /** Daylight on the floor of the photographed room, and where the rug lies in it. */
    uLight: { value: null as THREE.Texture | null },
    uLightBox: { value: new THREE.Vector4(0, 0, 1, 1) },
    uInRoom: { value: 0 },
  }

  const material = new THREE.MeshStandardMaterial({ roughness: 1 })
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u)
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aLayer; uniform vec2 uSize; uniform float uPile;
        varying vec2 vRug; varying float vLayer;`)
      .replace('#include <begin_vertex>', `
        vec3 transformed = vec3(position.x * uSize.x, aLayer * uPile + 0.001, position.z * uSize.y);
        vRug = transformed.xz + uSize * 0.5; vLayer = aLayer;`)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec2 uSize, uTexel; uniform float uPile, uPitch, uSilk, uFine, uMix, uInRoom;
        uniform sampler2D uMap, uOld, uLight; uniform vec4 uLightBox;
        varying vec2 vRug; varying float vLayer;
        vec3 rugYarn; float rugSilk; vec3 rugNormal;
        float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
          return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }`)
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
        void RE_Direct_Rug(const in IncidentLight l, const in vec3 p, const in vec3 n, const in vec3 v, const in vec3 c, const in PhysicalMaterial m, inout ReflectedLight r) {
          float wrap = saturate((dot(n, l.direction) + .18) / 1.18);
          r.directDiffuse += l.color * wrap * BRDF_Lambert(diffuseTint(m));
          vec3 hv = normalize(l.direction + v);
          float across = sqrt(max(0., 1. - pow2(dot(rugYarn, hv))));
          float lit = smoothstep(-.05, .35, dot(n, l.direction));
          vec3 tint = mix(diffuseTint(m), vec3(1.), .35);
          r.directSpecular += l.color * lit * tint * (pow(across, 7.) * .018 + rugSilk * (pow(across, 14.) * .10 + pow(across, 70.) * .13));
        }
        #undef RE_Direct
        #define RE_Direct RE_Direct_Rug`.replace(/diffuseTint\(m\)/g, 'm.diffuseColor'))
      .replace('#include <map_fragment>', `
        vec2 g = max(fwidth(vRug), vec2(1e-6)) / uPitch;
        float near = 1. - smoothstep(.22, .62, max(g.x, g.y));
        // The pile leans along the length; upper layers sample from further back.
        float sweep = vnoise(vRug * vec2(4., 1.7)) - .5;
        vec2 lean = vec2(sweep * .2, .55 + sweep * .16) * mix(.7, 1.3, uSilk);
        vec2 p = vRug - lean * vLayer * uPile * near;
        vec2 cell = floor(p / uPitch), f = p / uPitch - cell - .5;
        float rnd = h21(cell), rnd2 = h21(cell + 71.7);
        f += (vec2(rnd, rnd2) - .5) * .34;
        vec2 dx = dFdx(vRug) / uSize, dy = dFdy(vRug) / uSize;
        vec2 uv = mix(p, (cell + .5) * uPitch, near) / uSize;
        vec4 knot = textureGrad(uMap, uv, dx, dy);
        if (uMix < 1.) knot = mix(textureGrad(uOld, uv, dx, dy), knot, uMix);
        float top = knot.a * mix(1., .84 + .16 * rnd, near);
        float reach = length(f);
        float radius = mix(1.2, mix(.8, .46, vLayer * vLayer), near);
        if (vLayer > 0. && (vLayer > top + .02 || reach > radius)) discard;
        if (any(lessThan(p, vec2(0.))) || any(greaterThan(p, uSize))) discard;

        rugSilk = uSilk * (.94 + .12 * vnoise(vRug * vec2(7., 3.)));
        vec3 yarn = knot.rgb;
        float ply = mix(h21(floor(f * mix(7., 11., uFine)) + cell * 13.), .5, .35);
        // Abrash: faint bands of dye variation along the weft, and scatter from knot to knot.
        yarn *= .96 + .05 * vnoise(vRug * vec2(.8, 11.)) + .03 * vnoise(vRug * vec2(3., 4.)) + (rnd - .5) * .1 * near;
        yarn *= mix(1., (.66 + .68 * ply) * (.9 + .2 * rnd2), near);
        yarn *= mix(1., mix(.26, 1.12, pow(saturate(vLayer / max(top, .2)), 1.5)), near);
        // Cut edges of the pile are in their own shade.
        yarn *= mix(.55, 1., smoothstep(0., .8, vLayer / max(top, .1)));

        float relief = uPile / 2.;
        vec2 slope = vec2(
          texture2D(uMap, uv + vec2(uTexel.x, 0.)).a - texture2D(uMap, uv - vec2(uTexel.x, 0.)).a,
          texture2D(uMap, uv + vec2(0., uTexel.y)).a - texture2D(uMap, uv - vec2(0., uTexel.y)).a) * relief / (uTexel * uSize);
        rugNormal = normalize(vec3(-slope.x * 1.3 + f.x * near * .9, 1., -slope.y * 1.3 + f.y * near * .9));
        vec2 lie = lean * mix(.75, 1.5, uSilk) + vec2((vnoise(vRug * vec2(16., 5.)) - .5) * .1, 0.);
        rugYarn = normalize((viewMatrix * vec4(normalize(vec3(lie.x, 1., lie.y)), 0.)).xyz);
        // Looking into the nap is darker than looking along it.
        float into = abs(dot(rugYarn, normalize(vViewPosition)));
        yarn *= mix(1., mix(1.22, .74, into * into), saturate(rugSilk));
        yarn *= mix(1., texture2D(uLight, (vRug - uLightBox.xy) / uLightBox.zw).r * 1.7, uInRoom);
        diffuseColor.rgb *= yarn;`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(rugNormal, 0.)).xyz);')
  }

  const mesh = new THREE.Mesh(geo, material)
  mesh.frustumCulled = false
  mesh.receiveShadow = true

  // A plain slab stands in for the pile when casting shadows.
  const caster = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }))
  caster.castShadow = true

  const group = new THREE.Group()
  group.add(mesh, caster)

  return {
    group, uniforms: u,
    setSize(W: number, L: number) {
      u.uSize.value.set(W, L)
      caster.scale.set(W - 0.02, u.uPile.value * 0.6, L - 0.02)
      caster.position.y = u.uPile.value * 0.3
    },
    setKnots(map: KnotMap, fade: boolean) {
      const t = new THREE.DataTexture(map.data as Uint8Array<ArrayBuffer>, map.width, map.height, THREE.RGBAFormat)
      t.colorSpace = THREE.SRGBColorSpace
      t.magFilter = THREE.LinearFilter
      t.minFilter = THREE.LinearMipmapLinearFilter
      t.generateMipmaps = true
      t.anisotropy = 8
      t.needsUpdate = true
      u.uOld.value?.dispose()
      u.uOld.value = fade ? u.uMap.value : null
      if (!fade) u.uMap.value?.dispose()
      u.uMap.value = t
      u.uTexel.value.set(1 / map.width, 1 / map.height)
    },
    dispose() {
      geo.dispose(); plane.dispose(); material.dispose(); caster.geometry.dispose(); caster.material.dispose(); u.uMap.value?.dispose(); u.uOld.value?.dispose(); u.uLight.value?.dispose()
    },
  }
}
