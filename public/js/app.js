/**
 * Saathi — Main Application Controller
 * Manages state machine, event handling, voice commands,
 * priority queue, simulator integration, and all UI updates.
 */
const App = (() => {
  // ===== State =====
  const state = {
    screen: 'setup',      // 'setup' | 'main'
    dutyActive: false,
    language: 'hi',
    driverName: '',
    vehicle: 'bike',
    platforms: ['Swiggy'],
    currentOrder: null,
    speed: 0,
    earnings: 0,
    orderCount: 0,
    silenceMode: false,
    silenceTimer: null,
    networkOk: true,
    pendingAction: null,     // { type, data, retries }
    lastAction: null,        // for undo
    heldMessages: [],        // messages held due to speed
    failCount: 0,            // consecutive recognition failures
    langSwitchCount: 0,      // consecutive other-language detections
    detectedOtherLang: null,
  };

  // Priority levels (lower = higher priority)
  const PRIORITY = { hazard: 1, cancellation: 2, new_request: 3, customer_message: 4, navigation: 5, info: 6 };
  let eventQueue = [];
  let isProcessingQueue = false;

  // ===== DOM References =====
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  // ===== Intent Keywords =====
  const INTENTS = {
    yes: ['haan', 'han', 'ha', 'haa', 'yes', 'okay', 'ok', 'le lo', 'lelo', 'accept',
          'sari', 'sahi', 'thik', 'theek', 'acha', 'accha', 'bilkul', 'karle', 'kar le',
          'aam', 'aama', 'seri', 'sariya', 'eduthuko', 'correct'],
    no: ['nahi', 'nah', 'naa', 'no', 'chhodo', 'chodo', 'skip', 'mat', 'cancel',
         'rehne do', 'rehne de', 'venda', 'vendam', 'vaenda', 'illa', 'ille', 'reject'],
    repeat: ['dobara', 'dobara bolo', 'phir se', 'repeat', 'fir se', 'kya bola',
             'marubadiyum', 'innum oru', 'again'],
    wake: ['saathi', 'sathi', 'saati', 'saathee', 'sarthi', 'sathy'],
    duty_start: ['duty shuru', 'duty start', 'shuru karo', 'start karo', 'chalu karo',
                 'duty on', 'duty thodangu', 'velai thodangu'],
    duty_end: ['duty band', 'duty stop', 'band karo', 'stop karo', 'bund karo',
               'duty off', 'duty end', 'velai mudichu', 'duty niruthu'],
    how_far: ['kitna door', 'kitni door', 'distance', 'dur hai', 'door hai',
              'evvalavu dhooram', 'how far'],
    call_customer: ['customer ko call', 'call karo', 'phone karo', 'call customer',
                    'customer call', 'customer ku call'],
    today_earnings: ['kitna kamaya', 'aaj kitna', 'earnings', 'kamai', 'total',
                     'innaiku evvalavu', 'today earnings'],
    silence: ['chup', 'chup ho ja', 'silent', 'mute', 'shh', 'amaidhi'],
    undo: ['galat', 'nahi wo nahi', 'wrong', 'undo', 'wapas', 'vapas',
            'thappu', 'cancel that'],
  };

  // ===== Initialize =====
  function init() {
    Voice.init();
    _bindSetupEvents();
    _bindMainEvents();
    _bindSimulatorEvents();
  }

  // ===== Setup Screen =====
  function _bindSetupEvents() {
    // Language pills
    $$('.language-pills .pill').forEach(pill => {
      pill.addEventListener('click', () => {
        $$('.language-pills .pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        state.language = pill.dataset.lang;
        I18N.setLang(state.language);
        Voice.setLang(state.language);
        _updateSetupLabels();
      });
    });

    // Vehicle pills
    $$('.vehicle-pills .pill').forEach(pill => {
      pill.addEventListener('click', () => {
        $$('.vehicle-pills .pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        state.vehicle = pill.dataset.vehicle;
      });
    });

    // Start button
    $('#setup-start').addEventListener('click', () => {
      state.driverName = $('#driver-name').value.trim() || 'Driver';
      state.platforms = [...$$('.platform-chip input:checked')].map(cb => cb.value);
      if (!state.platforms.length) state.platforms = ['Swiggy'];

      _switchToMain();
    });
  }

  function _updateSetupLabels() {
    $$('[data-i18n]').forEach(el => {
      const key = el.dataset.i18n;
      const text = I18N.t(key);
      if (el.tagName === 'INPUT') {
        // skip
      } else if (el.tagName === 'BUTTON') {
        el.textContent = text;
      } else {
        el.textContent = text;
      }
    });
  }

  function _switchToMain() {
    $('#setup-screen').classList.remove('active');
    $('#main-screen').classList.add('active');
    state.screen = 'main';

    // Greet
    const greeting = I18N.t('greeting', { name: state.driverName });
    _speakAndShow(greeting, '🎙️', I18N.t('ready_title'), I18N.t('ready_subtitle'));
  }

  // ===== Main Screen Events =====
  function _bindMainEvents() {
    // Mic button
    $('#mic-btn').addEventListener('click', () => {
      // Resume audio context on user gesture
      if (window.AudioContext || window.webkitAudioContext) {
        Voice.init(); // ensure audio ctx is active
      }

      if (Voice.isListening()) {
        Voice.stopListening();
        _setMicState('idle');
      } else if (Voice.isSpeaking()) {
        Voice.stopSpeaking();
        _setMicState('idle');
      } else {
        _startListening();
      }
    });

    // Simulator toggle
    let tapCount = 0;
    let tapTimer = null;
    $('#sim-toggle').addEventListener('click', () => {
      tapCount++;
      clearTimeout(tapTimer);
      tapTimer = setTimeout(() => { tapCount = 0; }, 500);
      if (tapCount >= 1) { // single tap for demo, normally would be 5
        tapCount = 0;
        _toggleSimulator();
      }
    });
  }

  // ===== Mic State =====
  function _setMicState(micState) {
    const btn = $('#mic-btn');
    btn.className = 'mic-ring ' + micState;
  }

  // ===== Voice Interaction =====
  function _startListening() {
    _setMicState('listening');
    state.failCount = 0;

    Voice.listen(
      (transcript, confidence) => {
        Voice.playTone('done');
        _setMicState('thinking');
        $('#transcript').textContent = `"${transcript}" (${Math.round(confidence * 100)}%)`;
        _updateConfidence(confidence);
        _handleVoiceInput(transcript, confidence);
      },
      (error) => {
        _setMicState('idle');
        if (error === 'timeout' || error === 'no_speech') {
          if (state.pendingAction) {
            // Timed out on a pending action — keep it on screen
            const text = I18N.t('request_on_screen');
            _speakOnly(text);
            $('#transcript').textContent = text;
          }
        } else if (error === 'not_supported') {
          $('#transcript').textContent = 'Speech recognition not supported in this browser.';
        }
      },
      8000
    );
  }

  function _handleVoiceInput(transcript, confidence) {
    const input = transcript.toLowerCase().trim();

    // Check for wake word first (if no pending action)
    if (!state.pendingAction && _matchIntent(input, 'wake')) {
      _startListening(); // Listen for the actual command
      return;
    }

    // If we have a pending action, handle yes/no/repeat
    if (state.pendingAction) {
      _handlePendingResponse(input, confidence);
      return;
    }

    // Check for undo (within any context)
    if (_matchIntent(input, 'undo')) {
      _handleUndo();
      return;
    }

    // Duty commands
    if (_matchIntent(input, 'duty_start')) {
      _startDuty();
      return;
    }
    if (_matchIntent(input, 'duty_end')) {
      _endDuty();
      return;
    }

    // Anytime questions
    if (_matchIntent(input, 'how_far')) {
      _answerHowFar();
      return;
    }
    if (_matchIntent(input, 'call_customer')) {
      _answerCallCustomer();
      return;
    }
    if (_matchIntent(input, 'today_earnings')) {
      _answerTodayEarnings();
      return;
    }
    if (_matchIntent(input, 'silence')) {
      _toggleSilence();
      return;
    }

    // Check for repeat
    if (_matchIntent(input, 'repeat')) {
      _repeatLast();
      return;
    }

    // Handle as customer reply if awaiting reply
    if (state.pendingAction && state.pendingAction.type === 'customer_reply_input') {
      _handleCustomerReplyInput(input, confidence);
      return;
    }

    // Detect language switch
    _detectLanguageSwitch(input);

    // Not understood
    state.failCount++;
    if (state.failCount >= 2) {
      _speakOnly(I18N.t('fallback_buttons'));
      state.failCount = 0;
    } else {
      _speakOnly(I18N.t('not_understood'));
    }
    _setMicState('idle');
  }

  function _handlePendingResponse(input, confidence) {
    const action = state.pendingAction;

    if (_matchIntent(input, 'repeat')) {
      _repeatLast();
      return;
    }

    const isYes = _matchIntent(input, 'yes');
    const isNo = _matchIntent(input, 'no');

    if (!isYes && !isNo) {
      state.failCount++;
      if (state.failCount >= 2) {
        _speakOnly(I18N.t('fallback_buttons'));
        state.failCount = 0;
      } else {
        _speakOnly(I18N.t('not_understood'));
      }
      _setMicState('idle');
      return;
    }

    // Confidence check for risky actions
    const riskyActions = ['accept_order', 'reject_order', 'send_message', 'call_customer'];
    if (riskyActions.includes(action.type) && confidence < 0.75) {
      // Low confidence — read back and ask for confirmation
      if (!action.confirming) {
        action.confirming = true;
        const confirmText = isYes
          ? I18N.t('order_accepted').split('.')[0] + '?'
          : I18N.t('order_rejected').split('.')[0] + '?';
        _speakAndListen(confirmText);
        return;
      }
    }

    // Execute the action
    if (action.type === 'accept_order') {
      if (isYes) {
        _acceptOrder();
      } else {
        _rejectOrder();
      }
    } else if (action.type === 'reject_order') {
      if (isYes) {
        _rejectOrder();
      } else {
        // Keep the order
        _setMicState('idle');
        state.pendingAction = null;
      }
    } else if (action.type === 'send_message') {
      if (isYes) {
        _sendCustomerReply(action.data.reply);
      } else {
        _speakOnly(I18N.t('undo_confirm'));
        state.pendingAction = null;
        _setMicState('idle');
      }
    } else if (action.type === 'customer_reply_ask') {
      if (isYes) {
        // Start listening for the reply
        state.pendingAction = { type: 'customer_reply_input', data: action.data, retries: 0 };
        _startListening();
      } else {
        state.pendingAction = null;
        _setMicState('idle');
      }
    } else if (action.type === 'confirm_lang_switch') {
      if (isYes) {
        state.language = action.data.lang;
        I18N.setLang(state.language);
        Voice.setLang(state.language);
        state.langSwitchCount = 0;
      }
      state.pendingAction = null;
      _setMicState('idle');
    }

    state.failCount = 0;
  }

  function _handleCustomerReplyInput(input, confidence) {
    const reply = input;
    const confirmText = I18N.t('customer_reply_confirm', { reply });
    state.pendingAction = {
      type: 'send_message',
      data: { reply },
      retries: 0
    };
    _speakAndListen(confirmText);
  }

  // ===== Intent Matching =====
  function _matchIntent(input, intentName) {
    const keywords = INTENTS[intentName];
    if (!keywords) return false;
    return keywords.some(kw => input.includes(kw));
  }

  // ===== Duty =====
  function _startDuty() {
    state.dutyActive = true;
    state.orderCount = 0;
    state.earnings = 0;
    $('#duty-badge').classList.add('on');
    $('#duty-badge').textContent = I18N.t('duty_on');
    state.pendingAction = null;

    _speakAndShow(
      I18N.t('duty_start'), '✅',
      I18N.t('waiting'), I18N.t('waiting_subtitle')
    );
    _updateEarnings();
    _simLog('Duty started');
  }

  function _endDuty() {
    state.dutyActive = false;
    $('#duty-badge').classList.remove('on');
    $('#duty-badge').textContent = I18N.t('duty_off');

    const text = I18N.t('duty_end', {
      orders: state.orderCount,
      earnings: state.earnings
    });

    _speakAndShow(text, '🏁', I18N.t('duty_off'), text);
    _simLog(`Duty ended: ${state.orderCount} orders, ₹${state.earnings}`);
    state.currentOrder = null;
    state.pendingAction = null;
  }

  // ===== Event Handling (from Simulator) =====
  function handleEvent(type, data) {
    const priority = PRIORITY[type] || 6;

    // Hazard always goes through immediately
    if (type === 'hazard') {
      _processEvent(type, data);
      return;
    }

    // Cancellation interrupts everything except hazard
    if (type === 'cancellation') {
      if (Voice.isSpeaking()) Voice.stopSpeaking();
      _processEvent(type, data);
      return;
    }

    // Speed gate: hold customer messages and info above 40 km/h
    if (state.speed > 40 && (type === 'customer_message' || type === 'info')) {
      state.heldMessages.push({ type, data });
      _speakOnly(I18N.t('speed_hold'));
      _simLog(`Message held (speed: ${state.speed} km/h)`);
      return;
    }

    // Queue by priority
    eventQueue.push({ type, data, priority });
    eventQueue.sort((a, b) => a.priority - b.priority);
    _processQueue();
  }

  function _processQueue() {
    if (isProcessingQueue || eventQueue.length === 0) return;
    if (Voice.isSpeaking()) return; // Wait for current speech to finish

    isProcessingQueue = true;
    const event = eventQueue.shift();
    _processEvent(event.type, event.data);
    isProcessingQueue = false;
  }

  function _processEvent(type, data) {
    _simLog(`Processing: ${type}`);

    switch (type) {
      case 'new_request':
        _handleNewRequest(data);
        break;
      case 'cancellation':
        _handleCancellation();
        break;
      case 'customer_message':
        _handleCustomerMessage(data);
        break;
      case 'hazard':
        _handleHazard(data);
        break;
      case 'navigation':
        _handleTurn(data);
        break;
      case 'arrival':
        _handleArrival(data);
        break;
      case 'low_network':
        _handleLowNetwork();
        break;
    }
  }

  // ===== Event Handlers =====
  function _handleNewRequest(data) {
    Voice.playTone('chime');

    const order = {
      platform: data.platform || state.platforms[0],
      restaurant: data.restaurant || 'Meghana Biryani',
      pickup: data.pickup || 'Koramangala',
      drop: data.drop || 'HSR Layout',
      pickupDist: data.pickupDist || 1.2,
      dropDist: data.dropDist || 4,
      earnings: data.earnings || 68,
      orderId: data.orderId || _generateOrderId(),
    };

    state.currentOrder = order;

    const text = I18N.t('new_request', {
      platform: order.platform,
      restaurant: order.restaurant,
      pickup: order.pickup,
      drop: order.drop,
      pickupDist: order.pickupDist,
      dropDist: order.dropDist,
      earnings: order.earnings,
    });

    state.pendingAction = { type: 'accept_order', data: order, retries: 0 };
    state.lastSpoken = text;

    // Update card
    _updateCard('📦', `${order.platform} Order`, `${order.restaurant}`, 'highlight-green', [
      { label: 'Pickup', value: `${order.pickup} (${order.pickupDist} km)` },
      { label: 'Drop', value: `${order.drop} (${order.dropDist} km)` },
      { label: 'Earning', value: `₹${order.earnings}`, cls: 'earnings' },
    ]);

    // Speak and then listen
    setTimeout(() => {
      Voice.speak(text, () => {
        _setMicState('idle');
        _startListening();
      });
      _setMicState('speaking');
    }, 400);

    _simLog(`New request: ${order.platform} - ${order.restaurant} → ${order.drop}`);
  }

  function _acceptOrder() {
    const order = state.currentOrder;
    state.pendingAction = null;
    state.lastAction = { type: 'accept_order', data: order };
    state.orderCount++;
    state.earnings += order.earnings;
    _updateEarnings();

    _speakAndShow(
      I18N.t('order_accepted'), '🗺️',
      `Pickup: ${order.restaurant}`,
      `${order.pickup} → ${order.drop}`,
      'highlight-green'
    );

    // Try to open Google Maps via deep link
    const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(order.pickup + ' ' + order.restaurant)}`;
    _simLog(`Order accepted. Maps: ${mapsUrl}`);
  }

  function _rejectOrder() {
    state.pendingAction = null;
    state.lastAction = { type: 'reject_order', data: state.currentOrder };
    state.currentOrder = null;

    _speakAndShow(
      I18N.t('order_rejected'), '⏭️',
      I18N.t('waiting'), I18N.t('waiting_subtitle')
    );
    _simLog('Order rejected');
  }

  function _handleCancellation() {
    Voice.playTone('cancel');
    Voice.stopSpeaking();

    state.currentOrder = null;
    state.pendingAction = null;

    _speakAndShow(
      I18N.t('cancellation'), '❌',
      I18N.t('cancellation'),
      I18N.t('waiting_subtitle'),
      'highlight-red'
    );
    _simLog('Order cancelled');
  }

  function _handleCustomerMessage(data) {
    const message = data.message || 'Gate number 2 par aana';

    _updateCard('💬', 'Customer Message', message, 'highlight-blue', []);

    const text = I18N.t('customer_message', { message });
    state.pendingAction = { type: 'customer_reply_ask', data: { message }, retries: 0 };
    state.lastSpoken = text;

    Voice.speak(text, () => {
      _startListening();
    });
    _setMicState('speaking');

    _simLog(`Customer message: ${message}`);
  }

  function _sendCustomerReply(reply) {
    state.pendingAction = null;
    state.lastAction = { type: 'send_message', data: { reply } };

    _speakAndShow(
      I18N.t('customer_reply_sent'), '✅',
      'Reply Sent', `"${reply}"`,
      'highlight-green'
    );
    _simLog(`Reply sent: ${reply}`);
  }

  function _handleHazard(data) {
    Voice.playTone('alert');
    if (Voice.isSpeaking()) Voice.stopSpeaking();

    const hazardType = data.type || 'barricade';
    const distance = data.distance || 300;
    const instruction = data.instruction || I18N.t('direction_right') + ' se diversion';

    const text = I18N.t('hazard_alert', {
      type: I18N.t('hazard_' + hazardType) || hazardType,
      distance,
      instruction,
    });

    _speakAndShow(text, '⚠️', 'HAZARD', text, 'highlight-amber');
    _simLog(`Hazard: ${hazardType} at ${distance}m`);
  }

  function _handleTurn(data) {
    const distance = data.distance || 200;
    const direction = data.direction || 'left';
    const landmark = data.landmark || 'petrol pump';

    const text = I18N.t('turn_alert', {
      distance,
      direction: I18N.t('direction_' + direction) || direction,
      landmark,
    });

    _updateCard('🔀', 'Navigation', text, 'highlight-blue', []);
    _speakOnly(text);
    _simLog(`Turn: ${direction} in ${distance}m near ${landmark}`);
  }

  function _handleArrival(data) {
    const type = data.type || 'pickup';
    const orderId = (state.currentOrder && state.currentOrder.orderId) || '4521';
    const idSpoken = orderId.toString().split('').join('-');

    if (type === 'pickup') {
      const text = I18N.t('arrival_pickup', { orderId: idSpoken });
      _speakAndShow(text, '📍', 'Pickup Reached', `Order #${orderId}`, 'highlight-green');
    } else {
      const text = I18N.t('arrival_drop', { orderId: idSpoken });
      _speakAndShow(text, '🏁', 'Delivery Complete', `Order #${orderId}`, 'highlight-green');
      state.currentOrder = null;
    }
    _simLog(`Arrival: ${type}`);
  }

  function _handleLowNetwork() {
    state.networkOk = false;
    $('#network-indicator').className = 'network-bad';

    _speakOnly(I18N.t('low_network'));
    _simLog('Low network alert');

    // Auto-recover after 15s
    setTimeout(() => {
      state.networkOk = true;
      $('#network-indicator').className = 'network-ok';
      _simLog('Network recovered');
    }, 15000);
  }

  // ===== Anytime Commands =====
  function _answerHowFar() {
    const dist = state.currentOrder ? state.currentOrder.dropDist : 0;
    _speakOnly(I18N.t('how_far', { distance: dist }));
    _setMicState('idle');
  }

  function _answerCallCustomer() {
    _speakOnly(I18N.t('calling_customer'));
    _setMicState('idle');
    _simLog('Calling customer (simulated)');
  }

  function _answerTodayEarnings() {
    _speakOnly(I18N.t('today_earnings', {
      orders: state.orderCount,
      earnings: state.earnings,
    }));
    _setMicState('idle');
  }

  function _toggleSilence() {
    if (state.silenceMode) {
      state.silenceMode = false;
      clearTimeout(state.silenceTimer);
      _speakOnly(I18N.t('silence_off'));
    } else {
      state.silenceMode = true;
      _speakOnly(I18N.t('silence_on'));
      state.silenceTimer = setTimeout(() => {
        state.silenceMode = false;
        _speakOnly(I18N.t('silence_off'));
      }, 10 * 60 * 1000); // 10 minutes
    }
    _setMicState('idle');
  }

  function _handleUndo() {
    if (state.lastAction) {
      const action = state.lastAction;
      if (action.type === 'accept_order') {
        state.orderCount = Math.max(0, state.orderCount - 1);
        state.earnings = Math.max(0, state.earnings - (action.data.earnings || 0));
        _updateEarnings();
        state.currentOrder = null;
      } else if (action.type === 'reject_order') {
        // Re-show the order
        state.currentOrder = action.data;
        _handleNewRequest(action.data);
        state.lastAction = null;
        return;
      }
      state.lastAction = null;
      _speakOnly(I18N.t('undo_confirm'));
      _simLog('Last action undone');
    }
    _setMicState('idle');
  }

  function _repeatLast() {
    if (state.lastSpoken) {
      Voice.speak(state.lastSpoken, () => _setMicState('idle'));
      _setMicState('speaking');
    }
  }

  // ===== Language Detection =====
  function _detectLanguageSwitch(input) {
    // Simple heuristic: check if input has Tamil or English-only patterns
    const tamilPattern = /[\u0B80-\u0BFF]/;
    const hindiPattern = /[\u0900-\u097F]/;

    let detectedLang = null;
    if (tamilPattern.test(input) && state.language !== 'ta') detectedLang = 'ta';
    else if (hindiPattern.test(input) && state.language !== 'hi') detectedLang = 'hi';

    if (detectedLang) {
      state.langSwitchCount++;
      state.detectedOtherLang = detectedLang;

      if (state.langSwitchCount >= 3) {
        state.pendingAction = { type: 'confirm_lang_switch', data: { lang: detectedLang }, retries: 0 };
        const langName = I18N.t('lang_name_' + detectedLang);
        _speakAndListen(I18N.t('lang_switch_ask', { lang: langName }));
        state.langSwitchCount = 0;
      }
    } else {
      state.langSwitchCount = 0;
    }
  }

  // ===== Speed Change Handling =====
  function setSpeed(speed) {
    state.speed = speed;
    $('#speed-display').textContent = `${speed} km/h`;

    // Release held messages when speed drops below 40
    if (speed <= 40 && state.heldMessages.length > 0) {
      const messages = [...state.heldMessages];
      state.heldMessages = [];
      messages.forEach(msg => handleEvent(msg.type, msg.data));
    }
  }

  // ===== UI Helpers =====
  function _speakOnly(text) {
    state.lastSpoken = text;
    Voice.speak(text, () => {
      _setMicState('idle');
      // Check for queued events
      setTimeout(_processQueue, 300);
    });
    _setMicState('speaking');
  }

  function _speakAndShow(text, icon, title, subtitle, highlight, details) {
    state.lastSpoken = text;
    _updateCard(icon, title, subtitle, highlight, details);
    Voice.speak(text, () => {
      _setMicState('idle');
      setTimeout(_processQueue, 300);
    });
    _setMicState('speaking');
  }

  function _speakAndListen(text) {
    state.lastSpoken = text;
    Voice.speak(text, () => {
      _startListening();
    });
    _setMicState('speaking');
  }

  function _updateCard(icon, title, subtitle, highlight, details) {
    const card = $('#main-card');
    card.className = 'driver-card card-flash' + (highlight ? ' ' + highlight : '');
    $('#card-icon').textContent = icon || '🎙️';
    $('#card-title').textContent = title || '';
    $('#card-subtitle').textContent = subtitle || '';

    const detailsEl = $('#card-details');
    detailsEl.innerHTML = '';

    if (details && details.length) {
      details.forEach(d => {
        const row = document.createElement('div');
        row.className = 'detail-row';
        row.innerHTML = `<span class="label">${d.label}</span><span class="value ${d.cls || ''}">${d.value}</span>`;
        detailsEl.appendChild(row);
      });
    }
  }

  function _updateEarnings() {
    $('#order-count').textContent = state.orderCount;
    $('#total-earnings').textContent = `₹${state.earnings}`;
  }

  function _updateConfidence(confidence) {
    const fill = $('#confidence-fill');
    const pct = Math.round(confidence * 100);
    fill.style.width = pct + '%';
    fill.textContent = pct + '%';
    fill.className = 'confidence-fill' + (confidence < 0.75 ? ' low' : '');
  }

  function _generateOrderId() {
    return Math.floor(1000 + Math.random() * 9000).toString();
  }

  // ===== Simulator =====
  function _toggleSimulator() {
    $('#simulator').classList.toggle('open');
  }

  function _bindSimulatorEvents() {
    // Close button
    $('#sim-close').addEventListener('click', () => {
      $('#simulator').classList.remove('open');
    });

    // Speed slider
    $('#sim-speed').addEventListener('input', (e) => {
      const speed = parseInt(e.target.value);
      $('#sim-speed-val').textContent = speed;
      setSpeed(speed);
    });

    // Event buttons
    document.querySelector('.sim-new-request').addEventListener('click', () => {
      handleEvent('new_request', {
        platform: state.platforms[Math.floor(Math.random() * state.platforms.length)],
        restaurant: _randomPick(['Meghana Biryani', 'Dominos Pizza', 'KFC', 'Chai Point', 'McDonald\'s', 'Haldiram\'s']),
        pickup: _randomPick(['Koramangala', 'Indiranagar', 'Whitefield', 'BTM Layout', 'Marathahalli']),
        drop: _randomPick(['HSR Layout', 'Bellandur', 'Electronic City', 'JP Nagar', 'Jayanagar']),
        pickupDist: (Math.random() * 3 + 0.5).toFixed(1),
        dropDist: (Math.random() * 8 + 1).toFixed(1),
        earnings: Math.round(Math.random() * 100 + 30),
      });
    });

    document.querySelector('.sim-cancellation').addEventListener('click', () => {
      handleEvent('cancellation', {});
    });

    document.querySelector('.sim-customer-msg').addEventListener('click', () => {
      handleEvent('customer_message', {
        message: _randomPick([
          'Gate number 2 par aana',
          'Please come to back gate',
          'Ring the doorbell',
          'Wait at the lobby',
          'Call when you reach',
          'Left side entrance se aao'
        ])
      });
    });

    document.querySelector('.sim-hazard').addEventListener('click', () => {
      handleEvent('hazard', {
        type: _randomPick(['barricade', 'pothole', 'accident', 'construction']),
        distance: _randomPick([100, 200, 300, 500]),
        instruction: _randomPick([
          'Right se diversion',
          'Dheere chaliye',
          'Left lane mein jaiye',
          'Ruk kar dekhiye',
        ]),
      });
    });

    document.querySelector('.sim-turn').addEventListener('click', () => {
      handleEvent('navigation', {
        distance: _randomPick([50, 100, 150, 200, 300]),
        direction: _randomPick(['left', 'right', 'straight', 'uturn']),
        landmark: _randomPick(['petrol pump', 'traffic signal', 'flyover', 'school', 'mandir', 'bus stop']),
      });
    });

    document.querySelector('.sim-arrival').addEventListener('click', () => {
      const type = state.currentOrder ? 'pickup' : 'drop';
      handleEvent('arrival', { type });
    });

    document.querySelector('.sim-low-network').addEventListener('click', () => {
      handleEvent('low_network', {});
    });

    // Custom request
    document.querySelector('.sim-custom-request').addEventListener('click', () => {
      handleEvent('new_request', {
        platform: $('#sim-platform').value,
        restaurant: $('#sim-restaurant').value || 'Meghana Biryani',
        pickup: $('#sim-pickup-area').value || 'Koramangala',
        drop: $('#sim-drop-area').value || 'HSR Layout',
        pickupDist: 1.2,
        dropDist: 4,
        earnings: parseInt($('#sim-earnings').value) || 68,
      });
    });
  }

  function _randomPick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  // ===== Simulator Log =====
  function _simLog(msg) {
    const log = $('#sim-log');
    if (!log) return;
    const time = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const entry = document.createElement('div');
    entry.className = 'sim-log-entry';
    entry.innerHTML = `<span class="time">${time}</span>${msg}`;
    log.prepend(entry);

    // Keep only last 50 entries
    while (log.children.length > 50) {
      log.removeChild(log.lastChild);
    }
  }

  // ===== Public API =====
  return {
    init,
    handleEvent,
    setSpeed,
    getState: () => ({ ...state }),
  };
})();

// ===== Boot =====
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
