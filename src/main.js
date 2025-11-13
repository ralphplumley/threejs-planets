import * as THREE from "three";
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

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

// ====== Lights ======
const pointLight = new THREE.PointLight(0xffffff, 3);
pointLight.position.set(5, 5, 5);
scene.add(pointLight);

const sunLight = new THREE.DirectionalLight(0xffffff, 1.5);
sunLight.position.set(-3, 4, 5);
scene.add(sunLight);

const ambient = new THREE.AmbientLight(0xffffff, 0.4);
scene.add(ambient);

// ====== Sun (center sphere) ======
const sunRadius = 1.2;

const sunGeometry = new THREE.SphereGeometry(sunRadius, 32, 32);
const sunMaterial = new THREE.MeshStandardMaterial({
  color: 0xffdd33,
  emissive: 0xffaa00,
  emissiveIntensity: 2,
  roughness: 0.4,
  metalness: 0.1,
});
const sun = new THREE.Mesh(sunGeometry, sunMaterial);
scene.add(sun);

// ====== Orbits (rings) + Planets ======
const orbitRadii = [2.0, 3.0, 4.0, 5.0];
const orbitSpeeds = [0.0001, 0.0001, 0.0001, 0.0001];

const orbitPivots = [];
const planetGeometry = new THREE.SphereGeometry(0.2, 16, 16);

// Keep a reference to the planet on the 3rd orbit (index 2)
let thirdOrbitPlanet = null;

orbitRadii.forEach((radius, i) => {
  // Ring
  const ringGeometry = new THREE.TorusGeometry(radius, 0.04, 16, 100);
  const ringMaterial = new THREE.MeshStandardMaterial({
    color: 0xa0211b,
    metalness: 0.1,
    roughness: 0.5,
  });
  const ring = new THREE.Mesh(ringGeometry, ringMaterial);
  ring.rotation.x = Math.PI / 2;
  scene.add(ring);

  // Pivot
  const pivot = new THREE.Object3D();
  scene.add(pivot);
  orbitPivots.push(pivot);

  // Planet
  let planetColor = 0xe83600;
  if (i === 2) planetColor = 0xffdd33;

  const planetMaterial = new THREE.MeshStandardMaterial({ color: planetColor });
  const planet = new THREE.Mesh(planetGeometry, planetMaterial);

  planet.position.set(radius, 0, 0);
  pivot.add(planet);

  if (i === 2) {
    thirdOrbitPlanet = planet;
  }
});

// ====== Pink Semi-Circle Track (around/near the 3rd orbit) ======
const pinkRadius = orbitRadii[2] + 0.4;
const startAngle = -Math.PI * 0.15;
const endAngle = Math.PI * 0.85;

const pinkPoints = [];
const pinkSegments = 100;

for (let i = 0; i <= pinkSegments; i++) {
  const t = startAngle + ((endAngle - startAngle) * i) / pinkSegments;
  const x = Math.cos(t) * pinkRadius;
  const z = Math.sin(t) * pinkRadius;
  pinkPoints.push(new THREE.Vector3(x, 0, z));
}

const pinkCurve = new THREE.CatmullRomCurve3(pinkPoints);
const pinkGeometry = new THREE.TubeGeometry(pinkCurve, 200, 0.06, 8, false);
const pinkMaterial = new THREE.MeshStandardMaterial({
  color: 0xff55cc,
  emissive: 0xff55cc,
  emissiveIntensity: 0.6,
  metalness: 0.4,
  roughness: 0.2,
});
const pinkTrack = new THREE.Mesh(pinkGeometry, pinkMaterial);
scene.add(pinkTrack);

// ====== Flat stubby triangle that rides the pink track ======
const shape = new THREE.Shape();

const tipY = 0.45;     // tip height
const buttY = -0.2;    // back edge Y
const halfBase = 0.35; // half width of back edge

shape.moveTo(0, tipY);              // tip
shape.lineTo(-halfBase, buttY);     // back-left
shape.lineTo(halfBase, buttY);      // back-right
shape.lineTo(0, tipY);              // close

const triangleGeometry = new THREE.ShapeGeometry(shape);
// Lay flat in XZ plane; now tip points along -Z
triangleGeometry.rotateX(-Math.PI / 2);

const triangleMaterial = new THREE.MeshStandardMaterial({
  color: 0xffee33,
  metalness: 0.3,
  roughness: 0.4,
  side: THREE.DoubleSide,
});

const triangle = new THREE.Mesh(triangleGeometry, triangleMaterial);
scene.add(triangle);

// Parameter along [0, 1] for the triangle on the pink curve
let triangleT = 0;
const triangleSpeed = 0.0003;

// Temp vector for world position calculations
const tmpVec = new THREE.Vector3();

// ====== Resize Handling ======
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ====== Animation Loop ======
function animate() {
  requestAnimationFrame(animate);

  // Rotate the sun a bit
  sun.rotation.y += 0.003;

  // Make each planet orbit around the sun
  orbitPivots.forEach((pivot, index) => {
    pivot.rotation.y += orbitSpeeds[index];
  });

  // Move triangle along the pink semi-circle
  triangleT = (triangleT + triangleSpeed) % 1;
  const trianglePos = pinkCurve.getPointAt(triangleT);
  triangle.position.copy(trianglePos);

  // Make triangle always point at the planet on the 3rd orbit
  if (thirdOrbitPlanet) {
    thirdOrbitPlanet.getWorldPosition(tmpVec);
    triangle.lookAt(tmpVec); // no extra rotateY — tip already aligned with -Z
  }

  controls.update();
  renderer.render(scene, camera);
}

animate();
