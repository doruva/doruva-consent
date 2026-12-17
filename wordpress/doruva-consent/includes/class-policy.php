<?php
/**
 * Cookie policy: shortcodes and a generated starting page.
 *
 * [doruva_cookie_table]          table of the cookies in use, grouped by category
 * [doruva_cookie_settings]       link/button that opens the cookie settings
 *
 * @package Doruva\Consent
 */

namespace Doruva\Consent;

defined( 'ABSPATH' ) || exit;

/**
 * Policy.
 */
class Policy {

	/**
	 * Hooks.
	 */
	public function register() {
		add_shortcode( 'doruva_cookie_table', array( $this, 'table' ) );
		add_shortcode( 'doruva_cookie_settings', array( $this, 'settings_link' ) );
	}

	/**
	 * Category labels.
	 *
	 * @return array
	 */
	public static function labels() {
		return array(
			'necessary'  => __( 'Necessary', 'doruva-consent' ),
			'functional' => __( 'Functional', 'doruva-consent' ),
			'analytics'  => __( 'Analytics', 'doruva-consent' ),
			'marketing'  => __( 'Marketing', 'doruva-consent' ),
		);
	}

	/**
	 * Category legal basis texts for the policy.
	 *
	 * @return array
	 */
	public static function bases() {
		return array(
			'necessary'  => __( 'Necessary for the service you request or for our legitimate interest in running a secure site (KVKK art. 5/2-c and 5/2-f). No consent is asked.', 'doruva-consent' ),
			'functional' => __( 'Your explicit consent (KVKK art. 5/1).', 'doruva-consent' ),
			'analytics'  => __( 'Your explicit consent (KVKK art. 5/1).', 'doruva-consent' ),
			'marketing'  => __( 'Your explicit consent (KVKK art. 5/1).', 'doruva-consent' ),
		);
	}

	/**
	 * [doruva_cookie_table].
	 *
	 * @return string
	 */
	public function table() {
		$cats   = array_merge( array( 'necessary' ), (array) Settings::get( 'categories' ) );
		$labels = self::labels();
		$bases  = self::bases();
		$html   = '<div class="doruva-cookie-table">';
		foreach ( $cats as $cat ) {
			$rows  = Frontend::cookies_for( $cat );
			$html .= '<h3>' . esc_html( $labels[ $cat ] ) . '</h3>';
			$html .= '<p><em>' . esc_html__( 'Legal basis:', 'doruva-consent' ) . '</em> ' . esc_html( $bases[ $cat ] ) . '</p>';
			if ( ! $rows ) {
				$html .= '<p>' . esc_html__( 'No cookies of this category are used.', 'doruva-consent' ) . '</p>';
				continue;
			}
			$html .= '<div class="doruva-cookie-table__scroll"><table><thead><tr><th>' . esc_html__( 'Cookie', 'doruva-consent' ) . '</th><th>' . esc_html__( 'Provider', 'doruva-consent' ) . '</th><th>' . esc_html__( 'Purpose', 'doruva-consent' ) . '</th><th>' . esc_html__( 'Duration', 'doruva-consent' ) . '</th><th>' . esc_html__( 'Party', 'doruva-consent' ) . '</th><th>' . esc_html__( 'Country', 'doruva-consent' ) . '</th></tr></thead><tbody>';
			foreach ( $rows as $r ) {
				$html .= '<tr><td><code>' . esc_html( $r['name'] ) . '</code></td><td>' . esc_html( $r['provider'] ) . '</td><td>' . esc_html( $r['purpose'] ) . '</td><td>' . esc_html( $r['duration'] ) . '</td><td>' . esc_html( 'third' === $r['party'] ? __( 'Third party', 'doruva-consent' ) : __( 'First party', 'doruva-consent' ) ) . '</td><td>' . esc_html( $r['country'] ? $r['country'] : '—' ) . '</td></tr>';
			}
			$html .= '</tbody></table></div>';
		}
		return $html . '</div>';
	}

	/**
	 * [doruva_cookie_settings text="..."].
	 *
	 * @param array $atts Attributes.
	 * @return string
	 */
	public function settings_link( $atts ) {
		$atts = shortcode_atts( array( 'text' => __( 'Cookie settings', 'doruva-consent' ) ), $atts );
		return '<a href="#cookie-settings" data-consent-open role="button">' . esc_html( $atts['text'] ) . '</a>';
	}

