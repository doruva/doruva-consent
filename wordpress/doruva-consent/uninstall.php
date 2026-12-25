<?php
/**
 * Uninstall: remove settings, consent records and the scheduled purge.
 *
 * @package Doruva\Consent
 */

defined( 'WP_UNINSTALL_PLUGIN' ) || exit;

/**
 * Remove this plugin's data from the current site.
 */
function doruva_consent_uninstall_site() {
	global $wpdb;
	delete_option( 'doruva_consent' );
	delete_option( 'doruva_consent_db' );
	delete_transient( 'doruva_consent_scan_token' );
	// Rate limit counters and scan results.
	// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- Pattern delete on uninstall.
	$wpdb->query( $wpdb->prepare( "DELETE FROM {$wpdb->options} WHERE option_name LIKE %s OR option_name LIKE %s", $wpdb->esc_like( '_transient_doruva_consent_' ) . '%', $wpdb->esc_like( '_transient_timeout_doruva_consent_' ) . '%' ) );
	wp_clear_scheduled_hook( 'doruva_consent_purge' );
	$table = $wpdb->prefix . 'doruva_consent_log';
	// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching, WordPress.DB.DirectDatabaseQuery.SchemaChange -- Own table.
	$wpdb->query( $wpdb->prepare( 'DROP TABLE IF EXISTS %i', $table ) );
}

if ( is_multisite() ) {
	foreach ( get_sites( array( 'fields' => 'ids', 'number' => 0 ) ) as $doruva_consent_site ) {
		switch_to_blog( $doruva_consent_site );
		doruva_consent_uninstall_site();
		restore_current_blog();
	}
} else {
	doruva_consent_uninstall_site();
}
