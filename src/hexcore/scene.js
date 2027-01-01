import * as THREE from 'three';
import { BAYBAYIN_FONT, RING_WORDS, toBaybayin } from './baybayin';
import { announceBurst, announceGather } from './heroWave';
import { work } from './workPlace';

/*
 * One hidden renderer draws every 3D accent, then copies the result into a small
 * canvas inside each data-view element. The browser scrolls and pins those
 * canvases itself, so accents can never drift from the layout around them.
 */

const GOLD = 0xc9ab74;
const CYAN = new THREE.Color('#47e4d5');
const TAU = Math.PI * 2;

const damp = (from, to, rate, dt) => THREE.MathUtils.lerp(from, to, 1 - Math.exp(-rate * dt));
const easeOut = (t) => 1 - (1 - t) ** 4;

/* ---------- geometry ---------- */

// Circle whose lowest point dips into a chevron, the page's signature shape.
function notchedCircle(PathType, r, half, dip) {
  const path = new PathType();
  const gap = Math.asin(half / r);
  const start = -Math.PI / 2 + gap;
  const steps = 140;
  for (let i = 0; i <= steps; i++) {
    const a = start + ((TAU - gap * 2) * i) / steps;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) path.moveTo(x, y);
    else path.lineTo(x, y);
  }
  path.lineTo(0, -r - dip);
  path.closePath();
  return path;
}

function extrude(shape, depth, bevel) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 24,
  });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
}

function gateGeometry(r, width, depth, notch = 0.17) {
  const shape = notchedCircle(THREE.Shape, r + width / 2, notch, notch * 0.8);
  shape.holes.push(notchedCircle(THREE.Path, r - width / 2, notch, notch * 0.8));
  return extrude(shape, depth, 0.012);
}

// The toothed crescents that flank the hexgate tower.
function crescentGeometry(r, width, spread, teeth) {
  const shape = new THREE.Shape();
  const step = (spread * 2) / teeth;
  shape.moveTo(Math.cos(-spread) * (r - width), Math.sin(-spread) * (r - width));
  for (let i = 0; i < teeth; i++) {
    const a = -spread + i * step;
    [[0, 0], [0.3, 0], [0.42, 0.055], [0.74, 0.055], [0.86, 0]].forEach(([t, lift]) => {
      const angle = a + t * step;
      shape.lineTo(Math.cos(angle) * (r + lift), Math.sin(angle) * (r + lift));
    });
  }
  shape.lineTo(Math.cos(spread) * r, Math.sin(spread) * r);
  for (let i = 0; i <= 40; i++) {
    const a = spread - (spread * 2 * i) / 40;
    shape.lineTo(Math.cos(a) * (r - width), Math.sin(a) * (r - width));
  }
  return extrude(shape, 0.07, 0.01);
}

// Square frame standing on its corner, from the hextech portal line art.
function diamondGeometry(outer, width) {
  const corners = (PathType, r) => {
    const path = new PathType();
    path.moveTo(0, r);
    path.lineTo(r, 0);
    path.lineTo(0, -r);
    path.lineTo(-r, 0);
    path.closePath();
    return path;
  };
  const shape = corners(THREE.Shape, outer);
  shape.holes.push(corners(THREE.Path, outer - width));
  return extrude(shape, 0.05, 0.01);
}

function roughCrystal(radius) {
  const geometry = new THREE.IcosahedronGeometry(radius, 1);
  const p = geometry.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    // Seeded by position so shared corners move together and no cracks open.
    const key = Math.round(v.x * 50) * 12.9898 + Math.round(v.y * 50) * 78.233 + Math.round(v.z * 50) * 37.719;
    const n = Math.abs(Math.sin(key) * 43758.5453) % 1;
    v.multiplyScalar(0.84 + n * 0.3);
    p.setXYZ(i, v.x, v.y * 1.1, v.z);
  }
  return geometry;
}

// Splits a crystal into its 20 base facets, each a solid chip with its own
// thickness. Closed, they sit flush and look like the whole crystal.
function shatter(crystal) {
  const source = crystal.attributes.position;
  const solid = { position: [], centroid: [], seed: [] };
  const lines = { position: [], centroid: [], seed: [] };
  const push = (target, vectors, centroid, seed) =>
    vectors.forEach((v) => {
      target.position.push(v.x, v.y, v.z);
      target.centroid.push(centroid.x, centroid.y, centroid.z);
      target.seed.push(seed);
    });
  const perShard = source.count / 20;

  for (let s = 0; s < 20; s++) {
    const outer = Array.from({ length: perShard }, (_, i) =>
      new THREE.Vector3().fromBufferAttribute(source, s * perShard + i),
    );
    const inner = outer.map((v) => v.clone().multiplyScalar(0.56));
    const centroid = outer.reduce((sum, v) => sum.add(v), new THREE.Vector3()).divideScalar(perShard);
    const seed = Math.abs(Math.sin(s * 91.7 + 3.1) * 4375.85) % 1;
    const name = (v) => `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`;
    const edges = new Map();

    push(solid, outer, centroid, seed);
    push(solid, inner, centroid, seed);
    for (let t = 0; t < perShard; t += 3) {
      [[t, t + 1], [t + 1, t + 2], [t + 2, t]].forEach(([a, b]) => {
        const key = [name(outer[a]), name(outer[b])].sort().join('|');
        edges.set(key, { a, b, shared: edges.has(key) });
      });
    }
    edges.forEach(({ a, b, shared }) => {
      push(lines, [outer[a], outer[b]], centroid, seed);
      if (shared) return;
      push(solid, [outer[a], outer[b], inner[b], outer[a], inner[b], inner[a]], centroid, seed);
    });
  }

  return [solid, lines].map(({ position, centroid, seed }) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('aCentroid', new THREE.Float32BufferAttribute(centroid, 3));
    geometry.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1));
    return geometry;
  });
}

