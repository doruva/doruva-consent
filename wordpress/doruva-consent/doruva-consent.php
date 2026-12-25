<?php
/**
 * Plugin Name:       Doruva Consent
 * Plugin URI:        https://github.com/doruva/doruva-consent
 * Description:       Free KVKK and GDPR cookie consent with Google Consent Mode v2: blocks analytics, advertising and embeds until the visitor allows them, keeps consent records and builds the cookie policy.
 * Version:           1.1.1
 * Requires at least: 6.4
 * Requires PHP:      7.4
 * Author:            Doruva
 * Author URI:        https://github.com/doruva
 * License:           GPLv2 or later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       doruva-consent
 * Domain Path:       /languages
 *
 * @package Doruva\Consent
 */

defined( 'ABSPATH' ) || exit;

define( 'DORUVA_CONSENT_VERSION', '1.1.1' );
define( 'DORUVA_CONSENT_FILE', __FILE__ );
define( 'DORUVA_CONSENT_BASENAME', plugin_basename( __FILE__ ) );
define( 'DORUVA_CONSENT_URL', plugin_dir_url( __FILE__ ) );

require_once __DIR__ . '/includes/class-settings.php';
require_once __DIR__ . '/includes/class-services.php';
require_once __DIR__ . '/includes/class-blocker.php';
require_once __DIR__ . '/includes/class-frontend.php';
require_once __DIR__ . '/includes/class-log.php';
require_once __DIR__ . '/includes/class-policy.php';
require_once __DIR__ . '/includes/class-admin.php';

register_activation_hook(
	__FILE__,
	static function () {
		\Doruva\Consent\Log::install();
	}
);
register_deactivation_hook(
	__FILE__,
	static function () {
		wp_clear_scheduled_hook( \Doruva\Consent\Log::CRON );
	}
);

// bundled-translations:start (left out of the WordPress.org package, which gets its translations from translate.wordpress.org).
add_action(
	'init',
	static function () {
		// phpcs:ignore PluginCheck.CodeAnalysis.DiscouragedFunctions.load_plugin_textdomainFound -- Bundled Turkish translation is shipped with the plugin.
		load_plugin_textdomain( 'doruva-consent', false, dirname( DORUVA_CONSENT_BASENAME ) . '/languages' );
	},
	0
);
// bundled-translations:end

add_action(
	'plugins_loaded',
	static function () {
		if ( get_option( 'doruva_consent_db' ) !== \Doruva\Consent\Log::DB_VERSION ) {
			\Doruva\Consent\Log::install();
		}
		( new \Doruva\Consent\Frontend() )->register();
		( new \Doruva\Consent\Log() )->register();
		( new \Doruva\Consent\Policy() )->register();
		if ( is_admin() ) {
			( new \Doruva\Consent\Admin() )->register();
		}
	}
);
