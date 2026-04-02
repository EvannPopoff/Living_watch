import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

gsap.registerPlugin(ScrollTrigger);

let watchModel, controls;
let watchMeshes = []; // Permet de stocker les maillages animés pour les tweens de matériaux et de les garder en cache
let handHours, handMinutes, handHoursMain, handMinutesMain, handSeconds;

// Configuration de la scène, de la caméra et du rendu
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0a0a);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 0, 10);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.5;
document.getElementById('canvas-container').appendChild(renderer.domElement);

const light = new THREE.AmbientLight(0xffffff, 2);
scene.add(light);

const sunLight = new THREE.DirectionalLight(0xffffff, 4.0);
sunLight.position.set(5, 10, 7.5); // Positionnée en haut à droite, devant
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight(0xffffff, 2.0);
fillLight.position.set(-5, 2, -5); // Derrière à gauche
scene.add(fillLight);

// Taille fenêtre
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});


controls = new OrbitControls(camera, renderer.domElement);
controls.enabled = false;
controls.enableDamping = true;

// Chargement du modèle 3D avec la compression
const loader = new GLTFLoader();
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
loader.setDRACOLoader(dracoLoader);

loader.load(
    'assets/models/tag_watch_quality_v2.glb',
    (gltf) => {
        watchModel = gltf.scene;

        watchMeshes = [];

        const excludedParts = ["glass", "bezel", "watchCase", "lugsStrap", "caseBezekBack"];

        watchModel.traverse(child => {
            if (child.isMesh) {
                const name = child.name;

                if (name.includes("glass")) {
                    child.material.transparent = true;
                    child.material.opacity = 0.2;
                    child.material.roughness = 0;
                }
                else if (excludedParts.some(part => name.includes(part))) {
                }
                else {
                    child.material = child.material.clone();

                    watchMeshes.push(child);
                }
            }
        });

        const box = new THREE.Box3().setFromObject(watchModel);
        const center = box.getCenter(new THREE.Vector3());
        watchModel.position.sub(center);
        scene.add(watchModel);

        setupScrollStorytelling();
    }
);

// Modification des matériaux de la montre en fonction de la section du scroll

function animateMaterials(timeline, colorHex, roughness, metalness, startTime) {
    const targetColor = new THREE.Color(colorHex);
    watchMeshes.forEach(mesh => {
        timeline.to(mesh.material.color, {
            r: targetColor.r,
            g: targetColor.g,
            b: targetColor.b,
            duration: 0.15
        }, startTime);
        timeline.to(mesh.material, {
            roughness: roughness,
            metalness: metalness,
            duration: 0.15
        }, startTime);
    });
}

// Scroll storytelling : animation de la montre en fonction du scroll

function setupScrollStorytelling() {
    const sections = gsap.utils.toArray(".step");

    const timeLine = gsap.timeline({
        scrollTrigger: {
            trigger: "#scroll-wrapper",
            start: "top top",
            end: "bottom bottom",
            scrub: 1.5,
            snap: 1 / (sections.length - 1),
            onUpdate: (self) => {
                if (self.progress < 0.9) {
                    if (controls.enabled) {
                        controls.enabled = false;
                        controls.reset();
                    }
                } else {
                    controls.enabled = true;
                }
            }
        }
    });

    // Position 0 : Face à la montre, légèrement éloigné, pour une vue d'ensemble
    timeLine.set(camera.position, { x: 0, y: 0, z: 8 }, 0);
    timeLine.set(watchModel.rotation, { x: 0, y: 0, z: 0 }, 0);
    timeLine.to(camera.position, { x: 0, y: 0, z: 8, duration: 0.1 }, 0.1); // Reste de face jusqu'à 10% du scroll

    // Section 1 : 6h levé de soleil
    timeLine.to(camera.position, { x: 3.5, y: 0.5, z: 6, duration: 0.15 }, 0.2);
    timeLine.to(watchModel.rotation, { x: 0.1, y: 0.8, z: 0, duration: 0.15 }, 0.2);
    animateMaterials(timeLine, "#F4A261", 0.10, 1.00, 0.2);

    // Section 2 : 12h midi
    timeLine.to(camera.position, { x: -3, y: 0, z: 4.5, duration: 0.15 }, 0.4);
    timeLine.to(watchModel.rotation, { x: 0, y: -Math.PI / 2, z: 0, duration: 0.15 }, 0.4);
    animateMaterials(timeLine, "#E8F4F8", 0.02, 0.95, 0.4);

    // Section 3 : 18h coucher de soleil
    timeLine.to(camera.position, { x: 0, y: -3.5, z: 5.5, duration: 0.15 }, 0.6);
    timeLine.to(watchModel.rotation, { x: -Math.PI, y: 0, z: 0, duration: 0.15 }, 0.6);
    animateMaterials(timeLine, "#F2D7D5", 0.30, 0.90, 0.6);

    // Section 4 : 00h nuit
    timeLine.to(camera.position, { x: -4, y: 0, z: 4, duration: 0.15 }, 0.8);
    timeLine.to(watchModel.rotation, { x: 0, y: -Math.PI / 2, z: 0, duration: 0.15 }, 0.8);
    timeLine.to(watchModel.scale, { x: 0.7, y: 0.7, z: 0.7, duration: 0.15 }, 0.8);
    animateMaterials(timeLine, "#1F1F1F", 0.90, 0.05, 0.8);

    // Section 5 : Retour à la position initiale
    timeLine.to(camera.position, { x: 0, y: 0, z: 8, duration: 0.15 }, 0.95);
    timeLine.to(watchModel.scale, { x: 1, y: 1, z: 1, duration: 0.15 }, 0.95);
    timeLine.to(watchModel.rotation, { x: 0, y: 0, z: 0, duration: 0.15 }, 0.95);
    animateMaterials(timeLine, "#ffffff", 0.50, 0.50, 0.95);
}

// Animations
function animate() {
    requestAnimationFrame(animate);
    if (controls.enabled) controls.update();
    renderer.render(scene, camera);
}
animate();