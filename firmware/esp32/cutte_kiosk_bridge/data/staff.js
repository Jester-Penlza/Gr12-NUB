'use strict';

const DATA = window.UNIVUE_DATA;
const byId = (id) => document.getElementById(id);
const currency = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 0 });
const dateTime = new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeStyle: 'short' });
const ASSISTANCE_ALERT_TIMEOUT_MS = 5 * 60 * 1000;
const ASSISTANCE_RING_INTERVAL_MS = 2600;
const state = {
  profile: null,
  snapshot: null,
  unsubscribe: null,
  refreshTimer: null,
  pendingAssistanceAlert: false,
  alertSoundEnabled: false,
  audioContext: null,
  activeAssistanceId: null,
  assistanceRingTimer: null,
  assistanceCountdownTimer: null
};

function showToast(message) {
  const toast = byId('staff-toast');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => { toast.hidden = true; }, 3200);
}

function updateAlertSoundButton() {
  const button = byId('staff-sound-toggle');
  button.setAttribute('aria-pressed', String(state.alertSoundEnabled));
  button.textContent = state.alertSoundEnabled ? 'Alert sound on' : 'Enable alert sound';
  byId('assistance-alert-enable-sound').hidden = state.alertSoundEnabled;
  byId('assistance-alert-sound-note').hidden = state.alertSoundEnabled;
}

async function enableAlertSound({ confirmWithTone = true } = {}) {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    showToast('This browser does not support audible staff alerts.');
    return false;
  }
  state.audioContext ||= new AudioContextClass();
  if (state.audioContext.state === 'suspended') await state.audioContext.resume();
  state.alertSoundEnabled = state.audioContext.state === 'running';
  updateAlertSoundButton();
  if (state.alertSoundEnabled && confirmWithTone) {
    playAssistanceAlert();
    showToast('Assistance alert sound enabled.');
  }
  if (state.alertSoundEnabled && state.activeAssistanceId) startAssistanceRing();
  return state.alertSoundEnabled;
}

async function toggleAlertSound() {
  if (state.alertSoundEnabled) {
    state.alertSoundEnabled = false;
    stopAssistanceRing({ keepPopup: true });
    updateAlertSoundButton();
    showToast('Assistance alert sound muted.');
    return;
  }
  await enableAlertSound();
}

function playAssistanceAlert() {
  const context = state.audioContext;
  if (!state.alertSoundEnabled || !context || context.state !== 'running') return;
  const start = context.currentTime;
  for (const offset of [0, 0.2]) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(880, start + offset);
    gain.gain.setValueAtTime(0.0001, start + offset);
    gain.gain.exponentialRampToValueAtTime(0.16, start + offset + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + offset + 0.13);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start + offset);
    oscillator.stop(start + offset + 0.14);
  }
}

function assistanceExpiresAt(request) {
  return new Date(request.requested_at).getTime() + ASSISTANCE_ALERT_TIMEOUT_MS;
}

function isActivePendingAssistance(request, now = Date.now()) {
  return request.status === 'PENDING' && assistanceExpiresAt(request) > now;
}

function stopAssistanceRing({ keepPopup = false } = {}) {
  clearInterval(state.assistanceRingTimer);
  clearInterval(state.assistanceCountdownTimer);
  state.assistanceRingTimer = null;
  state.assistanceCountdownTimer = null;
  if (!keepPopup) {
    state.activeAssistanceId = null;
    byId('assistance-alert').hidden = true;
  }
}

function startAssistanceRing() {
  clearInterval(state.assistanceRingTimer);
  if (!state.activeAssistanceId || !state.alertSoundEnabled) return;
  playAssistanceAlert();
  state.assistanceRingTimer = setInterval(playAssistanceAlert, ASSISTANCE_RING_INTERVAL_MS);
}