	/**
	 * Starting text for the cookie policy page. The site owner completes the
	 * bracketed parts; this is a template, not legal advice.
	 *
	 * @return string Block markup.
	 */
	public static function template() {
		$site = get_bloginfo( 'name' );
		$url  = home_url( '/' );
		$p    = static function ( $text ) {
			return "<!-- wp:paragraph -->\n<p>" . $text . "</p>\n<!-- /wp:paragraph -->\n\n";
		};
		$h    = static function ( $text ) {
			return "<!-- wp:heading -->\n<h2 class=\"wp-block-heading\">" . esc_html( $text ) . "</h2>\n<!-- /wp:heading -->\n\n";
		};
		$out  = '';
		/* translators: 1: site name, 2: site URL */
		$out .= $p( esc_html( sprintf( __( 'This cookie policy explains which cookies %1$s (%2$s) uses, for which purposes and on which legal basis, and how you can manage your choices. It is part of our privacy notice under the Turkish Personal Data Protection Law No. 6698 (KVKK).', 'doruva-consent' ), $site, $url ) ) );
		$out .= $h( __( 'Data controller', 'doruva-consent' ) );
		$out .= $p( esc_html__( '[Company title, address, KEP or e-mail address, MERSİS number]', 'doruva-consent' ) );
		$out .= $h( __( 'What is a cookie?', 'doruva-consent' ) );
		$out .= $p( esc_html__( 'Cookies are small text files that a website stores in your browser. Similar technologies (local storage, pixels) are treated in the same way in this policy.', 'doruva-consent' ) );
		$out .= $h( __( 'Cookies we use', 'doruva-consent' ) );
		$out .= $p( esc_html__( 'Necessary cookies are always active because the site cannot work without them. All other cookies are used only after you allow their category, and you can withdraw your consent at any time.', 'doruva-consent' ) );
		$out .= "<!-- wp:shortcode -->\n[doruva_cookie_table]\n<!-- /wp:shortcode -->\n\n";
		$out .= $h( __( 'Transfers abroad', 'doruva-consent' ) );
		$out .= $p( esc_html__( 'Some analytics and advertising providers listed above process data on servers outside Türkiye. These transfers take place only after you allow the related category and in line with article 9 of KVKK. [Describe the transfer mechanism used, e.g. the standard contract signed with the provider and notified to the Authority.]', 'doruva-consent' ) );
		$out .= $h( __( 'Managing and withdrawing your consent', 'doruva-consent' ) );
		$out .= $p( esc_html__( 'You can change or withdraw your choices at any time with the cookie icon in the corner of the page or with this link:', 'doruva-consent' ) . ' [doruva_cookie_settings]' );
		$out .= $p( esc_html__( 'You can also delete or block cookies in your browser settings; some parts of the site may then not work as expected.', 'doruva-consent' ) );
		$out .= $h( __( 'Your rights', 'doruva-consent' ) );
		$out .= $p( esc_html__( 'Under article 11 of KVKK you may ask whether your personal data is processed, request information, ask for correction or deletion, object to results produced by automated analysis and claim compensation. Send your request to the data controller address above in line with the Communiqué on the Procedures and Principles of Application to the Data Controller.', 'doruva-consent' ) );
		/* translators: %s: date */
		$out .= $p( '<em>' . esc_html( sprintf( __( 'Last updated: %s', 'doruva-consent' ), wp_date( get_option( 'date_format' ) ) ) ) . '</em>' );
		return $out;
	}

	/**
	 * Create the policy page as a draft and select it.
	 *
	 * @return int Page id.
	 */
	public static function create_page() {
		$id = wp_insert_post(
			array(
				'post_type'    => 'page',
				'post_status'  => 'draft',
				'post_title'   => __( 'Cookie Policy', 'doruva-consent' ),
				'post_content' => self::template(),
			)
		);
		if ( $id && ! is_wp_error( $id ) ) {
			$all                = Settings::all();
			$all['policy_page'] = (int) $id;
			update_option( Settings::OPTION, $all );
			return (int) $id;
		}
		return 0;
	}
}