// One plate of the notched ring. The plate at the bottom carries the chevron.
function plateGeometry(r, width, depth, middle, spread, notch = 0.17) {
  const edge = (radius) => {
    const points = [];
    const gap = Math.asin(notch / radius);
    const bottom = -Math.PI / 2;
    for (let i = 0; i <= 40; i++) {
      const a = middle - spread + (spread * 2 * i) / 40;
      if (Math.abs(a - bottom) > gap) points.push([Math.cos(a) * radius, Math.sin(a) * radius]);
      if (i === 20 && Math.abs(middle - bottom) < 0.01) {
        points.push([-notch, -Math.cos(gap) * radius], [0, -radius - notch * 0.8], [notch, -Math.cos(gap) * radius]);
      }
    }
    return points;
  };
  const shape = new THREE.Shape();
  [...edge(r + width / 2), ...edge(r - width / 2).reverse()].forEach(([x, y], i) =>
    i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y),
  );
  return extrude(shape, depth, 0.012);
}

function shardGeometry(sides, radius, height, shoulder) {
  const points = [
    new THREE.Vector2(0, -height),
    new THREE.Vector2(radius * 0.86, -height * shoulder),
    new THREE.Vector2(radius, height * shoulder),
    new THREE.Vector2(0, height),
  ];
  return new THREE.LatheGeometry(points, sides);
}

/* ---------- materials ---------- */

const noiseGlsl = /* glsl */ `
  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z);
  }
`;

