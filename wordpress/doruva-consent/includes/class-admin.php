<?php
/**
 * Settings screen (Settings > Cookie Consent).
 *
 * @package Doruva\Consent
 */

namespace Doruva\Consent;

defined( 'ABSPATH' ) || exit;

/**
 * Admin.
 */
class Admin {

	const SLUG = 'doruva-consent';

	/**
	 * Hooks.
	 */
	public function register() {
		add_action( 'admin_menu', array( $this, 'menu' ) );
		add_action( 'admin_init', array( $this, 'settings' ) );
		add_action( 'admin_enqueue_scripts', array( $this, 'assets' ) );
		add_action( 'admin_post_doruva_consent_scan', array( $this, 'scan' ) );
		add_action( 'admin_post_doruva_consent_policy', array( $this, 'policy' ) );
		add_filter( 'plugin_action_links_' . DORUVA_CONSENT_BASENAME, array( $this, 'links' ) );
	}

	/**
	 * Menu.
	 */
	public function menu() {
		add_options_page( __( 'Cookie Consent', 'doruva-consent' ), __( 'Cookie Consent', 'doruva-consent' ), 'manage_options', self::SLUG, array( $this, 'render' ) );
	}

	/**
	 * Settings link on the plugins screen.
	 *
	 * @param array $links Links.
	 * @return array
	 */
	public function links( $links ) {
		array_unshift( $links, '<a href="' . esc_url( admin_url( 'options-general.php?page=' . self::SLUG ) ) . '">' . esc_html__( 'Settings', 'doruva-consent' ) . '</a>' );
		return $links;
	}

	/**
	 * Register the option.
	 */
	public function settings() {
		register_setting(
			'doruva_consent',
			Settings::OPTION,
			array(
				'type'              => 'array',
				'sanitize_callback' => array( Settings::class, 'sanitize' ),
				'default'           => Settings::defaults(),
			)
		);
	}

	/**
	 * Admin assets.
	 *
	 * @param string $hook Hook.
	 */
	public function assets( $hook ) {
		if ( 'settings_page_' . self::SLUG !== $hook ) {
			return;
		}
		wp_enqueue_style( 'doruva-consent-admin', DORUVA_CONSENT_URL . 'assets/admin.css', array(), DORUVA_CONSENT_VERSION );
		wp_enqueue_script( 'doruva-consent-admin', DORUVA_CONSENT_URL . 'assets/admin.js', array(), DORUVA_CONSENT_VERSION, true );
	}

