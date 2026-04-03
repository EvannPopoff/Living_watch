import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

gsap.registerPlugin(ScrollTrigger);

// déclaration des variables pour le modèle, les contrôles et les pièces animées
let watchModel, controls;
let watchMeshes = [];
let originalColors = {};
let handHoursMain, handMinutesMain, handSeconds, balanceWheel, Spiral, Gear, Gear001, Gear002;

// groupe pivot pour isoler les animations globales de la rotation interne du modèle
const watchPivot = new THREE.Group();

// configuration de la scène, de la caméra et du moteur de rendu
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0a0a);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 0, 8);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
document.getElementById('canvas-container').appendChild(renderer.domElement);

// installation de l'éclairage ambiant et des sources directionnelles pour le relief
const light = new THREE.AmbientLight(0xffffff, 2);
scene.add(light);

const sunLight = new THREE.DirectionalLight(0xffffff, 4.0);
sunLight.position.set(5, 10, 7.5);
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight(0xffffff, 2.0);
fillLight.position.set(-5, 2, -5);
scene.add(fillLight);

// gestion dynamique de la taille du rendu lors du redimensionnement de la fenêtre
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// paramétrage des contrôles de caméra, désactivés par défaut durant le scroll
controls = new OrbitControls(camera, renderer.domElement);
controls.enabled = false;
controls.enableDamping = true;
controls.minDistance = 5;
controls.maxDistance = 20;

// initialisation du chargeur gltf avec décompression draco pour la performance
const loader = new GLTFLoader();
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
loader.setDRACOLoader(dracoLoader);

// chargement du fichier 3d et identification des composants internes
loader.load(
    'assets/models/tag_watch_quality_v2.glb',
    (gltf) => {
        watchModel = gltf.scene;
        watchMeshes = [];

        const excludedParts = ["glass", "bezel", "watchCase", "lugsStrap", "caseBezekBack", "balanceWheel", "Spiral", "Gear", "Gear001", "Gear002"];

        // parcours du modèle pour isoler les aiguilles et préparer les maillages animables
        watchModel.traverse(child => {
            const name = child.name;

            if (name === "handHoursMain") handHoursMain = child;
            if (name === "handMinutesMain") handMinutesMain = child;
            if (name === "handSeconds") handSeconds = child;
            if (name === "balanceWheel") balanceWheel = child;
            if (name === "Gear") Gear = child;
            if (name === "Gear001") Gear001 = child;
            if (name === "Gear002") Gear002 = child;

            if (child.isMesh) {
                // gestion de la transparence du verre
                if (name.includes("glass")) {
                    child.material.transparent = true;
                    child.material.opacity = 0.1;
                }
                // isolation des matériaux pour éviter les conflits de couleur lors du changement
                else if (!excludedParts.some(part => name.includes(part))) {
                    child.material = child.material.clone();
                    watchMeshes.push(child);
                }
            }
        });

        // capture des couleurs par défaut pour permettre le reset automatique
        const getHex = (partName) => {
            let color = "#ffffff";
            const obj = watchModel.getObjectByName(partName);
            if (obj) {
                obj.traverse(c => {
                    if (c.isMesh && c.material.color) color = "#" + c.material.color.getHexString();
                });
            }
            return color;
        };
        originalColors = {
            dial: getHex('dial'),
            case: getHex('watchCase'),
            bezel: getHex('bezel')
        };

        // calcul du centre de l'objet et correction de son orientation initiale
        const box = new THREE.Box3().setFromObject(watchModel);
        watchModel.position.sub(box.getCenter(new THREE.Vector3()));
        watchModel.rotation.y = Math.PI / 2;

        watchPivot.add(watchModel);
        scene.add(watchPivot);

        setupScrollStorytelling();
        initSimpleUI();
    }
);

// liaison des sélecteurs de couleur html avec les fonctions de modification 3d
function initSimpleUI() {
    document.getElementById('p-dial').addEventListener('input', (e) => changeWatchPartColor('dial', e.target.value));
    document.getElementById('p-case').addEventListener('input', (e) => changeWatchPartColor('watchCase', e.target.value));
    document.getElementById('p-bezel').addEventListener('input', (e) => changeWatchPartColor('bezel', e.target.value));
}

// mise à jour de la couleur d'une pièce avec clonage du matériau pour l'isolation
function changeWatchPartColor(partName, color) {
    const root = watchModel.getObjectByName(partName);
    if (!root) return;

    root.traverse((child) => {
        if (child.isMesh && child.material) {
            if (!child.material._isCloned) {
                child.material = child.material.clone();
                child.material._isCloned = true;
            }
            child.material.color.set(color);
        }
    });
}

// calcul et tweening de la rotation des aiguilles selon une heure cible dans la timeline
function animateHandsTo(timeline, hour, minute, startTime) {
    const totalMinutes = (hour * 60) + minute;
    const angleMinutes = -(totalMinutes / 60) * Math.PI * 2 + Math.PI;
    const h = hour + (minute / 60);
    const angleHours = -(h / 12) * Math.PI * 2 + Math.PI;

    if (handHoursMain) timeline.to(handHoursMain.rotation, { x: angleHours, duration: 0.15 }, startTime);
    if (handMinutesMain) timeline.to(handMinutesMain.rotation, { x: angleMinutes, duration: 0.15 }, startTime);
}

