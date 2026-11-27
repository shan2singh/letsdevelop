// ============================================================================
// 1. LIVE CONFIGURATION
// ============================================================================
const CONFIG = {
  businessName: "Let's Develop",
  whatsappNumber: '917765895851',
  localWallpaperPath: 'background.png',

  // Payment Receiving Settings
  merchantUpiId: 'ss900099@oksbi',
  merchantPayeeName: 'Lets Develop',
  razorpayKeyId: '', // <-- PASTE 'rzp_live_XXXXXXXXXXXX' when Razorpay KYC is active

  // Backend / Auth API Settings
  apiBaseUrl: ''
};

// Service Pricing & Turnaround Configuration
const SERVICES = {
  web: {
    name: 'Website Development',
    price: 9999,
    turnaround: '3 Days Delivery + 2 Updates/Week (1 Year)',
    notesPlaceholder: 'Pages/features needed, reference websites, color preferences, etc.'
  },
  floorplan: {
    name: 'Architectural Floor Plan Design',
    ratePerSqft: 10,
    turnaround: '3 Days Delivery',
    notesPlaceholder: 'Vastu preferences, room count (e.g., 3BHK), parking, setbacks, etc.'
  },
  both: {
    name: 'Website Development + Architectural Floor Plan',
    price: 9999,
    ratePerSqft: 10,
    turnaround: '3 Days Delivery (Website + Floor Plan) + 2 Updates/Wk (1 Yr)',
    notesPlaceholder: 'Website pages/features AND floor plan room count, Vastu preferences, etc.'
  }
};

// ============================================================================
// 2. HERO BACKGROUND INITIALIZATION
// ============================================================================
function initHeroBackground() {
  const heroSection = document.querySelector('.hero');
  if (!heroSection) return;

  const img = new Image();
  img.onload = () => {
    heroSection.style.backgroundImage = `url('${CONFIG.localWallpaperPath}')`;
  };
  img.onerror = () => {
    heroSection.style.backgroundImage =
      'radial-gradient(circle at 20% 25%, #1e3a8a 0%, #091122 65%)';
  };
  img.src = CONFIG.localWallpaperPath;
}

// ============================================================================
// 3. STATE & DOM REFERENCES
// ============================================================================
let currentUser = JSON.parse(localStorage.getItem('ld_user') || 'null');
let pendingAuthUser = null;
let pendingBookingData = null;

const serviceCategoryEl = document.getElementById('serviceCategory');
const turnaroundDisplayEl = document.getElementById('turnaroundDisplay');
const projectNotesEl = document.getElementById('projectNotes');

// Dynamic Service Field Containers & Inputs
const websiteFieldsSection = document.getElementById('websiteFieldsSection');
const websiteTypeEl = document.getElementById('websiteType');
const websiteScopeEl = document.getElementById('websiteScope');

const floorPlanFieldsSection = document.getElementById('floorPlanFieldsSection');
const buildingTypeEl = document.getElementById('buildingType');
const plotAreaSqftEl = document.getElementById('plotAreaSqft');
const floorPlanScopeEl = document.getElementById('floorPlanScope');

const priceFormulaLabelEl = document.getElementById('priceFormulaLabel');
const estimatedTotalEl = document.getElementById('estimatedTotal');

const authBtn = document.getElementById('authBtn');
const inlineLoginBtn = document.getElementById('inlineLoginBtn');
const bookingLoginNotice = document.getElementById('bookingLoginNotice');
const authModal = document.getElementById('authModal');
const paymentModal = document.getElementById('paymentModal');
const ordersModal = document.getElementById('ordersModal');

// Default Start Date (Tomorrow)
const deliveryDateEl = document.getElementById('deliveryDate');
const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 1);
deliveryDateEl.value = tomorrow.toISOString().split('T')[0];

function formatINR(amount) {
  return '₹' + Number(amount).toLocaleString('en-IN');
}

function isValidIndianMobileOrEmail(value) {
  const cleaned = value.replace(/^\+91/, '').replace(/\s+/g, '');
  const mobileRegex = /^[6-9]\d{9}$/;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return mobileRegex.test(cleaned) || emailRegex.test(value.trim());
}

