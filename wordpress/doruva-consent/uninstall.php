<?php
/**
 * Uninstall: remove settings, consent records and the scheduled purge.
 *
 * @package Doruva\Consent
 */

defined( 'WP_UNINSTALL_PLUGIN' ) || exit;

global $wpdb;
delete_option( 'doruva_consent' );
delete_option( 'doruva_consent_db' );
wp_clear_scheduled_hook( 'doruva_consent_purge' );
$doruva_consent_table = $wpdb->prefix . 'doruva_consent_log';
// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching, WordPress.DB.DirectDatabaseQuery.SchemaChange -- Own table.
$wpdb->query( $wpdb->prepare( 'DROP TABLE IF EXISTS %i', $doruva_consent_table ) );
