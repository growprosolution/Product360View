<?php
/**
 * Plugin Name: 360 Sphere Image Viewer
 * Plugin URI:  https://www.menslaveAI.com
 * Description: A custom Elementor widget for creating a 360-degree sphere image viewer with draggable functionality, fullscreen, and microscope mode.
 * Version:     2.0.1
 * Author:      PeterGPT
 * Author URI:  https://www.menslaveAI.com
 * License:     Beta2
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

define( 'GPS_360_VIEWER_PLUGIN_PATH', plugin_dir_path( __FILE__ ) );
define( 'GPS_360_VIEWER_PLUGIN_URL', plugin_dir_url( __FILE__ ) );

/**
 * Register Elementor widget (compatible with older Elementor versions).
 */
function gps_360_viewer_register_widget( $widgets_manager ) {
    static $registered = false;
    if ( $registered ) {
        return;
    }

    require_once GPS_360_VIEWER_PLUGIN_PATH . 'widgets/360-sphere-image-viewer-widget.php';

    if ( method_exists( $widgets_manager, 'register' ) ) {
        // Newer Elementor
        $widgets_manager->register( new \Elementor_360_Sphere_Image_Viewer_Widget() );
    } elseif ( method_exists( $widgets_manager, 'register_widget_type' ) ) {
        // Older Elementor
        $widgets_manager->register_widget_type( new \Elementor_360_Sphere_Image_Viewer_Widget() );
    }

    $registered = true;
}

// Newer Elementor
add_action( 'elementor/widgets/register', 'gps_360_viewer_register_widget' );
// Older Elementor
add_action( 'elementor/widgets/widgets_registered', 'gps_360_viewer_register_widget' );

/**
 * Enqueue frontend assets.
 */
function gps_360_viewer_enqueue_assets() {

    wp_enqueue_style(
        'gps-360-sphere-viewer',
        GPS_360_VIEWER_PLUGIN_URL . 'assets/css/360-sphere-viewer.css',
        array(),
        '2.1.0'
    );

    wp_enqueue_script( 'jquery' );

    wp_enqueue_script(
        'gps-360-sphere-viewer',
        GPS_360_VIEWER_PLUGIN_URL . 'assets/js/360-sphere-viewer.js',
        array( 'jquery' ),
        '2.2.10',
        true
    );
}

add_action( 'wp_enqueue_scripts', 'gps_360_viewer_enqueue_assets' );
add_action( 'elementor/frontend/after_enqueue_scripts', 'gps_360_viewer_enqueue_assets' );
