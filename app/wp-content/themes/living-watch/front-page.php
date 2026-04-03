<?php get_header(); ?>

<div class="grain"></div>

<div id="canvas-container"></div>

<div class="scroll-indicator">
    <span>SCROLL</span>
    <div class="scroll-line"></div>
</div>

<div class="logo">
    <span class="logo-brand">Living Watch</span>
    <span class="logo-model">Evann POPOFF</span>
</div>

<div id="scroll-wrapper">

    <section class="step step--intro">
        <div class="step__content step__content--intro">
            <p class="step__eyebrow">TAG HEUER CARRERA · CARBON</p>
            <h1 class="step__title step__title--hero">Le temps<br><em>ne s'écoule pas.</em></h1>
            <p class="step__sub">Il se vit.</p>
        </div>
    </section>

    <section class="step step--sunrise">
        <div class="step__content step__content--right">
            <p class="step__time">06 : 00</p>
            <div class="step__divider"></div>
            <h2 class="step__title">Lever<br>de soleil</h2>
            <p class="step__desc">Or chaud sur le Mont-Blanc.<br>La lumière naissante révèle<br>chaque détail du cadran.</p>
        </div>
    </section>

    <section class="step step--zenith">
        <div class="step__content step__content--left">
            <p class="step__time">12 : 00</p>
            <div class="step__divider"></div>
            <h2 class="step__title">Zénith</h2>
            <p class="step__desc">Acier poli sous la clarté<br>absolue du midi.<br>Précision sans compromis.</p>
        </div>
    </section>

    <section class="step step--sunset">
        <div class="step__content step__content--right">
            <p class="step__time">18 : 00</p>
            <div class="step__divider"></div>
            <h2 class="step__title">Crépuscule</h2>
            <p class="step__desc">Or rose des Alpes.<br>La lumière décline,<br>la montre s'embrase.</p>
        </div>
    </section>

    <section class="step step--night">
        <div class="step__content step__content--center">
            <p class="step__time">00 : 00</p>
            <div class="step__divider"></div>
            <h2 class="step__title">Nuit<br>profonde</h2>
            <p class="step__desc">Céramique noire de Genève.<br>Le silence de minuit.</p>
        </div>
    </section>

<section class="step step--config">
    <div class="step__content step__content--config">
        <p class="step__eyebrow">Personnalisation</p>
        <h2 class="step__title">Votre<br><em>signature</em></h2>
        <p class="step__desc">Configurez votre Carrera.</p>

        <div id="customizer-ui">
            <div class="control-row">
                <label class="control-label">CADRAN</label>
                <input type="color" id="p-dial" class="color-input" value="#000000">
            </div>
            <div class="control-row">
                <label class="control-label">BOÎTIER</label>
                <input type="color" id="p-case" class="color-input" value="#ffffff">
            </div>
            <div class="control-row">
                <label class="control-label">LUNETTE</label>
                <input type="color" id="p-bezel" class="color-input" value="#ffffff">
            </div>
            
            <button id="save-config-btn" class="step__cta">
                GÉNÉRER LE LIEN →
            </button>
        </div>
    </div>
</section>

</div>

<script type="importmap">
{
    "imports": {
        "three": "https://cdn.jsdelivr.net/npm/three@0.150.1/build/three.module.js",
        "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.150.1/examples/jsm/"
    }
}
</script>

<?php get_footer(); ?>