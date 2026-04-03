import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

gsap.registerPlugin(ScrollTrigger);

// déclaration des variables pour manipuler le modèle et ses composants
let watchModel, controls;
let watchMeshes = [];
let handHours, handMinutes, handHoursMain, handMinutesMain, handSeconds, balanceWheel, Spiral, Gear, Gear001, Gear002;

// création des groupes et de la scène de base
const watchPivot = new THREE.Group();
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0a0a);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 0, 8);

// réglages du rendu avec gestion de l'exposition et de l'espace couleur
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
document.getElementById('canvas-container').appendChild(renderer.domElement);

// mise en place de l'éclairage studio (ambiante et directionnelle)
const light = new THREE.AmbientLight(0xffffff, 2);
scene.add(light);

const sunLight = new THREE.DirectionalLight(0xffffff, 4.0);
sunLight.position.set(5, 10, 7.5);
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight(0xffffff, 2.0);
fillLight.position.set(-5, 2, -5);
scene.add(fillLight);

// gestion du redimensionnement de la fenêtre pour garder le bon aspect ratio
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// configuration des contrôles d'orbite (désactivés par défaut pendant le scroll)
controls = new OrbitControls(camera, renderer.domElement);
controls.enabled = false;
controls.enableDamping = true;
controls.minDistance = 10;
controls.maxDistance = 20;

// initialisation du chargeur gltf avec le décodeur draco pour les modèles compressés
const loader = new GLTFLoader();
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
loader.setDRACOLoader(dracoLoader);

// chargement du modèle 3d et traitement des composants
loader.load(
    'wp-content/themes/living-watch/assets/models/tag_watch_quality_v2.glb',
    (gltf) => {
        watchModel = gltf.scene;
        watchMeshes = [];

        const excludedParts = ["glass", "bezel", "watchCase", "lugsStrap", "caseBezekBack", "balanceWheel", "Spiral", "Gear", "Gear001", "Gear002"];

        // parcours du modèle pour identifier les aiguilles et isoler les matériaux
        watchModel.traverse(child => {
            const name = child.name;

            if (name === "handHoursMain") handHoursMain = child;
            if (name === "handMinutesMain") handMinutesMain = child;
            if (name === "handSeconds") handSeconds = child;
            if (name === "handHours") handHours = child;
            if (name === "handMinutes") handMinutes = child;
            if (name === "balanceWheel") balanceWheel = child;
            if (name === "Spiral") Spiral = child;
            if (name === "Gear") Gear = child;
            if (name === "Gear001") Gear001 = child;
            if (name === "Gear002") Gear002 = child;

            if (child.isMesh) {
                // application de la transparence sur les vitres
                if (name.includes("glass")) {
                    child.material.transparent = true;
                    child.material.opacity = 0.1;
                }
                // clonage des matériaux pour permettre une personnalisation individuelle
                else if (!excludedParts.some(part => name.includes(part))) {
                    child.material = child.material.clone();
                    watchMeshes.push(child);
                }
            }
        });

        // calcul du centrage automatique du modèle dans le pivot
        const box = new THREE.Box3().setFromObject(watchModel);
        const center = box.getCenter(new THREE.Vector3());
        watchModel.position.sub(center);
        watchModel.rotation.y = Math.PI / 2;

        watchPivot.add(watchModel);
        scene.add(watchPivot);

        setupScrollStorytelling();
        initUI();
        loadSavedConfig();
    }
);

// gestion des sélecteurs de couleur et du bouton de sauvegarde
function initUI() {
    document.getElementById('p-dial')?.addEventListener('input', (e) => changeWatchPartColor('dial', e.target.value));
    document.getElementById('p-case')?.addEventListener('input', (e) => changeWatchPartColor('watchCase', e.target.value));
    document.getElementById('p-bezel')?.addEventListener('input', (e) => changeWatchPartColor('bezel', e.target.value));

    const saveBtn = document.getElementById('save-config-btn');
    if (saveBtn) {
        saveBtn.addEventListener('click', saveCurrentConfig);
    }
}

// récupération des couleurs actuelles et envoi vers l'api wordpress (post)
async function saveCurrentConfig() {
    if (!watchModel) return;

    // extraction sécurisée de l'hexadécimal de chaque composant
    const getHex = (partName) => {
        const root = watchModel.getObjectByName(partName);
        let color = "#ffffff";
        if (root) {
            root.traverse((child) => {
                if (child.isMesh && child.material && child.material.color) {
                    color = "#" + child.material.color.getHexString();
                }
            });
        }
        return color;
    };

    const colors = {
        dial: getHex('dial'),
        case: getHex('watchCase'),
        bezel: getHex('bezel')
    };

    try {
        // requête vers le endpoint personnalisé pour créer un nouveau post de config
        const res = await fetch(window.location.origin + '/wp-json/watch-api/v1/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ colors })
        });

        const data = await res.json();

        if (data.slug) {
            const link = window.location.origin + "/?config=" + data.slug;
            alert("Configuration enregistrée !\nLien : " + link);
        } else {
            alert("Erreur lors de la génération du lien.");
        }
    } catch (err) {
        alert("Impossible de contacter le serveur.");
    }
}

