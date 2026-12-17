<?php
/**
 * Automatic prior blocking: rewrites known third-party scripts and embeds in
 * the page output so they stay inert until the visitor allows their category.
 *
 * @package Doruva\Consent
 */

namespace Doruva\Consent;

defined( 'ABSPATH' ) || exit;

/**
 * HTML blocker.
 */
class Blocker {

	/**
	 * Start buffering the front-end output.
	 */
	public static function start() {
		if ( is_admin() || wp_doing_ajax() || wp_is_json_request() || is_feed() || is_robots() || is_trackback() || ( defined( 'REST_REQUEST' ) && REST_REQUEST ) ) {
			return;
		}
		if ( ! Settings::get( 'enabled' ) || ! Services::enabled() ) {
			return;
		}
		// The settings screen scans the original page output.
		if ( isset( $_GET['doruva_consent_scan'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Read-only flag.
			return;
		}
		/**
		 * Return false to skip automatic blocking on this request.
		 *
		 * @param bool $block Block.
		 */
		if ( ! apply_filters( 'doruva_consent_block_request', true ) ) {
			return;
		}
		ob_start( array( __CLASS__, 'rewrite' ) );
	}

	/**
	 * Rules: list of [ needle, category, label, kind ].
	 *
	 * @return array
	 */
	protected static function rules() {
		$advanced = 'advanced' === Settings::get( 'google_mode' );
		$rules    = array();
		foreach ( Services::enabled() as $id => $s ) {
			if ( 'google-tag-manager' === $id && ! Settings::get( 'block_gtm' ) ) {
				continue;
			}
			// In advanced mode Google tags load with the denied default and adapt to consent themselves.
			if ( $advanced && ! empty( $s['google'] ) ) {
				continue;
			}
			foreach ( (array) ( $s['scripts'] ?? array() ) as $needle ) {
				$rules[] = array( $needle, $s['category'], $s['label'], 'script' );
			}
			foreach ( (array) ( $s['frames'] ?? array() ) as $needle ) {
				$rules[] = array( $needle, $s['category'], $s['label'], 'frame' );
			}
		}
		return $rules;
	}

	/**
	 * Find the rule matching a haystack.
	 *
	 * @param string $haystack Text.
	 * @param array  $rules    Rules.
	 * @param string $kind     script|frame.
	 * @return array|null
	 */
	protected static function match( $haystack, $rules, $kind ) {
		foreach ( $rules as $rule ) {
			if ( $rule[3] === $kind && false !== stripos( $haystack, $rule[0] ) ) {
				return $rule;
			}
		}
		return null;
	}

	/**
	 * Rewrite the HTML.
	 *
	 * @param string $html Page output.
	 * @return string
	 */
	public static function rewrite( $html ) {
		if ( ! is_string( $html ) || '' === $html || false === stripos( $html, '<html' ) ) {
			return $html;
		}
		$rules = self::rules();
		if ( ! $rules ) {
			return $html;
		}

		$html = preg_replace_callback(
			'#<script\b([^>]*)>(.*?)</script>#is',
			static function ( $m ) use ( $rules ) {
				$attrs = $m[1];
				if ( preg_match( '#\bdata-consent\b|\bdata-doruva-consent-skip\b|\bid=["\']doruva-consent#i', $attrs ) ) {
					return $m[0];
				}
				$type = '';
				if ( preg_match( '#\btype\s*=\s*(["\'])(.*?)\1#i', $attrs, $t ) ) {
					$type = strtolower( trim( $t[2] ) );
				}
				if ( '' !== $type && ! in_array( $type, array( 'text/javascript', 'application/javascript', 'module' ), true ) ) {
					return $m[0];
				}
				$src  = preg_match( '#\bsrc\s*=\s*(["\'])(.*?)\1#i', $attrs, $s ) ? $s[2] : '';
				$rule = self::match( $src . "\n" . $m[2], $rules, 'script' );
				if ( ! $rule ) {
					return $m[0];
				}
				$clean = preg_replace( '#\btype\s*=\s*(["\']).*?\1#i', '', $attrs );
				$extra = ' type="text/plain" data-consent="' . esc_attr( $rule[1] ) . '" data-consent-service="' . esc_attr( $rule[2] ) . '"';
				if ( 'module' === $type ) {
					$extra .= ' data-type="module"';
				}
				return '<script' . $extra . $clean . '>' . $m[2] . '</script>';
			},
			$html
		);

		$html = preg_replace_callback(
			'#<iframe\b([^>]*)>#i',
			static function ( $m ) use ( $rules ) {
				$attrs = $m[1];
				if ( preg_match( '#\bdata-consent\b|\bdata-doruva-consent-skip\b#i', $attrs ) ) {
					return $m[0];
				}
				if ( ! preg_match( '#\ssrc\s*=\s*(["\'])(.*?)\1#i', $attrs, $s ) ) {
					return $m[0];
				}
				$rule = self::match( $s[2], $rules, 'frame' );
				if ( ! $rule ) {
					return $m[0];
				}
				$attrs = preg_replace( '#\ssrc\s*=\s*(["\'])(.*?)\1#i', ' data-src=$1$2$1', $attrs, 1 );
				return '<iframe data-consent="' . esc_attr( $rule[1] ) . '" data-consent-service="' . esc_attr( $rule[2] ) . '"' . $attrs . '>';
			},
			$html
		);
		return $html;
	}
}