// ============================================================================
// 4. DYNAMIC FORM SWITCHER ('web' | 'floorplan' | 'both')
// ============================================================================
function updateServiceUI() {
  const category = serviceCategoryEl.value;
  const service = SERVICES[category];

  turnaroundDisplayEl.value = service.turnaround;
  projectNotesEl.placeholder = service.notesPlaceholder;

  const showWeb = category === 'web' || category === 'both';
  const showFloorPlan = category === 'floorplan' || category === 'both';

  // Toggle Website Section (guaranteed hide regardless of CSS display rules)
  websiteFieldsSection.hidden = !showWeb;
  websiteFieldsSection.style.display = showWeb ? 'block' : 'none';
  websiteTypeEl.disabled = !showWeb;
  websiteScopeEl.disabled = !showWeb;
  websiteScopeEl.required = showWeb;

  // Toggle Floor Plan Section
  floorPlanFieldsSection.hidden = !showFloorPlan;
  floorPlanFieldsSection.style.display = showFloorPlan ? 'block' : 'none';
  buildingTypeEl.disabled = !showFloorPlan;
  plotAreaSqftEl.disabled = !showFloorPlan;
  floorPlanScopeEl.disabled = !showFloorPlan;
  plotAreaSqftEl.required = showFloorPlan;
  floorPlanScopeEl.required = showFloorPlan;

  calculateTotal();
}

function calculateTotal() {
  const category = serviceCategoryEl.value;
  const service = SERVICES[category];

  if (category === 'web') {
    const total = service.price;
    priceFormulaLabelEl.textContent = 'Fixed Website Price (3 Days Delivery + 2 Updates/Wk for 1 Year)';
    estimatedTotalEl.textContent = formatINR(total);
    return { category, service, area: null, floorPlanCost: 0, total };
  }

  if (category === 'floorplan') {
    const area = Math.max(100, Number(plotAreaSqftEl.value) || 1000);
    const total = area * service.ratePerSqft;
    priceFormulaLabelEl.textContent = `${area.toLocaleString('en-IN')} sq.ft × ₹${service.ratePerSqft}/sq.ft (3 Days Delivery)`;
    estimatedTotalEl.textContent = formatINR(total);
    return { category, service, area, floorPlanCost: total, total };
  }

  // 'both'
  const area = Math.max(100, Number(plotAreaSqftEl.value) || 1000);
  const floorPlanCost = area * service.ratePerSqft;
  const total = service.price + floorPlanCost;
  priceFormulaLabelEl.textContent = `Website (₹9,999) + Floor Plan (${area.toLocaleString('en-IN')} sq.ft × ₹10 = ${formatINR(floorPlanCost)})`;
  estimatedTotalEl.textContent = formatINR(total);
  return { category, service, area, floorPlanCost, total };
}

document.querySelectorAll('.select-plan-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    serviceCategoryEl.value = btn.dataset.category;
    updateServiceUI();
    document.getElementById('booking').scrollIntoView({ behavior: 'smooth' });
  });
});

serviceCategoryEl.addEventListener('change', updateServiceUI);
plotAreaSqftEl.addEventListener('input', calculateTotal);

// Mobile Menu
const navLinksEl = document.getElementById('navLinks');
document.getElementById('navToggle').addEventListener('click', () => {
  navLinksEl.classList.toggle('open');
});
navLinksEl.querySelectorAll('a, button').forEach(el => {
  el.addEventListener('click', () => navLinksEl.classList.remove('open'));
});

// Modal Helpers
function openModal(modal) {
  modal.hidden = false;
}
function closeModal(modal) {
  modal.hidden = true;
}
document.querySelectorAll('.modal-close').forEach(btn => {
  btn.addEventListener('click', () => {
    const target = document.getElementById(btn.dataset.close);
    if (target) closeModal(target);
  });
});
document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
  backdrop.addEventListener('click', e => {
    if (e.target === backdrop) closeModal(backdrop);
  });
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-backdrop').forEach(m => (m.hidden = true));
  }
});

// ============================================================================
// 5. AUTHENTICATION FLOW
// ============================================================================
function syncAuthUI() {
  const step1 = document.getElementById('authStep1Form');
  const step2 = document.getElementById('authStep2Form');
  const loggedPanel = document.getElementById('loggedInPanel');

  if (currentUser) {
    authBtn.textContent = `Hi, ${currentUser.name.split(' ')[0]}`;
    bookingLoginNotice.hidden = true;
    document.getElementById('clientName').value = currentUser.name;
    document.getElementById('clientContact').value = currentUser.contact;

    step1.hidden = true;
    step2.hidden = true;
    loggedPanel.hidden = false;
    document.getElementById('activeUserDisplay').textContent = `${currentUser.name} (${currentUser.contact})`;
  } else {
    authBtn.textContent = 'Login / Sign Up';
    bookingLoginNotice.hidden = false;
    step1.hidden = false;
    step2.hidden = true;
    loggedPanel.hidden = true;
  }
}

