<?php
/**
 * Consent records (proof of consent): stored in an own table with a truncated
 * IP address, purged after the retention period, exported as CSV.
 *
 * @package Doruva\Consent
 */

namespace Doruva\Consent;

defined( 'ABSPATH' ) || exit;

/**
 * Consent log.
 */
class Log {

	const DB_VERSION = '1';
	const CRON       = 'doruva_consent_purge';

	/**
	 * Table name.
	 *
	 * @return string
	 */
	public static function table() {
		global $wpdb;
		return $wpdb->prefix . 'doruva_consent_log';
	}

	/**
	 * Hooks.
	 */
	public function register() {
		add_action( 'rest_api_init', array( $this, 'routes' ) );
		add_action( self::CRON, array( __CLASS__, 'purge' ) );
		add_action( 'admin_post_doruva_consent_export', array( $this, 'export' ) );
		if ( ! wp_next_scheduled( self::CRON ) ) {
			wp_schedule_event( time() + HOUR_IN_SECONDS, 'daily', self::CRON );
		}
	}

	/**
	 * Create or update the table.
	 */
	public static function install() {
		global $wpdb;
		require_once ABSPATH . 'wp-admin/includes/upgrade.php';
		$charset = $wpdb->get_charset_collate();
		$table   = self::table();
		dbDelta(
			"CREATE TABLE {$table} (
				id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
				consent_id varchar(32) NOT NULL,
				revision int(10) unsigned NOT NULL DEFAULT 1,
				choices varchar(191) NOT NULL,
				method varchar(40) NOT NULL,
				url varchar(255) NOT NULL DEFAULT '',
				ip varchar(45) NOT NULL DEFAULT '',
				created_at datetime NOT NULL,
				PRIMARY KEY  (id),
				KEY consent_id (consent_id),
				KEY created_at (created_at)
			) {$charset};"
		);
		update_option( 'doruva_consent_db', self::DB_VERSION, false );
	}

	/**
	 * REST route.
	 */
	public function routes() {
		register_rest_route(
			'doruva-consent/v1',
			'/log',
			array(
				'methods'             => 'POST',
				'callback'            => array( $this, 'store' ),
				// Public on purpose: visitors who are not logged in save their own choice here. The route only
				// adds a row (it returns no data and changes nothing else), every field is validated and
				// requests are rate limited. A nonce would break on cached pages.
				'permission_callback' => '__return_true',
			)
		);
	}

	/**
	 * IP address with the last part removed (IPv4 /24, IPv6 /48).
	 *
	 * @return string
	 */
	public static function truncated_ip() {
		$ip = isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : '';
		/**
		 * Client IP before truncation. Sites behind a trusted proxy or CDN can return the
		 * forwarded address here (for example CF-Connecting-IP behind Cloudflare).
		 *
		 * @param string $ip REMOTE_ADDR.
		 */
		$ip = (string) apply_filters( 'doruva_consent_client_ip', $ip );
		if ( filter_var( $ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4 ) ) {
			return preg_replace( '/\.\d+$/', '.0', $ip );
		}
		if ( filter_var( $ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV6 ) ) {
			$bin = inet_pton( $ip );
			return inet_ntop( substr( $bin, 0, 6 ) . str_repeat( "\0", 10 ) );
		}
		return '';
	}

	/**
	 * Store one decision.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public function store( $request ) {
		global $wpdb;
		if ( ! Settings::get( 'log_enabled' ) ) {
			return new \WP_REST_Response( null, 204 );
		}
		$body = json_decode( (string) $request->get_body(), true );
		if ( ! is_array( $body ) ) {
			return new \WP_Error( 'doruva_consent_invalid', 'Invalid body.', array( 'status' => 400 ) );
		}
		$id = isset( $body['id'] ) && is_string( $body['id'] ) ? $body['id'] : '';
		if ( ! preg_match( '/^[a-f0-9]{16,32}$/', $id ) ) {
			return new \WP_Error( 'doruva_consent_invalid', 'Invalid id.', array( 'status' => 400 ) );
		}
		// Two limits: per consent ID (one visitor clicking repeatedly) and a generous one per
		// network, since many visitors can share an address (mobile carriers, offices, proxies).
		$ip     = self::truncated_ip();
		$limits = array(
			'doruva_consent_rl_id_' . md5( $id )                   => 10,
			'doruva_consent_rl_ip_' . md5( $ip )            => (int) apply_filters( 'doruva_consent_log_rate_limit', 300 ),
		);
		foreach ( $limits as $key => $max ) {
			if ( (int) get_transient( $key ) >= $max ) {
				return new \WP_Error( 'doruva_consent_rate', 'Too many requests.', array( 'status' => 429 ) );
			}
		}
		foreach ( $limits as $key => $max ) {
			set_transient( $key, (int) get_transient( $key ) + 1, MINUTE_IN_SECONDS );
		}

		$choices = array();
		foreach ( array( 'functional', 'analytics', 'marketing' ) as $cat ) {
			if ( isset( $body['choices'][ $cat ] ) ) {
				$choices[ $cat ] = $body['choices'][ $cat ] ? 1 : 0;
			}
		}
		$method = isset( $body['method'] ) && is_string( $body['method'] ) ? preg_replace( '/[^a-z_]/', '', strtolower( $body['method'] ) ) : '';
		$url    = isset( $body['url'] ) && is_string( $body['url'] ) ? esc_url_raw( $body['url'] ) : '';
		$path   = (string) wp_parse_url( $url, PHP_URL_PATH );

		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery -- Own table, write only.
		$saved = $wpdb->insert(
			self::table(),
			array(
				'consent_id' => $id,
				'revision'   => max( 1, isset( $body['revision'] ) && is_scalar( $body['revision'] ) ? absint( $body['revision'] ) : 1 ),
				'choices'    => wp_json_encode( $choices ),
				'method'     => substr( $method, 0, 40 ),
				'url'        => substr( $path, 0, 255 ),
				'ip'         => $ip,
				'created_at' => gmdate( 'Y-m-d H:i:s' ),
			),
			array( '%s', '%d', '%s', '%s', '%s', '%s', '%s' )
		);
		if ( ! $saved ) {
			return new \WP_Error( 'doruva_consent_not_saved', 'The record could not be saved.', array( 'status' => 500 ) );
		}
		return new \WP_REST_Response( null, 204 );
	}

	/**
	 * Delete records older than the retention period.
	 */
	public static function purge() {
		global $wpdb;
		$days  = max( 30, (int) Settings::get( 'log_retention' ) );
		$table = self::table();
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- Own table.
		$wpdb->query( $wpdb->prepare( 'DELETE FROM %i WHERE created_at < %s', $table, gmdate( 'Y-m-d H:i:s', time() - $days * DAY_IN_SECONDS ) ) );
	}

	/**
	 * Latest records and totals for the admin screen.
	 *
	 * @param int $limit Rows.
	 * @return array
	 */
	public static function recent( $limit = 50 ) {
		global $wpdb;
		$table = self::table();
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- Own table.
		$rows = $wpdb->get_results( $wpdb->prepare( 'SELECT * FROM %i ORDER BY id DESC LIMIT %d', $table, $limit ), ARRAY_A );
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- Own table.
		$stats = $wpdb->get_results( $wpdb->prepare( 'SELECT method, COUNT(*) AS n FROM %i WHERE created_at > %s GROUP BY method', $table, gmdate( 'Y-m-d H:i:s', time() - 30 * DAY_IN_SECONDS ) ), ARRAY_A );
		return array( (array) $rows, (array) $stats );
	}

	/**
	 * Keep spreadsheet programs from reading a value sent by a visitor as a formula.
	 *
	 * @param string $value Value.
	 * @return string
	 */
	public static function csv_cell( $value ) {
		$value = (string) $value;
		return '' !== $value && false !== strpos( "=+-@\t\r", $value[0] ) ? "'" . $value : $value;
	}

	/**
	 * CSV export.
	 */
	public function export() {
		global $wpdb;
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html__( 'Sorry, you are not allowed to do that.', 'doruva-consent' ) );
		}
		check_admin_referer( 'doruva_consent_export' );
		$table = self::table();
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- Own table.
		$rows = $wpdb->get_results( $wpdb->prepare( 'SELECT consent_id, revision, choices, method, url, ip, created_at FROM %i ORDER BY id ASC', $table ), ARRAY_A );
		nocache_headers();
		header( 'Content-Type: text/csv; charset=utf-8' );
		header( 'Content-Disposition: attachment; filename=doruva-consent-log-' . gmdate( 'Y-m-d' ) . '.csv' );
		$out = fopen( 'php://output', 'w' ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_fopen -- Streaming CSV to the browser.
		fwrite( $out, "\xEF\xBB\xBF" ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_fwrite -- UTF-8 BOM for Excel.
		fputcsv( $out, array( 'consent_id', 'revision', 'choices', 'method', 'url', 'ip_truncated', 'created_at_utc' ) );
		foreach ( (array) $rows as $row ) {
			fputcsv( $out, array_map( array( __CLASS__, 'csv_cell' ), $row ) );
		}
		fclose( $out ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_fclose -- See above.
		exit;
	}
}