function updateAssistanceCountdown(request) {
  const remaining = Math.max(0, assistanceExpiresAt(request) - Date.now());
  const totalSeconds = Math.ceil(remaining / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  byId('assistance-alert-countdown').textContent = `${minutes}:${seconds}`;
  if (remaining === 0) expireAssistanceRequest(request);
}

async function expireAssistanceRequest(request) {
  if (!request || request.id !== state.activeAssistanceId) return;
  stopAssistanceRing();
  try {
    await DATA.updateAssistance(request.id, 'CANCELLED');
    showToast('Assistance alert expired. The customer must press the help button again.');
    await refreshSnapshot({ quiet: true });
  } catch {
    showToast('The five-minute assistance alert ended. Refresh to verify its status.');
  }
}

function showAssistanceAlert(request) {
  const changed = state.activeAssistanceId !== request.id;
  if (changed) stopAssistanceRing();
  state.activeAssistanceId = request.id;
  byId('assistance-alert-title').textContent = 'A customer needs assistance';
  byId('assistance-alert-message').textContent = request.message || 'A person is waiting in front of the UNIVUE kiosk.';
  byId('assistance-alert-kiosk').textContent = request.kiosks?.display_name || request.kiosks?.code || 'UNIVUE kiosk';
  byId('assistance-alert-time').textContent = `Requested ${formatWhen(request.requested_at)}`;
  byId('assistance-alert-acknowledge').dataset.assistanceId = request.id;
  byId('assistance-alert').hidden = false;
  updateAlertSoundButton();
  updateAssistanceCountdown(request);
  clearInterval(state.assistanceCountdownTimer);
  state.assistanceCountdownTimer = setInterval(() => updateAssistanceCountdown(request), 1000);
  if (changed || !state.assistanceRingTimer) startAssistanceRing();
  if (changed && 'vibrate' in navigator) navigator.vibrate([180, 100, 180, 100, 280]);
  if (changed) byId('assistance-alert-acknowledge').focus({ preventScroll: true });
}

function syncAssistanceAlert() {
  const pending = state.snapshot?.assistance
    .filter((request) => isActivePendingAssistance(request))
    .sort((left, right) => new Date(left.requested_at) - new Date(right.requested_at));
  if (!pending?.length) return stopAssistanceRing();
  showAssistanceAlert(pending[0]);
}

function showLogin(error = '') {
  byId('staff-login').hidden = false;
  byId('staff-unauthorized').hidden = true;
  byId('staff-dashboard').hidden = true;
  byId('staff-nav').hidden = true;
  byId('staff-logout').hidden = true;
  const errorHost = byId('staff-login-error');
  errorHost.textContent = error;
  errorHost.hidden = !error;
}

function showUnauthorized() {
  byId('staff-login').hidden = true;
  byId('staff-unauthorized').hidden = false;
  byId('staff-dashboard').hidden = true;
  byId('staff-nav').hidden = true;
  byId('staff-logout').hidden = true;
}

function showDashboard() {
  byId('staff-login').hidden = true;
  byId('staff-unauthorized').hidden = true;
  byId('staff-dashboard').hidden = false;
  byId('staff-nav').hidden = false;
  byId('staff-logout').hidden = false;
  byId('staff-name').textContent = state.profile.full_name;
}

function setPanel(name) {
  for (const panel of document.querySelectorAll('[data-staff-panel]')) panel.hidden = panel.dataset.staffPanel !== name;
  for (const button of document.querySelectorAll('[data-panel]')) button.classList.toggle('active', button.dataset.panel === name);
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function formatWhen(value) {
  return value ? dateTime.format(new Date(value)) : 'Not yet';
}

function isClosedOrder(order) {
  return ['CANCELLED', 'COMPLETED'].includes(order.status);
}

function renderAssistance() {
  const requests = state.snapshot.assistance;
  const actionable = requests.filter((request) => ['PENDING', 'ACKNOWLEDGED'].includes(request.status));
  const host = byId('assistance-list');
  host.replaceChildren();
  byId('assistance-empty').hidden = actionable.length > 0;
  for (const request of actionable) {
    const card = element('article', `staff-record ${request.status.toLowerCase()}`);
    const copy = element('div');
    copy.append(element('p', 'product-category', request.status === 'PENDING' ? 'Waiting for staff' : 'Staff on the way'));
    copy.append(element('h3', '', request.kiosks?.display_name || request.kiosks?.code || 'UNIVUE kiosk'));
    copy.append(element('p', '', request.message));
    const meta = element('div', 'staff-record-meta');
    meta.append(element('span', '', formatWhen(request.requested_at)));
    meta.append(element('span', '', request.product_code ? `${request.product_code.replaceAll('_', ' ')} · ${request.size || 'No size'}` : 'General assistance'));
    if (request.order_reference) meta.append(element('span', '', `Order ${request.order_reference}`));
    copy.append(meta);
    const actions = element('div', 'staff-record-actions');
    if (request.status === 'PENDING') {
      const acknowledge = element('button', 'primary', 'Assist customer');
      acknowledge.type = 'button';
      acknowledge.dataset.assistanceId = request.id;
      acknowledge.dataset.assistanceStatus = 'ACKNOWLEDGED';
      actions.append(acknowledge);
    }
    const resolve = element('button', 'secondary', 'Mark resolved');
    resolve.type = 'button';
    resolve.dataset.assistanceId = request.id;
    resolve.dataset.assistanceStatus = 'RESOLVED';
    actions.append(resolve);
    card.append(copy, actions);
    host.append(card);
  }
}

function renderOrders() {
  const orders = state.snapshot.orders;
  const closedCount = orders.filter(isClosedOrder).length;
  const host = byId('orders-list');
  const clearButton = byId('clear-closed-orders');
  host.replaceChildren();
  clearButton.disabled = closedCount === 0;
  clearButton.textContent = closedCount > 0 ? `Clear closed history (${closedCount})` : 'Clear closed history';
  byId('orders-empty').hidden = orders.length > 0;
  for (const order of orders) {
    const payment = Array.isArray(order.payments) ? order.payments[0] : order.payments;
    const card = element('article', `staff-record ${order.status.toLowerCase()}`);
    const copy = element('div');
    copy.append(element('p', 'product-category', `${order.status.replaceAll('_', ' ')} · ${payment?.status || 'PENDING'} PAYMENT`));
    copy.append(element('h3', '', `${order.reference} · ${order.customer_name}`));
    const itemText = (order.order_items || []).map((line) => `${line.product_code.replaceAll('_', ' ')} ${line.size} × ${line.quantity}`).join(' · ');
    copy.append(element('p', '', itemText || 'No order items'));
    const meta = element('div', 'staff-record-meta');
    meta.append(element('span', '', `ID ${order.student_id}`));
    meta.append(element('span', '', order.fulfillment.replaceAll('_', ' ')));
    meta.append(element('span', '', order.payment_method));
    meta.append(element('span', '', currency.format(Number(order.total))));
    meta.append(element('span', '', formatWhen(order.created_at)));
    copy.append(meta);
    const actions = element('div', 'staff-record-actions');
    const archive = element('button', 'archive-order-button', '\u00d7');
    archive.type = 'button';
    archive.dataset.archiveOrder = order.id;
    const canCancelAndArchive = payment?.status !== 'CONFIRMED' && order.status === 'AWAITING_PAYMENT';
    const removableNow = isClosedOrder(order) || canCancelAndArchive;
    archive.classList.toggle('protected-order', !removableNow);
    archive.setAttribute('aria-label', removableNow
      ? `Remove ${order.reference} from recent orders`
      : `${order.reference} must be completed before it can be removed`);
    archive.title = isClosedOrder(order)
      ? 'Remove from Recent Orders'
      : canCancelAndArchive
        ? 'Cancel unpaid order and remove it'
        : 'Mark this paid order Completed before removing it';
    actions.append(archive);
    if (order.payment_method === 'CASH' && payment?.status !== 'CONFIRMED' && order.status !== 'CANCELLED') {
      const confirm = element('button', 'primary', 'Confirm payment');
      confirm.type = 'button';
      confirm.dataset.confirmOrder = order.id;
      actions.append(confirm);
    } else if (order.payment_method === 'GCASH' && payment?.status !== 'CONFIRMED' && order.status !== 'CANCELLED') {
      actions.append(element('span', 'staff-payment-note', 'Waiting for PayMongo verification'));
    }
    const select = document.createElement('select');
    select.setAttribute('aria-label', `Update status for ${order.reference}`);
    const statuses = payment?.status === 'CONFIRMED'
      ? ['PAID', 'PREPARING', 'READY', 'COMPLETED']
      : ['AWAITING_PAYMENT', 'CANCELLED'];
    for (const status of statuses) {
      const option = new Option(status.replaceAll('_', ' '), status, false, status === order.status);
      select.add(option);
    }
    select.dataset.orderStatus = order.id;
    actions.append(select);
    card.append(copy, actions);
    host.append(card);
  }
}

function renderInventory() {
  const products = state.snapshot.products;
  const inventory = state.snapshot.inventory;
  const select = byId('staff-product');
  const previous = select.value;
  select.replaceChildren();
  for (const product of products) select.add(new Option(product.name, product.code));
  if (products.some((product) => product.code === previous)) select.value = previous;
  syncInventoryQuantity();

  const host = byId('inventory-grid');
  host.replaceChildren();
  for (const product of products) {
    const card = element('article', 'staff-stock-card');
    card.append(element('h3', '', product.name));
    for (const row of inventory.filter((entry) => entry.product_code === product.code)) {
      const statusClass = row.quantity === 0 ? 'empty' : row.quantity <= 3 ? 'low' : '';
      const line = element('div', `staff-stock-row ${statusClass}`);
      line.append(element('b', '', row.size));
      const meter = element('span', 'stock-meter');
      const fill = element('i');
      fill.style.width = `${Math.max(0, Math.min(100, (row.quantity / 30) * 100))}%`;
      meter.append(fill);
      line.append(meter, element('span', '', `${row.quantity} / 30`));
      card.append(line);
    }
    host.append(card);
  }
}

function syncInventoryQuantity() {
  if (!state.snapshot) return;
  const row = state.snapshot.inventory.find((entry) => entry.product_code === byId('staff-product').value && entry.size === byId('staff-size').value);
  byId('staff-quantity').value = row ? String(row.quantity) : '';
}

function renderSnapshot() {
  const pendingAssistance = state.snapshot.assistance.filter((request) => isActivePendingAssistance(request)).length;
  const pendingOrders = state.snapshot.orders.filter((order) => order.status === 'AWAITING_PAYMENT').length;
  const lowStock = state.snapshot.inventory.filter((entry) => entry.quantity <= 3).length;
  byId('metric-assistance').textContent = pendingAssistance;
  byId('metric-orders').textContent = pendingOrders;
  byId('metric-low-stock').textContent = lowStock;
  byId('metric-database').textContent = 'Live';
  byId('metric-updated').textContent = `Updated ${new Date().toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' })}`;
  byId('nav-assistance-count').textContent = pendingAssistance;
  byId('nav-order-count').textContent = pendingOrders;
  renderAssistance();
  renderOrders();
  renderInventory();
  syncAssistanceAlert();
}

async function refreshSnapshot({ quiet = false } = {}) {
  if (!state.profile) return;
  if (!quiet) byId('refresh-dashboard').disabled = true;
  try {
    state.snapshot = await DATA.getStaffSnapshot();
    const expired = state.snapshot.assistance.filter((request) => request.status === 'PENDING' && !isActivePendingAssistance(request));
    if (expired.length) {
      await Promise.allSettled(expired.map((request) => DATA.updateAssistance(request.id, 'CANCELLED')));
      state.snapshot = await DATA.getStaffSnapshot();
    }
    renderSnapshot();
    byId('staff-live-status').textContent = `Database: live · ${DATA.config.kioskCode}`;
  } catch (error) {
    byId('staff-live-status').textContent = 'Database: unavailable';
    if (!quiet) showToast(error.message || 'Could not refresh UNIVUE data.');
  } finally {
    byId('refresh-dashboard').disabled = false;
  }
}

function scheduleRefresh(table, payload) {
  if (table === 'assistance_requests' && payload?.eventType === 'INSERT') {
    state.pendingAssistanceAlert = true;
  }
  clearTimeout(state.refreshTimer);
  state.refreshTimer = setTimeout(async () => {
    const shouldAlert = state.pendingAssistanceAlert;
    state.pendingAssistanceAlert = false;
    await refreshSnapshot({ quiet: true });
    if (shouldAlert && state.snapshot?.assistance.some((request) => isActivePendingAssistance(request))) {
      showToast('New assistance call received.');
    }
  }, 250);
}

async function establishStaffSession() {
  if (!DATA?.isReady()) {
    byId('staff-live-status').textContent = 'Database: configuration unavailable';
    showLogin('The Supabase client could not start. Check the network connection.');
    return;
  }
  try {
    const session = await DATA.getSession();
    if (!session) {
      byId('staff-live-status').textContent = `Database: live · ${DATA.config.kioskCode}`;
      return showLogin();
    }
    state.profile = await DATA.getStaffProfile();
    if (!state.profile?.active) return showUnauthorized();
    showDashboard();
    await refreshSnapshot();
    state.unsubscribe?.();
    state.unsubscribe = DATA.subscribeStaff(scheduleRefresh);
  } catch (error) {
    showLogin(error.message || 'Could not verify the staff session.');
  }
}

byId('staff-login-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  enableAlertSound({ confirmWithTone: false }).catch(() => {});
  const loginForm = event.currentTarget;
  const button = byId('staff-login-button');
  const errorHost = byId('staff-login-error');
  button.disabled = true;
  errorHost.hidden = true;
  try {
    await DATA.signIn(byId('staff-email').value.trim(), byId('staff-password').value);
    state.profile = await DATA.getStaffProfile();
    if (!state.profile?.active) return showUnauthorized();
    loginForm.reset();
    showDashboard();
    await refreshSnapshot();
    state.unsubscribe = DATA.subscribeStaff(scheduleRefresh);
  } catch (error) {
    errorHost.textContent = error.message || 'Sign-in failed.';
    errorHost.hidden = false;
  } finally {
    button.disabled = false;
  }
});

byId('staff-logout').addEventListener('click', async () => {
  state.unsubscribe?.();
  state.unsubscribe = null;
  state.profile = null;
  state.snapshot = null;
  state.pendingAssistanceAlert = false;
  stopAssistanceRing();
  state.alertSoundEnabled = false;
  state.audioContext?.close().catch(() => {});
  state.audioContext = null;
  try { await DATA.signOut(); } catch { /* the local session still returns to login */ }
  showLogin();
});

byId('refresh-dashboard').addEventListener('click', () => refreshSnapshot());
byId('staff-sound-toggle').addEventListener('click', () => toggleAlertSound());
byId('assistance-alert-enable-sound').addEventListener('click', () => enableAlertSound());
byId('assistance-alert-acknowledge').addEventListener('click', async (event) => {
  const requestId = event.currentTarget.dataset.assistanceId;
  if (!requestId) return;
  event.currentTarget.disabled = true;
  stopAssistanceRing();
  try {
    await DATA.updateAssistance(requestId, 'ACKNOWLEDGED');
    await refreshSnapshot({ quiet: true });
    showToast('Customer notified: assistance is on the way.');
  } catch (error) {
    showToast(error.message || 'Could not acknowledge the assistance call.');
    await refreshSnapshot({ quiet: true });
  } finally {
    event.currentTarget.disabled = false;
  }
});
byId('staff-product').addEventListener('change', syncInventoryQuantity);
byId('staff-size').addEventListener('change', syncInventoryQuantity);

byId('clear-closed-orders').addEventListener('click', async (event) => {
  const button = event.currentTarget;
  const closedCount = state.snapshot?.orders.filter(isClosedOrder).length || 0;
  if (!closedCount) return;
  const confirmed = window.confirm(`Hide ${closedCount} cancelled or completed order${closedCount === 1 ? '' : 's'} from Recent Orders? Payment, receipt, and audit records will remain in the database.`);
  if (!confirmed) return;
  button.disabled = true;
  try {
    const result = await DATA.archiveClosedOrders();
    await refreshSnapshot({ quiet: true });
    const archived = Number(result?.archived) || closedCount;
    showToast(`${archived} closed order${archived === 1 ? '' : 's'} removed from Recent Orders. Audit records were retained.`);
  } catch (error) {
    showToast(error.message || 'Could not clear closed order history.');
    button.disabled = false;
  }
});

byId('staff-inventory-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const quantity = Number(byId('staff-quantity').value);
  const message = byId('staff-inventory-message');
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > 30) {
    message.textContent = 'Enter a whole number from 0 to 30.';
    return;
  }
  message.textContent = 'Saving live quantity…';
  try {
    await DATA.updateInventory(byId('staff-product').value, byId('staff-size').value, quantity);
    message.textContent = 'Inventory saved. Student kiosks now see the new quantity.';
    await refreshSnapshot({ quiet: true });
  } catch (error) {
    message.textContent = error.message || 'Could not update inventory.';
  }
});