authBtn.addEventListener('click', () => {
  syncAuthUI();
  openModal(authModal);
});
inlineLoginBtn.addEventListener('click', () => {
  syncAuthUI();
  openModal(authModal);
});
document.getElementById('backToStep1Btn').addEventListener('click', () => {
  document.getElementById('authStep2Form').hidden = true;
  document.getElementById('authStep1Form').hidden = false;
});

document.getElementById('authStep1Form').addEventListener('submit', async e => {
  e.preventDefault();
  const name = document.getElementById('authName').value.trim();
  const contact = document.getElementById('authIdentifier').value.trim();
  const sendBtn = document.getElementById('sendOtpBtn');

  if (!name || !isValidIndianMobileOrEmail(contact)) {
    alert('Please enter your full name and a valid 10-digit Indian mobile number or email address.');
    return;
  }

  sendBtn.disabled = true;
  sendBtn.textContent = 'Sending...';

  try {
    if (CONFIG.apiBaseUrl) {
      const res = await fetch(`${CONFIG.apiBaseUrl}/api/auth/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, contact })
      });
      if (!res.ok) throw new Error('Failed to send OTP');
      document.getElementById('otpNoticeBox').innerHTML =
        `A 6-digit verification code has been sent to <strong>${contact}</strong>.`;
    } else {
      document.getElementById('otpNoticeBox').innerHTML =
        `Verification code sent to <strong>${contact}</strong>.<br /><small>(Preview Mode: Enter <strong>1234</strong>)</small>`;
    }

    pendingAuthUser = { name, contact };
    document.getElementById('authStep1Form').hidden = true;
    document.getElementById('authStep2Form').hidden = false;
  } catch (err) {
    alert('Unable to send verification code. Please try again or contact us on WhatsApp.');
  } finally {
    sendBtn.disabled = false;
    sendBtn.textContent = 'Send Verification Code';
  }
});

document.getElementById('authStep2Form').addEventListener('submit', async e => {
  e.preventDefault();
  const otp = document.getElementById('otpInput').value.trim();
  const verifyBtn = document.getElementById('verifyOtpBtn');

  if (!otp) return;

  verifyBtn.disabled = true;
  verifyBtn.textContent = 'Verifying...';

  try {
    if (CONFIG.apiBaseUrl) {
      const res = await fetch(`${CONFIG.apiBaseUrl}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: pendingAuthUser.name,
          contact: pendingAuthUser.contact,
          otp
        })
      });
      if (!res.ok) throw new Error('Invalid OTP');
      const data = await res.json();
      currentUser = {
        name: pendingAuthUser.name,
        contact: pendingAuthUser.contact,
        token: data.token || null
      };
    } else {
      if (otp !== '1234') {
        alert('Invalid code. Enter 1234 in preview mode.');
        return;
      }
      currentUser = pendingAuthUser;
    }

    localStorage.setItem('ld_user', JSON.stringify(currentUser));
    document.getElementById('otpInput').value = '';
    syncAuthUI();
    closeModal(authModal);
  } catch (err) {
    alert('Invalid or expired verification code. Please try again.');
  } finally {
    verifyBtn.disabled = false;
    verifyBtn.textContent = 'Verify & Login';
  }
});

document.getElementById('logoutBtn').addEventListener('click', () => {
  currentUser = null;
  localStorage.removeItem('ld_user');
  syncAuthUI();
  closeModal(authModal);
});

// ============================================================================
// 6. BOOKING & PAYMENT RECEIVING (Direct UPI + Razorpay)
// ============================================================================
function togglePaymentPanels() {
  const selected = document.querySelector('input[name="payMethod"]:checked').value;
  const directPanel = document.getElementById('directUpiPanel');
  const razorpayPanel = document.getElementById('razorpayInfoPanel');
  const confirmBtn = document.getElementById('confirmPaymentBtn');

  if (selected === 'razorpay') {
    directPanel.hidden = true;
    razorpayPanel.hidden = false;
    confirmBtn.textContent = `Pay ${formatINR(pendingBookingData.totalAmount)} via Razorpay`;
  } else {
    directPanel.hidden = false;
    razorpayPanel.hidden = true;
    confirmBtn.textContent = 'Submit UTR & Confirm Booking';
  }
}

document.querySelectorAll('input[name="payMethod"]').forEach(radio => {
  radio.addEventListener('change', togglePaymentPanels);
});