const crystalVertex = /* glsl */ `
  varying vec3 vView;
  varying vec3 vObj;
  varying vec3 vCenter;
  void main() {
    vObj = position;
    vCenter = modelViewMatrix[3].xyz;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vView = mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;

const crystalFragment = /* glsl */ `
  uniform float uTime;
  uniform float uCharge;
  uniform float uScale;
  varying vec3 vView;
  varying vec3 vObj;
  varying vec3 vCenter;

  ${noiseGlsl}

  void main() {
    vec3 N = normalize(cross(dFdx(vView), dFdy(vView)));
    vec3 V = normalize(-vView);
    float facing = abs(dot(N, V));
    float fresnel = pow(1.0 - facing, 2.2);
    vec3 R = reflect(-V, N);

    // Two soft boxes and a floor bounce, sharp enough that facets flip on and off.
    float key = smoothstep(0.72, 0.9, dot(R, normalize(vec3(-0.5, 0.75, 0.5))));
    float rim = smoothstep(0.6, 0.95, dot(R, normalize(vec3(0.9, 0.1, 0.1))));
    float floorLight = smoothstep(0.3, 1.0, -R.y);

    // Bend the view ray at the surface and measure how close it passes to the
    // heart. Each facet bends it differently, so the light inside breaks up.
    vec3 bent = refract(-V, N, 0.72);
    float miss = length(cross(bent, vCenter - vView)) * uScale;
    float heart = exp(-miss * miss * 9.0);

    vec3 inside = vObj * uScale + bent * 0.5;
    float n = noise(inside * 2.6 + vec3(0.0, uTime * 0.12, 0.0));
    float vein = pow(1.0 - abs(n * 2.0 - 1.0), 16.0);
    float shade = 0.5 + 0.5 * dot(N, normalize(vec3(-0.4, 0.7, 0.5)));

    vec3 deep = vec3(0.002, 0.016, 0.03);
    vec3 mid = vec3(0.012, 0.2, 0.22);
    vec3 cyan = vec3(0.063, 0.775, 0.665);
    vec3 hot = vec3(0.6, 1.0, 0.94);

    vec3 col = mix(deep, mid, shade * shade * 0.75 + floorLight * 0.15);
    col += cyan * heart * (0.42 + uCharge * 0.6);
    col += hot * pow(heart, 5.0) * (0.3 + uCharge * 0.6);
    col += cyan * vein * (0.05 + heart * 0.3 + uCharge * 0.45);
    col += hot * (key * 0.34 + rim * 0.12);
    col += cyan * fresnel * 0.4;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

// Moves each shard out from the heart along its own line, tumbling as it goes.
const shardGlsl = /* glsl */ `
  attribute vec3 aCentroid;
  attribute float aSeed;
  uniform float uOpen;
  uniform float uTime;
  vec3 burst(vec3 p) {
    vec3 dir = normalize(aCentroid);
    vec3 axis = normalize(cross(dir, vec3(0.31, 0.9, 0.27)));
    float turn = uOpen * (aSeed - 0.5) * 2.2;
    vec3 q = (p - aCentroid) * (1.0 - 0.16 * max(uOpen, 0.0));
    q = q * cos(turn) + cross(axis, q) * sin(turn) + axis * dot(axis, q) * (1.0 - cos(turn));
    float hover = sin(uTime * 1.4 + aSeed * 20.0) * 0.03 * max(uOpen, 0.0);
    return aCentroid + q + dir * (uOpen * (0.3 + aSeed * 0.24) + hover);
  }
`;

const shardVertex = /* glsl */ `
  varying vec3 vView;
  varying vec3 vObj;
  varying vec3 vCenter;
  ${shardGlsl}
  void main() {
    vObj = position;
    vCenter = modelViewMatrix[3].xyz;
    vec4 mv = modelViewMatrix * vec4(burst(position), 1.0);
    vView = mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;

const plasmaVertex = /* glsl */ `
  uniform float uTime;
  varying vec3 vObj;
  varying vec3 vNormalView;
  varying vec3 vView;
  ${noiseGlsl}
  void main() {
    vObj = position;
    float swell = noise(position * 2.6 + vec3(0.0, uTime * 1.1, uTime * 0.6)) - 0.5;
    vec4 mv = modelViewMatrix * vec4(position + normal * swell * 0.5, 1.0);
    vView = mv.xyz;
    vNormalView = normalMatrix * normal;
    gl_Position = projectionMatrix * mv;
  }
`;

const plasmaFragment = /* glsl */ `
  uniform float uTime;
  uniform float uPower;
  varying vec3 vObj;
  varying vec3 vNormalView;
  varying vec3 vView;
  ${noiseGlsl}
  void main() {
    float facing = abs(dot(normalize(vNormalView), normalize(-vView)));
    float n = noise(vObj * 3.4 - vec3(0.0, uTime * 1.5, 0.0));
    float thread = pow(1.0 - abs(n * 2.0 - 1.0), 7.0);
    float body = pow(facing, 1.6);
    vec3 col = mix(vec3(0.03, 0.55, 0.62), vec3(0.75, 1.0, 0.97), clamp(body * body * 0.9 + thread * 0.6, 0.0, 1.0));
    gl_FragColor = vec4(col, clamp(body * 0.95 + thread * facing * 0.7, 0.0, 1.0) * uPower);
    #include <colorspace_fragment>
  }
`;

const scriptFragment = /* glsl */ `
  uniform float uOpacity;
  uniform float uInner;
  uniform sampler2D uScript;
  uniform vec3 uColor;
  varying vec2 vPos;
  varying float vTurn;

  void main() {
    float r = (length(vPos) - uInner) / (1.0 - uInner);
    float glyph = texture2D(uScript, vec2(vTurn, r)).a;

    float px = fwidth(length(vPos)) / (1.0 - uInner);
    float edge = (1.0 - smoothstep(px * 0.6, px * 1.6, abs(r - 0.08))) * 0.6 + 1.0 - smoothstep(px * 0.8, px * 1.8, abs(r - 0.92));
    float alpha = (glyph * 0.9 + edge) * uOpacity;
    gl_FragColor = vec4(uColor * alpha, alpha);
    #include <colorspace_fragment>
  }
`;

// Writes the words end to end round a strip that wraps the whole ring, as many
// times as they fit, with a diamond between them.
function scriptTexture(inner, words) {
  const height = 128;
  const width = 4096;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  // Strip pixels are stretched by this much across compared with up and down.
  const squeeze = width / ((height * Math.PI * (1 + inner)) / (1 - inner));
  ctx.scale(squeeze, 1);
  ctx.font = `${height * 0.56}px ${BAYBAYIN_FONT}`;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#fff';

  const space = height * 0.24;
  const round = words.flatMap((phrase) => [
    ...phrase.split(' ').flatMap((word, i) => [
      ...(i ? [{ width: space }] : []),
      ...toBaybayin(word).map((text) => ({ text, width: ctx.measureText(text).width })),
    ]),
    { width: space * 2.2, diamond: true },
  ]);
  const tracking = height * 0.07;
  const length = round.reduce((sum, item) => sum + item.width + tracking, 0);
  const total = width / squeeze;
  const times = Math.max(1, Math.round(total / length));
  // Whatever is left over is shared out between the characters.
  const slack = (total / times - length) / round.length;
  const sample = ctx.measureText('\u1703\u1712\u1703\u1713');
  const baseline = (height + sample.actualBoundingBoxAscent - sample.actualBoundingBoxDescent) / 2;

  let x = 0;
  for (let n = 0; n < times; n++) {
    round.forEach((item) => {
      const step = item.width + tracking + slack;
      if (item.text) ctx.fillText(item.text, x + (step - item.width) / 2, baseline);
      if (item.diamond) {
        const middle = x + step / 2;
        ctx.beginPath();
        [[0, -9], [7, 0], [0, 9], [-7, 0]].forEach(([dx, dy]) => ctx.lineTo(middle + dx, height / 2 + dy));
        ctx.fill();
      }
      x += step;
    });
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

// A ring of Baybayin, read clockwise with the letters standing outwards.
function scriptRing(inner, words, segments = 128) {
  const geometry = new THREE.RingGeometry(inner, 1, segments);
  const turns = Array.from({ length: geometry.attributes.position.count }, (_, i) => -(i % (segments + 1)) / segments);
  geometry.setAttribute('aTurn', new THREE.Float32BufferAttribute(turns, 1));
  return new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    uniforms: {
      uOpacity: { value: 1 },
      uInner: { value: inner },
      uScript: { value: scriptTexture(inner, words) },
      uColor: { value: CYAN.clone() },
    },
    vertexShader: `
      attribute float aTurn;
      varying vec2 vPos;
      varying float vTurn;
      void main() {
        vPos = position.xy;
        vTurn = aTurn;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: scriptFragment,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
}

function glowTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    gradient.addColorStop(t, `rgba(71,228,213,${(1 - t) ** 2.6})`);
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// A dark studio: gold only looks like metal when it has shapes to reflect.
function studioEnvironment(renderer) {
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0x05080f);
  const panel = (color, strength, w, h, position) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), side: THREE.DoubleSide }),
    );
    mesh.position.set(...position);
    mesh.lookAt(0, 0, 0);
    studio.add(mesh);
  };
  panel('#ffe3b4', 9, 5, 2.2, [-3, 5, 4]);
  panel('#ffd9a0', 3.2, 1.2, 6, [6, 1, 3]);
  panel('#7fd8d0', 0.7, 4, 1.4, [2, -5, 2]);
  panel('#8fb7ff', 1.4, 6, 3, [0, 1, -6]);
  panel('#ffeed6', 1.5, 7, 3.4, [-1.5, 1.5, 8]);
  panel('#ffe9c8', 2.4, 1.6, 7, [-7, 0, 2]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(studio, 0.03);
  pmrem.dispose();
  studio.traverse((o) => {
    o.geometry?.dispose();
    o.material?.dispose();
  });
  return target;
}

