<?php
if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

class Elementor_360_Sphere_Image_Viewer_Widget extends \Elementor\Widget_Base {

    public function get_name() {
        return '360_sphere_image_viewer';
    }

    public function get_title() {
        return __( '360 Sphere Image Viewer', 'elementor' );
    }

    public function get_icon() {
        return 'fa fa-globe';
    }

    public function get_categories() {
        return [ 'general' ];
    }

    protected function register_controls() {

        /**
         * Main Image Queue
         */
        $this->start_controls_section(
            'main_queue_section',
            [
                'label' => __( 'Main Image Queue', 'elementor' ),
                'tab'   => \Elementor\Controls_Manager::TAB_CONTENT,
            ]
        );

        $this->add_control(
            'main_images',
            [
                'label'   => __( 'Select Images for Main Queue', 'elementor' ),
                'type'    => \Elementor\Controls_Manager::GALLERY,
                'default' => [],
            ]
        );

        $this->end_controls_section();

        /**
         * Top Array Queue
         */
        $this->start_controls_section(
            'top_array_queue_section',
            [
                'label' => __( 'Top Array Queue', 'elementor' ),
                'tab'   => \Elementor\Controls_Manager::TAB_CONTENT,
            ]
        );

        $top_repeater = new \Elementor\Repeater();

        $top_repeater->add_control(
            'array_title',
            [
                'label'   => __( 'Array Title', 'elementor' ),
                'type'    => \Elementor\Controls_Manager::TEXT,
                'default' => __( 'Top Array', 'elementor' ),
            ]
        );

        $top_repeater->add_control(
            'array_index',
            [
                'label'       => __( 'Array #', 'elementor' ),
                'type'        => \Elementor\Controls_Manager::NUMBER,
                'default'     => 1,
                'min'         => 1,
                'max'         => 999,
                'description' => __( 'This is automatically generated', 'elementor' ),
            ]
        );

        $top_repeater->add_control(
            'top_images',
            [
                'label'   => __( 'Select Images for Top Queue', 'elementor' ),
                'type'    => \Elementor\Controls_Manager::GALLERY,
                'default' => [],
            ]
        );

        $this->add_control(
            'top_image_arrays',
            [
                'label'         => __( 'Top Image Arrays', 'elementor' ),
                'type'          => \Elementor\Controls_Manager::REPEATER,
                'fields'        => $top_repeater->get_controls(),
                'default'       => [],
                'title_field'   => '{{{ array_title }}}',
                'prevent_empty' => false,
            ]
        );

        $this->end_controls_section();

        /**
         * Bottom Array Queue
         */
        $this->start_controls_section(
            'bottom_array_queue_section',
            [
                'label' => __( 'Bottom Array Queue', 'elementor' ),
                'tab'   => \Elementor\Controls_Manager::TAB_CONTENT,
            ]
        );

        $bottom_repeater = new \Elementor\Repeater();

        $bottom_repeater->add_control(
            'array_title',
            [
                'label'   => __( 'Array Title', 'elementor' ),
                'type'    => \Elementor\Controls_Manager::TEXT,
                'default' => __( 'Bottom Array', 'elementor' ),
            ]
        );

        $bottom_repeater->add_control(
            'array_index',
            [
                'label'       => __( 'Array #', 'elementor' ),
                'type'        => \Elementor\Controls_Manager::NUMBER,
                'default'     => 1,
                'min'         => 1,
                'max'         => 999,

                'description' => __( 'This is automatically generated', 'elementor' ),
            ]
        );

        $bottom_repeater->add_control(
            'bottom_images',
            [
                'label'   => __( 'Select Images for Bottom Queue', 'elementor' ),
                'type'    => \Elementor\Controls_Manager::GALLERY,
                'default' => [],
            ]
        );

        $this->add_control(
            'bottom_image_arrays',
            [
                'label'         => __( 'Bottom Image Arrays', 'elementor' ),
                'type'          => \Elementor\Controls_Manager::REPEATER,
                'fields'        => $bottom_repeater->get_controls(),
                'default'       => [],
                'title_field'   => '{{{ array_title }}}',
                'prevent_empty' => false,
            ]
        );

        $this->end_controls_section();

        /**
         * Viewer Settings
         */
        $this->start_controls_section(
            'settings_section',
            [
                'label' => __( 'Viewer Settings', 'elementor' ),
                'tab'   => \Elementor\Controls_Manager::TAB_CONTENT,
            ]
        );

        $this->add_control(
            'autoplay_speed',
            [
                'label'   => __( 'Autoplay Speed (ms)', 'elementor' ),
                'type'    => \Elementor\Controls_Manager::SLIDER,
                'default' => [
                    'size' => 300,
                    'unit' => 'ms',
                ],
                'size_units' => [ 'ms' ],
                'range'      => [
                    'ms' => [
                        'min' => 100,
                        'max' => 10000,
                    ],
                ],
            ]
        );

        $this->add_control(
            'resume_autoplay_speed',
            [
                'label'   => __( 'Resume Autoplay Speed (ms)', 'elementor' ),
                'type'    => \Elementor\Controls_Manager::SLIDER,
                'default' => [
                    'size' => 5000,
                    'unit' => 'ms',
                ],
                'size_units' => [ 'ms' ],
                'range'      => [
                    'ms' => [
                        'min' => 500,
                        'max' => 30000,
                    ],
                ],
                'description' => __( 'Time after which autoplay resumes after user interaction.', 'elementor' ),
            ]
        );

        $this->add_control(
            'slide_image_resolution',
            [
                'label'   => __( 'Slide Image Resolution', 'elementor' ),
                'type'    => \Elementor\Controls_Manager::SELECT,
                'options' => [
                    '1024' => '1024 px',
                    '800'  => '800 px',
                    '600'  => '600 px',
                    '400'  => '400 px',
                    '200'  => '200 px',
                ],
                'default' => '1024',
            ]
        );
		
	$this->add_control(
    'fullscreen_image_resolution',
    [
        'label'   => __( 'Fullscreen Image Resolution', 'elementor' ),
        'type'    => \Elementor\Controls_Manager::SELECT,
        'options' => [
            '0'     => __( 'Same as Slide Resolution', 'elementor' ),
            '2048'  => '2048 px',
            '1600'  => '1600 px',
            '1200'  => '1200 px',
            '1024'  => '1024 px',
            '800'   => '800 px',
            '600'   => '600 px',
        ],
        'default'   => '0',
        'condition' => [
            'full_screen' => 'yes',
        ],
    ]
);


        $this->add_control(
            'drag_horizontal_speed',
            [
                'label'   => __( 'Drag Horizontal Speed', 'elementor' ),
                'type'    => \Elementor\Controls_Manager::SLIDER,
                'default' => [
                    'size' => 20,
                    'unit' => 'px',
                ],
                'size_units' => [ 'px', 'em', '%' ],
                'range'      => [
                    'px' => [
                        'min' => 5,
                        'max' => 200,
                    ],
                    'em' => [
                        'min' => 0.5,
                        'max' => 10,
                    ],
                    '%' => [
                        'min' => 1,
                        'max' => 100,
                    ],
                ],
            ]
        );

        $this->add_control(
            'drag_vertical_speed',
            [
                'label'   => __( 'Drag Vertical Speed', 'elementor' ),
                'type'    => \Elementor\Controls_Manager::SLIDER,
                'default' => [
                    'size' => 20,
                    'unit' => 'px',
                ],
                'size_units' => [ 'px', 'em', '%' ],
                'range'      => [
                    'px' => [
                        'min' => 5,
                        'max' => 200,
                    ],
                    'em' => [
                        'min' => 0.5,
                        'max' => 10,
                    ],
                    '%' => [
                        'min' => 1,
                        'max' => 100,
                    ],
                ],
            ]
        );

        $this->add_responsive_control(
            'sliding_width',
            [
                'label'   => __( 'Sliding Width', 'elementor' ),
                'type'    => \Elementor\Controls_Manager::SLIDER,
                'default' => [
                    'size' => 100,
                    'unit' => '%',
                ],
                'size_units' => [ '%', 'em', 'px' ],
                'range'      => [
                    '%' => [
                        'min' => 1,
                        'max' => 100,
                    ],
                    'em' => [
                        'min' => 1,
                        'max' => 10,
                    ],
                    'px' => [
                        'min' => 100,
                        'max' => 2000,
                    ],
                ],
                'selectors' => [
                    '{{WRAPPER}} .gps-viewer-image' => 'width: {{SIZE}}{{UNIT}};',
                ],
            ]
        );

        $this->add_control(
            'reverse_vertical_drag_direction',
            [
                'label'        => __( 'Reverse Vertical Drag Direction', 'elementor' ),
                'type'         => \Elementor\Controls_Manager::SWITCHER,
                'label_on'     => __( 'On', 'elementor' ),
                'label_off'    => __( 'Off', 'elementor' ),
                'return_value' => 'yes',
                'default'      => 'no',
            ]
        );

        $this->add_control(
            'reverse_horizontal_drag_direction',
            [
                'label'        => __( 'Reverse Horizontal Drag Direction', 'elementor' ),
                'type'         => \Elementor\Controls_Manager::SWITCHER,
                'label_on'     => __( 'On', 'elementor' ),
                'label_off'    => __( 'Off', 'elementor' ),
                'return_value' => 'yes',
                'default'      => 'no',
            ]
        );

        $this->add_responsive_control(
            'viewer_height',
            [
                'label'      => __( 'Sliding Height', 'elementor' ),
                'type'       => \Elementor\Controls_Manager::SLIDER,
                'size_units' => [ 'px', 'em', '%' ],
                'default'    => [
                    'size' => 500,
                    'unit' => 'px',
                ],
                'range'      => [
                    'px' => [
                        'min' => 100,
                        'max' => 2000,
                    ],
                    'em' => [
                        'min' => 5,
                        'max' => 100,
                    ],
                    '%' => [
                        'min' => 10,
                        'max' => 100,
                    ],
                ],
                'description' => __( 'Set the height of the image viewer.', 'elementor' ),
            ]
        );

        $this->add_control(
            'microscope_mode',
            [
                'label'        => __( 'Microscope Mode', 'elementor' ),
                'type'         => \Elementor\Controls_Manager::SWITCHER,
                'label_on'     => __( 'On', 'elementor' ),
                'label_off'    => __( 'Off', 'elementor' ),
                'return_value' => 'yes',
                'default'      => 'no',
            ]
        );

        $this->add_control(
            'cyclic_vertical_images',
            [
                'label'        => __( 'Cyclic Vertical Images', 'elementor' ),
                'type'         => \Elementor\Controls_Manager::SWITCHER,
                'label_on'     => __( 'On', 'elementor' ),
                'label_off'    => __( 'Off', 'elementor' ),
                'return_value' => 'yes',
                'default'      => 'yes',
            ]
        );

        $this->add_control(
            'mouse_drag',
            [
                'label'        => __( 'Mouse Drag', 'elementor' ),
                'type'         => \Elementor\Controls_Manager::SWITCHER,
                'label_on'     => __( 'On', 'elementor' ),
                'label_off'    => __( 'Off', 'elementor' ),
                'return_value' => 'yes',
                'default'      => 'yes',
            ]
        );

        $this->add_control(
            'touch_drag',
            [
                'label'        => __( 'Touch Screen Drag', 'elementor' ),
                'type'         => \Elementor\Controls_Manager::SWITCHER,
                'label_on'     => __( 'On', 'elementor' ),
                'label_off'    => __( 'Off', 'elementor' ),
                'return_value' => 'yes',
                'default'      => 'yes',
            ]
        );

        $this->add_control(
            'full_screen',
            [
                'label'        => __( 'Full Screen', 'elementor' ),
                'type'         => \Elementor\Controls_Manager::SWITCHER,
                'label_on'     => __( 'On', 'elementor' ),
                'label_off'    => __( 'Off', 'elementor' ),
                'return_value' => 'yes',
                'default'      => 'yes',
            ]
        );

        $this->add_control(
            'full_screen_image_width',
            [
                'label'      => __( 'Full Screen Image Width', 'elementor' ),
                'type'       => \Elementor\Controls_Manager::SLIDER,
                'size_units' => [ 'px', 'em', '%' ],
                'range'      => [
                    'px' => [
                        'min' => 100,
                        'max' => 3000,
                    ],
                    'em' => [
                        'min' => 10,
                        'max' => 300,
                    ],
                    '%' => [
                        'min' => 10,
                        'max' => 100,
                    ],
                ],
                'description' => __( 'Set the width of the image in fullscreen mode. Height scales proportionally. Leave empty to use 100% of the screen width.', 'elementor' ),
            ]
        );

        // 360 view icon settings (moved here)
        $this->add_control(
            'view_icon_svg',
            [
                'label'   => __( '360 View Icon (SVG / Library)', 'elementor' ),
                'type'    => \Elementor\Controls_Manager::ICONS,
                'default' => [
                    'value'   => 'fas fa-sync-alt',
                    'library' => 'fa-solid',
                ],
            ]
        );

        $this->add_control(
            'view_icon',
            [
                'label'   => __( '360 View Icon (Image Fallback)', 'elementor' ),
                'type'    => \Elementor\Controls_Manager::MEDIA,
                'default' => [
                    'url' => plugin_dir_url( __FILE__ ) . 'images/360deg.png',
                ],
                'description' => __( 'If no SVG icon is selected above, this image will be used.', 'elementor' ),
            ]
        );

        $this->end_controls_section();

        /**
         * Styles
         */
        $this->start_controls_section(
            'styles_section',
            [
                'label' => __( 'Styles', 'elementor' ),
                'tab'   => \Elementor\Controls_Manager::TAB_STYLE,
            ]
        );

        // Heading for normal viewer background
        $this->add_control(
            'viewer_background_heading',
            [
                'label'     => __( 'Normal Viewer Background', 'elementor' ),
                'type'      => \Elementor\Controls_Manager::HEADING,
                'separator' => 'before',
            ]
        );

        // normal viewer background: color / image / gradient
        $this->add_group_control(
            \Elementor\Group_Control_Background::get_type(),
            [
                'name'     => 'viewer_background',
                'label'    => __( 'Normal Viewer Background', 'elementor' ),
                'types'    => [ 'classic', 'gradient' ],
                'selector' => '{{WRAPPER}} .gps-windowed-viewer',
            ]
        );

        // Heading for fullscreen background
        $this->add_control(
            'fullscreen_background_heading',
            [
                'label'     => __( 'Fullscreen Viewer Background', 'elementor' ),
                'type'      => \Elementor\Controls_Manager::HEADING,
                'separator' => 'before',
            ]
        );

        // fullscreen viewer background
        $this->add_group_control(
            \Elementor\Group_Control_Background::get_type(),
            [
                'name'     => 'fullscreen_background',
                'label'    => __( 'Fullscreen Viewer Background', 'elementor' ),
                'types'    => [ 'classic', 'gradient' ],
                'selector' => '{{WRAPPER}} .gps-fullscreen-viewer',
            ]
        );

        $this->add_control(
            'icon_background',
            [
                'label'     => __( '360 Corner Icon Background', 'elementor' ),
                'type'      => \Elementor\Controls_Manager::COLOR,
                'default'   => '#aaaaaa',
                'selectors' => [
                    '{{WRAPPER}} .gps-vector-overlay' => 'background-color: {{VALUE}};',
                ],
            ]
        );

        $this->add_group_control(
            \Elementor\Group_Control_Border::get_type(),
            [
                'name'     => 'icon_border',
                'label'    => __( 'Corner Icon Border', 'elementor' ),
                'selector' => '{{WRAPPER}} .gps-vector-overlay',
            ]
        );

        $this->add_responsive_control(
            'icon_border_radius',
            [
                'label'      => __( 'Corner Icon Border Radius', 'elementor' ),
                'type'       => \Elementor\Controls_Manager::DIMENSIONS,
                'size_units' => [ 'px', '%' ],
                'default'    => [
                    'top'    => '6',
                    'right'  => '6',
                    'bottom' => '6',
                    'left'   => '6',
                    'unit'   => 'px',
                ],
                'selectors'  => [
                    '{{WRAPPER}} .gps-vector-overlay' => 'border-radius: {{TOP}}{{UNIT}} {{RIGHT}}{{UNIT}} {{BOTTOM}}{{UNIT}} {{LEFT}}{{UNIT}};',
                ],
            ]
        );

        $this->add_control(
            'icon_opacity',
            [
                'label'   => __( 'Corner Icon Opacity (%)', 'elementor' ),
                'type'    => \Elementor\Controls_Manager::SLIDER,
                'size_units' => [ '%' ],
                'range'   => [
                    '%' => [
                        'min' => 0,
                        'max' => 100,
                    ],
                ],
                'default' => [
                    'unit' => '%',
                    'size' => 60,
                ],
                'selectors' => [
                    '{{WRAPPER}} .gps-vector-overlay' => 'opacity: {{SIZE}}%;',
                ],
            ]
        );

        $this->add_control(
            'microscope_background',
            [
                'label'   => __( 'Microscope Background', 'elementor' ),
                'type'    => \Elementor\Controls_Manager::COLOR,
                'default' => '#111111',
            ]
        );

        $this->add_control(
            'progress_color',
            [
                'label'   => __( 'Progress Color', 'elementor' ),
                'type'    => \Elementor\Controls_Manager::COLOR,
                'default' => '#00ff00',
            ]
        );

        $this->add_control(
            'progress_background_color',
            [
                'label'   => __( 'Progress Background Color', 'elementor' ),
                'type'    => \Elementor\Controls_Manager::COLOR,
                'default' => '#e6e6e6',
            ]
        );

        $this->add_control(
            'process_pan_background',
            [
                'label'   => __( 'Process Pan Background', 'elementor' ),
                'type'    => \Elementor\Controls_Manager::COLOR,
                'default' => '#ffffff',
            ]
        );

        $this->add_control(
            'loading_word_color',
            [
                'label'   => __( 'Loading Word Color', 'elementor' ),
                'type'    => \Elementor\Controls_Manager::COLOR,
                'default' => '#000000',
            ]
        );

        $this->end_controls_section();
    }

