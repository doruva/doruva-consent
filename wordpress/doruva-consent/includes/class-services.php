<?php
/**
 * Known third-party services: how to recognise them in the page output, which
 * consent category they need and which cookies they set.
 *
 * @package Doruva\Consent
 */

namespace Doruva\Consent;

defined( 'ABSPATH' ) || exit;

/**
 * Service registry.
 */
class Services {

	/**
	 * All known services.
	 *
	 * Keys: label, category, scripts (substrings of a script src or inline body),
	 * frames (substrings of an iframe src), google (true when Google Consent Mode
	 * covers it), cookies (name, provider, purpose, duration, party, country).
	 *
	 * @return array
	 */
	public static function all() {
		$services = array(
			'google-analytics' => array(
				'label'    => 'Google Analytics',
				'category' => 'analytics',
				'google'   => true,
				// G- is a GA4 stream, GT- a Google tag (used by Site Kit and newer setups).
				'scripts'  => array( 'gtag/js?id=G-', 'gtag/js?id=GT-', 'google-analytics.com/analytics.js', "'config', 'G-", "'config','G-", '"config", "G-', '"config","G-', "'config', 'GT-", "'config','GT-", '"config", "GT-', '"config","GT-' ),
				'cookies'  => array(
					array( '_ga', 'Google', __( 'Distinguishes visitors for statistics.', 'doruva-consent' ), __( '2 years', 'doruva-consent' ), 'third', __( 'USA', 'doruva-consent' ) ),
					array( '_ga_*', 'Google', __( 'Keeps the session state for statistics.', 'doruva-consent' ), __( '2 years', 'doruva-consent' ), 'third', __( 'USA', 'doruva-consent' ) ),
				),
			),
			'google-ads'       => array(
				'label'    => 'Google Ads',
				'category' => 'marketing',
				'google'   => true,
				'scripts'  => array( 'gtag/js?id=AW-', 'gtag/js?id=DC-', "'config', 'AW-", "'config','AW-", '"config", "AW-', '"config","AW-', "'config', 'DC-", "'config','DC-", 'googleadservices.com', 'googlesyndication.com/pagead/conversion' ),
				'cookies'  => array(
					array( '_gcl_au', 'Google', __( 'Measures ad conversions.', 'doruva-consent' ), __( '3 months', 'doruva-consent' ), 'third', __( 'USA', 'doruva-consent' ) ),
					array( 'IDE', 'Google (doubleclick.net)', __( 'Shows and measures personalised ads.', 'doruva-consent' ), __( '13 months', 'doruva-consent' ), 'third', __( 'USA', 'doruva-consent' ) ),
				),
			),
			'google-tag-manager' => array(
				'label'    => 'Google Tag Manager',
				'category' => 'analytics',
				'google'   => true,
				'optional' => true,
				'scripts'  => array( 'googletagmanager.com/gtm.js', 'googletagmanager.com/ns.html' ),
				'cookies'  => array(),
			),
			'meta-pixel'       => array(
				'label'    => 'Meta Pixel (Facebook, Instagram)',
				'category' => 'marketing',
				'scripts'  => array( 'connect.facebook.net', 'fbq(' ),
				'cookies'  => array(
					array( '_fbp', 'Meta Platforms', __( 'Measures and targets ads on Meta.', 'doruva-consent' ), __( '3 months', 'doruva-consent' ), 'third', __( 'USA', 'doruva-consent' ) ),
					array( '_fbc', 'Meta Platforms', __( 'Stores the last ad click.', 'doruva-consent' ), __( '3 months', 'doruva-consent' ), 'third', __( 'USA', 'doruva-consent' ) ),
				),
			),
			'microsoft-clarity' => array(
				'label'    => 'Microsoft Clarity',
				'category' => 'analytics',
				'scripts'  => array( 'clarity.ms/tag', 'clarity.ms' ),
				'cookies'  => array(
					array( '_clck', 'Microsoft', __( 'Keeps the Clarity user ID.', 'doruva-consent' ), __( '1 year', 'doruva-consent' ), 'third', __( 'USA', 'doruva-consent' ) ),
					array( '_clsk', 'Microsoft', __( 'Joins page views into one session recording.', 'doruva-consent' ), __( '1 day', 'doruva-consent' ), 'third', __( 'USA', 'doruva-consent' ) ),
				),
			),
			'microsoft-ads'    => array(
				'label'    => 'Microsoft Advertising (UET)',
				'category' => 'marketing',
				'scripts'  => array( 'bat.bing.com' ),
				'cookies'  => array(
					array( '_uetsid', 'Microsoft', __( 'Measures ad conversions.', 'doruva-consent' ), __( '1 day', 'doruva-consent' ), 'third', __( 'USA', 'doruva-consent' ) ),
					array( '_uetvid', 'Microsoft', __( 'Measures ad conversions.', 'doruva-consent' ), __( '13 months', 'doruva-consent' ), 'third', __( 'USA', 'doruva-consent' ) ),
				),
			),
			'hotjar'           => array(
				'label'    => 'Hotjar',
				'category' => 'analytics',
				'scripts'  => array( 'static.hotjar.com', 'hotjar.com/c/hotjar' ),
				'cookies'  => array(
					array( '_hjSessionUser_*', 'Hotjar', __( 'Keeps the Hotjar user ID.', 'doruva-consent' ), __( '1 year', 'doruva-consent' ), 'third', __( 'EU (Ireland)', 'doruva-consent' ) ),
					array( '_hjSession_*', 'Hotjar', __( 'Keeps the current session.', 'doruva-consent' ), __( '30 minutes', 'doruva-consent' ), 'third', __( 'EU (Ireland)', 'doruva-consent' ) ),
				),
			),
			'tiktok-pixel'     => array(
				'label'    => 'TikTok Pixel',
				'category' => 'marketing',
				'scripts'  => array( 'analytics.tiktok.com' ),
				'cookies'  => array(
					array( '_ttp', 'TikTok', __( 'Measures and targets ads on TikTok.', 'doruva-consent' ), __( '13 months', 'doruva-consent' ), 'third', __( 'USA / Singapore', 'doruva-consent' ) ),
				),
			),
			'linkedin-insight' => array(
				'label'    => 'LinkedIn Insight Tag',
				'category' => 'marketing',
				'scripts'  => array( 'snap.licdn.com', '_linkedin_partner_id' ),
				'cookies'  => array(
					array( 'li_sugr', 'LinkedIn', __( 'Matches visitors for ad measurement.', 'doruva-consent' ), __( '3 months', 'doruva-consent' ), 'third', __( 'USA', 'doruva-consent' ) ),
					array( 'bcookie', 'LinkedIn', __( 'Identifies the browser.', 'doruva-consent' ), __( '1 year', 'doruva-consent' ), 'third', __( 'USA', 'doruva-consent' ) ),
				),
			),
			'yandex-metrica'   => array(
				'label'    => 'Yandex Metrica',
				'category' => 'analytics',
				'scripts'  => array( 'mc.yandex.ru/metrika', 'mc.yandex.com/metrika' ),
				'cookies'  => array(
					array( '_ym_uid', 'Yandex', __( 'Distinguishes visitors for statistics.', 'doruva-consent' ), __( '1 year', 'doruva-consent' ), 'third', __( 'Russia', 'doruva-consent' ) ),
				),
			),
			'youtube'          => array(
				'label'    => 'YouTube',
				'category' => 'marketing',
				'frames'   => array( 'youtube.com/embed', 'youtube-nocookie.com/embed' ),
				'cookies'  => array(
					array( 'VISITOR_INFO1_LIVE', 'Google (YouTube)', __( 'Estimates bandwidth and remembers player settings.', 'doruva-consent' ), __( '6 months', 'doruva-consent' ), 'third', __( 'USA', 'doruva-consent' ) ),
				),
			),
			'vimeo'            => array(
				'label'    => 'Vimeo',
				'category' => 'functional',
				'frames'   => array( 'player.vimeo.com' ),
				'cookies'  => array(
					array( 'vuid', 'Vimeo', __( 'Remembers player settings and counts plays.', 'doruva-consent' ), __( '2 years', 'doruva-consent' ), 'third', __( 'USA', 'doruva-consent' ) ),
				),
			),
			'google-maps'      => array(
				'label'    => 'Google Maps',
				'category' => 'functional',
				'frames'   => array( 'google.com/maps/embed', 'maps.google.', 'google.com/maps?' ),
				'scripts'  => array( 'maps.googleapis.com/maps/api/js' ),
				'cookies'  => array(
					array( 'NID', 'Google', __( 'Remembers map preferences.', 'doruva-consent' ), __( '6 months', 'doruva-consent' ), 'third', __( 'USA', 'doruva-consent' ) ),
				),
			),
		);
		/**
		 * Filter the known services. Add your own:
		 * $services['my-chat'] = array( 'label' => 'My Chat', 'category' => 'functional', 'scripts' => array( 'cdn.mychat.example' ), 'cookies' => array() );
		 *
		 * @param array $services Services.
		 */
		return (array) apply_filters( 'doruva_consent_services', $services );
	}

	/**
	 * Services enabled for blocking.
	 *
	 * @return array
	 */
	public static function enabled() {
		$on  = (array) Settings::get( 'services' );
		$out = array();
		foreach ( self::all() as $id => $service ) {
			if ( in_array( $id, $on, true ) ) {
				$out[ $id ] = $service;
			}
		}
		return $out;
	}
}