	/**
	 * Detect known services on the home page and enable them.
	 */
	public function scan() {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html__( 'Sorry, you are not allowed to do that.', 'doruva-consent' ) );
		}
		check_admin_referer( 'doruva_consent_scan' );
		$found  = array();
		$errors = array();
		$pages  = array( home_url( '/' ) );
		foreach ( get_posts( array( 'post_type' => array( 'post', 'page' ), 'numberposts' => 4, 'post_status' => 'publish', 'fields' => 'ids' ) ) as $pid ) {
			$pages[] = get_permalink( $pid );
		}
		// A random token lets these requests see the unblocked page; visitors cannot guess it.
		$token = wp_generate_password( 40, false, false );
		set_transient( 'doruva_consent_scan_token', $token, 5 * MINUTE_IN_SECONDS );
		foreach ( array_unique( $pages ) as $url ) {
			$res = wp_remote_get( add_query_arg( 'doruva_consent_scan', rawurlencode( $token ), $url ), array( 'timeout' => 15, 'sslverify' => apply_filters( 'https_local_ssl_verify', false ) ) ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- Core filter.
			if ( is_wp_error( $res ) ) {
				$errors[] = $res->get_error_message();
				continue;
			}
			$code = (int) wp_remote_retrieve_response_code( $res );
			if ( 200 !== $code ) {
				/* translators: %d: HTTP status */
				$errors[] = sprintf( __( 'HTTP %d', 'doruva-consent' ), $code );
				continue;
			}
			$html = (string) wp_remote_retrieve_body( $res );
			foreach ( Services::all() as $id => $s ) {
				foreach ( array_merge( (array) ( $s['scripts'] ?? array() ), (array) ( $s['frames'] ?? array() ) ) as $needle ) {
					if ( false !== stripos( $html, $needle ) ) {
						$found[ $id ] = true;
					}
				}
			}
		}
		$all             = Settings::all();
		$all['services'] = array_values( array_unique( array_merge( (array) $all['services'], array_keys( $found ) ) ) );
		update_option( Settings::OPTION, Settings::sanitize( $all ) );
		delete_transient( 'doruva_consent_scan_token' );
		set_transient(
			'doruva_consent_scan_' . get_current_user_id(),
			array(
				'found'  => array_keys( $found ),
				'pages'  => count( array_unique( $pages ) ),
				'errors' => array_slice( array_unique( $errors ), 0, 3 ),
			),
			MINUTE_IN_SECONDS * 5
		);
		wp_safe_redirect( admin_url( 'options-general.php?page=' . self::SLUG . '&tab=services&scanned=1' ) );
		exit;
	}

	/**
	 * Create the cookie policy page.
	 */
	public function policy() {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html__( 'Sorry, you are not allowed to do that.', 'doruva-consent' ) );
		}
		check_admin_referer( 'doruva_consent_policy' );
		$id = Policy::create_page();
		wp_safe_redirect( $id ? get_edit_post_link( $id, 'url' ) : admin_url( 'options-general.php?page=' . self::SLUG ) );
		exit;
	}

	/**
	 * Field name.
	 *
	 * @param string $key Key.
	 * @return string
	 */
	protected function name( $key ) {
		return Settings::OPTION . '[' . $key . ']';
	}

	/**
	 * Checkbox row.
	 *
	 * @param array  $s     Settings.
	 * @param string $key   Key.
	 * @param string $label Label.
	 * @param string $help  Help.
	 */
	protected function check( $s, $key, $label, $help = '' ) {
		echo '<tr><th scope="row">' . esc_html( $label ) . '</th><td><label><input type="checkbox" name="' . esc_attr( $this->name( $key ) ) . '" value="1"' . checked( ! empty( $s[ $key ] ), true, false ) . '> ' . esc_html__( 'On', 'doruva-consent' ) . '</label>';
		if ( $help ) {
			echo '<p class="description">' . wp_kses( $help, array( 'a' => array( 'href' => array(), 'target' => array(), 'rel' => array() ), 'code' => array(), 'strong' => array() ) ) . '</p>';
		}
		echo '</td></tr>';
	}

	/**
	 * Select row.
	 *
	 * @param array  $s       Settings.
	 * @param string $key     Key.
	 * @param string $label   Label.
	 * @param array  $options Options.
	 * @param string $help    Help.
	 */
	protected function select( $s, $key, $label, $options, $help = '' ) {
		echo '<tr><th scope="row"><label for="dc-' . esc_attr( $key ) . '">' . esc_html( $label ) . '</label></th><td><select id="dc-' . esc_attr( $key ) . '" name="' . esc_attr( $this->name( $key ) ) . '">';
		foreach ( $options as $v => $l ) {
			echo '<option value="' . esc_attr( $v ) . '"' . selected( (string) $s[ $key ], (string) $v, false ) . '>' . esc_html( $l ) . '</option>';
		}
		echo '</select>';
		if ( $help ) {
			echo '<p class="description">' . wp_kses( $help, array( 'a' => array( 'href' => array(), 'target' => array(), 'rel' => array() ), 'code' => array(), 'strong' => array() ) ) . '</p>';
		}
		echo '</td></tr>';
	}

	/**
	 * Page dropdown row.
	 *
	 * @param array  $s     Settings.
	 * @param string $key   Key.
	 * @param string $label Label.
	 */
	protected function page( $s, $key, $label ) {
		echo '<tr><th scope="row"><label for="dc-' . esc_attr( $key ) . '">' . esc_html( $label ) . '</label></th><td>';
		wp_dropdown_pages(
			array(
				'name'              => esc_attr( $this->name( $key ) ),
				'id'                => 'dc-' . esc_attr( $key ),
				'selected'          => (int) $s[ $key ],
				'show_option_none'  => esc_html__( '— Select —', 'doruva-consent' ),
				'option_none_value' => '0',
				'post_status'       => array( 'publish', 'draft' ),
			)
		);
		echo '</td></tr>';
	}

	/**
	 * Render the screen.
	 */
	public function render() {
		if ( ! current_user_can( 'manage_options' ) ) {
			return;
		}
		$s    = Settings::all();
		$tabs = array(
			'general'  => __( 'General', 'doruva-consent' ),
			'services' => __( 'Services', 'doruva-consent' ),
			'cookies'  => __( 'Cookies', 'doruva-consent' ),
			'texts'    => __( 'Texts', 'doruva-consent' ),
			'records'  => __( 'Consent records', 'doruva-consent' ),
		);
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Tab switch only.
		$tab = isset( $_GET['tab'] ) ? sanitize_key( wp_unslash( $_GET['tab'] ) ) : 'general';
		$tab = isset( $tabs[ $tab ] ) ? $tab : 'general';
		echo '<div class="wrap dc-admin"><h1>' . esc_html__( 'Cookie Consent', 'doruva-consent' ) . ' <span class="dc-ver">' . esc_html( DORUVA_CONSENT_VERSION ) . '</span></h1>';
		echo '<p class="dc-lead">' . esc_html__( 'Cookie consent for KVKK and GDPR with Google Consent Mode v2. The services you select wait until the visitor allows them.', 'doruva-consent' ) . '</p>';
		$this->notices( $s );
		echo '<nav class="nav-tab-wrapper">';
		foreach ( $tabs as $id => $label ) {
			echo '<a class="nav-tab' . ( $tab === $id ? ' nav-tab-active' : '' ) . '" href="' . esc_url( admin_url( 'options-general.php?page=' . self::SLUG . '&tab=' . $id ) ) . '">' . esc_html( $label ) . '</a>';
		}
		echo '</nav>';
		if ( 'records' === $tab ) {
			$this->records( $s );
			echo '</div>';
			return;
		}
		echo '<form method="post" action="options.php">';
		settings_fields( 'doruva_consent' );
		// Keep the values of the other tabs.
		foreach ( $s as $key => $value ) {
			if ( ! $this->on_tab( $key, $tab ) ) {
				$this->hidden( $key, $value );
			}
		}
		echo '<table class="form-table" role="presentation">';
		call_user_func( array( $this, 'tab_' . $tab ), $s );
		echo '</table>';
		submit_button();
		echo '</form></div>';
	}

	/**
	 * Which tab shows a key.
	 *
	 * @param string $key Key.
	 * @param string $tab Tab.
	 * @return bool
	 */
	protected function on_tab( $key, $tab ) {
		$map = array(
			'general'  => array( 'enabled', 'layout', 'position', 'theme', 'accent', 'policy_page', 'privacy_page', 'transfer_notice', 'google_notice', 'reopen_button', 'expires_days', 'categories', 'log_enabled', 'log_retention' ),
			'services' => array( 'services', 'google_mode', 'ads_redaction', 'url_passthrough', 'block_gtm' ),
			'cookies'  => array( 'custom_cookies' ),
			'texts'    => array( 'texts' ),
		);
		return isset( $map[ $tab ] ) && in_array( $key, $map[ $tab ], true );
	}

	/**
	 * Hidden inputs for values of other tabs.
	 *
	 * @param string $key   Key.
	 * @param mixed  $value Value.
	 * @param string $base  Base name.
	 */
	protected function hidden( $key, $value, $base = '' ) {
		$name = $base ? $base . '[' . $key . ']' : $this->name( $key );
		if ( 'revision' === $key && ! $base ) {
			return;
		}
		if ( is_array( $value ) ) {
			foreach ( $value as $k => $v ) {
				$this->hidden( $k, $v, $name );
			}
			return;
		}
		if ( is_bool( $value ) && ! $value ) {
			return;
		}
		echo '<input type="hidden" name="' . esc_attr( $name ) . '" value="' . esc_attr( is_bool( $value ) ? '1' : (string) $value ) . '">';
	}

	/**
	 * Notices.
	 *
	 * @param array $s Settings.
	 */
	protected function notices( $s ) {
		if ( Frontend::site_kit_consent_mode() ) {
			echo '<div class="notice notice-info inline"><p>' . esc_html__( 'Google Site Kit consent mode is on. This plugin passes your visitors\' choices to Site Kit through the WP Consent API and also sends its own denied default, which covers visitors outside Site Kit\'s regions (for example Turkey).', 'doruva-consent' ) . '</p></div>';
		}
		if ( ! $s['policy_page'] ) {
			echo '<div class="notice notice-warning inline"><p>' . esc_html__( 'Select or create a cookie policy page. The banner links to it, and KVKK requires the information notice to be available before consent.', 'doruva-consent' ) . '</p><p><a class="button" href="' . esc_url( wp_nonce_url( admin_url( 'admin-post.php?action=doruva_consent_policy' ), 'doruva_consent_policy' ) ) . '">' . esc_html__( 'Create a cookie policy page', 'doruva-consent' ) . '</a></p></div>';
		}
		if ( $s['policy_page'] && 'publish' !== get_post_status( $s['policy_page'] ) ) {
			echo '<div class="notice notice-warning inline"><p>' . esc_html__( 'The cookie policy page is not published yet, so the banner does not link to it. Review the text, then publish the page.', 'doruva-consent' ) . '</p><p><a class="button" href="' . esc_url( (string) get_edit_post_link( $s['policy_page'] ) ) . '">' . esc_html__( 'Edit the cookie policy page', 'doruva-consent' ) . '</a></p></div>';
		}
		if ( ! $s['services'] ) {
			echo '<div class="notice notice-warning inline"><p>' . esc_html__( 'No services are selected for blocking yet. Scan the site to find the analytics, advertising and embed services it uses.', 'doruva-consent' ) . '</p><p><a class="button button-primary" href="' . esc_url( wp_nonce_url( admin_url( 'admin-post.php?action=doruva_consent_scan' ), 'doruva_consent_scan' ) ) . '">' . esc_html__( 'Scan the site', 'doruva-consent' ) . '</a></p></div>';
		}
	}

	/**
	 * General tab.
	 *
	 * @param array $s Settings.
	 */
	protected function tab_general( $s ) {
		$this->check( $s, 'enabled', __( 'Show the cookie banner', 'doruva-consent' ) );
		$this->page( $s, 'policy_page', __( 'Cookie policy page', 'doruva-consent' ) );
		$this->page( $s, 'privacy_page', __( 'Privacy notice page (aydınlatma metni)', 'doruva-consent' ) );
		echo '<tr><th scope="row">' . esc_html__( 'Categories', 'doruva-consent' ) . '</th><td><fieldset>';
		echo '<label><input type="checkbox" checked disabled> ' . esc_html__( 'Necessary (always on)', 'doruva-consent' ) . '</label><br>';
		foreach ( array( 'functional', 'analytics', 'marketing' ) as $cat ) {
			echo '<label><input type="checkbox" name="' . esc_attr( $this->name( 'categories' ) ) . '[]" value="' . esc_attr( $cat ) . '"' . checked( in_array( $cat, (array) $s['categories'], true ), true, false ) . '> ' . esc_html( Policy::labels()[ $cat ] ) . '</label><br>';
		}
		echo '<p class="description">' . esc_html__( 'Show only the categories your site really uses.', 'doruva-consent' ) . '</p></fieldset></td></tr>';
		$this->select( $s, 'layout', __( 'Layout', 'doruva-consent' ), array( 'box' => __( 'Box in a corner', 'doruva-consent' ), 'bar' => __( 'Bar', 'doruva-consent' ), 'center' => __( 'Centre (dialog)', 'doruva-consent' ) ) );
		$this->select( $s, 'position', __( 'Position', 'doruva-consent' ), array( 'left' => __( 'Left / bottom', 'doruva-consent' ), 'right' => __( 'Right', 'doruva-consent' ), 'top' => __( 'Top (bar only)', 'doruva-consent' ) ) );
		$this->select( $s, 'theme', __( 'Colour scheme', 'doruva-consent' ), array( 'auto' => __( 'Follow the visitor\'s system', 'doruva-consent' ), 'light' => __( 'Light', 'doruva-consent' ), 'dark' => __( 'Dark', 'doruva-consent' ) ) );
		echo '<tr><th scope="row"><label for="dc-accent">' . esc_html__( 'Button colour', 'doruva-consent' ) . '</label></th><td><input type="color" id="dc-accent" name="' . esc_attr( $this->name( 'accent' ) ) . '" value="' . esc_attr( $s['accent'] ) . '"><p class="description">' . esc_html__( 'Accept, Reject and Settings always share this colour so no choice is pushed.', 'doruva-consent' ) . '</p></td></tr>';
		$this->check( $s, 'transfer_notice', __( 'Transfer abroad notice', 'doruva-consent' ), __( 'Tells visitors that some providers process data outside Türkiye (KVKK art. 9).', 'doruva-consent' ) );
		$this->check( $s, 'google_notice', __( 'Link to Google\'s data use page', 'doruva-consent' ), __( 'Google\'s EU User Consent Policy audits look for a link to <a href="https://business.safety.google/privacy/" target="_blank" rel="noopener">business.safety.google/privacy</a> when Google services are used.', 'doruva-consent' ) );
		$this->check( $s, 'reopen_button', __( 'Floating settings button', 'doruva-consent' ), __( 'Lets visitors change or withdraw consent as easily as they gave it. You can also add <code>[doruva_cookie_settings]</code> or a link to <code>#cookie-settings</code> anywhere, e.g. in the footer.', 'doruva-consent' ) );
		echo '<tr><th scope="row"><label for="dc-expires">' . esc_html__( 'Remember the choice for', 'doruva-consent' ) . '</label></th><td><input type="number" id="dc-expires" min="1" max="395" name="' . esc_attr( $this->name( 'expires_days' ) ) . '" value="' . esc_attr( $s['expires_days'] ) . '" class="small-text"> ' . esc_html__( 'days', 'doruva-consent' ) . '<p class="description">' . esc_html__( 'Visitors are asked again after this period. The KVKK guide uses 365 days in its example.', 'doruva-consent' ) . '</p></td></tr>';
		$this->check( $s, 'log_enabled', __( 'Keep consent records', 'doruva-consent' ), __( 'Stores a random consent ID, time, choices, policy revision and a shortened IP address as proof of consent.', 'doruva-consent' ) );
		echo '<tr><th scope="row"><label for="dc-ret">' . esc_html__( 'Delete records after', 'doruva-consent' ) . '</label></th><td><input type="number" id="dc-ret" min="30" max="3650" name="' . esc_attr( $this->name( 'log_retention' ) ) . '" value="' . esc_attr( $s['log_retention'] ) . '" class="small-text"> ' . esc_html__( 'days', 'doruva-consent' ) . '</td></tr>';
		/* translators: %d: revision number */
		echo '<tr><th scope="row">' . esc_html__( 'Ask everyone again', 'doruva-consent' ) . '</th><td><label><input type="checkbox" name="' . esc_attr( $this->name( 'bump_revision' ) ) . '" value="1"> ' . esc_html( sprintf( __( 'Start a new policy revision (now %d)', 'doruva-consent' ), (int) $s['revision'] ) ) . '</label><p class="description">' . esc_html__( 'Use it when the purposes or providers change. Adding categories or services does this automatically.', 'doruva-consent' ) . '</p></td></tr>';
	}

	/**
	 * Services tab.
	 *
	 * @param array $s Settings.
	 */
	protected function tab_services( $s ) {
		$found = get_transient( 'doruva_consent_scan_' . get_current_user_id() );
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Display only.
		if ( isset( $_GET['scanned'] ) && is_array( $found ) ) {
			$names = array_map(
				static function ( $id ) {
					return Services::all()[ $id ]['label'] ?? $id;
				},
				(array) $found['found']
			);
			if ( $names ) {
				/* translators: 1: number of pages, 2: list of services */
				$msg   = sprintf( __( 'Scanned %1$d pages. Found and enabled: %2$s.', 'doruva-consent' ), $found['pages'], implode( ', ', $names ) );
				$class = 'notice-success';
			} elseif ( $found['errors'] && count( $found['errors'] ) >= $found['pages'] ) {
				/* translators: %s: error message */
				$msg   = sprintf( __( 'The site could not load its own pages (%s). Some hosts block these requests; select the services below by hand.', 'doruva-consent' ), implode( '; ', $found['errors'] ) );
				$class = 'notice-error';
			} else {
				/* translators: %d: number of pages */
				$msg   = sprintf( __( 'Scanned %d pages. No known service was found; select any that load only on other pages.', 'doruva-consent' ), $found['pages'] );
				$class = 'notice-warning';
			}
			echo '<tr><td colspan="2"><div class="notice ' . esc_attr( $class ) . ' inline"><p>' . esc_html( $msg ) . '</p></div></td></tr>';
		}
		echo '<tr><th scope="row">' . esc_html__( 'Block until consent', 'doruva-consent' ) . '</th><td><fieldset class="dc-services">';
		foreach ( Services::all() as $id => $svc ) {
			echo '<label><input type="checkbox" name="' . esc_attr( $this->name( 'services' ) ) . '[]" value="' . esc_attr( $id ) . '"' . checked( in_array( $id, (array) $s['services'], true ), true, false ) . '> <strong>' . esc_html( $svc['label'] ) . '</strong> <span class="dc-cat-tag">' . esc_html( Policy::labels()[ $svc['category'] ] ) . '</span></label>';
		}
		echo '<p class="description">' . esc_html__( 'Selected services are rewritten in the page output so they load only after their category is allowed, and their cookies are listed in the banner and the policy. Other scripts can be blocked by adding type="text/plain" data-consent="analytics" (or functional, marketing) to the script tag.', 'doruva-consent' ) . '</p>';
		echo '<p><a class="button" href="' . esc_url( wp_nonce_url( admin_url( 'admin-post.php?action=doruva_consent_scan' ), 'doruva_consent_scan' ) ) . '">' . esc_html__( 'Scan the site again', 'doruva-consent' ) . '</a></p></fieldset></td></tr>';
		$this->select(
			$s,
			'google_mode',
			__( 'Google Consent Mode', 'doruva-consent' ),
			array(
				'basic'    => __( 'Basic: Google tags wait for consent (recommended for KVKK)', 'doruva-consent' ),
				'advanced' => __( 'Advanced: Google tags load with consent denied and send cookieless pings', 'doruva-consent' ),
			),
			__( 'Both send the v2 signals (ad_storage, ad_user_data, ad_personalization, analytics_storage). Basic sends nothing to Google before consent. Advanced lets Google model conversions but sends cookieless requests to servers abroad before consent; choose it only if your legal assessment allows it.', 'doruva-consent' )
		);
		$this->check( $s, 'ads_redaction', __( 'Redact ad click IDs while ads are denied', 'doruva-consent' ), __( 'Sets <code>ads_data_redaction</code>.', 'doruva-consent' ) );
		$this->check( $s, 'url_passthrough', __( 'Pass ad click IDs through URLs', 'doruva-consent' ), __( 'Sets <code>url_passthrough</code> to keep conversion measurement when cookies are denied.', 'doruva-consent' ) );
		$this->check( $s, 'block_gtm', __( 'Also block Google Tag Manager', 'doruva-consent' ), __( 'On by default, so no request reaches Google before consent. Turn off only if every tag in your container has consent settings (Google tags follow Consent Mode on their own; set "Require additional consent" for the others).', 'doruva-consent' ) );
	}

	/**
	 * Cookies tab.
	 *
	 * @param array $s Settings.
	 */
	protected function tab_cookies( $s ) {
		echo '<tr><td colspan="2"><p>' . esc_html__( 'Cookies of the selected services are listed automatically. Add the cookies of your theme and other plugins here (KVKK asks for name, purpose, duration, provider and party).', 'doruva-consent' ) . '</p>';
		echo '<table class="widefat dc-cookies"><thead><tr><th>' . esc_html__( 'Cookie', 'doruva-consent' ) . '</th><th>' . esc_html__( 'Category', 'doruva-consent' ) . '</th><th>' . esc_html__( 'Provider', 'doruva-consent' ) . '</th><th>' . esc_html__( 'Purpose', 'doruva-consent' ) . '</th><th>' . esc_html__( 'Duration', 'doruva-consent' ) . '</th><th>' . esc_html__( 'Party', 'doruva-consent' ) . '</th><th>' . esc_html__( 'Country', 'doruva-consent' ) . '</th><th></th></tr></thead><tbody id="dc-cookie-rows">';
		$rows   = (array) $s['custom_cookies'];
		$rows[] = array( 'name' => '', 'category' => 'necessary', 'provider' => '', 'purpose' => '', 'duration' => '', 'party' => 'first', 'country' => '' );
		foreach ( $rows as $i => $r ) {
			$n = $this->name( 'custom_cookies' ) . '[' . $i . ']';
			echo '<tr>';
			echo '<td><input type="text" name="' . esc_attr( $n ) . '[name]" value="' . esc_attr( $r['name'] ) . '" placeholder="wp_lang"></td>';
			echo '<td><select name="' . esc_attr( $n ) . '[category]">';
			foreach ( Policy::labels() as $k => $l ) {
				echo '<option value="' . esc_attr( $k ) . '"' . selected( $r['category'], $k, false ) . '>' . esc_html( $l ) . '</option>';
			}
			echo '</select></td>';
			foreach ( array( 'provider', 'purpose', 'duration' ) as $f ) {
				echo '<td><input type="text" name="' . esc_attr( $n ) . '[' . esc_attr( $f ) . ']" value="' . esc_attr( $r[ $f ] ) . '"></td>';
			}
			echo '<td><select name="' . esc_attr( $n ) . '[party]"><option value="first"' . selected( $r['party'], 'first', false ) . '>' . esc_html__( 'First party', 'doruva-consent' ) . '</option><option value="third"' . selected( $r['party'], 'third', false ) . '>' . esc_html__( 'Third party', 'doruva-consent' ) . '</option></select></td>';
			echo '<td><input type="text" name="' . esc_attr( $n ) . '[country]" value="' . esc_attr( $r['country'] ) . '" size="8"></td>';
			echo '<td><button type="button" class="button-link dc-remove" aria-label="' . esc_attr__( 'Remove', 'doruva-consent' ) . '">×</button></td>';
			echo '</tr>';
		}
		echo '</tbody></table><p><button type="button" class="button" id="dc-add-cookie">' . esc_html__( 'Add cookie', 'doruva-consent' ) . '</button></p></td></tr>';
	}

	/**
	 * Texts tab.
	 *
	 * @param array $s Settings.
	 */
	protected function tab_texts( $s ) {
		$keys = array(
			'bannerTitle'  => __( 'Banner title', 'doruva-consent' ),
			'bannerText'   => __( 'Banner text ({policy} becomes the policy link)', 'doruva-consent' ),
			'transferNote' => __( 'Transfer abroad notice', 'doruva-consent' ),
			'acceptAll'    => __( 'Accept button', 'doruva-consent' ),
			'rejectAll'    => __( 'Reject button', 'doruva-consent' ),
			'customize'    => __( 'Settings button', 'doruva-consent' ),
			'modalText'    => __( 'Settings dialog text', 'doruva-consent' ),
		);
		$langs = array( 'tr' => 'Türkçe', 'en' => 'English' );
		echo '<tr><td colspan="2"><p>' . esc_html__( 'Leave empty to use the built-in texts, which follow the KVKK cookie guide. Do not write "by using the site you accept cookies": that is not valid consent.', 'doruva-consent' ) . '</p></td></tr>';
		foreach ( $langs as $lang => $lang_label ) {
			echo '<tr><th colspan="2"><h2>' . esc_html( $lang_label ) . '</h2></th></tr>';
			foreach ( $keys as $key => $label ) {
				$val = $s['texts'][ $lang ][ $key ] ?? '';
				$n   = $this->name( 'texts' ) . '[' . $lang . '][' . $key . ']';
				echo '<tr><th scope="row"><label for="dc-t-' . esc_attr( $lang . $key ) . '">' . esc_html( $label ) . '</label></th><td><textarea id="dc-t-' . esc_attr( $lang . $key ) . '" class="large-text" rows="' . ( strlen( $key ) > 9 ? 3 : 1 ) . '" name="' . esc_attr( $n ) . '">' . esc_textarea( $val ) . '</textarea></td></tr>';
			}
		}
	}

	/**
	 * Records tab.
	 *
	 * @param array $s Settings.
	 */
	protected function records( $s ) {
		list( $rows, $stats ) = Log::recent( 50 );
		$labels = array(
			'accept_all_banner' => __( 'Accept all (banner)', 'doruva-consent' ),
			'reject_all_banner' => __( 'Reject all (banner)', 'doruva-consent' ),
			'accept_all_modal'  => __( 'Accept all (settings)', 'doruva-consent' ),
			'reject_all_modal'  => __( 'Reject all (settings)', 'doruva-consent' ),
			'custom_modal'      => __( 'Custom choice', 'doruva-consent' ),
			'placeholder'       => __( 'Allowed from an embed', 'doruva-consent' ),
		);
		echo '<h2>' . esc_html__( 'Last 30 days', 'doruva-consent' ) . '</h2><div class="dc-stats">';
		if ( ! $stats ) {
			echo '<p>' . esc_html__( 'No records yet.', 'doruva-consent' ) . '</p>';
		}
		foreach ( $stats as $st ) {
			echo '<div class="dc-stat"><b>' . esc_html( number_format_i18n( (int) $st['n'] ) ) . '</b><span>' . esc_html( $labels[ $st['method'] ] ?? $st['method'] ) . '</span></div>';
		}
		echo '</div>';
		echo '<p><a class="button" href="' . esc_url( wp_nonce_url( admin_url( 'admin-post.php?action=doruva_consent_export' ), 'doruva_consent_export' ) ) . '">' . esc_html__( 'Export all records (CSV)', 'doruva-consent' ) . '</a></p>';
		/* translators: %d: days */
		echo '<p class="description">' . esc_html( sprintf( __( 'Records are deleted automatically after %d days. IP addresses are stored shortened (the last block is removed).', 'doruva-consent' ), (int) $s['log_retention'] ) ) . '</p>';
		echo '<table class="widefat striped"><thead><tr><th>' . esc_html__( 'Time (UTC)', 'doruva-consent' ) . '</th><th>' . esc_html__( 'Consent ID', 'doruva-consent' ) . '</th><th>' . esc_html__( 'Choice', 'doruva-consent' ) . '</th><th>' . esc_html__( 'Categories', 'doruva-consent' ) . '</th><th>' . esc_html__( 'Revision', 'doruva-consent' ) . '</th><th>' . esc_html__( 'Page', 'doruva-consent' ) . '</th><th>' . esc_html__( 'IP (shortened)', 'doruva-consent' ) . '</th></tr></thead><tbody>';
		foreach ( $rows as $r ) {
			$c   = json_decode( $r['choices'], true );
			$cat = array();
			foreach ( (array) $c as $k => $v ) {
				$cat[] = ( Policy::labels()[ $k ] ?? $k ) . ': ' . ( $v ? '✓' : '✗' );
			}
			echo '<tr><td>' . esc_html( $r['created_at'] ) . '</td><td><code>' . esc_html( $r['consent_id'] ) . '</code></td><td>' . esc_html( $labels[ $r['method'] ] ?? $r['method'] ) . '</td><td>' . esc_html( implode( ', ', $cat ) ) . '</td><td>' . esc_html( $r['revision'] ) . '</td><td>' . esc_html( $r['url'] ) . '</td><td>' . esc_html( $r['ip'] ) . '</td></tr>';
		}
		if ( ! $rows ) {
			echo '<tr><td colspan="7">' . esc_html__( 'No records yet.', 'doruva-consent' ) . '</td></tr>';
		}
		echo '</tbody></table>';
	}
}