    protected function render() {
        $settings   = $this->get_settings_for_display();
        $widget_id  = $this->get_id();

        $main_images         = isset( $settings['main_images'] ) ? $settings['main_images'] : [];
        $top_image_arrays    = isset( $settings['top_image_arrays'] ) ? $settings['top_image_arrays'] : [];
        $bottom_image_arrays = isset( $settings['bottom_image_arrays'] ) ? $settings['bottom_image_arrays'] : [];

        $autoplay_speed        = isset( $settings['autoplay_speed']['size'] ) ? (int) $settings['autoplay_speed']['size'] : 300;
        $resume_autoplay_speed = isset( $settings['resume_autoplay_speed']['size'] ) ? (int) $settings['resume_autoplay_speed']['size'] : 5000;

        $slide_image_resolution = ! empty( $settings['slide_image_resolution'] ) ? (int) $settings['slide_image_resolution'] : 1024;
		$fullscreen_image_resolution = ! empty( $settings['fullscreen_image_resolution'] ) ? (int) $settings['fullscreen_image_resolution'] : 0;


        $drag_horizontal_speed = isset( $settings['drag_horizontal_speed']['size'] ) ? (float) $settings['drag_horizontal_speed']['size'] : 20;
        $drag_horizontal_unit  = isset( $settings['drag_horizontal_speed']['unit'] ) ? $settings['drag_horizontal_speed']['unit'] : 'px';
        $drag_vertical_speed   = isset( $settings['drag_vertical_speed']['size'] ) ? (float) $settings['drag_vertical_speed']['size'] : 20;
        $drag_vertical_unit    = isset( $settings['drag_vertical_speed']['unit'] ) ? $settings['drag_vertical_speed']['unit'] : 'px';

        $viewer_height      = isset( $settings['viewer_height']['size'] ) ? (float) $settings['viewer_height']['size'] : 500;
        $viewer_height_unit = isset( $settings['viewer_height']['unit'] ) ? $settings['viewer_height']['unit'] : 'px';

        $full_screen             = ( isset( $settings['full_screen'] ) && $settings['full_screen'] === 'yes' );
        $full_screen_image_width = isset( $settings['full_screen_image_width']['size'] ) ? (float) $settings['full_screen_image_width']['size'] : 0;
        $full_screen_image_width_unit = isset( $settings['full_screen_image_width']['unit'] ) ? $settings['full_screen_image_width']['unit'] : '%';

        $microscope_mode       = ( isset( $settings['microscope_mode'] ) && $settings['microscope_mode'] === 'yes' );
        $microscope_background = ! empty( $settings['microscope_background'] ) ? $settings['microscope_background'] : '#111111';

        $cyclic_vertical_images  = ( isset( $settings['cyclic_vertical_images'] ) && $settings['cyclic_vertical_images'] === 'yes' );
        $mouse_drag              = ( isset( $settings['mouse_drag'] ) && $settings['mouse_drag'] === 'yes' );
        $touch_drag              = ( isset( $settings['touch_drag'] ) && $settings['touch_drag'] === 'yes' );
        $reverse_vertical_drag   = ( isset( $settings['reverse_vertical_drag_direction'] ) && $settings['reverse_vertical_drag_direction'] === 'yes' );
        $reverse_horizontal_drag = ( isset( $settings['reverse_horizontal_drag_direction'] ) && $settings['reverse_horizontal_drag_direction'] === 'yes' );

        $progress_color         = ! empty( $settings['progress_color'] ) ? $settings['progress_color'] : '#00ff00';
        $progress_bg_color      = ! empty( $settings['progress_background_color'] ) ? $settings['progress_background_color'] : '#e6e6e6';
        $process_pan_background = ! empty( $settings['process_pan_background'] ) ? $settings['process_pan_background'] : '#ffffff';
        $loading_word_color     = ! empty( $settings['loading_word_color'] ) ? $settings['loading_word_color'] : '#000000';

        $view_icon_svg = isset( $settings['view_icon_svg'] ) ? $settings['view_icon_svg'] : null;
        $view_icon     = ( isset( $settings['view_icon']['url'] ) && ! empty( $settings['view_icon']['url'] ) )
            ? $settings['view_icon']['url']
            : plugin_dir_url( __FILE__ ) . 'images/360deg.png';

        $wrapper_style = sprintf(
            'height:%s%s;width:100%%;',
            esc_attr( $viewer_height ),
            esc_attr( $viewer_height_unit )
        );

        // Collect one image for initial display (main group)
        $initial_image_src = '';
        if ( ! empty( $main_images ) && is_array( $main_images ) ) {
            $first = reset( $main_images );
            if ( ! empty( $first['id'] ) ) {
                $resized = wp_get_attachment_image_src( $first['id'], [ $slide_image_resolution, 0 ] );
                if ( $resized ) {
                    $initial_image_src = $resized[0];
                }
            }
        }

        ?>
        <div
            class="gps-sphere-viewer"
            id="sphere-image-viewer-<?php echo esc_attr( $widget_id ); ?>"
            data-widget-id="<?php echo esc_attr( $widget_id ); ?>"
            data-autoplay-speed="<?php echo esc_attr( $autoplay_speed ); ?>"
            data-resume-speed="<?php echo esc_attr( $resume_autoplay_speed ); ?>"
            data-drag-horizontal="<?php echo esc_attr( $drag_horizontal_speed ); ?>"
            data-drag-horizontal-unit="<?php echo esc_attr( $drag_horizontal_unit ); ?>"
            data-drag-vertical="<?php echo esc_attr( $drag_vertical_speed ); ?>"
            data-drag-vertical-unit="<?php echo esc_attr( $drag_vertical_unit ); ?>"
            data-cyclic-vertical="<?php echo $cyclic_vertical_images ? '1' : '0'; ?>"
            data-mouse-drag="<?php echo $mouse_drag ? '1' : '0'; ?>"
            data-touch-drag="<?php echo $touch_drag ? '1' : '0'; ?>"
            data-reverse-horizontal="<?php echo $reverse_horizontal_drag ? '1' : '0'; ?>"
            data-reverse-vertical="<?php echo $reverse_vertical_drag ? '1' : '0'; ?>"
            data-fullscreen="<?php echo $full_screen ? '1' : '0'; ?>"
            data-fullscreen-image-width-size="<?php echo esc_attr( $full_screen_image_width ); ?>"
            data-fullscreen-image-width-unit="<?php echo esc_attr( $full_screen_image_width_unit ); ?>"
            data-microscope="<?php echo $microscope_mode ? '1' : '0'; ?>"
            data-microscope-bg="<?php echo esc_attr( $microscope_background ); ?>"
            data-progress-color="<?php echo esc_attr( $progress_color ); ?>"
            data-progress-bg-color="<?php echo esc_attr( $progress_bg_color ); ?>"
            data-process-pan-bg="<?php echo esc_attr( $process_pan_background ); ?>"
            data-loading-word-color="<?php echo esc_attr( $loading_word_color ); ?>"
            style="<?php echo esc_attr( $wrapper_style ); ?>"
            oncontextmenu="return false;"
        >
            <div class="gps-windowed-viewer">
                <div class="gps-preloader" style="pointer-events:none;display:flex;">
                    <div class="gps-progress-circle">
                        <div class="gps-progress-value">0/0</div>
                    </div>
                </div>

                <img
                    class="gps-viewer-image"
                    alt=""
                    draggable="false"
                    <?php if ( $initial_image_src ) : ?>
                        src="<?php echo esc_url( $initial_image_src ); ?>"
                    <?php endif; ?>
                />

                <div class="control-icons" style="display:none;">
                    <i class="fa fa-chevron-left gps-prev-icon" aria-hidden="true"></i>
                    <i class="fa fa-pause gps-pause-icon" aria-hidden="true"></i>
                    <i class="fa fa-play gps-play-icon" aria-hidden="true" style="display:none;"></i>
                    <?php if ( $microscope_mode ) : ?>
                        <i class="fa fa-search-plus gps-microscope-icon" aria-hidden="true"></i>
                    <?php endif; ?>
                    <i class="fa fa-chevron-right gps-next-icon" aria-hidden="true"></i>
                </div>

                <?php if ( $full_screen ) : ?>
                    <div class="extend-icon" style="display:none;">
                        <i class="fa fa-expand" aria-hidden="true"></i>
                    </div>
                <?php endif; ?>

                <div class="gps-vector-overlay" style="display:none;">
                    <?php
                    if ( ! empty( $view_icon_svg['value'] ) ) {
                        \Elementor\Icons_Manager::render_icon(
                            $view_icon_svg,
                            [
                                'aria-hidden' => 'true',
                            ]
                        );
                    } elseif ( ! empty( $view_icon ) ) {
                        ?>
                        <img src="<?php echo esc_url( $view_icon ); ?>" alt="360 Degree Symbol" />
                        <?php
                    }
                    ?>
                </div>
            </div>

            <?php if ( $full_screen ) : ?>
                <div class="gps-fullscreen-viewer pseudo-fullscreen" style="display:none;">
                    <div class="gps-preloader" style="pointer-events:none;display:flex;">
                        <div class="gps-progress-circle">
                            <div class="gps-progress-value">0/0</div>
                        </div>
                    </div>

                    <img class="gps-viewer-image-fullscreen" alt="" draggable="false" />

                    <div class="control-icons-fullscreen" style="display:none;">
                        <i class="fa fa-chevron-left gps-prev-icon-fullscreen" aria-hidden="true"></i>
                        <i class="fa fa-pause gps-pause-icon-fullscreen" aria-hidden="true"></i>
                        <i class="fa fa-play gps-play-icon-fullscreen" aria-hidden="true" style="display:none;"></i>
                        <i class="fa fa-chevron-right gps-next-icon-fullscreen" aria-hidden="true"></i>
                    </div>

                    <div class="shrink-icon" style="display:none;">
                        <i class="fa fa-compress" aria-hidden="true"></i>
                    </div>

                    <div class="gps-vector-overlay-fullscreen" style="display:none;">
                        <?php
                        if ( ! empty( $view_icon_svg['value'] ) ) {
                            \Elementor\Icons_Manager::render_icon(
                                $view_icon_svg,
                                [
                                    'aria-hidden' => 'true',
                                ]
                            );
                        } elseif ( ! empty( $view_icon ) ) {
                            ?>
                            <img src="<?php echo esc_url( $view_icon ); ?>" alt="360 Degree Symbol" />
                            <?php
                        }
                        ?>
                    </div>
                </div>
            <?php endif; ?>

            <?php if ( $microscope_mode ) : ?>
                <div class="gps-magnifier" style="display:none;"></div>
            <?php endif; ?>

            <?php
            // Main frames
            if ( ! empty( $main_images ) && is_array( $main_images ) ) : ?>
                <div class="gps-frame-list" data-group="main" style="display:none;">
                    <?php foreach ( $main_images as $i => $img ) :
                        if ( empty( $img['id'] ) ) {
                            continue;
                        }
                        $attachment_id = $img['id'];

						$resized = wp_get_attachment_image_src( $attachment_id, [ $slide_image_resolution, 0 ] );
						if ( ! $resized ) {
							continue;
						}

						$full  = wp_get_attachment_image_src( $attachment_id, 'full' );

						// fullscreen size (if defined)
						$full_fs = null;
						if ( $fullscreen_image_resolution > 0 ) {
							$full_fs = wp_get_attachment_image_src( $attachment_id, [ $fullscreen_image_resolution, 0 ] );
						}

						$thumb = wp_get_attachment_image_src( $attachment_id, [ 300, 0 ] );
						?>
						<img
							data-frame-index="<?php echo esc_attr( $i ); ?>"
							data-thumb="<?php echo esc_url( $thumb ? $thumb[0] : $resized[0] ); ?>"
							data-src="<?php echo esc_url( $resized[0] ); ?>"
							data-full="<?php echo esc_url( $full ? $full[0] : $resized[0] ); ?>"
							<?php if ( $full_fs && ! empty( $full_fs[0] ) ) : ?>
								data-full-fs="<?php echo esc_url( $full_fs[0] ); ?>"
							<?php endif; ?>
							alt=""
						/>

                    <?php endforeach; ?>
                </div>
            <?php endif; ?>

            <?php
            // Top arrays
            if ( ! empty( $top_image_arrays ) && is_array( $top_image_arrays ) ) :
                foreach ( $top_image_arrays as $array ) :
                    $idx = isset( $array['array_index'] ) ? (int) $array['array_index'] : 0;
                    if ( $idx <= 0 || empty( $array['top_images'] ) || ! is_array( $array['top_images'] ) ) {
                        continue;
                    }
                    ?>
                    <div class="gps-frame-list"
                         data-group="top"
                         data-array-index="<?php echo esc_attr( $idx ); ?>"
                         style="display:none;">
                        <?php foreach ( $array['top_images'] as $i => $img ) :
                            if ( empty( $img['id'] ) ) {
                                continue;
                            }
                            $attachment_id = $img['id'];

							$resized = wp_get_attachment_image_src( $attachment_id, [ $slide_image_resolution, 0 ] );
							if ( ! $resized ) {
								continue;
							}

							$full  = wp_get_attachment_image_src( $attachment_id, 'full' );

							// fullscreen size (if defined)
							$full_fs = null;
							if ( $fullscreen_image_resolution > 0 ) {
								$full_fs = wp_get_attachment_image_src( $attachment_id, [ $fullscreen_image_resolution, 0 ] );
							}

							$thumb = wp_get_attachment_image_src( $attachment_id, [ 300, 0 ] );
							?>
							<img
								data-frame-index="<?php echo esc_attr( $i ); ?>"
								data-thumb="<?php echo esc_url( $thumb ? $thumb[0] : $resized[0] ); ?>"
								data-src="<?php echo esc_url( $resized[0] ); ?>"
								data-full="<?php echo esc_url( $full ? $full[0] : $resized[0] ); ?>"
								<?php if ( $full_fs && ! empty( $full_fs[0] ) ) : ?>
									data-full-fs="<?php echo esc_url( $full_fs[0] ); ?>"
								<?php endif; ?>
								alt=""
							/>

                        <?php endforeach; ?>
                    </div>
                <?php
                endforeach;
            endif;
            ?>

            <?php
            // Bottom arrays
            if ( ! empty( $bottom_image_arrays ) && is_array( $bottom_image_arrays ) ) :
                foreach ( $bottom_image_arrays as $array ) :
                    $idx = isset( $array['array_index'] ) ? (int) $array['array_index'] : 0;
                    if ( $idx <= 0 || empty( $array['bottom_images'] ) || ! is_array( $array['bottom_images'] ) ) {
                        continue;
                    }
                    ?>
                    <div class="gps-frame-list"
                         data-group="bottom"
                         data-array-index="<?php echo esc_attr( $idx ); ?>"
                         style="display:none;">
                        <?php foreach ( $array['bottom_images'] as $i => $img ) :
                            if ( empty( $img['id'] ) ) {
                                continue;
                            }
                            $attachment_id = $img['id'];

							$resized = wp_get_attachment_image_src( $attachment_id, [ $slide_image_resolution, 0 ] );
							if ( ! $resized ) {
								continue;
							}

							$full  = wp_get_attachment_image_src( $attachment_id, 'full' );

							// fullscreen size (if defined)
							$full_fs = null;
							if ( $fullscreen_image_resolution > 0 ) {
								$full_fs = wp_get_attachment_image_src( $attachment_id, [ $fullscreen_image_resolution, 0 ] );
							}

							$thumb = wp_get_attachment_image_src( $attachment_id, [ 300, 0 ] );
							?>
							<img
								data-frame-index="<?php echo esc_attr( $i ); ?>"
								data-thumb="<?php echo esc_url( $thumb ? $thumb[0] : $resized[0] ); ?>"
								data-src="<?php echo esc_url( $resized[0] ); ?>"
								data-full="<?php echo esc_url( $full ? $full[0] : $resized[0] ); ?>"
								<?php if ( $full_fs && ! empty( $full_fs[0] ) ) : ?>
									data-full-fs="<?php echo esc_url( $full_fs[0] ); ?>"
								<?php endif; ?>
								alt=""
							/>

                        <?php endforeach; ?>
                    </div>
                <?php
                endforeach;
            endif;
            ?>

        </div>
        <?php
    }
}