document.addEventListener('click', async (event) => {
  const panelButton = event.target.closest('[data-panel]');
  if (panelButton) setPanel(panelButton.dataset.panel);
  if (event.target.closest('[data-action="return-login"]')) {
    try { await DATA.signOut(); } catch { /* continue */ }
    showLogin();
  }
  const assistButton = event.target.closest('[data-assistance-id]');
  if (assistButton) {
    assistButton.disabled = true;
    if (assistButton.dataset.assistanceStatus === 'ACKNOWLEDGED') stopAssistanceRing();
    try {
      await DATA.updateAssistance(assistButton.dataset.assistanceId, assistButton.dataset.assistanceStatus);
      await refreshSnapshot({ quiet: true });
      showToast(`Assistance marked ${assistButton.dataset.assistanceStatus.toLowerCase()}.`);
    } catch (error) { showToast(error.message || 'Could not update assistance.'); }
  }
  const paymentButton = event.target.closest('[data-confirm-order]');
  if (paymentButton) {
    const order = state.snapshot.orders.find((entry) => entry.id === paymentButton.dataset.confirmOrder);
    if (!order) return;
    paymentButton.disabled = true;
    try {
      const receipt = await DATA.confirmPayment(order);
      const printResult = await DATA.printReceipt(order, receipt.receiptNumber, state.snapshot.products);
      await refreshSnapshot({ quiet: true });
      showToast(printResult.printed
        ? `Payment confirmed. Receipt ${receipt.receiptNumber} was printed.`
        : `Payment confirmed. Receipt ${receipt.receiptNumber} is ready.`);
    } catch (error) { showToast(error.message || 'Could not confirm payment.'); }
  }
  const archiveButton = event.target.closest('[data-archive-order]');
  if (archiveButton) {
    const order = state.snapshot.orders.find((entry) => entry.id === archiveButton.dataset.archiveOrder);
    if (!order) return;
    const payment = Array.isArray(order.payments) ? order.payments[0] : order.payments;
    const closed = isClosedOrder(order);
    const canCancelAndArchive = payment?.status !== 'CONFIRMED' && order.status === 'AWAITING_PAYMENT';
    if (!closed && !canCancelAndArchive) {
      showToast('Paid orders must be marked Completed before they can be removed from Recent Orders.');
      return;
    }
    const prompt = closed
      ? `Hide ${order.reference} from Recent Orders? The transaction will remain in the database for auditing.`
      : `Cancel and remove ${order.reference} from Recent Orders? Its reserved stock will be returned, while the audit record remains in the database.`;
    const confirmed = window.confirm(prompt);
    if (!confirmed) return;
    archiveButton.disabled = true;
    try {
      if (!closed) await DATA.updateOrderStatus(order.id, 'CANCELLED');
      await DATA.archiveOrder(order.id);
      await refreshSnapshot({ quiet: true });
      showToast(closed
        ? 'Order removed from Recent Orders. Audit records were retained.'
        : 'Unpaid order cancelled and removed. Reserved stock was returned.');
    } catch (error) {
      showToast(error.message || 'Could not remove this order from Recent Orders.');
      archiveButton.disabled = false;
    }
  }
});

document.addEventListener('change', async (event) => {
  const statusSelect = event.target.closest('[data-order-status]');
  if (!statusSelect) return;
  statusSelect.disabled = true;
  try {
    await DATA.updateOrderStatus(statusSelect.dataset.orderStatus, statusSelect.value);
    await refreshSnapshot({ quiet: true });
    showToast('Order status updated.');
  } catch (error) { showToast(error.message || 'Could not update order.'); }
  finally { statusSelect.disabled = false; }
});

establishStaffSession();
setInterval(() => refreshSnapshot({ quiet: true }), 15000);
