<?php
/**
 * Front end: prints the configuration and the library as early as possible in
 * <head> so the Google Consent Mode default runs before any tag.
 *
 * @package Doruva\Consent
 */

namespace Doruva\Consent;

defined( 'ABSPATH' ) || exit;

/**
 * Front end.
 */
class Frontend {

	/**
	 * Hooks.
	 */
	public function register() {
		add_action( 'wp_head', array( $this, 'head' ), -1000 );
		add_action( 'wp_enqueue_scripts', array( $this, 'styles' ) );
		add_action( 'wp_footer', array( $this, 'footer_bridge' ), 100 );
		add_action( 'template_redirect', array( Blocker::class, 'start' ), 0 );
		// WP Consent API: this plugin collects opt-in consent.
		add_filter( 'wp_get_consent_type', array( $this, 'consent_type' ), 20 );
		add_filter( 'wp_consent_api_registered_' . DORUVA_CONSENT_BASENAME, '__return_true' );
	}

	/**
	 * Consent type for the WP Consent API.
	 *
	 * @param string|false $type Type.
	 * @return string
	 */
	public function consent_type( $type ) {
		return Settings::get( 'enabled' ) ? 'optin' : $type;
	}

	/**
	 * Is Google Site Kit sending the consent mode default itself?
	 *
	 * @return bool
	 */
	public static function site_kit_consent_mode() {
		$opt = get_option( 'googlesitekit_consent_mode' );
		return defined( 'GOOGLESITEKIT_VERSION' ) && is_array( $opt ) && ! empty( $opt['enabled'] );
	}

	/**
	 * Cookie rows of a category, from enabled services and custom rows.
	 *
	 * @param string $category Category id.
	 * @return array
	 */
	public static function cookies_for( $category ) {
		$rows = array();
		if ( 'necessary' === $category ) {
			$rows[] = array(
				'name'     => 'doruva_consent',
				'provider' => wp_parse_url( home_url(), PHP_URL_HOST ),
				'purpose'  => __( 'Stores your cookie choices.', 'doruva-consent' ),
				/* translators: %d: number of days */
				'duration' => sprintf( _n( '%d day', '%d days', (int) Settings::get( 'expires_days' ), 'doruva-consent' ), (int) Settings::get( 'expires_days' ) ),
				'party'    => 'first',
				'country'  => '',
			);
		}
		foreach ( Services::enabled() as $service ) {
			if ( $service['category'] !== $category ) {
				continue;
			}
			foreach ( (array) ( $service['cookies'] ?? array() ) as $c ) {
				$rows[] = array(
					'name'     => $c[0],
					'provider' => $c[1],
					'purpose'  => $c[2],
					'duration' => $c[3],
					'party'    => $c[4],
					'country'  => $c[5],
				);
			}
		}
		foreach ( (array) Settings::get( 'custom_cookies' ) as $c ) {
			if ( $c['category'] === $category ) {
				$rows[] = $c;
			}
		}
		return $rows;
	}

	/**
	 * Library configuration.
	 *
	 * @return array
	 */
	public static function config() {
		$s    = Settings::all();
		$cats = array( array( 'id' => 'necessary', 'cookies' => self::cookies_for( 'necessary' ) ) );
		foreach ( array( 'functional', 'analytics', 'marketing' ) as $id ) {
			if ( in_array( $id, (array) $s['categories'], true ) ) {
				$cats[] = array( 'id' => $id, 'cookies' => self::cookies_for( $id ) );
			}
		}
		$locale = determine_locale();
		$config = array(
			'lang'            => substr( $locale, 0, 2 ),
			'layout'          => $s['layout'],
			'position'        => $s['position'],
			'theme'           => $s['theme'],
			'revision'        => (int) $s['revision'],
			'expiresDays'     => (int) $s['expires_days'],
			// A draft page would be a dead link for visitors.
			'cookiePolicyUrl' => $s['policy_page'] && 'publish' === get_post_status( $s['policy_page'] ) ? get_permalink( $s['policy_page'] ) : null,
			'privacyUrl'      => $s['privacy_page'] && 'publish' === get_post_status( $s['privacy_page'] ) ? get_permalink( $s['privacy_page'] ) : ( get_privacy_policy_url() ? get_privacy_policy_url() : null ),
			'transferNotice'  => (bool) $s['transfer_notice'],
			'googleNotice'    => (bool) $s['google_notice'],
			'reopenButton'    => (bool) $s['reopen_button'],
			'logEndpoint'     => $s['log_enabled'] ? rest_url( 'doruva-consent/v1/log' ) : null,
			'categories'      => $cats,
			'texts'           => $s['texts'] ? $s['texts'] : null,
			'google'          => array(
				// Kept on with Site Kit too: Site Kit's own default covers only its region list
				// (EEA, UK, Switzerland), so visitors elsewhere would get no denied default.
				'enabled'          => true,
				'mode'             => $s['google_mode'],
				'adsDataRedaction' => (bool) $s['ads_redaction'],
				'urlPassthrough'   => (bool) $s['url_passthrough'],
			),
		);
		/**
		 * Filter the configuration passed to the consent library.
		 *
		 * @param array $config Config.
		 */
		return apply_filters( 'doruva_consent_config', $config );
	}