// animation groupée des propriétés physiques des matériaux (couleur, rugosité, métal)
function animateMaterials(timeline, colorHex, roughness, metalness, startTime) {
    const targetColor = new THREE.Color(colorHex);
    watchMeshes.forEach(mesh => {
        timeline.to(mesh.material.color, { r: targetColor.r, g: targetColor.g, b: targetColor.b, duration: 0.15 }, startTime);
        timeline.to(mesh.material, { roughness: roughness, metalness: metalness, duration: 0.15 }, startTime);
    });
}

// création de la timeline principale pilotée par le défilement de la page
function setupScrollStorytelling() {
    const sections = gsap.utils.toArray(".step");

    // état initial forcé avant la création de la timeline (évite le "saut" à progress=0)
    gsap.set(camera.position, { x: 0, y: 0, z: 2 });
    gsap.set(watchPivot.rotation, { x: 0, y: -0.2, z: 0 });
    gsap.set(watchPivot.position, { x: 3.90, y: 0, z: 0 });

    const timeLine = gsap.timeline({
        scrollTrigger: {
            trigger: "#scroll-wrapper",
            start: "top top", end: "bottom bottom",
            scrub: 1.5, snap: 1 / (sections.length - 1),
            onUpdate: (self) => {
                // activation des contrôles orbitaux uniquement en fin de parcours
                if (self.progress < 0.95) {
                    if (controls.enabled) { controls.enabled = false; controls.reset(); }
                } else { controls.enabled = true; }
            }
        }
    });

    // remise à zéro des couleurs lors de l'entrée dans la zone de configuration
    ScrollTrigger.create({
        trigger: ".step--config",
        start: "top center",
        onEnter: () => {
            changeWatchPartColor('dial', originalColors.dial);
            changeWatchPartColor('watchCase', originalColors.case);
            changeWatchPartColor('bezel', originalColors.bezel);

            document.getElementById('p-dial').value = originalColors.dial;
            document.getElementById('p-case').value = originalColors.case;
            document.getElementById('p-bezel').value = originalColors.bezel;
        }
    });

    // définition des étapes d'animation pour chaque section du storytelling
    timeLine.to(watchPivot.position, { x: 3.90, y: 0, z: 0, duration: 0.1 }, 0.1);
    timeLine.to(watchPivot.rotation, { x: -1.5, y: 4, z: 1, duration: 0.15 }, 0.2);
    timeLine.to(camera.position, { x: 8, y: 0, z: 10, duration: 0.15 }, 0.2);
    animateMaterials(timeLine, "#F4A261", 0.10, 1.00, 0.1);
    animateHandsTo(timeLine, 6, 0, 0.2);

    timeLine.to(watchPivot.rotation, { x: 10, y: -4, z: 0, duration: 0.15 }, 0.4);
    timeLine.to(camera.position, { x: 0, y: 0, z: 0, duration: 0.15 }, 0.4);
    animateMaterials(timeLine, "#E8F4F8", 0.02, 0.95, 0.25);
    animateHandsTo(timeLine, 12, 0, 0.4);

    timeLine.to(watchPivot.rotation, { x: 0, y: -0.2, z: 0, duration: 0.15 }, 0.6);
    timeLine.to(camera.position, { x: 0, y: 0, z: 2, duration: 0.15 }, 0.6);
    animateMaterials(timeLine, "#F2D7D5", 0.30, 0.90, 0.45);
    animateHandsTo(timeLine, 18, 0, 0.6);

    timeLine.to(camera.position, { x: 0, y: 0, z: 2, duration: 0.15 }, 0.8);
    animateMaterials(timeLine, "#1F1F1F", 0.90, 0.05, 0.65);
    animateHandsTo(timeLine, 24, 0, 0.8);

    timeLine.to(watchPivot.position, { x: 4, y: 0, z: 0, duration: 0.15 }, 0.95);
    timeLine.to(camera.position, { x: 0, y: 0, z: 7, duration: 0.15 }, 0.95);
}

// boucle de rendu gérant le mouvement perpétuel et le temps réel
function animate() {
    requestAnimationFrame(animate);
    const now = new Date();
    const s = now.getSeconds() + now.getMilliseconds() / 1000;

    // rotation perpétuelle de l'aiguille des secondes
    if (handSeconds) handSeconds.rotation.x = -(s / 60) * Math.PI * 2 + Math.PI;

    // mise à jour des engrenages pour simuler le mouvement mécanique interne
    if (balanceWheel) balanceWheel.rotation.x += -0.05;
    if (Spiral) Spiral.rotation.x += -0.05;
    if (Gear) Gear.rotation.x += -0.05;
    if (Gear001) Gear001.rotation.x += 0.05;
    if (Gear002) Gear002.rotation.x += -0.05;

    // synchronisation des aiguilles avec l'heure réelle lors de l'interaction finale
    if (controls.enabled) {
        controls.update();
        const m = now.getMinutes();
        if (handMinutesMain) handMinutesMain.rotation.x = -(m / 60) * Math.PI * 2 + Math.PI;
        const h = now.getHours() % 12 + m / 60;
        if (handHoursMain) handHoursMain.rotation.x = -(h / 12) * Math.PI * 2 + Math.PI;
    }
    renderer.render(scene, camera);
}
animate();