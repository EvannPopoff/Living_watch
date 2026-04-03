<?php
function living_watch_setup() {
    // chargement de la feuille de style principale du thème
    wp_enqueue_style('main-style', get_stylesheet_uri());

    // inclusion de la bibliothèque gsap et du plugin scrolltrigger pour les animations au défilement
    wp_enqueue_script('gsap', 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js', array(), null, true);
    wp_enqueue_script('gsap-st', 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/ScrollTrigger.min.js', array('gsap'), null, true);

    // chargement du script principal de la montre situé dans le dossier js
    wp_enqueue_script('watch-main', get_template_directory_uri() . '/js/main.js', array(), null, true);
}
add_action('wp_enqueue_scripts', 'living_watch_setup');

// injection de l'attribut type module pour permettre l'importation de bibliothèques dans le js
add_filter('script_loader_tag', function($tag, $handle, $src) {
    if ('watch-main' !== $handle) return $tag;
    return '<script type="module" src="' . esc_url($src) . '"></script>';
}, 10, 3);

// initialisation d'un point d'entrée personnalisé dans l'api rest de wordpress
add_action('rest_api_init', function () {
    register_rest_route('watch-api/v1', '/save', [
        'methods' => 'POST',
        'callback' => 'api_save_watch_config',
        'permission_callback' => '__return_true' 
    ]);
});

// traitement des données de configuration envoyées par la scène 3d
function api_save_watch_config($request) {
    $params = $request->get_json_params();
    $colors = $params['colors'];

    // création d'un nouvel article dans le custom post type avec un titre horodaté
    $post_id = wp_insert_post([
        'post_type'   => 'watch_config',
        'post_title'  => 'Montre créée le ' . date('d/m/Y H:i'),
        'post_status' => 'publish',
    ]);

    if ($post_id) {
        // mise à jour des champs acf avec les codes couleurs reçus du configurateur
        update_field('dial_color', $colors['dial'], $post_id);
        update_field('case_color', $colors['case'], $post_id);
        update_field('bezel_color', $colors['bezel'], $post_id);

        // renvoi du slug unique vers le frontend pour générer l'url de partage
        return ['slug' => get_post_field('post_name', $post_id)];
    }
    return new WP_Error('error', 'Erreur de sauvegarde', ['status' => 500]);
}

// redirection automatique des pages de contenu vers le configurateur de la page d'accueil
add_action('template_redirect', function() {
    // vérification si l'utilisateur tente d'accéder à une vue isolée du post type
    if (is_singular('watch_config')) {
        // récupération de l'identifiant textuel de la configuration
        $slug = get_post_field('post_name', get_queried_object_id());
        
        // redirection vers l'accueil en passant le slug comme paramètre d'url
        wp_redirect(home_url('/?config=' . $slug));
        exit;
    }
});