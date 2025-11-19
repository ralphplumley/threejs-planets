import * as THREE from "three";

import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

// ====== Basic Setup ======
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.set(6, 6, 8);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// ====== Bloom / Postprocessing ======
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  1.5,
  0.4,
  0.0
);
composer.addPass(bloomPass);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

// ====== Lights ======
scene.add(new THREE.PointLight(0xffffff, 3).position.set(5, 5, 5));
scene.add(new THREE.DirectionalLight(0xffffff, 1.5).position.set(-3, 4, 5));
scene.add(new THREE.AmbientLight(0xffffff, 0.4));

// ====== Sun ======
const sun = new THREE.Mesh(
  new THREE.SphereGeometry(1.2, 32, 32),
  new THREE.MeshStandardMaterial({
    color: 0xffdd33,
    emissive: 0xffaa00,
    emissiveIntensity: 0.5,
    roughness: 0.1,
    metalness: 0.1
  })
);
scene.add(sun);

// ====== Planet Orbit Config ======
const orbitRadii = [2.0, 3.0, 4.0, 5.0];

// Real orbital periods (days)
const orbitalPeriods = [88, 225, 365, 687];

// Compute days since Jan 1, 2025
const now = new Date();
const yearStart = new Date(now.getFullYear(), 0, 1);
const msPerDay = 1000 * 60 * 60 * 24;
const daysSinceEpoch = (now - yearStart) / msPerDay;

// Scale animation speed based on real-world period ratios
const earthBaseSpeed = 0.00025;
const orbitSpeeds = orbitalPeriods.map(
  (period) => earthBaseSpeed * (365 / period)
);

const orbitPivots = [];
const planetGeometry = new THREE.SphereGeometry(0.2, 16, 16);

let thirdOrbitPlanet = null;
let earthAngle = 0;

// ====== Create Rings + Planets ======
orbitRadii.forEach((radius, i) => {

  // 1. Flat-style 2D ring
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.03, 18, 200),
    new THREE.MeshBasicMaterial({
      color: 0xa0211b,
      side: THREE.DoubleSide
    })
  );
  ring.rotation.x = Math.PI / 2;
  scene.add(ring);

  // 2. Orbit pivot
  const pivot = new THREE.Object3D();
  scene.add(pivot);
  orbitPivots.push(pivot);

  // 3. Compute real-ish starting angle
  const period = orbitalPeriods[i];
  const angle = (2 * Math.PI * (daysSinceEpoch / period)) % (2 * Math.PI);

  if (i === 2) earthAngle = angle;

  // 4. Planet mesh
  const planetMaterial = new THREE.MeshStandardMaterial({
    color: i === 2 ? 0x70bbea : 0xe83600
  });

  const planet = new THREE.Mesh(planetGeometry, planetMaterial);

  // Position the planet based on angle
  planet.position.set(
    Math.cos(angle) * radius,
    0,
    Math.sin(angle) * radius
  );

  pivot.add(planet);

  if (i === 2) thirdOrbitPlanet = planet;
});

// ====== Pink Semi-Circle Track (starting at Earth) ======
const pinkOuterRadius = orbitRadii[2] + 0.8;
const startAngle = earthAngle;
const endAngle = startAngle + Math.PI * 0.9;

const pinkPoints = [];
const pinkSegments = 100;

for (let i = 0; i <= pinkSegments; i++) {
  const t = startAngle + ((endAngle - startAngle) * i) / pinkSegments;

  const r = THREE.MathUtils.lerp(
    orbitRadii[2],
    pinkOuterRadius,
    i / pinkSegments
  );

  pinkPoints.push(
    new THREE.Vector3(Math.cos(t) * r, 0, Math.sin(t) * r)
  );
}

const pinkCurve = new THREE.CatmullRomCurve3(pinkPoints);

const pinkTrack = new THREE.Mesh(
  new THREE.TubeGeometry(pinkCurve, 300, 0.02, 16, false),
  new THREE.MeshStandardMaterial({
    color: 0xff55cc,
    emissive: 0xff55cc,
    emissiveIntensity: 1.4,
    metalness: 0.0,
    roughness: 0.3
  })
);

scene.add(pinkTrack);

// ====== Triangle that rides the pink track ======
const triShape = new THREE.Shape();
triShape.moveTo(0, 0.45);
triShape.lineTo(-0.35, -0.2);
triShape.lineTo(0.35, -0.2);
triShape.lineTo(0, 0.45);

const triangleGeometry = new THREE.ShapeGeometry(triShape);
triangleGeometry.rotateX(-Math.PI / 2);

const triangle = new THREE.Mesh(
  triangleGeometry,
  new THREE.MeshStandardMaterial({
    color: 0xffee33,
    metalness: 0.3,
    roughness: 0.4,
    side: THREE.DoubleSide
  })
);
scene.add(triangle);

let triangleT = 0;
const triangleSpeed = 0.0003;

const tmpVec = new THREE.Vector3();

// ====== Resize ======
window.addEventListener("resize", () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
});

// ====== Animation Loop ======
function animate() {
  requestAnimationFrame(animate);

  sun.rotation.y += 0.003;

  // Orbits with realistic proportional speeds
  orbitPivots.forEach((pivot, i) => {
    pivot.rotation.y += orbitSpeeds[i];
  });

  // Move triangle
  triangleT = (triangleT + triangleSpeed) % 1;
  const pos = pinkCurve.getPointAt(triangleT);
  triangle.position.copy(pos);

  if (thirdOrbitPlanet) {
    thirdOrbitPlanet.getWorldPosition(tmpVec);
    triangle.lookAt(tmpVec);
  }

  controls.update();
  composer.render();
}

animate();
