<?php
/**
 * Settings storage, defaults and sanitising.
 *
 * @package Doruva\Consent
 */

namespace Doruva\Consent;

defined( 'ABSPATH' ) || exit;

/**
 * Settings.
 */
class Settings {

	const OPTION = 'doruva_consent';

	/**
	 * Default values.
	 *
	 * @return array
	 */
	public static function defaults() {
		return array(
			'enabled'          => true,
			'layout'           => 'box',
			'position'         => 'left',
			'theme'            => 'auto',
			'accent'           => '#0e7a57',
			'policy_page'      => 0,
			'privacy_page'     => 0,
			'transfer_notice'  => true,
			'google_notice'    => true,
			'reopen_button'    => true,
			'google_mode'      => 'basic',
			'ads_redaction'    => true,
			'url_passthrough'  => false,
			'block_gtm'        => true,
			'services'         => array(),
			'revision'         => 1,
			'expires_days'     => 365,
			'log_enabled'      => true,
			'log_retention'    => 730,
			'categories'       => array( 'functional', 'analytics', 'marketing' ),
			'custom_cookies'   => array(),
			'texts'            => array(),
		);
	}

	/**
	 * All settings merged with defaults.
	 *
	 * @return array
	 */
	public static function all() {
		$saved = get_option( self::OPTION, array() );
		return array_merge( self::defaults(), is_array( $saved ) ? $saved : array() );
	}

	/**
	 * One setting.
	 *
	 * @param string $key Key.
	 * @return mixed
	 */
	public static function get( $key ) {
		$all = self::all();
		return isset( $all[ $key ] ) ? $all[ $key ] : null;
	}

	/**
	 * Sanitise a full settings array from the form.
	 *
	 * @param array $in Raw input.
	 * @return array
	 */
	public static function sanitize( $in ) {
		$in  = is_array( $in ) ? $in : array();
		$d   = self::defaults();
		$old = self::all();
		$out = array();

		foreach ( array( 'enabled', 'transfer_notice', 'google_notice', 'reopen_button', 'ads_redaction', 'url_passthrough', 'block_gtm', 'log_enabled' ) as $bool ) {
			$out[ $bool ] = ! empty( $in[ $bool ] );
		}
		$out['layout']       = in_array( $in['layout'] ?? '', array( 'box', 'bar', 'center' ), true ) ? $in['layout'] : $d['layout'];
		$out['position']     = in_array( $in['position'] ?? '', array( 'left', 'right', 'top' ), true ) ? $in['position'] : $d['position'];
		$out['theme']        = in_array( $in['theme'] ?? '', array( 'auto', 'light', 'dark' ), true ) ? $in['theme'] : $d['theme'];
		$out['google_mode']  = in_array( $in['google_mode'] ?? '', array( 'basic', 'advanced' ), true ) ? $in['google_mode'] : $d['google_mode'];
		$accent              = sanitize_hex_color( $in['accent'] ?? '' );
		$out['accent']       = $accent ? $accent : $d['accent'];
		$out['policy_page']  = absint( $in['policy_page'] ?? 0 );
		$out['privacy_page'] = absint( $in['privacy_page'] ?? 0 );
		$out['expires_days'] = max( 1, min( 395, absint( $in['expires_days'] ?? 365 ) ) );
		$out['log_retention'] = max( 30, min( 3650, absint( $in['log_retention'] ?? 730 ) ) );

		$known           = array_keys( Services::all() );
		$out['services'] = array_values( array_intersect( array_map( 'sanitize_key', (array) ( $in['services'] ?? array() ) ), $known ) );
		$out['categories'] = array_values( array_intersect( array_map( 'sanitize_key', (array) ( $in['categories'] ?? array() ) ), array( 'functional', 'analytics', 'marketing' ) ) );

		$rows = array();
		foreach ( (array) ( $in['custom_cookies'] ?? array() ) as $row ) {
			if ( ! is_array( $row ) || '' === trim( (string) ( $row['name'] ?? '' ) ) ) {
				continue;
			}
			$rows[] = array(
				'name'     => sanitize_text_field( $row['name'] ),
				'category' => in_array( $row['category'] ?? '', array( 'necessary', 'functional', 'analytics', 'marketing' ), true ) ? $row['category'] : 'necessary',
				'provider' => sanitize_text_field( $row['provider'] ?? '' ),
				'purpose'  => sanitize_text_field( $row['purpose'] ?? '' ),
				'duration' => sanitize_text_field( $row['duration'] ?? '' ),
				'party'    => ( $row['party'] ?? '' ) === 'third' ? 'third' : 'first',
				'country'  => sanitize_text_field( $row['country'] ?? '' ),
			);
		}
		$out['custom_cookies'] = array_slice( $rows, 0, 200 );

		$texts = array();
		foreach ( (array) ( $in['texts'] ?? array() ) as $lang => $set ) {
			$lang = substr( sanitize_key( $lang ), 0, 5 );
			foreach ( (array) $set as $key => $value ) {
				$value = sanitize_textarea_field( $value );
				if ( '' !== trim( $value ) ) {
					$key = substr( preg_replace( '/[^A-Za-z_]/', '', (string) $key ), 0, 40 ); // Keys are camelCase (bannerTitle).
					if ( '' !== $key ) {
						$texts[ $lang ][ $key ] = $value;
					}
				}
			}
		}
		$out['texts'] = $texts;

		// A new revision asks every visitor again. Bumped on request or when purposes change.
		$revision = max( 1, absint( $old['revision'] ) );
		if ( ! empty( $in['bump_revision'] ) || $out['categories'] !== $old['categories'] || $out['services'] !== $old['services'] ) {
			++$revision;
		}
		$out['revision'] = $revision;
		return $out;
	}
}