/* ---------- lightning ---------- */

function createArc(material) {
  const segments = 22;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((segments + 1) * 6), 3));
  const index = [];
  for (let i = 0; i < segments; i++) {
    const a = i * 2;
    index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  geometry.setIndex(index);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.visible = false;

  const shape = (angle, from, to) => {
    const position = geometry.attributes.position;
    let drift = 0;
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      drift += (Math.random() - 0.5) * 0.09;
      const offset = drift * Math.sin(t * Math.PI);
      const r = from + (to - from) * t;
      const x = Math.cos(angle) * r - Math.sin(angle) * offset;
      const y = Math.sin(angle) * r + Math.cos(angle) * offset;
      const w = 0.009 * (1 - t * 0.6);
      position.setXYZ(i * 2, x - Math.sin(angle) * w, y + Math.cos(angle) * w, 0.35);
      position.setXYZ(i * 2 + 1, x + Math.sin(angle) * w, y - Math.cos(angle) * w, 0.35);
    }
    position.needsUpdate = true;
  };
  return { mesh, shape, life: 0, angle: 0, reach: 1, tick: 0 };
}

/* ---------- page ---------- */

export function createHexcoreScene({ still = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setScissorTest(true);

  const environment = studioEnvironment(renderer);
  const glow = glowTexture();
  const gold = new THREE.MeshStandardMaterial({ color: GOLD, metalness: 1, roughness: 0.34 });
  const views = [];

  const makeCrystal = (geometry, scale = 1) => {
    const material = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uCharge: { value: 0 }, uScale: { value: scale } },
      vertexShader: crystalVertex,
      fragmentShader: crystalFragment,
    });
    const group = new THREE.Group();
    group.add(new THREE.Mesh(geometry, material));
    group.add(
      new THREE.LineSegments(
        new THREE.EdgesGeometry(geometry, 8),
        new THREE.LineBasicMaterial({ color: 0xa8fff4, transparent: true, opacity: 0.22 }),
      ),
    );
    return { group, uniforms: material.uniforms };
  };

  const makeGlow = (size, opacity) => {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glow, transparent: true, opacity, depthWrite: false, toneMapped: false }),
    );
    sprite.scale.setScalar(size);
    sprite.renderOrder = -1;
    return sprite;
  };

  const addView = (element, fit, build) => {
    if (!element) return;
    const scene = new THREE.Scene();
    scene.environment = environment.texture;
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60);
    const canvas = document.createElement('canvas');
    canvas.className = 'view-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    element.append(canvas);
    views.push({ canvas, context: canvas.getContext('2d'), element, fit, scene, camera, update: build(scene, camera) });
  };

  /*
   * Hero: the Hexcore. It opens like Xerath's Rite of the Arcane: a short pull
   * inward, then the shell breaks apart and hangs around the energy it held.
   */
  addView(document.querySelector('[data-view="core"]'), 5.76, (scene) => {
    const element = document.querySelector('[data-view="core"]');
    const rig = new THREE.Group();
    scene.add(rig);

    const [solid, edges] = shatter(roughCrystal(0.56));
    const uniforms = {
      uTime: { value: 0 }, uCharge: { value: 0 }, uScale: { value: 1.7 }, uOpen: { value: 0 },
    };
    const shell = new THREE.Group();
    const chips = new THREE.Mesh(solid, new THREE.ShaderMaterial({
      uniforms, vertexShader: shardVertex, fragmentShader: crystalFragment, side: THREE.DoubleSide,
    }));
    const chipEdges = new THREE.LineSegments(edges, new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `${shardGlsl} void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(burst(position), 1.0); }`,
      fragmentShader: 'void main() { gl_FragColor = vec4(0.66, 1.0, 0.96, 0.22); }',
      transparent: true,
      depthWrite: false,
    }));
    chips.frustumCulled = false;
    chipEdges.frustumCulled = false;
    shell.add(chips, chipEdges);

    const plasma = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 12), new THREE.ShaderMaterial({
      uniforms: { uTime: uniforms.uTime, uPower: { value: 1 } },
      vertexShader: plasmaVertex,
      fragmentShader: plasmaFragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }));

    const halo = makeGlow(4.2, 0.3);
    halo.position.z = -0.8;
    const flare = makeGlow(1, 0);
    flare.renderOrder = 2;

    const runes = scriptRing(0.84, RING_WORDS.core);
    const inner = new THREE.Mesh(gateGeometry(1.245, 0.018, 0.02, 0.16), gold);

    // Five plates that close into the notched ring, the first at the chevron.
    const gate = new THREE.Group();
    const plates = Array.from({ length: 5 }, (_, i) => {
      const middle = -Math.PI / 2 + (i * TAU) / 5;
      const mesh = new THREE.Mesh(plateGeometry(1.36, 0.085, 0.09, middle, Math.PI / 5 - 0.012), gold);
      gate.add(mesh);
      return { mesh, out: new THREE.Vector3(Math.cos(middle), Math.sin(middle), 0) };
    });

    const crescents = new THREE.Group();
    const crescent = crescentGeometry(1.76, 0.07, 0.8, 17);
    const wings = [1, -1].map((side) => {
      const mesh = new THREE.Mesh(crescent, gold);
      mesh.rotation.z = side === 1 ? 0 : Math.PI;
      crescents.add(mesh);
      return { mesh, side };
    });

    const studMaterial = gold.clone();
    studMaterial.emissive.set(0x7a5a2a);
    const stud = new THREE.OctahedronGeometry(0.075);
    const studs = [0, 1, 2].map((i) => {
      const mesh = new THREE.Mesh(stud, studMaterial);
      gate.add(mesh);
      return { mesh, angle: (i * Math.PI) / 2 };
    });

    const arcMaterial = new THREE.MeshBasicMaterial({
      color: 0xc9fffa, transparent: true, side: THREE.DoubleSide, toneMapped: false, depthWrite: false,
    });
    const arcs = Array.from({ length: 6 }, () => createArc(arcMaterial));

    // Shockwaves, thrown when the shell breaks and on each volley.
    const waveGeometry = new THREE.RingGeometry(0.97, 1, 128);
    const waves = [0, 1].map(() => {
      const mesh = new THREE.Mesh(waveGeometry, new THREE.MeshBasicMaterial({
        color: 0x7ff3e8, transparent: true, opacity: 0, depthWrite: false, toneMapped: false,
      }));
      return { mesh, age: 9 };
    });

    rig.add(halo, shell, plasma, runes, gate, inner, crescents, flare, ...arcs.map((a) => a.mesh), ...waves.map((w) => w.mesh));

    const tilt = new THREE.Vector2();
    let open = 0;
    let speed = 0;
    let wanted = false;
    let since = 9;
    let broken = false;
    let turn = 0;
    let orbit = 0;
    let charge = 0;
    let flash = 0;
    let nextArc = 2.6;
    let volleys = Number(element.dataset.volleys);

    const strike = (angle, reach, life = 0.3) => {
      const arc = arcs.find((a) => a.life <= 0);
      if (!arc) return;
      Object.assign(arc, { angle, reach, life, tick: 0 });
    };
    const shock = () => {
      const wave = waves.find((w) => w.age > 1) ?? waves[0];
      wave.age = 0;
    };

    return ({ time, dt, pointer }) => {
      const intro = still ? 1 : easeOut(Math.min(time / 1.7, 1));
      // Opens by itself once, so people learn that it can.
      const showing = !still && time > 2.3 && time < 5.4;
      const want = element.dataset.open === 'true' || showing;
      if (want !== wanted) {
        wanted = want;
        since = 0;
        broken = false;
        if (want && !still) announceGather();
      }
      since += dt;

      if (still) open = want ? 1 : 0;
      else {
        // Gather for a beat, burst past the resting point, settle. Closing is a snap.
        const gathering = want && since < 0.26 && open < 0.3;
        const target = gathering ? -0.13 : Number(want);
        const [pull, drag] = want ? (gathering ? [150, 20] : [95, 10.5]) : [130, 19];
        speed += ((target - open) * pull - speed * drag) * dt;
        open += speed * dt;
        if (want && !broken && open > 0.35) {
          broken = true;
          flash = 1;
          shock();
          announceBurst();
          plates.forEach(({ out }) => strike(Math.atan2(out.y, out.x), 1.75, 0.34));
        }
      }
      const spread = Math.max(open, 0);

      const fired = Number(element.dataset.volleys);
      if (fired !== volleys) {
        volleys = fired;
        if (!still) {
          flash = 0.8;
          shock();
          announceBurst();
          speed += 2.2;
          const first = Math.random() * TAU;
          [0, 1, 2].forEach((i) => strike(first + (i * TAU) / 3, 2.35, 0.36));
        }
      }
      flash = damp(flash, 0, 4.5, dt);

      tilt.x = damp(tilt.x, pointer.x, 3, dt);
      tilt.y = damp(tilt.y, pointer.y, 3, dt);
      rig.position.y = spread * 0.05;

      gate.rotation.set(-tilt.y * 0.22 + (1 - intro) * 1.3, tilt.x * 0.26 - 0.16, 0);
      plates.forEach(({ mesh, out }, i) => {
        const float = still ? 0 : Math.sin(time * 1.2 + i * 1.9) * 0.025 * spread;
        mesh.position.copy(out).multiplyScalar(open * 0.36 + float);
        mesh.position.z = spread * (i % 2 ? 0.16 : -0.1);
        mesh.rotation.set(Math.max(-out.y, -0.6) * spread * -0.14, out.x * spread * 0.2, 0);
      });
      studs.forEach(({ mesh, angle }) => {
        const r = 1.36 + open * 1.08;
        mesh.position.set(Math.cos(angle) * r, Math.sin(angle) * r, 0.06 + spread * 0.2);
        mesh.scale.set(1 + spread * 0.5, 1 + spread * 0.5, 0.7 + spread * 0.8);
        mesh.rotation.y = spread * time;
      });
      inner.rotation.copy(gate.rotation);
      inner.scale.setScalar(1 + open * 0.13);

      crescents.rotation.set(-tilt.y * 0.1, tilt.x * 0.12 - 0.3 * (1 - spread * 0.7) - (1 - intro) * 1.4, Math.sin(time * 0.16) * 0.12);
      crescents.scale.setScalar(1 + (1 - intro) * 0.25);
      wings.forEach(({ mesh, side }) => {
        mesh.position.x = side * open * 0.42;
      });

      orbit += still ? 0 : dt * (0.07 + spread * 0.42);
      runes.rotation.set(-tilt.y * 0.34, tilt.x * 0.4 + 0.12, -orbit);
      runes.scale.setScalar(1.18 + open * 0.2);
      runes.material.uniforms.uOpacity.value = intro * (0.42 + charge * 0.4 + spread * 0.3);

      turn += still ? 0 : dt * (0.2 + spread * 0.25);
      shell.rotation.set(0.25 + tilt.y * 0.2, turn + tilt.x * 0.4, 0.12);
      shell.position.y = Math.sin(time * 0.8) * 0.035;
      shell.scale.setScalar(0.7 + intro * 0.3);
      uniforms.uOpen.value = open;

      plasma.position.y = shell.position.y;
      plasma.rotation.y = -turn * 1.4;
      plasma.scale.setScalar(0.2 + spread * 0.36 + flash * 0.1);
      plasma.material.uniforms.uPower.value = Math.min(spread * 1.6, 1);
      plasma.visible = spread > 0.02;

      if (!still && time > nextArc) {
        strike(Math.random() * TAU, spread > 0.5 ? 1.7 : 1.33);
        charge = 1;
        nextArc = time + (spread > 0.5 ? 0.16 + Math.random() * 0.34 : 5 + Math.random() * 4);
      }
      if (spread > 0.5) nextArc = Math.min(nextArc, time + 0.4);
      arcs.forEach((arc) => {
        arc.life -= dt;
        arc.mesh.visible = arc.life > 0;
        arc.tick -= dt;
        if (arc.mesh.visible && arc.tick <= 0) {
          arc.shape(arc.angle, 0.5, arc.reach);
          arc.tick = 0.05;
        }
      });
      waves.forEach((wave) => {
        wave.age += dt * 1.5;
        wave.mesh.visible = wave.age < 1;
        wave.mesh.scale.setScalar(0.5 + easeOut(Math.min(wave.age, 1)) * 2.2);
        wave.mesh.material.opacity = (1 - Math.min(wave.age, 1)) ** 2 * 0.75;
      });

      charge = damp(charge, 0.12 + spread * 0.35, 2.5, dt);
      uniforms.uTime.value = time;
      uniforms.uCharge.value = charge + flash * 0.5 + (open < 0 ? -open * 5 : 0);
      halo.material.opacity = intro * Math.min(0.4 + charge * 0.3 + spread * 0.25 + flash * 0.3, 1);
      halo.scale.setScalar(4.2 + spread * 1.2);
      flare.scale.setScalar(1.6 + flash * 2.2);
      flare.material.opacity = flash * 0.7;
    };
  });

  /* Work: one hexgate per job, the crystal waits in the one being read. */
  addView(document.querySelector('[data-view="gates"]'), [5.9, 3.9], (scene) => {
    const element = document.querySelector('[data-view="gates"]');
    const count = Number(element.dataset.count);
    const line = new THREE.Group();
    scene.add(line);

    const step = new THREE.Vector3(-1.15, 0.24, -1.5);
    const origin = new THREE.Vector3(0.95, -0.12, 0);
    const at = (i) => origin.clone().addScaledVector(step, i);
    const facing = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.06, 0.7, 0));
    const turned = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.03, 0.3, 0));
    const ringGeometry = gateGeometry(1, 0.055, 0.07, 0.13);

    const gates = Array.from({ length: count }, (_, i) => {
      const metal = gold.clone();
      metal.transparent = true;
      const gate = new THREE.Group();
      const ring = new THREE.Mesh(ringGeometry, metal);
      const runes = scriptRing(0.84, RING_WORDS.gates[i % RING_WORDS.gates.length], 96);
      runes.scale.setScalar(0.93);
      gate.add(ring, runes);
      gate.position.copy(at(i));
      gate.quaternion.copy(facing);
      line.add(gate);
      return { gate, metal, runes };
    });

    const crystal = makeCrystal(roughCrystal(0.25), 3.8);
    const halo = makeGlow(1.9, 0.4);
    line.add(crystal.group, halo);
    let last = work.place;
    let rush = 0;
    const glide = new THREE.Vector3();

    return ({ time, dt, pointer }) => {
      const { place } = work;
      rush = damp(rush, Math.min((Math.abs(place - last) / Math.max(dt, 0.001)) * 0.6, 1), 6, dt);
      last = place;

      // The whole line glides toward the reader, one gate per job. The meeting
      // point drifts left on the way so the line stays balanced in its frame.
      glide.copy(step).multiplyScalar(-place);
      glide.x -= place * 0.36;
      line.position.copy(glide);
      crystal.group.position.copy(at(place));
      crystal.group.rotation.set(0.3, time * 0.35 + place * 2, 0);
      halo.position.copy(crystal.group.position);
      crystal.uniforms.uTime.value = time;
      crystal.uniforms.uCharge.value = 0.2 + rush * 0.7;
      line.rotation.y = damp(line.rotation.y, pointer.x * 0.07, 3, dt);
      gates.forEach((g, i) => {
        const lit = Math.max(0, 1 - Math.abs(place - i));
        // Gates already passed dissolve before they reach the camera.
        const presence = 1 - THREE.MathUtils.smoothstep(place - i, 0.7, 2.3);
        g.gate.visible = presence > 0.01;
        g.metal.opacity = presence * (0.5 + lit * 0.5);
        g.runes.material.uniforms.uOpacity.value = (0.07 + lit * 0.88) * presence;
        g.runes.rotation.z = time * 0.08 * (i % 2 ? 1 : -1) + place * 0.5;
        g.gate.quaternion.slerpQuaternions(facing, turned, lit);
        g.gate.scale.setScalar(1 + lit * 0.12);
      });
    };
  });

  /* Expertise: a dial whose notch swings to the chosen discipline. */
  addView(document.querySelector('[data-view="dial"]'), 4.15, (scene) => {
    const element = document.querySelector('[data-view="dial"]');
    // Same order and corners as the groups around it.
    const corners = [0.75, 0.25, 1.25, 1.75].map((turn) => turn * Math.PI);
    const rig = new THREE.Group();
    scene.add(rig);

    const dial = new THREE.Group();
    dial.add(new THREE.Mesh(gateGeometry(1.46, 0.075, 0.09), gold));
    dial.add(new THREE.Mesh(gateGeometry(1.36, 0.016, 0.02, 0.16), gold));
    const runes = scriptRing(0.86, RING_WORDS.dial);
    runes.scale.setScalar(1.29);

    const outer = new THREE.Mesh(diamondGeometry(0.98, 0.07), gold);
    const inner = new THREE.Mesh(diamondGeometry(0.74, 0.05), gold);
    const crystal = makeCrystal(roughCrystal(0.3), 3.1);
    const halo = makeGlow(3.4, 0.3);
    halo.position.z = -0.9;

    const studGeometry = new THREE.OctahedronGeometry(0.1);
    const studs = corners.map((angle) => {
      const material = gold.clone();
      const mesh = new THREE.Mesh(studGeometry, material);
      mesh.position.set(Math.cos(angle) * 1.78, Math.sin(angle) * 1.78, 0);
      rig.add(mesh);
      return { mesh, material, lit: 0 };
    });

    const arcMaterial = new THREE.MeshBasicMaterial({
      color: 0xc9fffa, transparent: true, side: THREE.DoubleSide, toneMapped: false, depthWrite: false,
    });
    const arc = createArc(arcMaterial);
    rig.add(halo, dial, runes, outer, inner, crystal.group, arc.mesh);

    const tilt = new THREE.Vector2();
    let angle = 0;
    let swing = 0;
    let spin = 0;
    let rush = 0;
    let chosen = null;
    let nextArc = 0;

    return ({ time, dt, pointer, hot }) => {
      const picked = element.dataset.active === '' ? null : Number(element.dataset.active);
      if (picked !== chosen) {
        chosen = picked;
        if (picked !== null) rush = 1;
        nextArc = time + 0.28;
      }
      rush = damp(rush, 0, 1.6, dt);

      // The notch rests at the bottom. A loose spring lets it overshoot and
      // settle, like a heavy dial finding its stop.
      const target = picked === null ? 0 : corners[picked] + Math.PI / 2;
      const gap = Math.atan2(Math.sin(target - angle), Math.cos(target - angle));
      if (still) angle = target;
      else {
        swing += (gap * 70 - swing * 10) * dt;
        angle += swing * dt;
      }
      dial.rotation.z = angle;

      tilt.x = damp(tilt.x, pointer.x, 3, dt);
      tilt.y = damp(tilt.y, pointer.y, 3, dt);
      rig.rotation.set(-tilt.y * 0.3, tilt.x * 0.35, 0);

      spin += still ? 0 : dt * (0.45 + rush * 4.5 + (hot ? 1.4 : 0));
      outer.rotation.set(0, still ? 0.5 : spin, 0);
      inner.rotation.set(still ? 0.6 : spin * 1.3, 0, 0);
      runes.rotation.z = -spin * 0.22;
      runes.material.uniforms.uOpacity.value = 0.42 + rush * 0.4;
      crystal.group.rotation.set(0.3, spin * 0.7, 0.1);
      crystal.uniforms.uTime.value = time;
      crystal.uniforms.uCharge.value = 0.18 + rush * 0.7 + (hot ? 0.25 : 0);
      halo.material.opacity = 0.3 + rush * 0.3;

      studs.forEach((stud, i) => {
        stud.lit = still ? Number(i === picked) : damp(stud.lit, Number(i === picked), 8, dt);
        stud.material.emissive.setRGB(0.03 + stud.lit * 0.05, 0.02 + stud.lit * 0.75, 0.01 + stud.lit * 0.66);
        stud.mesh.scale.setScalar(1 + stud.lit * 0.45);
        stud.mesh.rotation.y = time * 0.5;
      });

      if (!still && picked !== null && time > nextArc) {
        arc.life = 0.24;
        arc.tick = 0;
        nextArc = time + 0.7 + Math.random() * 1.1;
      }
      arc.life -= dt;
      arc.tick -= dt;
      arc.mesh.visible = arc.life > 0 && picked !== null;
      if (arc.mesh.visible && arc.tick <= 0) {
        arc.shape(corners[picked], 0.28, 1.74);
        arc.tick = 0.05;
      }
    };
  });

  /* Projects: each its own cut of the same crystal. */
  const cuts = {
    // One crystal shared out: two halves leaning apart.
    hatifize: () => [
      [shardGeometry(5, 0.33, 0.95, 0.42), [-0.36, 0.06, 0], 0.16],
      [shardGeometry(5, 0.33, 0.95, 0.42), [0.36, -0.06, 0], -0.16],
    ],
    interviewBot: () => [[shardGeometry(6, 0.46, 1.05, 0.5), [0, 0, 0], 0]],
    kafkaSystem: () => [
      [shardGeometry(6, 0.3, 0.98, 0.56), [0, 0.1, 0], 0],
      [shardGeometry(6, 0.23, 0.68, 0.5), [-0.43, -0.2, 0.12], 0.3],
      [shardGeometry(6, 0.23, 0.6, 0.5), [0.42, -0.26, 0.08], -0.34],
    ],
    dhobyAI: () => [[shardGeometry(4, 0.76, 0.86, 0.04), [0, 0, 0], 0]],
  };
  document.querySelectorAll('[data-view="project"]').forEach((element, order) => {
    const row = element.closest('[data-project]');
    addView(element, 3.1, (scene) => {
      const parts = (cuts[row.dataset.project] ?? cuts.interviewBot)().map(([geometry, position, lean]) => {
        const part = makeCrystal(geometry, 1.5);
        part.group.position.set(...position);
        part.group.rotation.z = lean;
        return part;
      });
      const cluster = new THREE.Group();
      cluster.add(...parts.map((p) => p.group));
      const gate = new THREE.Mesh(gateGeometry(1.2, 0.04, 0.05, 0.14), gold);
      const halo = makeGlow(2.9, 0.18);
      halo.position.z = -0.8;
      scene.add(halo, gate, cluster);
      let heat = 0;
      let turn = 0.4 + order;
      return ({ time, dt }) => {
        heat = damp(heat, row.matches(':hover, :focus-within') ? 1 : 0, 4, dt);
        turn += still ? 0 : dt * (0.16 + heat * 1.1);
        cluster.rotation.set(0.14, turn, 0);
        gate.rotation.set(0, -0.32 + heat * 0.32, 0);
        halo.material.opacity = 0.22 + heat * 0.3;
        parts.forEach((p) => {
          p.uniforms.uTime.value = time;
          p.uniforms.uCharge.value = 0.06 + heat * 0.6;
        });
      };
    });
  });

  /* ---------- loop ---------- */

  let width = 0;
  let height = 0;
  let ratio = 1;
  let bufferWidth = 0;
  let bufferHeight = 0;
  const resize = () => {
    width = document.documentElement.clientWidth;
    height = window.innerHeight;
    ratio = Math.min(window.devicePixelRatio, width < 700 ? 1.75 : 2);
  };

  const mouse = { x: -1, y: -1, seen: false };
  let time = 0;
  let last = performance.now();
  let frame = 0;

  const draw = (now) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    time += dt;

    views.forEach(({ canvas, context, fit, scene, camera, update }) => {
      const box = canvas.getBoundingClientRect();
      if (box.bottom < 0 || box.top > height || box.width === 0) return;
      const aspect = box.width / box.height;
      // fit is the world size that must stay visible: one number, or [width, height].
      const [fitWidth, fitHeight] = Array.isArray(fit) ? fit : [fit, fit];
      const reach = Math.max(fitHeight, fitWidth / aspect);
      camera.aspect = aspect;
      camera.position.z = reach / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      camera.updateProjectionMatrix();

      const cx = box.left + box.width / 2;
      const cy = box.top + box.height / 2;
      const pointer = mouse.seen && !still
        ? {
            x: THREE.MathUtils.clamp((mouse.x - cx) / (width / 2), -1, 1),
            y: THREE.MathUtils.clamp(-(mouse.y - cy) / (height / 2), -1, 1),
          }
        : { x: 0, y: 0 };
      const hot = mouse.seen && Math.hypot(mouse.x - cx, mouse.y - cy) < Math.min(box.width, box.height) * 0.42;

      update({ time, dt, pointer, hot });

      const w = Math.round(box.width * ratio);
      const h = Math.round(box.height * ratio);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      if (w > bufferWidth || h > bufferHeight) {
        bufferWidth = Math.max(w, bufferWidth);
        bufferHeight = Math.max(h, bufferHeight);
        renderer.setSize(bufferWidth, bufferHeight, false);
      }
      renderer.setViewport(0, 0, w, h);
      renderer.setScissor(0, 0, w, h);
      renderer.render(scene, camera);
      context.clearRect(0, 0, w, h);
      context.drawImage(renderer.domElement, 0, bufferHeight - h, w, h, 0, 0, w, h);
    });
  };

  const loop = (now) => {
    draw(now);
    frame = requestAnimationFrame(loop);
  };
  const start = () => {
    cancelAnimationFrame(frame);
    last = performance.now();
    frame = requestAnimationFrame(still ? draw : loop);
  };
  const onVisibility = () => (document.hidden ? cancelAnimationFrame(frame) : start());
  const onPointer = (e) => {
    if (e.pointerType !== 'mouse') return;
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.seen = true;
  };
  const onResize = () => {
    resize();
    if (still) start();
  };

  resize();
  start();
  window.addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', onVisibility);
  if (still) window.addEventListener('scroll', start, { passive: true });
  else window.addEventListener('pointermove', onPointer, { passive: true });

  // In still mode nothing loops, so redraw when a view's state changes.
  const observer = new MutationObserver(() => still && start());
  document.querySelectorAll('[data-active], [data-open]').forEach((element) =>
    observer.observe(element, { attributes: true, attributeFilter: ['data-active', 'data-open'] }),
  );

  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    window.removeEventListener('resize', onResize);
    window.removeEventListener('scroll', start);
    window.removeEventListener('pointermove', onPointer);
    document.removeEventListener('visibilitychange', onVisibility);
    views.forEach(({ scene, canvas }) => {
      canvas.remove();
      scene.traverse((o) => {
        o.geometry?.dispose();
        o.material?.uniforms?.uScript?.value.dispose();
        o.material?.dispose();
      });
    });
    gold.dispose();
    glow.dispose();
    environment.dispose();
    renderer.dispose();
  };
}
