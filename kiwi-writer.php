<?php
/*
Plugin Name: キウイ屋 FaB 記事作成
Version: 0.2
*/
defined('ABSPATH') || exit;
add_action('admin_menu', static function () {
    $page = add_posts_page('FaB 記事作成', 'FaB 記事作成', 'edit_posts', 'kiwi-writer', static function () {
        echo '<div id="kiwi-writer"></div>';
    });
    add_action('load-' . $page, static function () {
        wp_enqueue_script('kiwi-writer', plugins_url('writer.js', __FILE__), array('wp-api-fetch'), '0.2', true);
    });
});