document.getElementById('bookingForm').addEventListener('submit', e => {
  e.preventDefault();

  if (!currentUser) {
    alert('Please log in with your mobile number or email first to complete your booking.');
    openModal(authModal);
    return;
  }

  const calc = calculateTotal();
  const orderId = 'LD-' + Math.floor(100000 + Math.random() * 900000);

  const webDetails =
    calc.category === 'web' || calc.category === 'both'
      ? `${websiteTypeEl.value} — ${websiteScopeEl.value.trim()}`
      : null;

  const floorPlanDetails =
    calc.category === 'floorplan' || calc.category === 'both'
      ? `${buildingTypeEl.value} (${calc.area.toLocaleString('en-IN')} sq.ft) — ${floorPlanScopeEl.value.trim()}`
      : null;

  pendingBookingData = {
    orderId,
    category: calc.category,
    serviceName: calc.service.name,
    turnaround: calc.service.turnaround,
    webDetails,
    floorPlanDetails,
    areaSqft: calc.area,
    floorPlanCost: calc.floorPlanCost,
    totalAmount: calc.total,
    clientName: document.getElementById('clientName').value.trim(),
    clientContact: document.getElementById('clientContact').value.trim(),
    deliveryDate: deliveryDateEl.value,
    notes: projectNotesEl.value.trim(),
    createdAt: new Date().toLocaleDateString('en-IN')
  };

  let breakdownHtml = '';
  if (calc.category === 'web') {
    breakdownHtml = `
      <p><strong>Website:</strong> ${webDetails}</p>
      <p><strong>Plan Includes:</strong> ₹9,999 (3 Days Delivery + 2 Updates/Wk for 1 Year)</p>
    `;
  } else if (calc.category === 'floorplan') {
    breakdownHtml = `
      <p><strong>Floor Plan:</strong> ${floorPlanDetails}</p>
      <p><strong>Calculation:</strong> ${calc.area.toLocaleString('en-IN')} sq.ft &times; ₹10/sq.ft (3 Days Delivery)</p>
    `;
  } else {
    breakdownHtml = `
      <p><strong>1. Website:</strong> ${webDetails} (<strong>₹9,999</strong>)</p>
      <p><strong>2. Floor Plan:</strong> ${floorPlanDetails} (<strong>${formatINR(calc.floorPlanCost)}</strong>)</p>
    `;
  }

  document.getElementById('paymentSummaryBox').innerHTML = `
    <p><strong>Order ID:</strong> ${pendingBookingData.orderId}</p>
    <p><strong>Service:</strong> ${pendingBookingData.serviceName}</p>
    ${breakdownHtml}
    <p style="margin-top:8px;font-size:1.05rem;"><strong>Total Payable:</strong> ${formatINR(pendingBookingData.totalAmount)}</p>
  `;

  const upiUri = `upi://pay?pa=${encodeURIComponent(CONFIG.merchantUpiId)}&pn=${encodeURIComponent(CONFIG.merchantPayeeName)}&am=${pendingBookingData.totalAmount}&cu=INR&tn=${encodeURIComponent(orderId)}`;
  document.getElementById('merchantUpiText').textContent = CONFIG.merchantUpiId;
  document.getElementById('upiDeepLinkBtn').href = upiUri;
  document.getElementById('upiQrImage').src =
    `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(upiUri)}`;
  document.getElementById('upiUtrInput').value = '';

  togglePaymentPanels();
  openModal(paymentModal);
});

document.getElementById('confirmPaymentBtn').addEventListener('click', () => {
  if (!pendingBookingData) return;

  const selectedMethod = document.querySelector('input[name="payMethod"]:checked').value;

  if (selectedMethod === 'razorpay') {
    launchRazorpayCheckout();
  } else {
    const utr = document.getElementById('upiUtrInput').value.trim();
    if (!/^[a-zA-Z0-9]{10,20}$/.test(utr)) {
      alert('Please enter a valid 12-digit UPI Transaction / UTR Reference Number after completing payment.');
      return;
    }
    finalizeBooking({
      paymentMethod: `Direct UPI (UTR: ${utr})`,
      paymentRef: utr,
      status: 'Payment Submitted (UTR Verification)'
    });
  }
});

function launchRazorpayCheckout() {
  if (!CONFIG.razorpayKeyId) {
    alert('Razorpay Key ID is not configured yet. Please use "Direct UPI Transfer" or add your rzp_live_ key in script.js.');
    return;
  }

  const options = {
    key: CONFIG.razorpayKeyId,
    amount: pendingBookingData.totalAmount * 100,
    currency: 'INR',
    name: CONFIG.businessName,
    description: `${pendingBookingData.serviceName} (${pendingBookingData.orderId})`,
    prefill: {
      name: pendingBookingData.clientName,
      contact: /^\d{10}$/.test(pendingBookingData.clientContact) ? pendingBookingData.clientContact : '',
      email: pendingBookingData.clientContact.includes('@') ? pendingBookingData.clientContact : ''
    },
    notes: {
      order_id: pendingBookingData.orderId
    },
    theme: { color: '#1d63ed' },
    handler: function (response) {
      finalizeBooking({
        paymentMethod: `Razorpay (${response.razorpay_payment_id})`,
        paymentRef: response.razorpay_payment_id,
        status: 'Paid & Confirmed'
      });
    }
  };

  const rzp = new Razorpay(options);
  rzp.on('payment.failed', function (response) {
    alert(`Payment failed: ${response.error.description}`);
  });
  rzp.open();
}

