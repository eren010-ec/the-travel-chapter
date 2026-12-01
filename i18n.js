// Shared i18n engine for the member-facing site (index.html, login.html, dashboard.html).
// Usage: include this script, then call TC_I18N.applyStatic() as the FIRST line of the
// page's own inline script (don't rely solely on the DOMContentLoaded auto-apply below —
// some pages read translated text synchronously during parsing, e.g. index.html's
// manifesto word-split, so translations must already be in the DOM before that runs).
(function (global) {
  'use strict';
  const STORAGE_KEY = 'tc_lang';
  const SUPPORTED = ['en', 'zh', 'ms'];

  const DICT = {
    en: {
      // ── shared ──
      'status.pending': 'pending', 'status.confirmed': 'confirmed', 'status.cancelled': 'cancelled', 'status.completed': 'completed',
      'status.redeemed': 'redeemed', 'status.rewarded': 'rewarded',
      'status.approved': 'approved', 'status.fulfilled': 'fulfilled', 'status.rejected': 'rejected',
      'status.active': 'active', 'status.expired': 'expired', 'status.revoked': 'revoked',
      // Generic "Chapter {word}" builder used when destination chapters come from the CMS
      // (which may have more/fewer than the 5 hardcoded fallback chapters).
      'journal.chapter_label': 'Chapter {word}',
      'journal.chapter_word1': 'One', 'journal.chapter_word2': 'Two', 'journal.chapter_word3': 'Three', 'journal.chapter_word4': 'Four', 'journal.chapter_word5': 'Five',
      'journal.chapter_word6': 'Six', 'journal.chapter_word7': 'Seven', 'journal.chapter_word8': 'Eight', 'journal.chapter_word9': 'Nine', 'journal.chapter_word10': 'Ten',

      // ── index.html: nav ──
      'tabbar.products': 'Products', 'tabbar.profile': 'Profile',
      'tabbar.tours': 'Tours', 'tabbar.more': 'More', 'nav.tour_packages': 'Tour Packages',
      'home.search_dest': 'Destination', 'home.search_dest_ph': 'Where do you want to go?',
      'home.search_date': 'Travel Date', 'home.search_date_any': 'Any month', 'home.month': 'Month', 'home.year': 'Year', 'trips_page.filter_year_any': 'Any year',
      'home.search_pax': 'Travellers', 'home.pax_n': '{n} Adults', 'home.pax_1': '1 Adult',
      'home.search_btn': 'Search Tours', 'home.view_all': 'View All',
      'home.popular': 'Popular Destinations', 'home.special': 'Special Packages', 'home.services': 'Travel Services',
      'home.n_tours': '{n} tours', 'home.svc_tours': 'Tour Packages', 'home.svc_cruise': 'Cruise Holidays',
      'home.svc_private': 'Private Tour', 'home.svc_hotels': 'Hotels', 'home.svc_gifts': 'Free Gifts', 'home.svc_custom': 'Custom Trip',
      'trips_page.showing': 'Showing:',
      'nav.home': 'Home',
      'nav.destinations': 'Destinations', 'nav.trips': 'Trips', 'nav.rewards': 'Rewards',
      'nav.free_gifts': 'Free Gifts', 'nav.hotels': 'Hotels',
      'nav.about': 'About', 'nav.contact': 'Contact', 'nav.signin': 'Sign In',
      'nav.login': 'Login', 'nav.register': 'Register', 'nav.profile': 'Profile', 'nav.logout': 'Log Out',

      // ── free-gifts.html ──
      'gifts.eyebrow': 'With Our Compliments',
      'gifts.heading': 'Free <em>Gifts</em>',
      'gifts.subtext': 'A little something extra for our travellers. Explore the gifts you can receive with The Travel Chapter.',
      'gifts.empty': 'Our gift collection is being refreshed — please check back soon.',
      'gifts.cta': 'Talk to Us',
      'gifts.filter_points': 'Reward points', 'gifts.filter_min': 'Min', 'gifts.filter_max': 'Max',
      'gifts.filter_clear': 'Clear', 'gifts.points_suffix': 'pts', 'gifts.details': 'Details', 'gifts.close': 'Close',
      'gifts.filter_none': 'No gifts in that points range.',

      // ── index.html: hero / journal intro ──
      'hero.eyebrow': 'Curated Journeys',
      'hero.heading': 'Travel Beyond<br>the <em>Ordinary</em>',
      'hero.subtext': 'The Travel Chapter curates extraordinary journeys for discerning travellers — from intimate ryokans in Kyoto to private yacht charters along the Amalfi Coast.',
      'hero.cta_primary': 'Explore Trips', 'hero.cta_secondary': 'Become a Member',

      // ── index.html: destinations ──
      'destinations.eyebrow': 'Where We Go',
      'destinations.heading': 'Handpicked<br><em>Destinations</em>',
      'destinations.subtext': 'Every destination is personally vetted by our travel curators — chosen for their cultural depth, natural beauty and rare experiences.',
      'destinations.view_all': 'More Trips',

      'journal.toc1': 'The Beginning — Kyoto',
      'journal.toc2': 'Word Traveled Fast — Amalfi',
      'journal.toc3': 'Learning to Listen — Marrakech',
      'journal.toc4': 'Slowing Down — Luang Prabang',
      'journal.toc5': 'To the Edge of the World — Patagonia',

      // ── index.html: journal chapters ──
      'journal.ch1.badge': 'Chapter One', 'journal.ch1.name': 'The Beginning', 'journal.ch1.region': 'Kyoto, Japan · 2012',
      'journal.ch1.caption': 'It started with one traveller, a single notebook, and a solo trip to Kyoto that changed everything — and a promise to never plan an ordinary itinerary again.',
      'journal.ch2.badge': 'Chapter Two', 'journal.ch2.name': 'Word Traveled Fast', 'journal.ch2.region': 'Amalfi Coast · 2015',
      'journal.ch2.caption': "Friends who'd heard about that first trip began asking for help planning their own. By the time we were chartering yachts along Italy's coast, trust had quietly become our business.",
      'journal.ch3.badge': 'Chapter Three', 'journal.ch3.name': 'Learning to Listen', 'journal.ch3.region': 'Marrakech, Morocco · 2018',
      'journal.ch3.caption': 'We learned our best itineraries were never written from a desk — they came from local guides who knew which alley led to the Marrakech no guidebook could show us.',
      'journal.ch4.badge': 'Chapter Four', 'journal.ch4.name': 'Slowing Down', 'journal.ch4.region': 'Luang Prabang, Laos · 2021',
      'journal.ch4.caption': 'Somewhere along the Mekong at dawn, we understood what travel was really for — not ticking boxes, but standing still long enough to feel something.',
      'journal.ch5.badge': 'Chapter Five', 'journal.ch5.name': 'To the Edge of the World', 'journal.ch5.region': 'Patagonia · 2024',
      'journal.ch5.caption': "That same restless curiosity has since carried our travellers to Patagonia's glaciers and beyond — proof that a decade on, we're still chasing that first Kyoto feeling.",

      // ── index.html: epilogue ──
      'journal.epilogue_eyebrow': 'Epilogue',
      'journal.epilogue_heading': 'Your chapter starts here',
      'journal.stat1_lbl': 'Destinations', 'journal.stat2_lbl': 'Happy Travellers', 'journal.stat3_lbl': 'Experience',

      // ── index.html: manifesto ──
      'manifesto.text': 'We believe travel should move you, not just take you somewhere. Every chapter we craft turns distance into memory — and memory into the story you carry home.',

      // ── index.html: featured trips ──
      'trips.eyebrow': 'Our Journeys',
      'trips.heading': 'Featured <em>Trips</em>',
      'trips.subtext': 'Each journey is crafted with intention — expert guides, intimate group sizes and access to experiences no ordinary tourist agency can offer.',
      'trips.book_now': 'Book Now', 'trips.per_person': '/ person', 'trips.max': 'Max', 'trips.days': 'days', 'trips.from': 'From',
      'trips.tba': 'TBA', 'trips.price_tba': 'Price TBA', 'trips.details': 'Details', 'trips.whatsapp': 'WhatsApp',
      'trip_page.back': '← All trips', 'trip_page.overview': 'Overview', 'trip_page.itinerary': 'Itinerary',
      'trip_page.departures': 'Departures', 'trip_page.packages': 'Packages & Prices', 'trip_page.duration': 'Duration', 'trip_page.price': 'Price',
      'trip_page.whatsapp': 'WhatsApp', 'trip_page.not_found': 'Trip not found. It may have been removed or is no longer available.',
      'trip_page.enquiry_text': "Hi, I'm interested in the {trip} trip. Could you tell me more?",
      'trip_page.enquiry_date_text': "Hi, I'm interested in the {trip} trip departing {date}. Could you tell me more?",
      'tp.home': 'Home', 'tp.description': 'Description', 'tp.highlights': 'Trip Highlights', 'tp.itinerary': 'Day-by-Day Itinerary',
      'tp.day': 'Day', 'tp.view_full': 'View Full Itinerary ({n} Days)', 'tp.show_less': 'Show less',
      'tp.accommodation': 'Accommodation Preview', 'tp.or_similar': 'or similar', 'tp.map': 'Map & Route', 'tp.view_map': 'View Full Map',
      'tp.inclusions': 'Inclusions', 'tp.exclusions': 'Exclusions', 'tp.related': 'You May Also Like', 'tp.view_more': 'View More Tours',
      'tp.select_date': 'Select Departure Date', 'tp.travellers': 'Travellers', 'tp.traveller_one': '{n} Traveller', 'tp.traveller_many': '{n} Travellers',
      'tp.est_total': 'Estimated total', 'tp.enquire': 'Enquire Now', 'tp.photos': '+{n} Photos', 'tp.no_dates': 'Dates to be announced',
      'tp.trust_team': 'Our team confirms every booking with you', 'tp.trust_expert': 'Expert travel consultant',
      'tp.f_flight': 'Flight Included', 'tp.f_hotel': 'Quality Hotels', 'tp.f_transport': 'Coach Transfers', 'tp.f_guide': 'Tour Guide',
      'tp.f_meals': 'Selected Meals', 'tp.f_insurance': 'Travel Insurance', 'tp.download_itin': 'Download itinerary (PDF)',
      'trips_page.eyebrow': 'Every Journey', 'trips_page.heading': 'All <em>Trips</em>',
      'trips_page.subtext': 'The complete collection of Travel Chapter journeys — browse every departure we currently have open.',
      'trips_page.empty': 'New journeys are being planned — please check back soon.',
      'trips_page.departures': 'Departures', 'trips_page.pax': 'Group size',
      'trips_page.filter_search_ph': 'Search trips…', 'trips_page.filter_month_any': 'Any month',
      'trips_page.filter_dest_all': 'All destinations', 'trips_page.filter_cat_all': 'All categories',
      'trips_page.filter_clear': 'Clear', 'trips_page.filter_none': 'No trips match your filters.',
      'trips_page.filter_count': '{n} trips',
      'hotels_page.eyebrow': 'Where You Stay',
      'hotels_page.heading': 'Handpicked <em>Hotels</em>',
      'hotels_page.subtext': 'From heritage riads to cliffside retreats — every property we book is personally inspected. Tell us what you have in mind and we will match you with the perfect stay.',
      'hotels_page.enquiry': 'Make an Enquiry',
      'hotels_page.whatsapp': 'WhatsApp Us',
      'hotels_page.wa_text': "Hi, I'd like to enquire about hotels for my trip.",
      'trips.card1.name': 'Kyoto in Autumn', 'trips.card1.desc': "Chase the crimson maple leaves through Kyoto's finest temples and hidden gardens.", 'trips.card1.duration': '8 days', 'trips.card1.pax': 'Max 10', 'trips.card1.window': 'Oct – Nov',
      'trips.card2.name': 'Amalfi by Yacht', 'trips.card2.desc': 'A private yacht journey along the Amalfi Coast — secluded coves, fresh seafood and golden sunsets.', 'trips.card2.duration': '6 days', 'trips.card2.pax': 'Max 8', 'trips.card2.window': 'Jun – Jul',
      'trips.card3.name': 'Marrakech & Beyond', 'trips.card3.desc': 'Imperial cities, Sahara desert camps and Atlas mountain villages — Morocco in full depth.', 'trips.card3.duration': '9 days', 'trips.card3.pax': 'Max 14', 'trips.card3.window': 'Sep – Oct',
      'trips.card4.name': 'Mekong River Journey', 'trips.card4.desc': 'Slow travel through Laos on a restored river cruiser — monasteries, markets and misty mornings.', 'trips.card4.duration': '10 days', 'trips.card4.pax': 'Max 12', 'trips.card4.window': 'Nov – Jan',
      'trips.card5.name': 'Patagonia Wilderness', 'trips.card5.desc': 'Trek the W Circuit with expert mountain guides — glaciers, granite towers and the end of the world.', 'trips.card5.duration': '12 days', 'trips.card5.pax': 'Max 8', 'trips.card5.window': 'Dec – Feb',
      'trips.card6.name': 'Elite Japan Immersion', 'trips.card6.desc': 'Private geisha dinners, bullet-train journeys and exclusive onsen retreats — Japan at its most intimate.', 'trips.card6.duration': '14 days', 'trips.card6.pax': 'Max 6', 'trips.card6.window': 'Oct · Mar',

      // ── index.html: member rewards ──
      'rewards.eyebrow': 'Member Rewards',
      'rewards.heading': 'Earn as You <em>Travel</em>',
      'rewards.subtext': 'Every booking earns redeemable points. Spend them on gifts and member products in your Rewards Store — no tiers, no expiry.',
      'rewards.card1_title': 'Earn on Every Trip',
      'rewards.card1_perk1': 'Points worth 5% of every trip you book',
      'rewards.card1_perk2': 'Points credited when your booking is confirmed',
      'rewards.card2_title': 'Redeem for Rewards',
      'rewards.card2_perk1': 'Browse the Rewards Store in your member portal',
      'rewards.card2_perk2': 'Request gifts and member products with points or cash',
      'rewards.card3_title': 'No Tiers, No Catch',
      'rewards.card3_perk1': 'Every trip is open to every member',
      'rewards.card3_perk2': 'Your points never expire',

      // ── index.html: about ──
      'about.eyebrow': 'Our Story',
      'about_page.lead': 'The people, the philosophy and the promise behind every journey we craft.',
      'about.heading': 'Travel with<br><em>Purpose</em>',
      'about.badge_val': '12+', 'about.badge_lbl': 'Years curating<br>journeys',
      'about.p1': 'The Travel Chapter was born from a simple belief — that travel should be more than a checklist. It should leave you changed, connected and hungry for more.',
      'about.p2': 'We are a team of passionate travellers who have spent over a decade building relationships with local guides, boutique properties and cultural experts across the world.',
      'about.p3': 'Every itinerary we craft is a chapter in your story — carefully written, beautifully paced and impossible to forget.',
      'about.value1.title': 'Local First', 'about.value1.desc': 'We work with local guides and communities at every destination.',
      'about.value2.title': 'Curated Quality', 'about.value2.desc': 'Every hotel, guide and experience is personally vetted by our team.',
      'about.value3.title': 'Responsible', 'about.value3.desc': 'We travel with care — for people, culture and the environment.',
      'about.value4.title': 'Always There', 'about.value4.desc': 'From booking to return, our team is with you every step of the way.',

      // ── index.html: testimonials ──
      'testimonials.eyebrow': 'Traveller Stories',
      'testimonials.heading': 'What Our Members <em>Say</em>',
      'testimonials.card1.text': '"Kyoto in autumn was everything I imagined and more. The access to private temples at dawn was something I could never have arranged on my own."',
      'testimonials.card1.trip': 'Kyoto in Autumn · Premier Member',
      'testimonials.card2.text': '"The Amalfi yacht trip was beyond anything I expected. Waking up in a secluded cove every morning — absolute perfection. Already booked my next trip."',
      'testimonials.card2.trip': 'Amalfi by Yacht · Elite Member',
      'testimonials.card3.text': '"The Travel Chapter doesn\'t just plan trips — they craft experiences. My Mekong River journey felt like a dream I didn\'t want to wake up from."',
      'testimonials.card3.trip': 'Mekong River Journey · Explorer Member',

      // ── index.html: cta banner ──
      'cta.heading': 'Ready to Begin Your <em>Chapter</em>?',
      'cta.subtext': 'Join thousands of discerning travellers who have trusted us with their most precious journeys.',
      'cta.primary': 'Talk to Us',

      // ── index.html: contact ──
      'contact.eyebrow': 'Get in Touch',
      'contact.heading': "Let's Plan Your<br><em>Journey</em>",
      'contact.subtext': 'Have a destination in mind? Want to know more about our membership? Our team is happy to help you find the perfect trip.',
      'contact.email_label': 'Email Us', 'contact.phone_label': 'Call Us', 'contact.address_label': 'Visit Us',
      'contact.address_value': 'Kuala Lumpur, Malaysia',
      'contact.form.first_name': 'First Name', 'contact.form.last_name': 'Last Name', 'contact.form.email': 'Email Address',
      'contact.form.phone': 'Phone Number', 'contact.form.phone_ph': '+60 12 345 6789',
      'contact.form.interested': 'Interested In', 'contact.form.select_placeholder': 'Select a destination or trip…',
      'contact.form.message': 'Your Message', 'contact.form.message_placeholder': 'Tell us about your dream trip…',
      'contact.form.submit': 'Send Message', 'contact.form.custom_option': 'Custom / Other',
      'contact.form.first_name_ph': 'Jane', 'contact.form.last_name_ph': 'Smith', 'contact.form.email_ph': 'jane@example.com',

      // ── contact.html: message form ──
      'contact_form.title': 'Send Us a Message',
      'contact_form.note': 'We usually reply within one business day.',
      'contact_form.name': 'Name', 'contact_form.email': 'Email', 'contact_form.phone': 'Contact Number',
      'contact_form.message': 'Message', 'contact_form.submit': 'Send Message', 'contact_form.sending': 'Sending…',
      'contact_form.success': "Thanks — we've received your message and will be in touch soon.",
      'contact_form.err_required': 'Please fill in your name, email and message.',
      'contact_form.err_email': 'Please enter a valid email address.',
      'contact_form.err_send': 'Something went wrong sending your message. Please try again, or email us directly.',

      // ── index.html: footer ──
      'footer.tagline': 'Curating extraordinary journeys for discerning travellers since 2012. Based in Kuala Lumpur, travelling the world.',
      'footer.explore_title': 'Explore', 'footer.members_title': 'Members', 'footer.contact_title': 'Contact',
      'footer.link_destinations': 'Destinations', 'footer.link_trips': 'Featured Trips', 'footer.link_rewards': 'Rewards', 'footer.link_free_gifts': 'Free Gifts', 'footer.link_hotels': 'Hotels', 'footer.link_about': 'Our Story',
      'footer.link_signin': 'Sign In', 'footer.link_dashboard': 'Dashboard', 'footer.link_message': 'Send a Message',
      'footer.copyright': '© 2026 The Travel Chapter. All rights reserved.',
      'footer.location': 'Crafted with care in Kuala Lumpur 🇲🇾',

      // ── index.html: install banner ──
      'install.title': 'Install The Travel Chapter',
      'install.subtext': 'Add to your home screen for quick, full-screen access.',
      'install.button': 'Install', 'install.dismiss_aria': 'Dismiss',
      'install.ios_subtext': 'Tap Share, then "Add to Home Screen" for quick, full-screen access.',

      // ── index.html: toasts ──
      'toast.contact_sent': "Message sent! We'll be in touch within 24 hours ✓",

      // ── login.html ──
      'login.back_to_website': 'Back to Website',
      'login.hero_eyebrow': 'Member Portal',
      'login.hero_heading': 'Your Journey<br>Starts <em>Here</em>',
      'login.hero_subtext': 'Sign in to access your bookings, explore curated trips, and manage your membership — all in one place.',
      'login.explore_destinations': 'Explore Destinations', 'login.our_story': 'Our Story',
      'login.brand_sub': 'Member Portal',
      'login.tab_signin': 'Sign In', 'login.tab_register': 'Join Us',
      'login.phone_label': 'Phone Number', 'login.password_label': 'Password',
      'login.phone_placeholder': '12 345 6789', 'login.password_placeholder': '••••••••',
      'login.forgot_link': 'Forgot password?',
      'login.signin_button': 'Sign In', 'login.signin_loading': 'Signing in…',
      'login.new_here': 'New here?', 'login.create_account_link': 'Create an account',
      'login.send_code_button': 'Send Verification Code',
      'login.finish_profile_label': 'Phone verified. Just a few more details to finish setting up your account.',
      'login.first_name_label': 'First Name', 'login.last_name_label': 'Last Name',
      'login.first_name_placeholder': 'Jane', 'login.last_name_placeholder': 'Smith',
      'login.email_label': 'Email', 'login.email_placeholder': 'jane@example.com',
      'login.reg_password_placeholder': 'Min. 8 characters',
      'login.create_account_button': 'Create Account', 'login.creating_loading': 'Creating account…',
      'login.already_member': 'Already a member?', 'login.signin_link': 'Sign in',
      'login.verify_default_label': 'We sent an SMS code to your phone.',
      'login.verify_sent': 'We sent an SMS code to {phone}.',
      'login.verify_code_label': 'Verification Code', 'login.code_placeholder': '6-digit code',
      'login.verify_button': 'Verify & Continue', 'login.verifying_loading': 'Verifying…',
      'login.resend_code': 'Resend code', 'login.resend_code_cooldown': 'Resend code ({secs}s)',
      'login.wrong_number': 'Wrong number?',
      'login.forgot_send_button': 'Send SMS Code', 'login.sending_loading': 'Sending…',
      'login.back_to_signin': 'Back to sign in',
      'login.forgot_verify_default_label': 'Enter the code we sent by SMS.',
      'login.forgot_verify_sent': 'Enter the code we sent to {phone} by SMS. It expires in 10 minutes.',
      'login.new_password_label': 'New Password',
      'login.reset_button': 'Reset Password', 'login.resetting_loading': 'Resetting…',
      'login.err_fill_fields': 'Please fill in all fields.',
      'login.err_invalid_phone': 'Enter your phone number with country code, e.g. +6591234567.',
      'login.err_fill_required': 'Please fill in all required fields.',
      'login.err_invalid_email': 'Enter a valid email address.',
      'login.err_password_length': 'Password must be at least 8 characters.',
      'login.err_profile_save': 'We could not save your details. Please try again.',
      'login.err_session_expired': 'Your session has expired. Please sign in again.',
      'login.finish_signout': 'Not now — sign out',
      'login.err_enter_code': 'Enter the code sent by SMS.',
      'login.err_fill_code_password': 'Enter the code and your new password.',
      'login.err_admin_account': 'This is an admin/staff account — please sign in at the admin portal instead.',
      'login.err_no_account': 'No account found with this number. Check the number, or join as a new member.',
      'login.err_code_invalid': 'That code is incorrect or has expired. Codes last 10 minutes — tap "Resend code" to get a new one.',
      'login.err_too_many': 'Too many attempts. Please wait a minute and try again.',
      'login.err_sms_failed': 'We couldn\'t send the SMS. Please check the number and try again.',
      'login.err_same_password': 'Your new password must be different from your old one.',
      'login.err_generic': 'Something went wrong. Please try again.',
      'login.toast_welcome': 'Welcome to The Travel Chapter!',
      'login.toast_code_resent': 'Code resent via SMS.',
      'login.toast_password_updated': 'Password updated — signing you in…',

      // ── dashboard.html ──
      'dash.tagline': 'Member Portal', 'dash.loading': 'Loading…', 'dash.signout': 'Sign Out', 'dash.back_home': 'Back to Home',
      'dash.nav_overview': 'Overview', 'dash.nav_trips': 'Browse Trips', 'dash.nav_bookings': 'My Bookings',
      'dash.nav_referrals': 'Referrals', 'dash.nav_luckydraw': 'Lucky Draw', 'dash.nav_rewards': 'Rewards Store', 'dash.nav_points': 'Points', 'dash.nav_profile': 'My Profile',
      'dash.overview_welcome': 'Welcome back,', 'dash.overview_subtitle': "Here's a snapshot of your journey with us.",
      'dash.stat_bookings': 'Total Bookings', 'dash.stat_points': 'Points',
      'dash.pp_view': 'Click to view', 'dash.pp_title': 'My Travel Passport', 'dash.pp_count': 'countries explored', 'dash.pp_count_one': 'country explored', 'dash.pp_cover': 'PASSPORT',
      'dash.pp_cover_sub': 'Travel Memories', 'dash.pp_open_hint': 'Tap to open', 'dash.pp_data_title': 'Member Passport', 'dash.pp_surname': 'Surname',
      'dash.pp_given': 'Given names', 'dash.pp_no': 'Passport No.', 'dash.pp_since': 'Member since', 'dash.pp_countries': 'Countries',
      'dash.pp_visas': 'Visas', 'dash.pp_entry': 'Arrived', 'dash.pp_upcoming': 'Upcoming', 'dash.pp_empty': 'Your first stamp lands here after your first trip with us.',
      'dash.pp_new': '✨ New passport stamp: {name}!', 'dash.pp_cover_label': 'Cover', 'dash.pp_back_label': 'Back cover', 'dash.pp_page': 'Page {n} of {total}',
      'dash.pp_back_text': 'Collect a stamp in every country you explore with us.', 'dash.pp_photos': '{n} photos', 'dash.pp_album_empty': 'Your trip photos will appear here once our team uploads them.', 'dash.pp_album_hint': 'Tap a stamp to see your trip photos',
      'dash.recent_bookings': 'Recent Bookings', 'dash.points_summary': 'Points Summary',
      'dash.no_bookings_overview': 'No bookings yet.<br>Browse trips to get started!',
      'dash.browse_heading': 'Browse <em>Trips</em>', 'dash.browse_subtitle': 'Discover curated journeys, all open to every member.',
      'dash.loading_trips': 'Loading trips…', 'dash.no_trips': 'No trips available right now.',
      'dash.book_now': 'Book Now', 'dash.locked_suffix': 'only', 'dash.max_label': 'Max', 'dash.days_label': 'days', 'dash.per_person': '/ person',
      'dash.bookings_heading': 'My <em>Bookings</em>', 'dash.bookings_subtitle': 'Track all your past and upcoming journeys.',
      'dash.no_bookings': 'No bookings yet.<br>Head to Browse Trips to plan your first journey!',
      'dash.traveller_singular': 'traveller', 'dash.traveller_plural': 'travellers',
      'dash.referrals_heading': 'My <em>Referrals</em>', 'dash.referrals_subtitle': 'Share your code with friends — you both get rewarded when they book.',
      'dash.your_code': 'Your Referral Code', 'dash.copy_code': '📋 Copy Code',
      'dash.code_copied': 'Code {code} copied ✓', 'dash.copy_failed': 'Could not copy — copy it manually.',
      'dash.my_referrals': 'My Referrals', 'dash.current_promotion': 'Current Promotion',
      'dash.promo_text': 'Share your code — you earn <strong style="color:var(--gold);">{referrer}</strong>, your friend gets <strong style="color:var(--gold);">{referee}</strong> off their first trip.',
      'dash.pending_friend': 'Pending friend', 'dash.no_referrals': 'No referrals yet.<br>Share your code to get started!',
      'dash.luckydraw_heading': 'Lucky <em>Draw</em>', 'dash.luckydraw_subtitle': 'Every eligible booking or referral is an entry — check back here for results.',
      'dash.rewards_heading': 'Rewards <em>Store</em>', 'dash.rewards_subtitle': 'Redeem your points for gifts, or request a member product to buy.',
      'dash.rewards_balance_label': 'redeemable points available',
      'dash.rewards_my_requests': 'My Requests',
      'dash.rewards_redeem': 'Request', 'dash.rewards_pts': 'pts', 'dash.rewards_or': 'or', 'dash.rewards_enquire': 'Enquire',
      'dash.rewards_empty': 'No products available right now — check back soon.',
      'dash.rewards_free_gift': 'Free gift',
      'dash.rewards_no_requests': "You haven't requested anything yet.",
      'dash.rewards_modal_title': 'Request Item', 'dash.rewards_method': 'How would you like it',
      'dash.rewards_method_points': 'Redeem with points', 'dash.rewards_method_cash': 'Buy (pay in MYR)',
      'dash.rewards_qty': 'Quantity', 'dash.rewards_note': 'Note (optional)', 'dash.rewards_note_ph': 'Delivery address, size, colour…',
      'dash.rewards_total': 'Total', 'dash.rewards_submit': 'Submit Request',
      'dash.rewards_not_enough': 'Not enough points — you have {have} available and need {need} more.',
      'dash.rewards_submitted': 'Request submitted — our team will be in touch ✓', 'dash.rewards_cancelled': 'Request cancelled',
      'dash.my_wins': 'My Wins', 'dash.no_wins': 'No wins yet — stay tuned!', 'dash.lucky_draw_fallback_name': 'Lucky Draw',
      'dash.points_heading': 'My <em>Points</em>', 'dash.points_subtitle': 'Earn points worth 5% of the trip price on every confirmed booking. Spend them in the Rewards Store.',
      'dash.points_balance': 'Points',
      'dash.points_activity': 'Recent Activity', 'dash.points_no_activity': 'No points activity yet.',
      'dash.profile_heading': 'My <em>Profile</em>', 'dash.profile_subtitle': 'Keep your details up to date for a seamless booking experience.',
      'dash.personal_info': 'Personal Information',
      'dash.first_name': 'First Name', 'dash.last_name': 'Last Name', 'dash.email': 'Email', 'dash.phone_number': 'Phone Number',
      'dash.dob': 'Date of Birth', 'dash.nationality': 'Nationality', 'dash.passport': 'Passport Number',
      'dash.first_name_ph': 'Jane', 'dash.last_name_ph': 'Smith', 'dash.email_ph': 'jane@example.com', 'dash.phone_ph': '+60 12 345 6789', 'dash.nationality_ph': 'Malaysian', 'dash.passport_ph': 'A12345678',
      'dash.save_changes': 'Save Changes', 'dash.saving': 'Saving…', 'dash.profile_saved': 'Profile saved ✓', 'dash.error_prefix': 'Error: ',
      'dash.modal_book_trip': 'Book Trip', 'dash.departure_date': 'Departure Date', 'dash.num_travellers': 'Number of Travellers',
      'dash.special_requests': 'Special Requests (optional)', 'dash.special_requests_ph': 'Dietary requirements, accessibility needs…',
      'dash.estimated_total': 'Estimated Total', 'dash.cancel': 'Cancel',
      'dash.confirm_booking': 'Confirm Booking', 'dash.confirming': 'Confirming…', 'dash.no_dates': 'No dates available', 'dash.package': 'Package',
      'dash.select_departure_err': 'Please select a departure date.', 'dash.booking_failed': 'Booking failed: ',
      'dash.booking_sent': "Booking request sent! We'll confirm shortly ✈️",
      'dash.checkin_title': 'Daily Check-In', 'dash.checkin_day_streak': 'day streak',
      'dash.checkin_btn': 'Check In', 'dash.checkin_done': 'Checked In ✓',
      'dash.checkin_earn_hint': 'Check in today for +{pts} pts',
      'dash.checkin_come_back': 'Come back tomorrow to keep your streak going',
      'dash.checkin_toast': 'Checked in! +{pts} pts · Day {day} 🔥',
      'dash.checkin_bonus_toast': 'Day {day} bonus! +{pts} pts 🎉',
      'dash.checkin_earn_hint_voucher': 'Check in today for a {reward} voucher',
      'dash.checkin_voucher_toast': 'Voucher unlocked — {reward} off, valid until {date} 🎟️',
      'dash.checkin_earn_hint_product': 'Check in today to get a free {product} 🎁',
      'dash.checkin_product_toast': 'You got {product}! 🎁 Our team will arrange it — see My Requests in the Rewards Store.',
      'dash.checkin_gift_label': 'Gift',
      'dash.checkin_earn_hint_draw': 'Check in today to play the Lucky Draw 🎲',
      'dash.draw_tickets_one': '🎟️ You have 1 Lucky Draw voucher',
      'dash.draw_tickets_many': '🎟️ You have {n} Lucky Draw vouchers',
      'dash.draw_tickets_play': 'Play',
      'dash.draw_tickets_valid': 'valid until {date}',
      'dash.draw_history': 'My 3×3 Prizes', 'dash.draw_history_none': 'No prizes yet — play the Lucky Draw from your daily check-in.',
      'dash.draw_src_checkin': 'Check-in Day {n}', 'dash.draw_src_voucher': 'Lucky Draw voucher',
      'dash.draw_where_vouchers': 'In My Vouchers', 'dash.draw_where_rewards': 'In My Requests', 'dash.draw_where_points': 'Added to points',
      'dash.draw_title': 'Lucky Draw', 'dash.draw_pick': 'Pick a box — one is yours to keep.',
      'dash.draw_done': 'Nice one!', 'dash.draw_close': 'Collect',
      'dash.draw_box_label': '🎲 Draw', 'dash.draw_open_btn': '🎲 Open Lucky Draw',
      'dash.draw_won': 'You won {prize}!', 'dash.draw_toast': 'Lucky Draw: you won {prize} 🎉',
      'dash.draw_voucher_word': 'voucher',
      'dash.draw_prize_cash': 'Cash {v}', 'dash.draw_prize_trip': 'Trip voucher {v}',
      'dash.draw_prize_hotel': 'Hotel voucher {v}', 'dash.draw_prize_product': 'A product',
      'dash.checkin_already': "You've already checked in today.",
      'dash.checkin_activity_label': 'Daily check-in', 'dash.checkin_day_n': 'Day {n}',
      'dash.nav_vouchers': 'My Vouchers',
      'dash.vouchers_heading': 'My <em>Vouchers</em>',
      'dash.vouchers_subtitle': "Mention your code to our team when booking — they'll apply the discount for you.",
      'dash.vouchers_none': "You don't have any vouchers yet.",
      'dash.vouchers_copy': 'Copy',
      'dash.voucher_off_fixed': 'RM {v} off', 'dash.voucher_gift': 'Free gift: {v}', 'dash.voucher_claim': 'Contact us to claim', 'dash.voucher_claim_hint': 'Contact us to arrange collection of your gift.', 'dash.voucher_claim_msg': 'Hi, I would like to claim my free gift: {gift} (voucher {code}).', 'dash.voucher_off_percent': '{v}% off',
      'dash.voucher_expires': 'Expires {date}', 'dash.voucher_no_expiry': 'No expiry',
    },

    zh: {
      'status.pending': '待处理', 'status.confirmed': '已确认', 'status.cancelled': '已取消', 'status.completed': '已完成',
      'status.redeemed': '已兑换', 'status.rewarded': '已奖励',
      'status.approved': '已批准', 'status.fulfilled': '已完成', 'status.rejected': '已拒绝',
      'status.active': '有效', 'status.expired': '已过期', 'status.revoked': '已撤销',
      'journal.chapter_label': '第{word}章',
      'journal.chapter_word1': '一', 'journal.chapter_word2': '二', 'journal.chapter_word3': '三', 'journal.chapter_word4': '四', 'journal.chapter_word5': '五',
      'journal.chapter_word6': '六', 'journal.chapter_word7': '七', 'journal.chapter_word8': '八', 'journal.chapter_word9': '九', 'journal.chapter_word10': '十',

      'tabbar.products': '产品', 'tabbar.profile': '我的',
      'tabbar.tours': '行程', 'tabbar.more': '更多', 'nav.tour_packages': '旅游配套',
      'home.search_dest': '目的地', 'home.search_dest_ph': '您想去哪里？',
      'home.search_date': '出行日期', 'home.search_date_any': '任何月份', 'home.month': '月份', 'home.year': '年份', 'trips_page.filter_year_any': '任何年份',
      'home.search_pax': '旅客', 'home.pax_n': '{n} 位成人', 'home.pax_1': '1 位成人',
      'home.search_btn': '搜索行程', 'home.view_all': '查看全部',
      'home.popular': '热门目的地', 'home.special': '特别配套', 'home.services': '旅游服务',
      'home.n_tours': '{n} 个行程', 'home.svc_tours': '旅游配套', 'home.svc_cruise': '邮轮假期',
      'home.svc_private': '私人团', 'home.svc_hotels': '酒店', 'home.svc_gifts': '免费礼品', 'home.svc_custom': '定制行程',
      'trips_page.showing': '正在显示：',
      'nav.home': '首页', 'nav.destinations': '目的地', 'nav.trips': '行程', 'nav.rewards': '奖励', 'nav.free_gifts': '免费礼品', 'nav.hotels': '酒店', 'nav.about': '关于我们', 'nav.contact': '联系我们', 'nav.signin': '登录',
      'nav.login': '登录', 'nav.register': '注册', 'nav.profile': '会员中心', 'nav.logout': '退出登录',

      'gifts.eyebrow': '诚挚赠礼',
      'gifts.heading': '免费<em>礼品</em>',
      'gifts.subtext': '为每一位旅人准备的小心意。了解您在 The Travel Chapter 可获得的礼品。',
      'gifts.empty': '礼品系列正在更新中，敬请稍后再来。',
      'gifts.cta': '联系我们',
      'gifts.filter_points': '奖励积分', 'gifts.filter_min': '最少', 'gifts.filter_max': '最多',
      'gifts.filter_clear': '清除', 'gifts.points_suffix': '分', 'gifts.details': '详情', 'gifts.close': '关闭',
      'gifts.filter_none': '该积分范围内没有礼品。',

      'hero.eyebrow': '精心策划的旅程',
      'hero.heading': '超越平凡<br>探索<em>非凡</em>',
      'hero.subtext': 'The Travel Chapter 为品味独到的旅行者精心策划非凡旅程——从京都的静谧旅馆到阿马尔菲海岸的私人游艇之旅。',
      'hero.cta_primary': '探索行程', 'hero.cta_secondary': '成为会员',

      'destinations.eyebrow': '我们的足迹',
      'destinations.heading': '精心甄选<br><em>目的地</em>',
      'destinations.subtext': '每一个目的地都经过我们旅行策划师的亲自实地考察——因其深厚的文化底蕴、自然美景与独特体验而入选。',
      'destinations.view_all': '更多行程',

      'journal.toc1': '起点 — 京都',
      'journal.toc2': '口碑相传 — 阿马尔菲',
      'journal.toc3': '学会倾听 — 马拉喀什',
      'journal.toc4': '慢下脚步 — 琅勃拉邦',
      'journal.toc5': '世界的尽头 — 巴塔哥尼亚',

      'journal.ch1.badge': '第一章', 'journal.ch1.name': '起点', 'journal.ch1.region': '日本京都 · 2012年',
      'journal.ch1.caption': '一切始于一位旅行者、一本笔记本，和一次改变一切的京都独行——从此立誓，再也不安排平凡的行程。',
      'journal.ch2.badge': '第二章', 'journal.ch2.name': '口碑相传', 'journal.ch2.region': '阿马尔菲海岸 · 2015年',
      'journal.ch2.caption': '听闻第一次旅程的朋友们纷纷前来求助，请我们为他们规划旅行。等到我们开始在意大利海岸包租游艇时，信任已悄然成为我们的事业。',
      'journal.ch3.badge': '第三章', 'journal.ch3.name': '学会倾听', 'journal.ch3.region': '摩洛哥马拉喀什 · 2018年',
      'journal.ch3.caption': '我们明白，最好的行程从不是坐在办公桌前写就的——而是来自当地向导,他们知道哪条小巷能带你走进任何指南都无法呈现的马拉喀什。',
      'journal.ch4.badge': '第四章', 'journal.ch4.name': '慢下脚步', 'journal.ch4.region': '老挝琅勃拉邦 · 2021年',
      'journal.ch4.caption': '在湄公河畔的某个清晨,我们终于懂得旅行真正的意义——不是打卡清单,而是静静伫立,久到能感受些什么。',
      'journal.ch5.badge': '第五章', 'journal.ch5.name': '世界的尽头', 'journal.ch5.region': '巴塔哥尼亚 · 2024年',
      'journal.ch5.caption': '正是那份不曾停歇的好奇心，将我们的旅行者带到了巴塔哥尼亚的冰川及更远之地——十年过去，我们依旧追寻着当初在京都的那份悸动。',

      'journal.epilogue_eyebrow': '尾声',
      'journal.epilogue_heading': '你的篇章，由此开始',
      'journal.stat1_lbl': '目的地', 'journal.stat2_lbl': '满意旅行者', 'journal.stat3_lbl': '年经验',

      'manifesto.text': '我们相信，旅行应该触动你的内心，而不只是带你到达某处。我们打造的每一段旅程，都将距离化为回忆——将回忆化为你带回家的故事。',

      'trips.eyebrow': '我们的旅程',
      'trips.heading': '精选<em>行程</em>',
      'trips.subtext': '每一段旅程都用心打造——专业向导、小巧团体规模，以及一般旅行社无法提供的独特体验。',
      'trips.book_now': '立即预订', 'trips.per_person': '/ 每人', 'trips.max': '最多', 'trips.days': '天', 'trips.from': '起价',
      'trips.tba': '待定', 'trips.price_tba': '价格待定', 'trips.details': '详情', 'trips.whatsapp': 'WhatsApp',
      'trip_page.back': '← 所有行程', 'trip_page.overview': '行程概览', 'trip_page.itinerary': '行程安排',
      'trip_page.departures': '出发日期', 'trip_page.packages': '套餐与价格', 'trip_page.duration': '行程天数', 'trip_page.price': '价格',
      'trip_page.whatsapp': 'WhatsApp', 'trip_page.not_found': '找不到此行程。它可能已被移除或不再开放。',
      'trip_page.enquiry_text': '您好，我对「{trip}」行程感兴趣，可以告诉我更多详情吗？',
      'trip_page.enquiry_date_text': '您好，我对 {date} 出发的「{trip}」行程感兴趣，可以告诉我更多详情吗？',
      'tp.home': '首页', 'tp.description': '行程介绍', 'tp.highlights': '行程亮点', 'tp.itinerary': '每日行程',
      'tp.day': '天', 'tp.view_full': '查看完整行程（{n} 天）', 'tp.show_less': '收起',
      'tp.accommodation': '住宿预览', 'tp.or_similar': '或同级', 'tp.map': '地图与路线', 'tp.view_map': '查看完整地图',
      'tp.inclusions': '费用包含', 'tp.exclusions': '费用不含', 'tp.related': '您可能也喜欢', 'tp.view_more': '查看更多行程',
      'tp.select_date': '选择出发日期', 'tp.travellers': '旅客人数', 'tp.traveller_one': '{n} 位旅客', 'tp.traveller_many': '{n} 位旅客',
      'tp.est_total': '预计总额', 'tp.enquire': '立即咨询', 'tp.photos': '+{n} 张照片', 'tp.no_dates': '日期待定',
      'tp.trust_team': '每笔预订均由我们团队与您确认', 'tp.trust_expert': '专业旅游顾问',
      'tp.f_flight': '含机票', 'tp.f_hotel': '优质酒店', 'tp.f_transport': '旅游巴士接送', 'tp.f_guide': '导游随行',
      'tp.f_meals': '精选餐食', 'tp.f_insurance': '旅游保险', 'tp.download_itin': '下载行程 (PDF)',
      'trips_page.eyebrow': '每一段旅程', 'trips_page.heading': '全部<em>行程</em>',
      'trips_page.subtext': 'The Travel Chapter 所有旅程的完整合集——浏览我们目前开放的每一个出发日期。',
      'trips_page.empty': '新的旅程正在筹划中——请稍后再来查看。',
      'trips_page.departures': '出发日期', 'trips_page.pax': '团体规模',
      'trips_page.filter_search_ph': '搜索行程…', 'trips_page.filter_month_any': '任何月份',
      'trips_page.filter_dest_all': '所有目的地', 'trips_page.filter_cat_all': '所有类别',
      'trips_page.filter_clear': '清除', 'trips_page.filter_none': '没有符合筛选条件的行程。',
      'trips_page.filter_count': '{n} 个行程',
      'hotels_page.eyebrow': '入住之选',
      'hotels_page.heading': '精选<em>酒店</em>',
      'hotels_page.subtext': '从历史庭院旅馆到悬崖度假别墅——我们预订的每一处住宿都经过亲自考察。告诉我们您的想法，我们将为您安排最合适的住宿。',
      'hotels_page.enquiry': '提出咨询',
      'hotels_page.whatsapp': 'WhatsApp 联系我们',
      'hotels_page.wa_text': '您好，我想咨询有关行程的酒店安排。',
      'trips.card1.name': '京都赏秋', 'trips.card1.desc': '穿梭京都最美的寺庙与隐秘花园，追逐火红的枫叶。', 'trips.card1.duration': '8天', 'trips.card1.pax': '最多10人', 'trips.card1.window': '10月 – 11月',
      'trips.card2.name': '阿马尔菲游艇之旅', 'trips.card2.desc': '沿阿马尔菲海岸的私人游艇之旅——静谧海湾、新鲜海鲜与金色日落。', 'trips.card2.duration': '6天', 'trips.card2.pax': '最多8人', 'trips.card2.window': '6月 – 7月',
      'trips.card3.name': '马拉喀什深度之旅', 'trips.card3.desc': '帝王之城、撒哈拉沙漠营地与阿特拉斯山村——深度探索摩洛哥。', 'trips.card3.duration': '9天', 'trips.card3.pax': '最多14人', 'trips.card3.window': '9月 – 10月',
      'trips.card4.name': '湄公河之旅', 'trips.card4.desc': '乘坐修复的河船慢游老挝——寺庙、市集与薄雾清晨。', 'trips.card4.duration': '10天', 'trips.card4.pax': '最多12人', 'trips.card4.window': '11月 – 1月',
      'trips.card5.name': '巴塔哥尼亚荒野探险', 'trips.card5.desc': '在专业向导带领下徒步W线路——冰川、花岗岩塔与世界尽头。', 'trips.card5.duration': '12天', 'trips.card5.pax': '最多8人', 'trips.card5.window': '12月 – 2月',
      'trips.card6.name': '至尊日本深度体验', 'trips.card6.desc': '私人艺伎晚宴、新干线旅程与专属温泉——最私密的日本体验。', 'trips.card6.duration': '14天', 'trips.card6.pax': '最多6人', 'trips.card6.window': '10月 · 3月',

      'rewards.eyebrow': '会员奖励',
      'rewards.heading': '旅行即<em>赚积分</em>',
      'rewards.subtext': '每次预订都能赚取可兑换积分，在积分商城兑换礼品和会员商品——无等级，不过期。',
      'rewards.card1_title': '每次旅行都赚积分',
      'rewards.card1_perk1': '每次预订可获行程价格 5% 的积分',
      'rewards.card1_perk2': '预订确认后积分即到账',
      'rewards.card2_title': '兑换心仪好礼',
      'rewards.card2_perk1': '在会员中心浏览积分商城',
      'rewards.card2_perk2': '用积分或现金申请礼品和会员商品',
      'rewards.card3_title': '无等级，无套路',
      'rewards.card3_perk1': '每一条行程都向所有会员开放',
      'rewards.card3_perk2': '积分永不过期',

      'about.eyebrow': '我们的故事',
      'about_page.lead': '每一段旅程背后的团队、理念与承诺。',
      'about.heading': '带着<em>初心</em><br>去旅行',
      'about.badge_val': '12+', 'about.badge_lbl': '年策划<br>旅程经验',
      'about.p1': 'The Travel Chapter 源于一个简单的信念——旅行不该只是一份清单，而应让你有所改变、有所连结、意犹未尽。',
      'about.p2': '我们是一群充满热忱的旅行者，十多年来在世界各地与当地向导、精品住宿及文化专家建立深厚的合作关系。',
      'about.p3': '我们打造的每一段行程，都是你故事中的一个篇章——精心撰写、节奏优美、令人难忘。',
      'about.value1.title': '本地优先', 'about.value1.desc': '我们与每个目的地的当地向导及社区紧密合作。',
      'about.value2.title': '精挑细选', 'about.value2.desc': '每一间酒店、每一位向导、每一段体验，皆经我们团队亲自把关。',
      'about.value3.title': '负责任旅行', 'about.value3.desc': '我们以关怀之心旅行——关心人、文化与环境。',
      'about.value4.title': '全程陪伴', 'about.value4.desc': '从预订到归程，我们的团队始终与你同在。',

      'testimonials.eyebrow': '旅行者的故事',
      'testimonials.heading': '会员<em>怎么说</em>',
      'testimonials.card1.text': '"京都的秋天完全超出我的想象。清晨独享私人寺庙的体验，是我自己绝对安排不到的。"',
      'testimonials.card1.trip': '京都赏秋 · 尊享会员',
      'testimonials.card2.text': '"阿马尔菲游艇之旅超乎我的预期。每天清晨在静谧海湾醒来——简直完美。已经预订了下一趟旅程。"',
      'testimonials.card2.trip': '阿马尔菲游艇之旅 · 至尊会员',
      'testimonials.card3.text': '"The Travel Chapter 不只是安排行程——他们打造体验。我的湄公河之旅，就像一场舍不得醒来的梦。"',
      'testimonials.card3.trip': '湄公河之旅 · 探索者会员',

      'cta.heading': '准备好开启你的<em>篇章</em>了吗？',
      'cta.subtext': '加入成千上万信赖我们、托付珍贵旅程的品味旅行者。',
      'cta.primary': '联系我们',

      'contact.eyebrow': '联系我们',
      'contact.heading': '为你规划专属<br><em>旅程</em>',
      'contact.subtext': '心中已有目的地？想更了解我们的会员制度？我们的团队乐意协助你找到最合适的旅程。',
      'contact.email_label': '电邮联系', 'contact.phone_label': '致电联系', 'contact.address_label': '拜访我们',
      'contact.address_value': '马来西亚，吉隆坡',
      'contact.form.first_name': '名字', 'contact.form.last_name': '姓氏', 'contact.form.email': '电邮地址',
      'contact.form.phone': '电话号码', 'contact.form.phone_ph': '+60 12 345 6789',
      'contact.form.interested': '感兴趣的行程', 'contact.form.select_placeholder': '请选择目的地或行程…',
      'contact.form.message': '您的留言', 'contact.form.message_placeholder': '告诉我们您梦想中的旅程…',
      'contact.form.submit': '发送讯息', 'contact.form.custom_option': '自定义 / 其他',
      'contact.form.first_name_ph': 'Jane', 'contact.form.last_name_ph': 'Smith', 'contact.form.email_ph': 'jane@example.com',

      // ── contact.html: message form ──
      'contact_form.title': '给我们留言',
      'contact_form.note': '我们通常在一个工作日内回复。',
      'contact_form.name': '姓名', 'contact_form.email': '电邮', 'contact_form.phone': '联络电话',
      'contact_form.message': '留言', 'contact_form.submit': '发送讯息', 'contact_form.sending': '发送中…',
      'contact_form.success': '谢谢——我们已收到您的讯息，将尽快与您联系。',
      'contact_form.err_required': '请填写您的姓名、电邮和留言。',
      'contact_form.err_email': '请输入有效的电邮地址。',
      'contact_form.err_send': '发送讯息时出错。请重试，或直接发送电邮给我们。',

      'footer.tagline': '自2012年起，为品味独到的旅行者策划非凡旅程。总部位于吉隆坡，足迹遍及世界。',
      'footer.explore_title': '探索', 'footer.members_title': '会员', 'footer.contact_title': '联系方式',
      'footer.link_destinations': '目的地', 'footer.link_trips': '精选行程', 'footer.link_rewards': '奖励', 'footer.link_free_gifts': '免费礼品', 'footer.link_hotels': '酒店', 'footer.link_about': '我们的故事',
      'footer.link_signin': '登录', 'footer.link_dashboard': '会员中心', 'footer.link_message': '发送讯息',
      'footer.copyright': '© 2026 The Travel Chapter. 版权所有。',
      'footer.location': '用心打造于马来西亚吉隆坡 🇲🇾',

      'install.title': '安装 The Travel Chapter',
      'install.subtext': '添加至主屏幕，享受快速的全屏体验。',
      'install.button': '安装', 'install.dismiss_aria': '关闭',
      'install.ios_subtext': '点击「分享」，再点选「添加到主屏幕」，即可享受快速的全屏体验。',

      'toast.contact_sent': '讯息已发送！我们将在24小时内与您联系 ✓',

      'login.back_to_website': '返回网站',
      'login.hero_eyebrow': '会员中心',
      'login.hero_heading': '你的旅程<br>从<em>这里</em>开始',
      'login.hero_subtext': '登录以查看您的预订、探索精选行程，并管理您的会员资格——一站式完成。',
      'login.explore_destinations': '探索目的地', 'login.our_story': '我们的故事',
      'login.brand_sub': '会员中心',
      'login.tab_signin': '登录', 'login.tab_register': '立即加入',
      'login.phone_label': '电话号码', 'login.password_label': '密码',
      'login.phone_placeholder': '12 345 6789', 'login.password_placeholder': '••••••••',
      'login.forgot_link': '忘记密码？',
      'login.signin_button': '登录', 'login.signin_loading': '登录中…',
      'login.new_here': '第一次来？', 'login.create_account_link': '创建账户',
      'login.send_code_button': '发送验证码',
      'login.finish_profile_label': '电话已验证。请再填写几项资料以完成账户设置。',
      'login.first_name_label': '名字', 'login.last_name_label': '姓氏',
      'login.first_name_placeholder': 'Jane', 'login.last_name_placeholder': 'Smith',
      'login.email_label': '电子邮件', 'login.email_placeholder': 'jane@example.com',
      'login.reg_password_placeholder': '至少8个字符',
      'login.create_account_button': '创建账户', 'login.creating_loading': '创建账户中…',
      'login.already_member': '已经是会员？', 'login.signin_link': '登录',
      'login.verify_default_label': '我们已通过短信向您的手机发送验证码。',
      'login.verify_sent': '我们已通过短信向 {phone} 发送验证码。',
      'login.verify_code_label': '验证码', 'login.code_placeholder': '6位数验证码',
      'login.verify_button': '验证并继续', 'login.verifying_loading': '验证中…',
      'login.resend_code': '重新发送验证码', 'login.resend_code_cooldown': '重新发送验证码（{secs}秒）',
      'login.wrong_number': '号码错误？',
      'login.forgot_send_button': '通过短信发送验证码', 'login.sending_loading': '发送中…',
      'login.back_to_signin': '返回登录',
      'login.forgot_verify_default_label': '请输入我们通过短信发送的验证码。',
      'login.forgot_verify_sent': '请输入我们通过短信发送至 {phone} 的验证码，验证码10分钟内有效。',
      'login.new_password_label': '新密码',
      'login.reset_button': '重置密码', 'login.resetting_loading': '重置中…',
      'login.err_fill_fields': '请填写所有栏位。',
      'login.err_invalid_phone': '请输入带国家代码的电话号码，例如 +6591234567。',
      'login.err_fill_required': '请填写所有必填栏位。',
      'login.err_invalid_email': '请输入有效的电子邮件地址。',
      'login.err_password_length': '密码至少需要8个字符。',
      'login.err_profile_save': '无法保存您的资料，请重试。',
      'login.err_session_expired': '登录已过期，请重新登录。',
      'login.finish_signout': '稍后再说 — 退出登录',
      'login.err_enter_code': '请输入我们通过短信发送的验证码。',
      'login.err_fill_code_password': '请输入验证码和新密码。',
      'login.err_admin_account': '这是管理员/员工账户——请前往管理后台登录。',
      'login.err_no_account': '找不到使用此号码的账户。请检查号码，或注册成为新会员。',
      'login.err_code_invalid': '验证码错误或已过期。验证码10分钟内有效——请点击“重新发送验证码”获取新验证码。',
      'login.err_too_many': '尝试次数过多，请稍等一分钟后再试。',
      'login.err_sms_failed': '短信发送失败，请检查号码后重试。',
      'login.err_same_password': '新密码不能与旧密码相同。',
      'login.err_generic': '出现错误，请重试。',
      'login.toast_welcome': '欢迎加入 The Travel Chapter！',
      'login.toast_code_resent': '验证码已通过短信重新发送。',
      'login.toast_password_updated': '密码已更新——正在为您登录…',

      'dash.tagline': '会员中心', 'dash.loading': '加载中…', 'dash.signout': '退出登录', 'dash.back_home': '返回首页',
      'dash.nav_overview': '概览', 'dash.nav_trips': '浏览行程', 'dash.nav_bookings': '我的预订',
      'dash.nav_referrals': '推荐好友', 'dash.nav_luckydraw': '幸运抽奖', 'dash.nav_rewards': '积分商城', 'dash.nav_points': '积分', 'dash.nav_profile': '个人资料',
      'dash.overview_welcome': '欢迎回来，', 'dash.overview_subtitle': '这是您与我们同行旅程的概览。',
      'dash.stat_bookings': '总预订数', 'dash.stat_points': '积分',
      'dash.pp_view': '点击查看', 'dash.pp_title': '我的旅行护照', 'dash.pp_count': '个已探索的国家', 'dash.pp_count_one': '个已探索的国家', 'dash.pp_cover': '护照',
      'dash.pp_cover_sub': '旅行回忆', 'dash.pp_open_hint': '点击翻开', 'dash.pp_data_title': '会员护照', 'dash.pp_surname': '姓',
      'dash.pp_given': '名', 'dash.pp_no': '护照号码', 'dash.pp_since': '入会日期', 'dash.pp_countries': '国家',
      'dash.pp_visas': '签证', 'dash.pp_entry': '入境', 'dash.pp_upcoming': '即将出发', 'dash.pp_empty': '与我们完成首次旅程后，第一个印章就会盖在这里。',
      'dash.pp_new': '✨ 新的护照印章：{name}！', 'dash.pp_cover_label': '封面', 'dash.pp_back_label': '封底', 'dash.pp_page': '第 {n} / {total} 页',
      'dash.pp_back_text': '与我们探索的每一个国家，都会留下一枚印章。', 'dash.pp_photos': '{n} 张照片', 'dash.pp_album_empty': '我们的团队上传后，您的旅行照片会显示在这里。', 'dash.pp_album_hint': '点击印章查看旅行照片',
      'dash.recent_bookings': '近期预订', 'dash.points_summary': '积分概览',
      'dash.no_bookings_overview': '暂无预订。<br>浏览行程，开启您的旅程！',
      'dash.browse_heading': '浏览<em>行程</em>', 'dash.browse_subtitle': '探索面向所有会员开放的精选旅程。',
      'dash.loading_trips': '加载行程中…', 'dash.no_trips': '目前暂无可用行程。',
      'dash.book_now': '立即预订', 'dash.locked_suffix': '专属', 'dash.max_label': '最多', 'dash.days_label': '天', 'dash.per_person': '/ 每人',
      'dash.bookings_heading': '我的<em>预订</em>', 'dash.bookings_subtitle': '追踪您所有过去与即将到来的旅程。',
      'dash.no_bookings': '暂无预订。<br>前往浏览行程，规划您的第一趟旅程！',
      'dash.traveller_singular': '位旅客', 'dash.traveller_plural': '位旅客',
      'dash.referrals_heading': '我的<em>推荐</em>', 'dash.referrals_subtitle': '与朋友分享您的推荐码——双方预订成功后皆可获得奖励。',
      'dash.your_code': '您的推荐码', 'dash.copy_code': '📋 复制代码',
      'dash.code_copied': '代码 {code} 已复制 ✓', 'dash.copy_failed': '无法复制——请手动复制。',
      'dash.my_referrals': '我的推荐记录', 'dash.current_promotion': '当前优惠活动',
      'dash.promo_text': '分享您的推荐码——您将获得 <strong style="color:var(--gold);">{referrer}</strong>，好友首次预订可享 <strong style="color:var(--gold);">{referee}</strong> 折扣。',
      'dash.pending_friend': '待确认好友', 'dash.no_referrals': '暂无推荐记录。<br>分享您的推荐码，开始推荐吧！',
      'dash.luckydraw_heading': '幸运<em>抽奖</em>', 'dash.luckydraw_subtitle': '每一笔符合资格的预订或推荐都是一次抽奖机会——请留意查看结果。',
      'dash.rewards_heading': '积分<em>商城</em>', 'dash.rewards_subtitle': '用积分兑换礼品，或申请购买会员专属商品。',
      'dash.rewards_balance_label': '可用兑换积分',
      'dash.rewards_my_requests': '我的申请',
      'dash.rewards_redeem': '申请', 'dash.rewards_pts': '积分', 'dash.rewards_or': '或', 'dash.rewards_enquire': '咨询',
      'dash.rewards_empty': '目前暂无商品，敬请稍后查看。',
      'dash.rewards_free_gift': '免费礼品',
      'dash.rewards_no_requests': '您还没有提交任何申请。',
      'dash.rewards_modal_title': '申请商品', 'dash.rewards_method': '兑换方式',
      'dash.rewards_method_points': '用积分兑换', 'dash.rewards_method_cash': '购买（以令吉支付）',
      'dash.rewards_qty': '数量', 'dash.rewards_note': '备注（选填）', 'dash.rewards_note_ph': '收货地址、尺寸、颜色…',
      'dash.rewards_total': '合计', 'dash.rewards_submit': '提交申请',
      'dash.rewards_not_enough': '积分不足 — 您目前可用 {have} 积分，还差 {need} 积分。',
      'dash.rewards_submitted': '申请已提交，我们的团队将与您联系 ✓', 'dash.rewards_cancelled': '申请已取消',
      'dash.my_wins': '我的中奖记录', 'dash.no_wins': '暂无中奖记录——敬请期待！', 'dash.lucky_draw_fallback_name': '幸运抽奖',
      'dash.points_heading': '我的<em>积分</em>', 'dash.points_subtitle': '每次确认预订可获行程价格 5% 的积分，可在积分商城中兑换。',
      'dash.points_balance': '积分',
      'dash.points_activity': '近期动态', 'dash.points_no_activity': '暂无积分动态。',
      'dash.profile_heading': '我的<em>资料</em>', 'dash.profile_subtitle': '保持资料更新，让预订体验更顺畅。',
      'dash.personal_info': '个人信息',
      'dash.first_name': '名字', 'dash.last_name': '姓氏', 'dash.email': '电子邮件', 'dash.phone_number': '电话号码',
      'dash.dob': '出生日期', 'dash.nationality': '国籍', 'dash.passport': '护照号码',
      'dash.first_name_ph': 'Jane', 'dash.last_name_ph': 'Smith', 'dash.email_ph': 'jane@example.com', 'dash.phone_ph': '+60 12 345 6789', 'dash.nationality_ph': 'Malaysian', 'dash.passport_ph': 'A12345678',
      'dash.save_changes': '保存更改', 'dash.saving': '保存中…', 'dash.profile_saved': '资料已保存 ✓', 'dash.error_prefix': '错误：',
      'dash.modal_book_trip': '预订行程', 'dash.departure_date': '出发日期', 'dash.num_travellers': '旅客人数',
      'dash.special_requests': '特殊要求（可选）', 'dash.special_requests_ph': '饮食需求、无障碍需求等…',
      'dash.estimated_total': '预估总额', 'dash.cancel': '取消',
      'dash.confirm_booking': '确认预订', 'dash.confirming': '确认中…', 'dash.no_dates': '暂无可选日期', 'dash.package': '套餐',
      'dash.select_departure_err': '请选择出发日期。', 'dash.booking_failed': '预订失败：',
      'dash.booking_sent': '预订请求已发送！我们将尽快为您确认 ✈️',
      'dash.checkin_title': '每日签到', 'dash.checkin_day_streak': '天连续签到',
      'dash.checkin_btn': '签到', 'dash.checkin_done': '已签到 ✓',
      'dash.checkin_earn_hint': '今天签到可获 +{pts} 积分',
      'dash.checkin_come_back': '明天再来，保持连续签到',
      'dash.checkin_toast': '签到成功！+{pts} 积分 · 第 {day} 天 🔥',
      'dash.checkin_bonus_toast': '第 {day} 天奖励！+{pts} 积分 🎉',
      'dash.checkin_earn_hint_voucher': '今天签到可获 {reward} 优惠券',
      'dash.checkin_voucher_toast': '已解锁优惠券 — {reward} 折扣，有效期至 {date} 🎟️',
      'dash.checkin_earn_hint_product': '今天签到可免费获得 {product} 🎁',
      'dash.checkin_product_toast': '您获得了 {product}！🎁 我们的团队会为您安排 — 请在积分商城的我的申请中查看。',
      'dash.checkin_gift_label': '礼品',
      'dash.checkin_earn_hint_draw': '今天签到即可玩幸运抽奖 🎲',
      'dash.draw_tickets_one': '🎟️ 您有 1 张幸运抽奖券',
      'dash.draw_tickets_many': '🎟️ 您有 {n} 张幸运抽奖券',
      'dash.draw_tickets_play': '去抽奖',
      'dash.draw_tickets_valid': '有效期至 {date}',
      'dash.draw_history': '我的九宫格奖品', 'dash.draw_history_none': '暂无奖品——每日签到即可玩幸运抽奖。',
      'dash.draw_src_checkin': '签到第 {n} 天', 'dash.draw_src_voucher': '幸运抽奖券',
      'dash.draw_where_vouchers': '见我的优惠券', 'dash.draw_where_rewards': '见我的申请', 'dash.draw_where_points': '已加入积分',
      'dash.draw_title': '幸运抽奖', 'dash.draw_pick': '选一个盒子 — 抽中即是你的。',
      'dash.draw_done': '恭喜！', 'dash.draw_close': '领取',
      'dash.draw_box_label': '🎲 抽奖', 'dash.draw_open_btn': '🎲 打开幸运抽奖',
      'dash.draw_won': '您抽中了 {prize}！', 'dash.draw_toast': '幸运抽奖：您抽中了 {prize} 🎉',
      'dash.draw_voucher_word': '优惠券',
      'dash.draw_prize_cash': '现金 {v}', 'dash.draw_prize_trip': '行程优惠券 {v}',
      'dash.draw_prize_hotel': '酒店优惠券 {v}', 'dash.draw_prize_product': '实物奖品',
      'dash.checkin_already': '您今天已经签到了。',
      'dash.checkin_activity_label': '每日签到', 'dash.checkin_day_n': '第 {n} 天',
      'dash.nav_vouchers': '我的优惠券',
      'dash.vouchers_heading': '我的<em>优惠券</em>',
      'dash.vouchers_subtitle': '预订时向我们的团队提供您的代码 — 我们会为您扣除折扣。',
      'dash.vouchers_none': '您还没有优惠券。',
      'dash.vouchers_copy': '复制',
      'dash.voucher_off_fixed': '减 RM {v}', 'dash.voucher_gift': '免费礼品：{v}', 'dash.voucher_claim': '联系我们领取', 'dash.voucher_claim_hint': '请联系我们安排领取礼品。', 'dash.voucher_claim_msg': '您好，我想领取我的免费礼品：{gift}（优惠券 {code}）。', 'dash.voucher_off_percent': '{v}% 折扣',
      'dash.voucher_expires': '有效期至 {date}', 'dash.voucher_no_expiry': '无期限',
    },

    ms: {
      'status.pending': 'menunggu', 'status.confirmed': 'disahkan', 'status.cancelled': 'dibatalkan', 'status.completed': 'selesai',
      'status.redeemed': 'ditebus', 'status.rewarded': 'diberi ganjaran',
      'status.approved': 'diluluskan', 'status.fulfilled': 'dipenuhi', 'status.rejected': 'ditolak',
      'status.active': 'aktif', 'status.expired': 'tamat tempoh', 'status.revoked': 'dibatalkan',
      'journal.chapter_label': 'Bab {word}',
      'journal.chapter_word1': 'Satu', 'journal.chapter_word2': 'Dua', 'journal.chapter_word3': 'Tiga', 'journal.chapter_word4': 'Empat', 'journal.chapter_word5': 'Lima',
      'journal.chapter_word6': 'Enam', 'journal.chapter_word7': 'Tujuh', 'journal.chapter_word8': 'Lapan', 'journal.chapter_word9': 'Sembilan', 'journal.chapter_word10': 'Sepuluh',

      'tabbar.products': 'Produk', 'tabbar.profile': 'Profil',
      'tabbar.tours': 'Percutian', 'tabbar.more': 'Lagi', 'nav.tour_packages': 'Pakej Pelancongan',
      'home.search_dest': 'Destinasi', 'home.search_dest_ph': 'Ke mana anda mahu pergi?',
      'home.search_date': 'Tarikh Perjalanan', 'home.search_date_any': 'Mana-mana bulan', 'home.month': 'Bulan', 'home.year': 'Tahun', 'trips_page.filter_year_any': 'Mana-mana tahun',
      'home.search_pax': 'Pengembara', 'home.pax_n': '{n} Dewasa', 'home.pax_1': '1 Dewasa',
      'home.search_btn': 'Cari Percutian', 'home.view_all': 'Lihat Semua',
      'home.popular': 'Destinasi Popular', 'home.special': 'Pakej Istimewa', 'home.services': 'Perkhidmatan Pelancongan',
      'home.n_tours': '{n} percutian', 'home.svc_tours': 'Pakej Pelancongan', 'home.svc_cruise': 'Percutian Kapal Persiaran',
      'home.svc_private': 'Lawatan Peribadi', 'home.svc_hotels': 'Hotel', 'home.svc_gifts': 'Hadiah Percuma', 'home.svc_custom': 'Percutian Khas',
      'trips_page.showing': 'Dipaparkan:',
      'nav.home': 'Utama', 'nav.destinations': 'Destinasi', 'nav.trips': 'Percutian', 'nav.rewards': 'Ganjaran', 'nav.free_gifts': 'Hadiah Percuma', 'nav.hotels': 'Hotel', 'nav.about': 'Tentang Kami', 'nav.contact': 'Hubungi Kami', 'nav.signin': 'Log Masuk',
      'nav.login': 'Log Masuk', 'nav.register': 'Daftar', 'nav.profile': 'Akaun Saya', 'nav.logout': 'Log Keluar',

      'gifts.eyebrow': 'Sebagai Penghargaan Kami',
      'gifts.heading': 'Hadiah <em>Percuma</em>',
      'gifts.subtext': 'Sesuatu yang istimewa untuk pengembara kami. Terokai hadiah yang anda boleh terima bersama The Travel Chapter.',
      'gifts.empty': 'Koleksi hadiah kami sedang dikemas kini — sila kembali semula tidak lama lagi.',
      'gifts.cta': 'Hubungi Kami',
      'gifts.filter_points': 'Mata ganjaran', 'gifts.filter_min': 'Min', 'gifts.filter_max': 'Maks',
      'gifts.filter_clear': 'Kosongkan', 'gifts.points_suffix': 'mata', 'gifts.details': 'Butiran', 'gifts.close': 'Tutup',
      'gifts.filter_none': 'Tiada hadiah dalam julat mata itu.',

      'hero.eyebrow': 'Perjalanan Terancang',
      'hero.heading': 'Mengembara Melangkaui<br>yang <em>Biasa</em>',
      'hero.subtext': 'The Travel Chapter merancang perjalanan luar biasa untuk pengembara yang bercita rasa tinggi — dari ryokan intim di Kyoto hingga sewaan yacht peribadi di Pantai Amalfi.',
      'hero.cta_primary': 'Terokai Percutian', 'hero.cta_secondary': 'Jadi Ahli',

      'destinations.eyebrow': 'Ke Mana Kami Pergi',
      'destinations.heading': 'Destinasi<br><em>Pilihan</em>',
      'destinations.subtext': 'Setiap destinasi disemak sendiri oleh penyelaras perjalanan kami — dipilih atas kedalaman budaya, keindahan semula jadi dan pengalaman yang jarang ditemui.',
      'destinations.view_all': 'Lebih Banyak Percutian',
      'journal.toc1': 'Permulaan — Kyoto',
      'journal.toc2': 'Cerita Tersebar Pantas — Amalfi',
      'journal.toc3': 'Belajar Mendengar — Marrakech',
      'journal.toc4': 'Melambatkan Langkah — Luang Prabang',
      'journal.toc5': 'Ke Hujung Dunia — Patagonia',

      'journal.ch1.badge': 'Bab Satu', 'journal.ch1.name': 'Permulaan', 'journal.ch1.region': 'Kyoto, Jepun · 2012',
      'journal.ch1.caption': 'Bermula dengan seorang pengembara, sebuah buku nota, dan perjalanan solo ke Kyoto yang mengubah segalanya — serta janji untuk tidak lagi merancang itinerari yang biasa-biasa sahaja.',
      'journal.ch2.badge': 'Bab Dua', 'journal.ch2.name': 'Cerita Tersebar Pantas', 'journal.ch2.region': 'Pantai Amalfi · 2015',
      'journal.ch2.caption': 'Rakan-rakan yang mendengar tentang perjalanan pertama itu mula meminta bantuan merancang perjalanan mereka sendiri. Menjelang kami menyewa yacht di pantai Itali, kepercayaan telah senyap-senyap menjadi perniagaan kami.',
      'journal.ch3.badge': 'Bab Tiga', 'journal.ch3.name': 'Belajar Mendengar', 'journal.ch3.region': 'Marrakech, Maghribi · 2018',
      'journal.ch3.caption': 'Kami belajar bahawa itinerari terbaik kami tidak pernah ditulis di atas meja — ia datang daripada pemandu tempatan yang tahu lorong mana membawa ke Marrakech yang tiada buku panduan mampu tunjukkan.',
      'journal.ch4.badge': 'Bab Empat', 'journal.ch4.name': 'Melambatkan Langkah', 'journal.ch4.region': 'Luang Prabang, Laos · 2021',
      'journal.ch4.caption': 'Di suatu tempat sepanjang Sungai Mekong ketika subuh, kami memahami erti sebenar perjalanan — bukan menconteng senarai, tetapi berdiri diam cukup lama untuk merasai sesuatu.',
      'journal.ch5.badge': 'Bab Lima', 'journal.ch5.name': 'Ke Hujung Dunia', 'journal.ch5.region': 'Patagonia · 2024',
      'journal.ch5.caption': 'Rasa ingin tahu yang sama telah membawa para pengembara kami ke glasier Patagonia dan lebih jauh lagi — bukti bahawa selepas sedekad, kami masih mengejar rasa pertama di Kyoto itu.',

      'journal.epilogue_eyebrow': 'Epilog',
      'journal.epilogue_heading': 'Bab anda bermula di sini',
      'journal.stat1_lbl': 'Destinasi', 'journal.stat2_lbl': 'Pengembara Gembira', 'journal.stat3_lbl': 'Tahun Pengalaman',

      'manifesto.text': 'Kami percaya perjalanan harus menggerakkan jiwa anda, bukan sekadar membawa anda ke suatu tempat. Setiap bab yang kami cipta mengubah jarak menjadi kenangan — dan kenangan menjadi cerita yang anda bawa pulang.',

      'trips.eyebrow': 'Perjalanan Kami',
      'trips.heading': 'Percutian <em>Pilihan</em>',
      'trips.subtext': 'Setiap perjalanan dirancang dengan teliti — pemandu pakar, kumpulan kecil dan akses kepada pengalaman yang tidak ditawarkan agensi pelancongan biasa.',
      'trips.book_now': 'Tempah Sekarang', 'trips.per_person': '/ seorang', 'trips.max': 'Maks', 'trips.days': 'hari', 'trips.from': 'Dari',
      'trips.tba': 'Akan Diumumkan', 'trips.price_tba': 'Harga Akan Diumumkan', 'trips.details': 'Butiran', 'trips.whatsapp': 'WhatsApp',
      'trip_page.back': '← Semua percutian', 'trip_page.overview': 'Gambaran Keseluruhan', 'trip_page.itinerary': 'Jadual Perjalanan',
      'trip_page.departures': 'Tarikh Pelepasan', 'trip_page.packages': 'Pakej & Harga', 'trip_page.duration': 'Tempoh', 'trip_page.price': 'Harga',
      'trip_page.whatsapp': 'WhatsApp', 'trip_page.not_found': 'Percutian tidak dijumpai. Ia mungkin telah dialih keluar atau tidak lagi tersedia.',
      'trip_page.enquiry_text': 'Hai, saya berminat dengan percutian {trip}. Boleh beritahu saya lebih lanjut?',
      'trip_page.enquiry_date_text': 'Hai, saya berminat dengan percutian {trip} yang berlepas pada {date}. Boleh beritahu saya lebih lanjut?',
      'tp.home': 'Utama', 'tp.description': 'Penerangan', 'tp.highlights': 'Sorotan Percutian', 'tp.itinerary': 'Jadual Harian',
      'tp.day': 'Hari', 'tp.view_full': 'Lihat Jadual Penuh ({n} Hari)', 'tp.show_less': 'Tunjuk kurang',
      'tp.accommodation': 'Pratonton Penginapan', 'tp.or_similar': 'atau setaraf', 'tp.map': 'Peta & Laluan', 'tp.view_map': 'Lihat Peta Penuh',
      'tp.inclusions': 'Termasuk', 'tp.exclusions': 'Tidak Termasuk', 'tp.related': 'Anda Mungkin Juga Suka', 'tp.view_more': 'Lihat Lebih Banyak',
      'tp.select_date': 'Pilih Tarikh Berlepas', 'tp.travellers': 'Pengembara', 'tp.traveller_one': '{n} Pengembara', 'tp.traveller_many': '{n} Pengembara',
      'tp.est_total': 'Anggaran jumlah', 'tp.enquire': 'Tanya Sekarang', 'tp.photos': '+{n} Foto', 'tp.no_dates': 'Tarikh akan diumumkan',
      'tp.trust_team': 'Pasukan kami mengesahkan setiap tempahan bersama anda', 'tp.trust_expert': 'Perunding pelancongan pakar',
      'tp.f_flight': 'Termasuk Penerbangan', 'tp.f_hotel': 'Hotel Berkualiti', 'tp.f_transport': 'Pengangkutan Bas', 'tp.f_guide': 'Pemandu Pelancong',
      'tp.f_meals': 'Hidangan Terpilih', 'tp.f_insurance': 'Insurans Perjalanan', 'tp.download_itin': 'Muat turun jadual (PDF)',
      'trips_page.eyebrow': 'Setiap Perjalanan', 'trips_page.heading': 'Semua <em>Percutian</em>',
      'trips_page.subtext': 'Koleksi lengkap perjalanan Travel Chapter — lihat setiap pelepasan yang kami buka sekarang.',
      'trips_page.empty': 'Perjalanan baharu sedang dirancang — sila semak semula tidak lama lagi.',
      'trips_page.departures': 'Pelepasan', 'trips_page.pax': 'Saiz kumpulan',
      'trips_page.filter_search_ph': 'Cari percutian…', 'trips_page.filter_month_any': 'Mana-mana bulan',
      'trips_page.filter_dest_all': 'Semua destinasi', 'trips_page.filter_cat_all': 'Semua kategori',
      'trips_page.filter_clear': 'Kosongkan', 'trips_page.filter_none': 'Tiada percutian sepadan dengan penapis anda.',
      'trips_page.filter_count': '{n} percutian',
      'hotels_page.eyebrow': 'Tempat Anda Menginap',
      'hotels_page.heading': 'Hotel <em>Pilihan</em>',
      'hotels_page.subtext': 'Daripada riad warisan hingga peranginan di tebing tinggi — setiap penginapan yang kami tempah disemak sendiri. Beritahu kami hasrat anda dan kami akan padankan penginapan yang sempurna.',
      'hotels_page.enquiry': 'Buat Pertanyaan',
      'hotels_page.whatsapp': 'WhatsApp Kami',
      'hotels_page.wa_text': 'Hai, saya ingin bertanya tentang hotel untuk percutian saya.',
      'trips.card1.name': 'Kyoto Musim Luruh', 'trips.card1.desc': 'Kejar daun maple merah menyala di kuil-kuil terbaik dan taman tersembunyi Kyoto.', 'trips.card1.duration': '8 hari', 'trips.card1.pax': 'Maks 10', 'trips.card1.window': 'Okt – Nov',
      'trips.card2.name': 'Amalfi dengan Yacht', 'trips.card2.desc': 'Perjalanan yacht peribadi di sepanjang Pantai Amalfi — teluk tersembunyi, makanan laut segar dan senja keemasan.', 'trips.card2.duration': '6 hari', 'trips.card2.pax': 'Maks 8', 'trips.card2.window': 'Jun – Jul',
      'trips.card3.name': 'Marrakech & Sekitarnya', 'trips.card3.desc': 'Bandar diraja, khemah gurun Sahara dan perkampungan Pergunungan Atlas — Maghribi secara mendalam.', 'trips.card3.duration': '9 hari', 'trips.card3.pax': 'Maks 14', 'trips.card3.window': 'Sep – Okt',
      'trips.card4.name': 'Perjalanan Sungai Mekong', 'trips.card4.desc': 'Bercuti perlahan di Laos menaiki kapal sungai yang dipulihkan — kuil, pasar dan pagi berkabus.', 'trips.card4.duration': '10 hari', 'trips.card4.pax': 'Maks 12', 'trips.card4.window': 'Nov – Jan',
      'trips.card5.name': 'Keliaran Patagonia', 'trips.card5.desc': 'Mendaki Litar W bersama pemandu gunung pakar — glasier, menara granit dan hujung dunia.', 'trips.card5.duration': '12 hari', 'trips.card5.pax': 'Maks 8', 'trips.card5.window': 'Dis – Feb',
      'trips.card6.name': 'Rendaman Elite Jepun', 'trips.card6.desc': 'Jamuan geisha peribadi, perjalanan keretapi laju dan onsen eksklusif — Jepun pada momen paling intim.', 'trips.card6.duration': '14 hari', 'trips.card6.pax': 'Maks 6', 'trips.card6.window': 'Okt · Mac',

      'rewards.eyebrow': 'Ganjaran Ahli',
      'rewards.heading': 'Kumpul Mata Semasa <em>Mengembara</em>',
      'rewards.subtext': 'Setiap tempahan memperoleh mata boleh tebus. Belanjakannya untuk hadiah dan produk ahli di Kedai Ganjaran anda — tiada tahap, tiada tarikh luput.',
      'rewards.card1_title': 'Kumpul Setiap Perjalanan',
      'rewards.card1_perk1': 'Mata bernilai 5% daripada setiap trip yang ditempah',
      'rewards.card1_perk2': 'Mata dikreditkan apabila tempahan disahkan',
      'rewards.card2_title': 'Tebus untuk Ganjaran',
      'rewards.card2_perk1': 'Layari Kedai Ganjaran dalam portal ahli anda',
      'rewards.card2_perk2': 'Mohon hadiah dan produk ahli dengan mata atau tunai',
      'rewards.card3_title': 'Tiada Tahap, Tiada Helah',
      'rewards.card3_perk1': 'Setiap percutian terbuka kepada semua ahli',
      'rewards.card3_perk2': 'Mata anda tidak pernah luput',

      'about.eyebrow': 'Kisah Kami',
      'about_page.lead': 'Insan, falsafah dan janji di sebalik setiap perjalanan yang kami rancang.',
      'about.heading': 'Mengembara dengan<br><em>Tujuan</em>',
      'about.badge_val': '12+', 'about.badge_lbl': 'Tahun merancang<br>perjalanan',
      'about.p1': 'The Travel Chapter lahir daripada kepercayaan mudah — bahawa perjalanan sepatutnya lebih daripada sekadar senarai semak. Ia harus mengubah anda, menghubungkan anda, dan membuatkan anda dahagakan lebih.',
      'about.p2': 'Kami adalah sekumpulan pengembara bersemangat yang telah menghabiskan lebih sedekad membina hubungan dengan pemandu tempatan, penginapan butik dan pakar budaya di seluruh dunia.',
      'about.p3': 'Setiap itinerari yang kami cipta adalah satu bab dalam cerita anda — ditulis dengan teliti, berirama indah dan mustahil dilupakan.',
      'about.value1.title': 'Utamakan Tempatan', 'about.value1.desc': 'Kami bekerjasama dengan pemandu dan komuniti tempatan di setiap destinasi.',
      'about.value2.title': 'Kualiti Terpilih', 'about.value2.desc': 'Setiap hotel, pemandu dan pengalaman disemak sendiri oleh pasukan kami.',
      'about.value3.title': 'Bertanggungjawab', 'about.value3.desc': 'Kami mengembara dengan penuh keprihatinan — terhadap manusia, budaya dan alam sekitar.',
      'about.value4.title': 'Sentiasa Bersama', 'about.value4.desc': 'Dari tempahan hingga pulang, pasukan kami bersama anda pada setiap langkah.',

      'testimonials.eyebrow': 'Kisah Pengembara',
      'testimonials.heading': 'Apa Kata <em>Ahli Kami</em>',
      'testimonials.card1.text': '"Kyoto pada musim luruh adalah segalanya yang saya bayangkan dan lebih lagi. Akses ke kuil peribadi pada subuh adalah sesuatu yang saya tidak mampu aturkan sendiri."',
      'testimonials.card1.trip': 'Kyoto Musim Luruh · Ahli Premier',
      'testimonials.card2.text': '"Perjalanan yacht Amalfi melangkaui jangkaan saya. Bangun di teluk tersembunyi setiap pagi — sungguh sempurna. Sudah menempah percutian seterusnya."',
      'testimonials.card2.trip': 'Amalfi dengan Yacht · Ahli Elite',
      'testimonials.card3.text': '"The Travel Chapter bukan sekadar merancang percutian — mereka mencipta pengalaman. Perjalanan Sungai Mekong saya terasa seperti mimpi yang saya tidak mahu ia berakhir."',
      'testimonials.card3.trip': 'Perjalanan Sungai Mekong · Ahli Explorer',

      'cta.heading': 'Bersedia Memulakan <em>Bab</em> Anda?',
      'cta.subtext': 'Sertai ribuan pengembara bercita rasa tinggi yang telah mempercayakan kami dengan perjalanan paling berharga mereka.',
      'cta.primary': 'Hubungi Kami',

      'contact.eyebrow': 'Hubungi Kami',
      'contact.heading': 'Mari Rancang<br><em>Perjalanan</em> Anda',
      'contact.subtext': 'Sudah ada destinasi dalam fikiran? Ingin tahu lebih lanjut tentang keahlian kami? Pasukan kami sedia membantu anda mencari percutian yang sempurna.',
      'contact.email_label': 'E-mel Kami', 'contact.phone_label': 'Hubungi Kami', 'contact.address_label': 'Lawati Kami',
      'contact.address_value': 'Kuala Lumpur, Malaysia',
      'contact.form.first_name': 'Nama Pertama', 'contact.form.last_name': 'Nama Akhir', 'contact.form.email': 'Alamat E-mel',
      'contact.form.phone': 'Nombor Telefon', 'contact.form.phone_ph': '+60 12 345 6789',
      'contact.form.interested': 'Berminat Dengan', 'contact.form.select_placeholder': 'Pilih destinasi atau percutian…',
      'contact.form.message': 'Mesej Anda', 'contact.form.message_placeholder': 'Ceritakan tentang percutian impian anda…',
      'contact.form.submit': 'Hantar Mesej', 'contact.form.custom_option': 'Lain-lain / Tersuai',
      'contact.form.first_name_ph': 'Jane', 'contact.form.last_name_ph': 'Smith', 'contact.form.email_ph': 'jane@example.com',

      // ── contact.html: message form ──
      'contact_form.title': 'Hantar Mesej kepada Kami',
      'contact_form.note': 'Kami biasanya membalas dalam satu hari bekerja.',
      'contact_form.name': 'Nama', 'contact_form.email': 'E-mel', 'contact_form.phone': 'Nombor Telefon',
      'contact_form.message': 'Mesej', 'contact_form.submit': 'Hantar Mesej', 'contact_form.sending': 'Menghantar…',
      'contact_form.success': 'Terima kasih — kami telah menerima mesej anda dan akan menghubungi anda tidak lama lagi.',
      'contact_form.err_required': 'Sila isi nama, e-mel dan mesej anda.',
      'contact_form.err_email': 'Sila masukkan alamat e-mel yang sah.',
      'contact_form.err_send': 'Sesuatu tidak kena semasa menghantar mesej anda. Sila cuba lagi, atau e-mel kami terus.',

      'footer.tagline': 'Merancang perjalanan luar biasa untuk pengembara bercita rasa tinggi sejak 2012. Berpangkalan di Kuala Lumpur, mengembara ke seluruh dunia.',
      'footer.explore_title': 'Terokai', 'footer.members_title': 'Ahli', 'footer.contact_title': 'Hubungi',
      'footer.link_destinations': 'Destinasi', 'footer.link_trips': 'Percutian Pilihan', 'footer.link_rewards': 'Ganjaran', 'footer.link_free_gifts': 'Hadiah Percuma', 'footer.link_hotels': 'Hotel', 'footer.link_about': 'Kisah Kami',
      'footer.link_signin': 'Log Masuk', 'footer.link_dashboard': 'Papan Pemuka', 'footer.link_message': 'Hantar Mesej',
      'footer.copyright': '© 2026 The Travel Chapter. Hak cipta terpelihara.',
      'footer.location': 'Dibina dengan teliti di Kuala Lumpur 🇲🇾',

      'install.title': 'Pasang The Travel Chapter',
      'install.subtext': 'Tambah ke skrin utama untuk akses skrin penuh yang pantas.',
      'install.button': 'Pasang', 'install.dismiss_aria': 'Tutup',
      'install.ios_subtext': 'Ketik Kongsi, kemudian "Tambah ke Skrin Utama" untuk akses skrin penuh yang pantas.',

      'toast.contact_sent': 'Mesej dihantar! Kami akan menghubungi anda dalam masa 24 jam ✓',

      'login.back_to_website': 'Kembali ke Laman Web',
      'login.hero_eyebrow': 'Portal Ahli',
      'login.hero_heading': 'Perjalanan Anda<br>Bermula <em>Di Sini</em>',
      'login.hero_subtext': 'Log masuk untuk mengakses tempahan anda, terokai percutian pilihan, dan urus keahlian anda — semuanya di satu tempat.',
      'login.explore_destinations': 'Terokai Destinasi', 'login.our_story': 'Kisah Kami',
      'login.brand_sub': 'Portal Ahli',
      'login.tab_signin': 'Log Masuk', 'login.tab_register': 'Sertai Kami',
      'login.phone_label': 'Nombor Telefon', 'login.password_label': 'Kata Laluan',
      'login.phone_placeholder': '12 345 6789', 'login.password_placeholder': '••••••••',
      'login.forgot_link': 'Lupa kata laluan?',
      'login.signin_button': 'Log Masuk', 'login.signin_loading': 'Sedang log masuk…',
      'login.new_here': 'Baru di sini?', 'login.create_account_link': 'Cipta akaun',
      'login.send_code_button': 'Hantar Kod Pengesahan',
      'login.finish_profile_label': 'Telefon telah disahkan. Hanya beberapa butiran lagi untuk melengkapkan akaun anda.',
      'login.first_name_label': 'Nama Pertama', 'login.last_name_label': 'Nama Akhir',
      'login.first_name_placeholder': 'Jane', 'login.last_name_placeholder': 'Smith',
      'login.email_label': 'E-mel', 'login.email_placeholder': 'jane@example.com',
      'login.reg_password_placeholder': 'Minimum 8 aksara',
      'login.create_account_button': 'Cipta Akaun', 'login.creating_loading': 'Mencipta akaun…',
      'login.already_member': 'Sudah menjadi ahli?', 'login.signin_link': 'Log masuk',
      'login.verify_default_label': 'Kami telah menghantar kod SMS ke telefon anda.',
      'login.verify_sent': 'Kami telah menghantar kod SMS ke {phone}.',
      'login.verify_code_label': 'Kod Pengesahan', 'login.code_placeholder': 'Kod 6 digit',
      'login.verify_button': 'Sahkan & Teruskan', 'login.verifying_loading': 'Mengesahkan…',
      'login.resend_code': 'Hantar semula kod', 'login.resend_code_cooldown': 'Hantar semula kod ({secs}s)',
      'login.wrong_number': 'Nombor salah?',
      'login.forgot_send_button': 'Hantar Kod SMS', 'login.sending_loading': 'Menghantar…',
      'login.back_to_signin': 'Kembali ke log masuk',
      'login.forgot_verify_default_label': 'Masukkan kod yang kami hantar melalui SMS.',
      'login.forgot_verify_sent': 'Masukkan kod yang kami hantar ke {phone} melalui SMS. Kod sah selama 10 minit.',
      'login.new_password_label': 'Kata Laluan Baharu',
      'login.reset_button': 'Tetapkan Semula Kata Laluan', 'login.resetting_loading': 'Menetapkan semula…',
      'login.err_fill_fields': 'Sila isi semua ruangan.',
      'login.err_invalid_phone': 'Masukkan nombor telefon dengan kod negara, contohnya +6591234567.',
      'login.err_fill_required': 'Sila isi semua ruangan yang diperlukan.',
      'login.err_invalid_email': 'Masukkan alamat e-mel yang sah.',
      'login.err_password_length': 'Kata laluan mesti sekurang-kurangnya 8 aksara.',
      'login.err_profile_save': 'Kami tidak dapat menyimpan butiran anda. Sila cuba lagi.',
      'login.err_session_expired': 'Sesi anda telah tamat. Sila log masuk semula.',
      'login.finish_signout': 'Bukan sekarang — log keluar',
      'login.err_enter_code': 'Masukkan kod yang dihantar melalui SMS.',
      'login.err_fill_code_password': 'Masukkan kod dan kata laluan baharu anda.',
      'login.err_admin_account': 'Ini adalah akaun admin/staf — sila log masuk di portal admin.',
      'login.err_no_account': 'Tiada akaun ditemui dengan nombor ini. Semak nombor anda, atau daftar sebagai ahli baharu.',
      'login.err_code_invalid': 'Kod tidak betul atau telah tamat tempoh. Kod sah selama 10 minit — tekan "Hantar semula kod" untuk kod baharu.',
      'login.err_too_many': 'Terlalu banyak percubaan. Sila tunggu seminit dan cuba lagi.',
      'login.err_sms_failed': 'Kami tidak dapat menghantar SMS. Sila semak nombor dan cuba lagi.',
      'login.err_same_password': 'Kata laluan baharu mesti berbeza daripada kata laluan lama.',
      'login.err_generic': 'Berlaku ralat. Sila cuba lagi.',
      'login.toast_welcome': 'Selamat datang ke The Travel Chapter!',
      'login.toast_code_resent': 'Kod dihantar semula melalui SMS.',
      'login.toast_password_updated': 'Kata laluan dikemas kini — melog masuk anda…',

      'dash.tagline': 'Portal Ahli', 'dash.loading': 'Memuatkan…', 'dash.signout': 'Log Keluar', 'dash.back_home': 'Kembali ke Utama',
      'dash.nav_overview': 'Ringkasan', 'dash.nav_trips': 'Terokai Percutian', 'dash.nav_bookings': 'Tempahan Saya',
      'dash.nav_referrals': 'Rujukan', 'dash.nav_luckydraw': 'Cabutan Bertuah', 'dash.nav_rewards': 'Kedai Ganjaran', 'dash.nav_points': 'Mata', 'dash.nav_profile': 'Profil Saya',
      'dash.overview_welcome': 'Selamat kembali,', 'dash.overview_subtitle': 'Berikut ringkasan perjalanan anda bersama kami.',
      'dash.stat_bookings': 'Jumlah Tempahan', 'dash.stat_points': 'Mata',
      'dash.pp_view': 'Klik untuk lihat', 'dash.pp_title': 'Pasport Perjalanan Saya', 'dash.pp_count': 'negara diterokai', 'dash.pp_count_one': 'negara diterokai', 'dash.pp_cover': 'PASPORT',
      'dash.pp_cover_sub': 'Kenangan Perjalanan', 'dash.pp_open_hint': 'Ketik untuk buka', 'dash.pp_data_title': 'Pasport Ahli', 'dash.pp_surname': 'Nama Keluarga',
      'dash.pp_given': 'Nama Diberi', 'dash.pp_no': 'No. Pasport', 'dash.pp_since': 'Ahli sejak', 'dash.pp_countries': 'Negara',
      'dash.pp_visas': 'Visa', 'dash.pp_entry': 'Tiba', 'dash.pp_upcoming': 'Akan Datang', 'dash.pp_empty': 'Cop pertama anda akan muncul di sini selepas percutian pertama bersama kami.',
      'dash.pp_new': '✨ Cop pasport baharu: {name}!', 'dash.pp_cover_label': 'Kulit Depan', 'dash.pp_back_label': 'Kulit Belakang', 'dash.pp_page': 'Halaman {n} / {total}',
      'dash.pp_back_text': 'Kumpul cop bagi setiap negara yang anda terokai bersama kami.', 'dash.pp_photos': '{n} foto', 'dash.pp_album_empty': 'Foto percutian anda akan dipaparkan di sini selepas pasukan kami memuat naiknya.', 'dash.pp_album_hint': 'Ketik cop untuk melihat foto percutian',
      'dash.recent_bookings': 'Tempahan Terkini', 'dash.points_summary': 'Ringkasan Mata',
      'dash.no_bookings_overview': 'Belum ada tempahan.<br>Terokai percutian untuk bermula!',
      'dash.browse_heading': 'Terokai <em>Percutian</em>', 'dash.browse_subtitle': 'Temui perjalanan pilihan yang terbuka kepada semua ahli.',
      'dash.loading_trips': 'Memuatkan percutian…', 'dash.no_trips': 'Tiada percutian tersedia buat masa ini.',
      'dash.book_now': 'Tempah Sekarang', 'dash.locked_suffix': 'sahaja', 'dash.max_label': 'Maks', 'dash.days_label': 'hari', 'dash.per_person': '/ seorang',
      'dash.bookings_heading': 'Tempahan <em>Saya</em>', 'dash.bookings_subtitle': 'Jejak semua perjalanan lepas dan akan datang anda.',
      'dash.no_bookings': 'Belum ada tempahan.<br>Pergi ke Terokai Percutian untuk rancang perjalanan pertama anda!',
      'dash.traveller_singular': 'pengembara', 'dash.traveller_plural': 'pengembara',
      'dash.referrals_heading': 'Rujukan <em>Saya</em>', 'dash.referrals_subtitle': 'Kongsi kod anda dengan rakan — kedua-dua pihak mendapat ganjaran apabila mereka menempah.',
      'dash.your_code': 'Kod Rujukan Anda', 'dash.copy_code': '📋 Salin Kod',
      'dash.code_copied': 'Kod {code} disalin ✓', 'dash.copy_failed': 'Tidak dapat menyalin — sila salin secara manual.',
      'dash.my_referrals': 'Rujukan Saya', 'dash.current_promotion': 'Promosi Semasa',
      'dash.promo_text': 'Kongsi kod anda — anda memperoleh <strong style="color:var(--gold);">{referrer}</strong>, rakan anda mendapat <strong style="color:var(--gold);">{referee}</strong> diskaun untuk percutian pertama mereka.',
      'dash.pending_friend': 'Rakan belum disahkan', 'dash.no_referrals': 'Belum ada rujukan.<br>Kongsi kod anda untuk bermula!',
      'dash.luckydraw_heading': 'Cabutan <em>Bertuah</em>', 'dash.luckydraw_subtitle': 'Setiap tempahan atau rujukan yang layak adalah satu penyertaan — semak di sini untuk keputusan.',
      'dash.rewards_heading': 'Kedai <em>Ganjaran</em>', 'dash.rewards_subtitle': 'Tebus mata anda untuk hadiah, atau mohon untuk membeli produk ahli.',
      'dash.rewards_balance_label': 'mata boleh tebus tersedia',
      'dash.rewards_my_requests': 'Permohonan Saya',
      'dash.rewards_redeem': 'Mohon', 'dash.rewards_pts': 'mata', 'dash.rewards_or': 'atau', 'dash.rewards_enquire': 'Tanya',
      'dash.rewards_empty': 'Tiada produk buat masa ini — sila semak semula tidak lama lagi.',
      'dash.rewards_free_gift': 'Hadiah percuma',
      'dash.rewards_no_requests': 'Anda belum memohon apa-apa lagi.',
      'dash.rewards_modal_title': 'Mohon Item', 'dash.rewards_method': 'Bagaimana anda mahukannya',
      'dash.rewards_method_points': 'Tebus dengan mata', 'dash.rewards_method_cash': 'Beli (bayar dalam MYR)',
      'dash.rewards_qty': 'Kuantiti', 'dash.rewards_note': 'Nota (pilihan)', 'dash.rewards_note_ph': 'Alamat penghantaran, saiz, warna…',
      'dash.rewards_total': 'Jumlah', 'dash.rewards_submit': 'Hantar Permohonan',
      'dash.rewards_not_enough': 'Mata tidak mencukupi — anda ada {have} mata dan perlukan {need} lagi.',
      'dash.rewards_submitted': 'Permohonan dihantar — pasukan kami akan menghubungi anda ✓', 'dash.rewards_cancelled': 'Permohonan dibatalkan',
      'dash.my_wins': 'Kemenangan Saya', 'dash.no_wins': 'Belum ada kemenangan — nantikan!', 'dash.lucky_draw_fallback_name': 'Cabutan Bertuah',
      'dash.points_heading': 'Mata <em>Saya</em>', 'dash.points_subtitle': 'Perolehi mata bernilai 5% daripada harga trip bagi setiap tempahan yang disahkan. Belanjakannya di Kedai Ganjaran.',
      'dash.points_balance': 'Mata',
      'dash.points_activity': 'Aktiviti Terkini', 'dash.points_no_activity': 'Tiada aktiviti mata lagi.',
      'dash.profile_heading': 'Profil <em>Saya</em>', 'dash.profile_subtitle': 'Pastikan maklumat anda terkini untuk pengalaman tempahan yang lancar.',
      'dash.personal_info': 'Maklumat Peribadi',
      'dash.first_name': 'Nama Pertama', 'dash.last_name': 'Nama Akhir', 'dash.email': 'E-mel', 'dash.phone_number': 'Nombor Telefon',
      'dash.dob': 'Tarikh Lahir', 'dash.nationality': 'Kewarganegaraan', 'dash.passport': 'Nombor Pasport',
      'dash.first_name_ph': 'Jane', 'dash.last_name_ph': 'Smith', 'dash.email_ph': 'jane@example.com', 'dash.phone_ph': '+60 12 345 6789', 'dash.nationality_ph': 'Malaysian', 'dash.passport_ph': 'A12345678',
      'dash.save_changes': 'Simpan Perubahan', 'dash.saving': 'Menyimpan…', 'dash.profile_saved': 'Profil disimpan ✓', 'dash.error_prefix': 'Ralat: ',
      'dash.modal_book_trip': 'Tempah Percutian', 'dash.departure_date': 'Tarikh Berlepas', 'dash.num_travellers': 'Bilangan Pengembara',
      'dash.special_requests': 'Permintaan Khas (pilihan)', 'dash.special_requests_ph': 'Keperluan pemakanan, keperluan kemudahan…',
      'dash.estimated_total': 'Anggaran Jumlah', 'dash.cancel': 'Batal',
      'dash.confirm_booking': 'Sahkan Tempahan', 'dash.confirming': 'Mengesahkan…', 'dash.no_dates': 'Tiada tarikh tersedia', 'dash.package': 'Pakej',
      'dash.select_departure_err': 'Sila pilih tarikh berlepas.', 'dash.booking_failed': 'Tempahan gagal: ',
      'dash.booking_sent': 'Permintaan tempahan dihantar! Kami akan mengesahkan tidak lama lagi ✈️',
      'dash.checkin_title': 'Daftar Masuk Harian', 'dash.checkin_day_streak': 'hari berturut-turut',
      'dash.checkin_btn': 'Daftar Masuk', 'dash.checkin_done': 'Sudah Daftar ✓',
      'dash.checkin_earn_hint': 'Daftar masuk hari ini untuk +{pts} mata',
      'dash.checkin_come_back': 'Kembali esok untuk kekalkan rentetan anda',
      'dash.checkin_toast': 'Berjaya daftar masuk! +{pts} mata · Hari {day} 🔥',
      'dash.checkin_bonus_toast': 'Bonus Hari {day}! +{pts} mata 🎉',
      'dash.checkin_earn_hint_voucher': 'Daftar masuk hari ini untuk baucar {reward}',
      'dash.checkin_voucher_toast': 'Baucar dibuka — potongan {reward}, sah hingga {date} 🎟️',
      'dash.checkin_earn_hint_product': 'Daftar masuk hari ini untuk {product} percuma 🎁',
      'dash.checkin_product_toast': 'Anda dapat {product}! 🎁 Pasukan kami akan uruskan — lihat Permohonan Saya di Kedai Ganjaran.',
      'dash.checkin_gift_label': 'Hadiah',
      'dash.checkin_earn_hint_draw': 'Daftar masuk hari ini untuk main Cabutan Bertuah 🎲',
      'dash.draw_tickets_one': '🎟️ Anda ada 1 baucar Cabutan Bertuah',
      'dash.draw_tickets_many': '🎟️ Anda ada {n} baucar Cabutan Bertuah',
      'dash.draw_tickets_play': 'Main',
      'dash.draw_tickets_valid': 'sah sehingga {date}',
      'dash.draw_history': 'Hadiah 3×3 Saya', 'dash.draw_history_none': 'Belum ada hadiah — main Cabutan Bertuah melalui daftar masuk harian.',
      'dash.draw_src_checkin': 'Daftar masuk Hari {n}', 'dash.draw_src_voucher': 'Baucar Cabutan Bertuah',
      'dash.draw_where_vouchers': 'Dalam Baucar Saya', 'dash.draw_where_rewards': 'Dalam Permintaan Saya', 'dash.draw_where_points': 'Ditambah ke mata',
      'dash.draw_title': 'Cabutan Bertuah', 'dash.draw_pick': 'Pilih satu kotak — satu jadi milik anda.',
      'dash.draw_done': 'Syabas!', 'dash.draw_close': 'Kutip',
      'dash.draw_box_label': '🎲 Cabutan', 'dash.draw_open_btn': '🎲 Buka Cabutan Bertuah',
      'dash.draw_won': 'Anda menang {prize}!', 'dash.draw_toast': 'Cabutan Bertuah: anda menang {prize} 🎉',
      'dash.draw_voucher_word': 'baucar',
      'dash.draw_prize_cash': 'Tunai {v}', 'dash.draw_prize_trip': 'Baucar perjalanan {v}',
      'dash.draw_prize_hotel': 'Baucar hotel {v}', 'dash.draw_prize_product': 'Produk',
      'dash.checkin_already': 'Anda sudah daftar masuk hari ini.',
      'dash.checkin_activity_label': 'Daftar masuk harian', 'dash.checkin_day_n': 'Hari {n}',
      'dash.nav_vouchers': 'Baucar Saya',
      'dash.vouchers_heading': 'Baucar <em>Saya</em>',
      'dash.vouchers_subtitle': 'Beritahu kod anda kepada pasukan kami semasa menempah — mereka akan tolak diskaun untuk anda.',
      'dash.vouchers_none': 'Anda belum mempunyai sebarang baucar.',
      'dash.vouchers_copy': 'Salin',
      'dash.voucher_off_fixed': 'Potongan RM {v}', 'dash.voucher_gift': 'Hadiah percuma: {v}', 'dash.voucher_claim': 'Hubungi kami untuk tuntut', 'dash.voucher_claim_hint': 'Hubungi kami untuk mengatur pengambilan hadiah anda.', 'dash.voucher_claim_msg': 'Hai, saya ingin menuntut hadiah percuma saya: {gift} (baucar {code}).', 'dash.voucher_off_percent': 'Diskaun {v}%',
      'dash.voucher_expires': 'Tamat {date}', 'dash.voucher_no_expiry': 'Tiada tarikh tamat',
    },
  };

  function detectLang() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && SUPPORTED.includes(saved)) return saved;
    } catch (e) {}
    const nav = ((global.navigator && (navigator.language || navigator.userLanguage)) || 'en').toLowerCase();
    if (nav.startsWith('zh')) return 'zh';
    if (nav.startsWith('ms')) return 'ms';
    return 'en';
  }

  let currentLang = detectLang();
  const listeners = [];

  function t(key, vars) {
    let str = (DICT[currentLang] && DICT[currentLang][key]);
    if (str === undefined) str = (DICT.en && DICT.en[key]);
    if (str === undefined) return key;
    if (vars) {
      Object.keys(vars).forEach(k => { str = str.split('{' + k + '}').join(vars[k]); });
    }
    return str;
  }

  function applyStatic(root) {
    root = root || document;
    root.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      const val = t(key);
      if (el.hasAttribute('data-i18n-html')) el.innerHTML = val; else el.textContent = val;
    });
    root.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder')));
    });
    root.querySelectorAll('[data-i18n-aria-label]').forEach(el => {
      el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria-label')));
    });
    document.documentElement.setAttribute('lang', currentLang === 'zh' ? 'zh-CN' : currentLang);
    root.querySelectorAll('.lang-btn').forEach(b => b.classList.toggle('active', b.getAttribute('data-lang') === currentLang));
  }

  function setLang(lang) {
    if (!SUPPORTED.includes(lang) || lang === currentLang) return;
    currentLang = lang;
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) {}
    applyStatic();
    listeners.forEach(fn => { try { fn(lang); } catch (e) { console.error(e); } });
  }

  function onChange(fn) { listeners.push(fn); }

  // Delegated click handler so any page just needs elements like
  // <button class="lang-btn" data-lang="zh">中文</button>
  document.addEventListener('click', function (e) {
    const btn = e.target.closest('[data-lang]');
    if (btn) setLang(btn.getAttribute('data-lang'));
  });

  document.addEventListener('DOMContentLoaded', function () { applyStatic(); });

  // Trip content translations live in trips.i18n:
  //   { zh: { title, summary, description, inclusions, exclusions,
  //           highlights: { "<English title>": "<translated>" }, itinerary_days: [{ title, desc }],
  //           packages: { "<option id>": { label, itinerary_days: [{ title, desc }] } } } }
  // trip(t) returns a copy of t with the current language's text swapped in; anything
  // missing (a blank day, or an itinerary whose day count no longer matches) stays English.
  function days(en, tr) {
    if (!Array.isArray(en) || !Array.isArray(tr) || tr.length !== en.length) return en;
    return en.map((d, i) => Object.assign({}, d, { title: (tr[i] && tr[i].title) || d.title, desc: (tr[i] && tr[i].desc) || d.desc }));
  }
  function trip(t) {
    const tr = t && t.i18n && t.i18n[currentLang];
    if (!tr) return t;
    const out = Object.assign({}, t);
    ['title', 'summary', 'description', 'inclusions', 'exclusions'].forEach(k => { if (tr[k] && t[k]) out[k] = tr[k]; });
    const hl = tr.highlights || {};
    if (Array.isArray(t.highlights)) out.highlights = t.highlights.map(h => (h && hl[h.title]) ? Object.assign({}, h, { title: hl[h.title] }) : h);
    if (Array.isArray(t.itinerary_days)) out.itinerary_days = days(t.itinerary_days, tr.itinerary_days);
    const pk = tr.packages || {};
    if (Array.isArray(t.packages)) out.packages = t.packages.map(p => {
      const z = p && p.id && pk[p.id];
      if (!z) return p;
      const q = Object.assign({}, p);
      if (z.label) q.label = z.label;
      if (Array.isArray(p.itinerary_days)) q.itinerary_days = days(p.itinerary_days, z.itinerary_days);
      return q;
    });
    return out;
  }

  // trips.category values (uppercase English) → display label in the current language.
  const CATEGORY = { zh: {
    EUROPE: '欧洲', CHINA: '中国', TIOMAN: '刁曼岛', BANGKOK: '曼谷', KUCHING: '古晋', MALDIVES: '马尔代夫',
    JAPAN: '日本', BALI: '巴厘岛', KRABI: '甲米', CRUISE: '邮轮', INDONESIA: '印尼', VIETNAM: '越南', USA: '美国',
    UZBEKISTAN: '乌兹别克斯坦', NZ: '新西兰', SEMPORNA: '仙本那', BATAM: '巴淡岛', THAILAND: '泰国', KOREA: '韩国',
    'SRI LANKA': '斯里兰卡', TAIWAN: '台湾', MALAYSIA: '马来西亚', SINGAPORE: '新加坡', AUSTRALIA: '澳大利亚',
    TURKEY: '土耳其', EGYPT: '埃及', MOROCCO: '摩洛哥', DUBAI: '迪拜', 'HONG KONG': '香港', MACAU: '澳门',
  }, ms: {
    EUROPE: 'EROPAH', JAPAN: 'JEPUN', CRUISE: 'PELAYARAN', USA: 'AMERIKA SYARIKAT', NZ: 'NEW ZEALAND',
    SINGAPORE: 'SINGAPURA', TURKEY: 'TURKI', EGYPT: 'MESIR', MOROCCO: 'MAGHRIBI',
  } };
  function category(c) {
    c = String(c || '');
    return (CATEGORY[currentLang] && CATEGORY[currentLang][c.toUpperCase()]) || c;
  }

  global.TC_I18N = {
    t, setLang, applyStatic, onChange, trip, category,
    get lang() { return currentLang; },
    SUPPORTED,
  };

  /* ─────────────────────────────────────────────────────────────
     Nav auth state — when a member is signed in, the navbar's
     Login + Register buttons collapse into a single "Profile"
     button that opens the member dashboard. Runs on any page that
     ships both supabase-js and the public navbar markup; silently
     no-ops elsewhere (e.g. login.html, dashboard.html).
     ───────────────────────────────────────────────────────────── */
  function initNavAuth() {
    if (typeof global.supabase === 'undefined' || !global.supabase.createClient) return;
    // Each marketing page carries two CTA clusters: desktop (.nav-cta) and
    // the mobile dropdown row (.nav-cta-row).
    var ctas = document.querySelectorAll('.nav-cta, .nav-cta-row');
    if (!ctas.length) return;

    var sb;
    try {
      sb = global.supabase.createClient(
        'https://nkrpkfqibsudqsonljve.supabase.co',
        'sb_publishable_8mbRk904S5zktFv6UIlRUg_gp1PFAWm'
      );
    } catch (e) { return; }

    function render(session) {
      var signedIn = !!session;
      ctas.forEach(function (scope) {
        // match both "login.html" and the pretty-URL "/login" the live nav uses
        var login    = scope.querySelector(':scope > a.btn-nav-ghost[href*="login"]');
        var register = scope.querySelector(':scope > a.btn-nav-primary[href*="login"]');
        if (!login && !register) return;
        var profile = scope.querySelector(':scope > a.btn-nav-profile');
        var logout  = scope.querySelector(':scope > a.btn-nav-logout');
        if (signedIn && !profile) {
          var anchor = register || login;
          // Log Out — ghost style, mirrors where "Login" sat
          logout = document.createElement('a');
          logout.className = (login ? login.className : 'btn-nav-ghost') + ' btn-nav-logout';
          logout.href = '#';
          logout.setAttribute('data-i18n', 'nav.logout');
          logout.textContent = t('nav.logout');
          logout.addEventListener('click', function (e) {
            e.preventDefault();
            var go = function () { window.location.href = 'index.html'; };
            try { sb.auth.signOut().then(go, go); } catch (err) { go(); }
          });
          anchor.insertAdjacentElement('afterend', logout);
          // Profile — primary style, mirrors where "Register" sat
          profile = document.createElement('a');
          profile.className = (register ? register.className : 'btn-nav-primary') + ' btn-nav-profile';
          profile.href = 'dashboard.html';
          profile.setAttribute('data-i18n', 'nav.profile');
          profile.textContent = t('nav.profile');
          logout.insertAdjacentElement('afterend', profile);
        }
        // Toggle via inline style, not [hidden] — the mobile rule `.nav-links a
        // { display:block }` outranks the UA [hidden] rule and would keep the
        // Login/Register links visible inside the dropdown CTA row.
        if (login)    login.style.display    = signedIn ? 'none' : '';
        if (register) register.style.display = signedIn ? 'none' : '';
        if (profile)  profile.style.display  = signedIn ? '' : 'none';
        if (logout)   logout.style.display   = signedIn ? '' : 'none';
      });
    }

    sb.auth.getSession().then(function (r) { render(r && r.data && r.data.session); }).catch(function () {});
    sb.auth.onAuthStateChange(function (_evt, session) { render(session); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initNavAuth);
  } else {
    initNavAuth();
  }
})(window);
