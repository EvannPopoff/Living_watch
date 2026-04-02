import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

gsap.registerPlugin(ScrollTrigger);

let scene, camera, renderer, watchModel, controls;
let hourHand, minuteHand, secondHand;

function init() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a0a);

    camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 0, 10);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    document.getElementById('canvas-container').appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xffffff, 1.8);
    scene.add(ambientLight);

    controls = new OrbitControls(camera, renderer.domElement);
    controls.enabled = false;
    controls.enableDamping = true;
    controls.enableZoom = false;

    loadModel();
    setupResize();
}

function loadModel() {
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
    const loader = new GLTFLoader();
    loader.setDRACOLoader(dracoLoader);

    loader.load('assets/models/tag_watch_quality_v2.glb', (gltf) => {
        watchModel = gltf.scene;
        const box = new THREE.Box3().setFromObject(watchModel);
        const center = box.getCenter(new THREE.Vector3());
        watchModel.position.sub(center);

        hourHand = watchModel.getObjectByName('mainHours');
        minuteHand = watchModel.getObjectByName('mainMinutes');
        secondHand = watchModel.getObjectByName('handSeconds');

        scene.add(watchModel);
        setupScrollStorytelling();
    });
}

function setupScrollStorytelling() {
    const sections = gsap.utils.toArray(".step");
    const container = document.getElementById('canvas-container');
    const placeholder = document.getElementById('watch-placeholder');

    // TIMELINE PRINCIPALE AVEC AIMANT (SNAP)
    const tl = gsap.timeline({
        scrollTrigger: {
            trigger: "#scroll-wrapper",
            start: "top top",
            end: "bottom bottom",
            scrub: 1,
            // EFFET AIMANT : snapTo 1/5 (car 6 sections = 5 intervalles)
            snap: {
                snapTo: 1 / (sections.length - 1),
                duration: { min: 0.2, max: 0.6 },
                delay: 0.1,
                ease: "power1.inOut"
            },
            onUpdate: (self) => {
                if (self.progress > 0.92) {
                    container.classList.add('active-orbit');
                    controls.enabled = true;
                    controls.enableZoom = true;
                } else {
                    container.classList.remove('active-orbit');
                    controls.enabled = false;
                    controls.enableZoom = false;
                }
            }
        }
    });

    // --- TRANSITIONS SELON CDCH 3.1 ---

    // 06h (Position vers 20% du scroll)
    tl.to(camera.position, { x: 1, y: 0.5, z: 6, duration: 2 }, 0.2);
    animateMaterials(tl, "#F4A261", 0.10, 1.0, 0.2);

    // 12h (Position vers 40%)
    tl.to(camera.position, { x: -4, y: 1, z: 4.5, duration: 2 }, 0.4);
    animateMaterials(tl, "#E8F4F8", 0.02, 0.95, 0.4);

    // 18h (Position vers 60%)
    tl.to(camera.position, { x: 2, y: -2, z: 5, duration: 2 }, 0.6);
    animateMaterials(tl, "#F2D7D5", 0.30, 0.90, 0.6);

    // 00h (Position vers 80%)
    tl.to(camera.position, { x: 0, y: 0, z: 12, duration: 2 }, 0.8);
    animateMaterials(tl, "#1F1F1F", 0.90, 0.05, 0.8);

    // ATTERRISSAGE DANS LE CADRE (De 90% à 100%)
    tl.to(container, {
        top: () => placeholder.getBoundingClientRect().top,
        left: () => placeholder.getBoundingClientRect().left,
        width: () => placeholder.offsetWidth,
        height: () => placeholder.offsetHeight,
        duration: 2,
        ease: "power2.inOut",
        onUpdate: () => {
            camera.aspect = container.offsetWidth / container.offsetHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(container.offsetWidth, container.offsetHeight);
        }
    }, 0.92);
}

function animateMaterials(timeline, hex, rough, metal, start) {
    const col = new THREE.Color(hex);
    watchModel.traverse((child) => {
        if (child.isMesh) {
            timeline.to(child.material.color, { r: col.r, g: col.g, b: col.b, duration: 2 }, start);
            timeline.to(child.material, { roughness: rough, metalness: metal, duration: 2 }, start);
        }
    });
}

function updateClock() {
    if (!watchModel) return;
    const now = new Date();
    const h = now.getHours() % 12, m = now.getMinutes(), s = now.getSeconds();
    if (hourHand) hourHand.rotation.y = -((h + m / 60) * (Math.PI * 2) / 12);
    if (minuteHand) minuteHand.rotation.y = -((m + s / 60) * (Math.PI * 2) / 60);
    if (secondHand) secondHand.rotation.y = -(s * (Math.PI * 2) / 60);
}

function animate() {
    requestAnimationFrame(animate);
    if (controls.enabled) controls.update();
    updateClock();
    renderer.render(scene, camera);
}

function setupResize() {
    window.addEventListener('resize', () => {
        const c = document.getElementById('canvas-container');
        camera.aspect = c.offsetWidth / c.offsetHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(c.offsetWidth, c.offsetHeight);
    });
}

init();
animate();