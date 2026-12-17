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
		// The settings screen scans the original page output, with a short-lived token only it knows.
		if ( self::is_scan_request() ) {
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
	 * Whether this request is the admin's site scan (valid one-time token).
	 *
	 * @return bool
	 */
	public static function is_scan_request() {
		if ( ! isset( $_GET['doruva_consent_scan'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Token checked below.
			return false;
		}
		$token    = sanitize_text_field( wp_unslash( $_GET['doruva_consent_scan'] ) ); // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Token checked below.
		$expected = get_transient( 'doruva_consent_scan_token' );
		return is_string( $expected ) && strlen( $expected ) >= 32 && hash_equals( $expected, $token );
	}

	/**
	 * Read an attribute value (quoted or unquoted) from an attribute string.
	 *
	 * @param string $attrs Attributes.
	 * @param string $name  Attribute name.
	 * @return array|null [ full match, value ] or null.
	 */
	protected static function attr( $attrs, $name ) {
		if ( preg_match( '#(?<![\w-])' . preg_quote( $name, '#' ) . '\s*=\s*(?:"([^"]*)"|\'([^\']*)\'|([^\s"\'>]+))#i', $attrs, $m ) ) {
			$value = '';
			foreach ( array( 1, 2, 3 ) as $i ) {
				if ( isset( $m[ $i ] ) && '' !== $m[ $i ] ) {
					$value = $m[ $i ];
					break;
				}
			}
			return array( $m[0], html_entity_decode( $value, ENT_QUOTES ) );
		}
		return null;
	}

	/**
	 * Remove one attribute (quoted or unquoted) from an attribute string.
	 *
	 * @param string $attrs Attributes.
	 * @param string $name  Attribute name.
	 * @return string
	 */
	protected static function remove_attr( $attrs, $name ) {
		$out = preg_replace( '#\s*(?<![\w-])' . preg_quote( $name, '#' ) . '\s*=\s*(?:"[^"]*"|\'[^\']*\'|[^\s"\'>]+)#i', '', $attrs, 1 );
		return null === $out ? $attrs : $out;
	}

	/**
	 * All rules matching a haystack.
	 *
	 * @param string $haystack Text.
	 * @param array  $rules    Rules.
	 * @param string $kind     script|frame.
	 * @return array Matching rules (first match first).
	 */
	protected static function match( $haystack, $rules, $kind ) {
		$out = array();
		foreach ( $rules as $rule ) {
			if ( $rule[3] === $kind && false !== stripos( $haystack, $rule[0] ) ) {
				$out[] = $rule;
			}
		}
		return $out;
	}

	/**
	 * Script types that run as JavaScript, including those of delay/lazy plugins.
	 *
	 * @return array
	 */
	protected static function js_types() {
		return array( '', 'text/javascript', 'application/javascript', 'module', 'rocketlazyloadscript', 'text/rocketlazyloadscript', 'litespeed/javascript', 'text/litespeed', 'lazy', 'text/lazy', 'flying-scripts' );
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
		$original = $html;

		$html = preg_replace_callback(
			'#<script\b([^>]*)>(.*?)</script>#is',
			static function ( $m ) use ( $rules ) {
				$attrs = $m[1];
				if ( preg_match( '#(?<![\w-])data-consent(?![\w-])|data-doruva-consent-skip|(?<![\w-])id\s*=\s*["\']?doruva-consent#i', $attrs ) ) {
					return $m[0];
				}
				$type_attr = self::attr( $attrs, 'type' );
				$type      = $type_attr ? strtolower( trim( $type_attr[1] ) ) : '';
				if ( ! in_array( $type, self::js_types(), true ) ) {
					return $m[0]; // JSON-LD, templates and other data blocks.
				}
				// Delay plugins move the URL into their own attribute.
				$src_name = '';
				$src      = '';
				foreach ( array( 'src', 'data-rocket-src', 'data-litespeed-src', 'data-src' ) as $candidate ) {
					$found = self::attr( $attrs, $candidate );
					if ( $found ) {
						$src_name = $candidate;
						$src      = $found[1];
						break;
					}
				}
				$matched = self::match( $src . "\n" . $m[2], $rules, 'script' );
				if ( ! $matched ) {
					return $m[0];
				}
				$cats  = array_values( array_unique( wp_list_pluck( $matched, 1 ) ) );
				$clean = $type_attr ? self::remove_attr( $attrs, 'type' ) : $attrs;
				$clean = self::remove_attr( $clean, 'data-type' ); // Delay plugins' marker; ours restores the real type.
				if ( $src_name && 'src' !== $src_name ) {
					$clean = self::remove_attr( $clean, $src_name ) . ' src="' . esc_url( $src ) . '"';
				}
				$extra = ' type="text/plain" data-consent="' . esc_attr( implode( ' ', $cats ) ) . '" data-consent-service="' . esc_attr( $matched[0][2] ) . '"';
				if ( 'module' === $type ) {
					$extra .= ' data-type="module"';
				}
				return '<script' . $extra . $clean . '>' . $m[2] . '</script>';
			},
			$html
		);
		if ( null === $html ) {
			return $original; // PCRE limit reached: never break the page.
		}

		$rewritten = preg_replace_callback(
			'#<iframe\b([^>]*)>#i',
			static function ( $m ) use ( $rules ) {
				$attrs = $m[1];
				if ( preg_match( '#(?<![\w-])data-consent(?![\w-])|data-doruva-consent-skip#i', $attrs ) ) {
					return $m[0];
				}
				// Lazy-load plugins keep the real URL in data-lazy-src / data-src and put about:blank in src.
				$hit = null;
				foreach ( array( 'data-lazy-src', 'data-rocket-src', 'data-src', 'src' ) as $candidate ) {
					$found = self::attr( $attrs, $candidate );
					if ( $found && '' !== $found[1] && 0 !== stripos( $found[1], 'about:blank' ) ) {
						$hit = array( $candidate, $found );
						break;
					}
				}
				if ( ! $hit ) {
					return $m[0];
				}
				$matched = self::match( $hit[1][1], $rules, 'frame' );
				if ( ! $matched ) {
					return $m[0];
				}
				foreach ( array( 'src', 'data-lazy-src', 'data-rocket-src', 'data-src' ) as $name ) {
					$attrs = self::remove_attr( $attrs, $name );
				}
				$cats = array_values( array_unique( wp_list_pluck( $matched, 1 ) ) );
				return '<iframe data-consent="' . esc_attr( implode( ' ', $cats ) ) . '" data-consent-service="' . esc_attr( $matched[0][2] ) . '" data-src="' . esc_url( $hit[1][1] ) . '"' . $attrs . '>';
			},
			$html
		);
		return null === $rewritten ? $html : $rewritten;
	}
}
