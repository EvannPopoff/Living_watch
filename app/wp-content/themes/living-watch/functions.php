<?php
// 1. Support du thème (Titre automatique, images à la une, etc.)
function lw_setup_theme() {
    add_theme_support('title-tag');
    add_theme_support('post-thumbnails');
}
add_action('after_setup_theme', 'lw_setup_theme');

// 2. Chargement des CSS et JS
function lw_register_assets() {
    // Ton CSS principal
    wp_enqueue_style('lw-main-style', get_stylesheet_uri());
    wp_enqueue_style('lw-custom-css', get_template_directory_uri() . '/assets/css/style.css');

    // On prépare le chargement de Three.js (On verra plus tard pour l'import de ton main.js)
    // Pour l'instant, on ne charge rien pour ne pas avoir d'erreurs
}
add_action('wp_enqueue_scripts', 'lw_register_assets');

// 3. Ton CPT Montres (celui qu'on a fait avant)
function lw_register_post_types() {
    // ... (garde le code du CPT Montres ici)
}
add_action('init', 'lw_register_post_types');