	/**
	 * Print config, styles and the library.
	 */
	public function head() {
		if ( ! Settings::get( 'enabled' ) ) {
			return;
		}
		$suffix = ( defined( 'SCRIPT_DEBUG' ) && SCRIPT_DEBUG ) ? '' : '.min';
		wp_register_script( 'doruva-consent', DORUVA_CONSENT_URL . 'assets/doruva-consent' . $suffix . '.js', array(), DORUVA_CONSENT_VERSION, false );
		wp_add_inline_script(
			'doruva-consent',
			'window.doruvaConsentConfig=' . wp_json_encode( self::config(), JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES ) . ';',
			'before'
		);
		// Enqueued scripts print at wp_head priority 9. This one prints now (-1000), so the Google
		// Consent Mode default runs before any tag that a theme or plugin adds to <head>.
		wp_scripts()->do_items( array( 'doruva-consent' ) );
	}

	/**
	 * Stylesheet.
	 */
	public function styles() {
		if ( ! Settings::get( 'enabled' ) ) {
			return;
		}
		$suffix = ( defined( 'SCRIPT_DEBUG' ) && SCRIPT_DEBUG ) ? '' : '.min';
		wp_enqueue_style( 'doruva-consent', DORUVA_CONSENT_URL . 'assets/doruva-consent' . $suffix . '.css', array(), DORUVA_CONSENT_VERSION );
		wp_add_inline_style( 'doruva-consent', '.doruva-cookie-table__scroll{overflow-x:auto;margin:0 0 1.5em}.doruva-cookie-table table{width:100%;border-collapse:collapse;font-size:.92em}.doruva-cookie-table th,.doruva-cookie-table td{border:1px solid rgba(127,127,127,.35);padding:.5em .7em;text-align:left;vertical-align:top}.doruva-cookie-table th{font-weight:600}.doruva-cookie-table code{white-space:nowrap}' );
		$accent = sanitize_hex_color( (string) Settings::get( 'accent' ) );
		if ( $accent && '#0e7a57' !== $accent ) {
			wp_add_inline_style( 'doruva-consent', '.dc-root,.dc-placeholder{--dc-accent:' . $accent . ';}' );
		}
	}

	/**
	 * Tell the WP Consent API about the stored choice once its script is loaded.
	 */
	public function footer_bridge() {
		if ( ! Settings::get( 'enabled' ) || ! function_exists( 'wp_has_consent' ) ) {
			return;
		}
		$js = "(function(){window.wp_consent_type='optin';document.dispatchEvent(new CustomEvent('wp_consent_type_defined'));"
			. "var c=window.DoruvaConsent;if(!c||!c.get||typeof window.wp_set_consent!=='function')return;var g=c.get();"
			. "var m={functional:g.functional,preferences:g.functional,statistics:g.analytics,'statistics-anonymous':g.analytics,marketing:g.marketing};"
			. "for(var k in m){window.wp_set_consent(k,m[k]?'allow':'deny');}})();";
		wp_print_inline_script_tag( $js, array( 'id' => 'doruva-consent-wpca' ) );
	}
}