// mise à jour dynamique de la couleur sur une pièce précise (gestion des groupes incluse)
function changeWatchPartColor(partName, color) {
    if (!watchModel) return;

    const rootObject = watchModel.getObjectByName(partName);
    if (!rootObject) return;

    rootObject.traverse((child) => {
        if (child.isMesh && child.material) {
            if (!child.material._isCloned) {
                child.material = child.material.clone();
                child.material._isCloned = true;
            }
            child.material.color.set(color);
        }
    });
}

// récupération et application d'une configuration sauvegardée via l'url
async function loadSavedConfig() {
    const params = new URLSearchParams(window.location.search);
    const slug = params.get('config');

    if (slug) {
        // désactivation du scroll gsap et nettoyage de l'interface pour le mode partage
        ScrollTrigger.getAll().forEach(st => st.kill());

        document.body.style.overflow = 'hidden';
        const steps = document.querySelectorAll('.step:not(.step--config)');
        steps.forEach(step => step.style.display = 'none');

        // état forcé de la caméra et de la montre pour le mode configurateur
        gsap.set(watchPivot.position, { x: 8, y: 0, z: 0 });
        gsap.set(camera.position, { x: 0, y: 0, z: 7 });

        // activation et ciblage précis des contrôles sur le nouvel emplacement de la montre
        if (controls) {
            controls.enabled = true;
            controls.target.set(4, 0, 0);
            controls.update();
        }

        try {
            // appel à l'api wordpress pour récupérer les données acf du post correspondant
            const res = await fetch(`/wp-json/wp/v2/watch_config?slug=${slug}`);
            const data = await res.json();
            if (data.length > 0) {
                const acf = data[0].acf;
                if (acf.dial_color) changeWatchPartColor('dial', acf.dial_color);
                if (acf.case_color) changeWatchPartColor('watchCase', acf.case_color);
                if (acf.bezel_color) changeWatchPartColor('bezel', acf.bezel_color);
            }
        } catch (err) {
            // gestion silencieuse de l'erreur réseau
        }
    }
}

// tweening des propriétés des matériaux (couleur, rugosité, métal)
function animateMaterials(timeline, colorHex, roughness, metalness, startTime) {
    const targetColor = new THREE.Color(colorHex);
    watchMeshes.forEach(mesh => {
        timeline.to(mesh.material.color, { r: targetColor.r, g: targetColor.g, b: targetColor.b, duration: 0.15 }, startTime);
        timeline.to(mesh.material, { roughness: roughness, metalness: metalness, duration: 0.15 }, startTime);
    });
}

// calcul de la rotation des aiguilles selon l'heure et la minute cible
function animateHandsTo(timeline, hour, minute, startTime) {
    const totalMinutes = (hour * 60) + minute;
    const angleMinutes = -(totalMinutes / 60) * Math.PI * 2 + Math.PI;
    const h = hour + (minute / 60);
    const angleHours = -(h / 12) * Math.PI * 2 + Math.PI;

    if (handHoursMain) timeline.to(handHoursMain.rotation, { x: angleHours, duration: 0.15 }, startTime);
    if (handMinutesMain) timeline.to(handMinutesMain.rotation, { x: angleMinutes, duration: 0.15 }, startTime);
}

// configuration de la timeline globale liée au défilement de la page
function setupScrollStorytelling() {
    const sections = gsap.utils.toArray(".step");

    // état initial forcé avant la création de la timeline (évite le "saut" à progress=0)
    gsap.set(camera.position, { x: 0, y: 0, z: 2 });
    gsap.set(watchPivot.rotation, { x: 0, y: -0.2, z: 0 });
    gsap.set(watchPivot.position, { x: 3.90, y: 0, z: 0 });

    if (handHoursMain) gsap.set(handHoursMain.rotation, { x: Math.PI });
    if (handMinutesMain) gsap.set(handMinutesMain.rotation, { x: Math.PI });

    const timeLine = gsap.timeline({
        scrollTrigger: {
            trigger: "#scroll-wrapper",
            start: "top top", end: "bottom bottom",
            scrub: 1.5, snap: 1 / (sections.length - 1),
            onUpdate: (self) => {
                // bascule entre le mode cinématique et le mode interaction utilisateur
                if (self.progress < 0.95) {
                    if (controls.enabled) { controls.enabled = false; controls.reset(); }
                } else { controls.enabled = true; }
            }
        }
    });

    // séquence d'animations de la montre en fonction du scroll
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

// boucle de rendu pour les animations continues (trotteuse et mécanismes)
function animate() {
    requestAnimationFrame(animate);
    const now = new Date();
    const s = now.getSeconds() + now.getMilliseconds() / 1000;

    // rotation perpétuelle de l'aiguille des secondes
    if (handSeconds) handSeconds.rotation.x = -(s / 60) * Math.PI * 2 + Math.PI;

    // mise à jour des engrenages pour donner vie au mouvement horloger
    if (balanceWheel) balanceWheel.rotation.x += -0.05;
    if (Spiral) Spiral.rotation.x += -0.05;
    if (Gear) Gear.rotation.x += -0.05;
    if (Gear001) Gear001.rotation.x += 0.05;
    if (Gear002) Gear002.rotation.x += -0.05;

    // synchronisation des aiguilles avec l'heure réelle uniquement si les contrôles sont actifs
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