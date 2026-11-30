/**
 * Saathi i18n - Internationalization Module
 * Supports: Hindi (hi), English (en), Tamil (ta)
 * Designed for easy addition of Telugu, Kannada, Marathi, Bengali
 */
const I18N = (() => {
  let currentLang = 'hi';

  const strings = {
    hi: {
      // Setup
      setup_tagline: 'Aapka Driving Saathi',
      setup_language: 'Bhasha chuniye',
      setup_name: 'Aapka naam',
      setup_vehicle: 'Gaadi ka type',
      setup_platforms: 'Aap kin apps par kaam karte hain?',
      setup_start: 'Shuru Karo →',

      // Greeting
      greeting: 'Namaste {name}! Main Saathi hoon. Bolne ke liye "Saathi" kahiye ya button dabaiye.',

      // Duty
      duty_on: 'Duty Shuru',
      duty_off: 'Duty Band',
      duty_start: 'Duty shuru. Request aate hi bataungi.',
      duty_end: 'Aaj {orders} order, {earnings} rupaye. Dhyan se ghar jaiye.',

      // Ready
      ready_title: 'Saathi tayyar hai',
      ready_subtitle: '"Saathi" bolein ya button dabaayein',

      // Orders
      orders: 'Orders',
      earnings: 'Kamai',

      // New Request
      new_request: 'Nayi {platform} order. Pickup {restaurant}, {pickup}, {pickupDist} kilometre. Drop {drop}, {dropDist} kilometre. Kamai {earnings} rupaye. Lena hai?',
      order_accepted: 'Order liya. Pickup ka rasta shuru.',
      order_rejected: 'Theek hai, chhod diya.',
      order_repeat: 'Dobara suniye.',

      // Navigation
      turn_alert: '{distance} metre baad {direction}, {landmark} ke paas.',
      direction_left: 'left',
      direction_right: 'right',
      direction_straight: 'seedha',
      direction_uturn: 'U-turn',

      // Hazard
      hazard_alert: 'Saavdhaan. {distance} metre aage {type}. {instruction}.',
      hazard_barricade: 'barricade',
      hazard_pothole: 'bada gadda',
      hazard_accident: 'accident',
      hazard_construction: 'construction',

      // Arrival
      arrival_pickup: 'Pickup pahunch gaye. Order number {orderId}.',
      arrival_drop: 'Drop pahunch gaye. Delivery complete.',

      // Customer
      customer_message: 'Customer ka message: {message}. Jawab dena hai?',
      customer_reply_confirm: 'Bhejun: "{reply}"?',
      customer_reply_sent: 'Bhej diya.',

      // Cancellation
      cancellation: 'Order cancel ho gaya. Naya request ka intezaar.',

      // Errors & Fallbacks
      not_understood: 'Samjha nahi. Sirf haan ya nahi boliye.',
      fallback_buttons: 'Button dabaiye: ek baar haan, do baar nahi.',
      request_on_screen: 'Request screen par hai.',
      undo_confirm: 'Wapas le liya.',
      low_network: 'Network kamzor hai. Request phone par save hai.',

      // Questions
      how_far: '{distance} kilometre door hai.',
      calling_customer: 'Customer ko call kar raha hoon.',
      today_earnings: 'Aaj {orders} order, {earnings} rupaye.',
      silence_on: 'Das minute chup. Sirf zaroori alert.',
      silence_off: 'Alert wapas chalu.',

      // Waiting
      waiting: 'Naya request ka intezaar',
      waiting_subtitle: 'Aapke platform se request aane par bataungi',

      // Speed hold
      speed_hold: 'Ek message hai. Rukne par bataungi.',

      // Language switch
      lang_switch_ask: 'Kya {lang} mein baat karein?',
      lang_name_ta: 'Tamil',
      lang_name_en: 'English',
      lang_name_hi: 'Hindi',
    },

    en: {
      setup_tagline: 'Your Driving Companion',
      setup_language: 'Choose Language',
      setup_name: 'Your Name',
      setup_vehicle: 'Vehicle Type',
      setup_platforms: 'Which apps do you work on?',
      setup_start: 'Start →',

      greeting: 'Hello {name}! I am Saathi. Say "Saathi" or press the button to talk.',

      duty_on: 'On Duty',
      duty_off: 'Off Duty',
      duty_start: 'Duty started. I will tell you when requests arrive.',
      duty_end: 'Today {orders} orders, {earnings} rupees. Drive home safely.',

      ready_title: 'Saathi is ready',
      ready_subtitle: 'Say "Saathi" or press the button',

      orders: 'Orders',
      earnings: 'Earnings',

      new_request: 'New {platform} order. Pickup {restaurant}, {pickup}, {pickupDist} kilometres. Drop {drop}, {dropDist} kilometres. Earning {earnings} rupees. Accept?',
      order_accepted: 'Order accepted. Starting route to pickup.',
      order_rejected: 'Okay, skipped.',
      order_repeat: 'Listen again.',

      turn_alert: 'In {distance} metres, turn {direction}, near {landmark}.',
      direction_left: 'left',
      direction_right: 'right',
      direction_straight: 'straight',
      direction_uturn: 'U-turn',

      hazard_alert: 'Caution. {type} ahead in {distance} metres. {instruction}.',
      hazard_barricade: 'barricade',
      hazard_pothole: 'large pothole',
      hazard_accident: 'accident',
      hazard_construction: 'construction',

      arrival_pickup: 'Reached pickup. Order number {orderId}.',
      arrival_drop: 'Reached drop. Delivery complete.',

      customer_message: 'Customer message: {message}. Want to reply?',
      customer_reply_confirm: 'Send: "{reply}"?',
      customer_reply_sent: 'Sent.',

      cancellation: 'Order cancelled. Waiting for new request.',

      not_understood: 'Did not understand. Just say yes or no.',
      fallback_buttons: 'Press button: once for yes, twice for no.',
      request_on_screen: 'Request is on screen.',
      undo_confirm: 'Undone.',
      low_network: 'Network is weak. Request saved on phone.',

      how_far: '{distance} kilometres away.',
      calling_customer: 'Calling customer.',
      today_earnings: 'Today {orders} orders, {earnings} rupees.',
      silence_on: 'Silent for ten minutes. Only urgent alerts.',
      silence_off: 'Alerts resumed.',

      waiting: 'Waiting for requests',
      waiting_subtitle: 'I will notify when a request arrives from your platform',

      speed_hold: 'Message received. Will tell when you slow down.',

      lang_switch_ask: 'Shall we talk in {lang}?',
      lang_name_ta: 'Tamil',
      lang_name_en: 'English',
      lang_name_hi: 'Hindi',
    },

    ta: {
      setup_tagline: 'உங்கள் டிரைவிங் சாத்தி',
      setup_language: 'மொழி தேர்ந்தெடுக்கவும்',
      setup_name: 'உங்கள் பெயர்',
      setup_vehicle: 'வாகன வகை',
      setup_platforms: 'நீங்கள் எந்த ஆப்ஸில் வேலை செய்கிறீர்கள்?',
      setup_start: 'தொடங்கு →',

      greeting: 'வணக்கம் {name}! நான் சாத்தி. பேச "சாத்தி" என்று சொல்லுங்கள் அல்லது பட்டனை அழுத்துங்கள்.',

      duty_on: 'டூட்டி ஆன்',
      duty_off: 'டூட்டி ஆஃப்',
      duty_start: 'டூட்டி தொடங்கியது. ரிகுவஸ்ட் வந்தால் சொல்கிறேன்.',
      duty_end: 'இன்று {orders} ஆர்டர்கள், {earnings} ரூபாய். பத்திரமாக வீட்டிற்கு செல்லுங்கள்.',

      ready_title: 'சாத்தி தயார்',
      ready_subtitle: '"சாத்தி" என்று சொல்லுங்கள் அல்லது பட்டன் அழுத்துங்கள்',

      orders: 'ஆர்டர்கள்',
      earnings: 'வருமானம்',

      new_request: 'புதிய {platform} ஆர்டர். பிக்கப் {restaurant}, {pickup}, {pickupDist} கிலோமீட்டர். டிராப் {drop}, {dropDist} கிலோமீட்டர். வருமானம் {earnings} ரூபாய். எடுக்கணுமா?',
      order_accepted: 'ஆர்டர் எடுத்தாச்சு. பிக்கப் பாதை தொடங்குகிறது.',
      order_rejected: 'சரி, விட்டுட்டேன்.',
      order_repeat: 'மீண்டும் கேளுங்கள்.',

      turn_alert: '{distance} மீட்டரில் {direction} திரும்பவும், {landmark} அருகில்.',
      direction_left: 'இடது',
      direction_right: 'வலது',
      direction_straight: 'நேராக',
      direction_uturn: 'யூ-டர்ன்',

      hazard_alert: 'எச்சரிக்கை. {distance} மீட்டர் முன்னால் {type}. {instruction}.',
      hazard_barricade: 'தடுப்பு',
      hazard_pothole: 'பெரிய குழி',
      hazard_accident: 'விபத்து',
      hazard_construction: 'கட்டுமானம்',

      arrival_pickup: 'பிக்கப் வந்துவிட்டீர்கள். ஆர்டர் நம்பர் {orderId}.',
      arrival_drop: 'டிராப் வந்துவிட்டீர்கள். டெலிவரி முடிந்தது.',

      customer_message: 'கஸ்டமர் செய்தி: {message}. பதில் சொல்லணுமா?',
      customer_reply_confirm: 'அனுப்பட்டுமா: "{reply}"?',
      customer_reply_sent: 'அனுப்பிவிட்டேன்.',

      cancellation: 'ஆர்டர் ரத்தாகிவிட்டது. புதிய ரிகுவஸ்ட் காத்திருக்கிறேன்.',

      not_understood: 'புரியவில்லை. ஆம் அல்லது இல்லை சொல்லுங்கள்.',
      fallback_buttons: 'பட்டன் அழுத்துங்கள்: ஒரு முறை ஆம், இரண்டு முறை இல்லை.',
      request_on_screen: 'ரிகுவஸ்ட் ஸ்கிரீனில் உள்ளது.',
      undo_confirm: 'திரும்ப எடுத்துவிட்டேன்.',
      low_network: 'நெட்வொர்க் பலவீனம். ரிகுவஸ்ட் போனில் சேமிக்கப்பட்டது.',

      how_far: '{distance} கிலோமீட்டர் தூரம்.',
      calling_customer: 'கஸ்டமரை அழைக்கிறேன்.',
      today_earnings: 'இன்று {orders} ஆர்டர்கள், {earnings} ரூபாய்.',
      silence_on: 'பத்து நிமிடம் அமைதி. அவசர எச்சரிக்கை மட்டும்.',
      silence_off: 'எச்சரிக்கைகள் மீண்டும் தொடங்கின.',

      waiting: 'ரிகுவஸ்ட்டுக்கு காத்திருக்கிறேன்',
      waiting_subtitle: 'உங்கள் பிளாட்பார்மிலிருந்து ரிகுவஸ்ட் வரும்போது சொல்கிறேன்',

      speed_hold: 'ஒரு செய்தி உள்ளது. நிறுத்தும்போது சொல்கிறேன்.',

      lang_switch_ask: '{lang} பேசலாமா?',
      lang_name_ta: 'தமிழ்',
      lang_name_en: 'ஆங்கிலம்',
      lang_name_hi: 'ஹிந்தி',
    }
  };

  /**
   * Get translated string with parameter interpolation
   * @param {string} key - Translation key
   * @param {Object} params - Parameters to interpolate
   * @returns {string}
   */
  function t(key, params = {}) {
    let str = (strings[currentLang] && strings[currentLang][key])
           || (strings['hi'] && strings['hi'][key])
           || key;
    for (const [k, v] of Object.entries(params)) {
      str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), v);
    }
    return str;
  }

  function setLang(lang) {
    if (strings[lang]) currentLang = lang;
  }

  function getLang() {
    return currentLang;
  }

  function getSupportedLangs() {
    return Object.keys(strings);
  }

  return { t, setLang, getLang, getSupportedLangs };
})();

window.I18N = I18N;