async function finalizeBooking({ paymentMethod, paymentRef, status }) {
  const completedOrder = {
    ...pendingBookingData,
    paymentMethod,
    paymentRef,
    status
  };

  const existingOrders = JSON.parse(localStorage.getItem('ld_orders') || '[]');
  existingOrders.unshift(completedOrder);
  localStorage.setItem('ld_orders', JSON.stringify(existingOrders));

  if (CONFIG.apiBaseUrl) {
    try {
      await fetch(`${CONFIG.apiBaseUrl}/api/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(currentUser?.token ? { Authorization: `Bearer ${currentUser.token}` } : {})
        },
        body: JSON.stringify(completedOrder)
      });
    } catch (err) {
      console.error('Backend order sync failed:', err);
    }
  }

  closeModal(paymentModal);
  document.getElementById('bookingForm').reset();
  if (currentUser) {
    document.getElementById('clientName').value = currentUser.name;
    document.getElementById('clientContact').value = currentUser.contact;
  }
  deliveryDateEl.value = tomorrow.toISOString().split('T')[0];
  updateServiceUI();

  renderOrdersModal();
  openModal(ordersModal);

  const waLines = [
    `Hello Let's Develop! New Paid Booking:`,
    `Order ID: ${completedOrder.orderId}`,
    `Service: ${completedOrder.serviceName}`,
    completedOrder.webDetails ? `Website: ${completedOrder.webDetails}` : null,
    completedOrder.floorPlanDetails ? `Floor Plan: ${completedOrder.floorPlanDetails}` : null,
    `Amount Paid: ${formatINR(completedOrder.totalAmount)}`,
    `Payment Ref: ${completedOrder.paymentRef}`,
    `Client: ${completedOrder.clientName} (${completedOrder.clientContact})`
  ].filter(Boolean);

  const waText = encodeURIComponent(waLines.join('\n'));

  if (confirm(`Booking Recorded! Order ID: ${completedOrder.orderId}.\nClick OK to send your payment receipt to Let's Develop on WhatsApp (+91 77658 95851).`)) {
    window.open(`https://wa.me/${CONFIG.whatsappNumber}?text=${waText}`, '_blank');
  }
}

// ============================================================================
// 7. MY BOOKINGS MODAL
// ============================================================================
function renderOrdersModal() {
  const container = document.getElementById('ordersListContainer');
  const orders = JSON.parse(localStorage.getItem('ld_orders') || '[]');

  if (orders.length === 0) {
    container.innerHTML = '<p style="color:#475569;">No bookings found yet. Select Website Development, Architectural Floor Plan Design, or Both to create your first order.</p>';
    return;
  }

  container.innerHTML = orders
    .map(order => {
      const webLine = order.webDetails
        ? `<p style="font-size:0.88rem;color:#1d63ed;"><strong>Website:</strong> ${order.webDetails} (3 Days + 2 Updates/Wk for 1 Yr)</p>`
        : '';
      const floorLine = order.floorPlanDetails
        ? `<p style="font-size:0.88rem;color:#0d9488;"><strong>Floor Plan:</strong> ${order.floorPlanDetails} @ ₹10/sq.ft (3 Days)</p>`
        : '';

      return `
        <div class="order-item">
          <div class="order-item-head">
            <strong>${order.orderId} &bull; ${order.serviceName}</strong>
            <span class="status-pill">${order.status}</span>
          </div>
          <p style="font-size:0.88rem;color:#475569;">
            <strong>Client:</strong> ${order.clientName} (${order.clientContact}) | <strong>Booked On:</strong> ${order.createdAt} | <strong>Start Date:</strong> ${order.deliveryDate}
          </p>
          ${webLine}
          ${floorLine}
          <p style="font-size:0.95rem;margin-top:6px;"><strong>Paid:</strong> ${formatINR(order.totalAmount)} via ${order.paymentMethod}</p>
        </div>
      `;
    })
    .join('');
}

document.getElementById('myOrdersNavBtn').addEventListener('click', () => {
  renderOrdersModal();
  openModal(ordersModal);
});

// Initialize App
initHeroBackground();
updateServiceUI();
syncAuthUI();