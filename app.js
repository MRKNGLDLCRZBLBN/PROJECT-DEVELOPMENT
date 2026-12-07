// ==========================================
// Fallback & Standard Tool Database Base Mockup
// ==========================================
const DEFAULT_TOOLS_DATABASE = [
  { "id": "pwr-001", "name": "DeWalt Cordless Drill 20V", "barcode": "8800112233", "category": "Power tools", "icon": "⚡", "description": "High performance 20V Max cordless drill/driver. Keyless chuck.", "specs": "20V Max, 2-Speed, 1/2-inch Chuck" },
  { "id": "pwr-002", "name": "Makita Circular Saw 7-1/4\"", "barcode": "8800112244", "category": "Power tools", "icon": "🪚", "description": "Powerful 15 Amp motor circular saw for heavy-duty cutting.", "specs": "15 Amp, 5800 RPM, 7-1/4\" Blade" },
  { "id": "pwr-003", "name": "Bosch Angle Grinder 4-1/2\"", "barcode": "8800112255", "category": "Power tools", "icon": "⚙️", "description": "Professional high-power motor grinder for grinding, cutting, and brushing.", "specs": "6.0 Amp, 11000 RPM, Lock-on switch" },
  { "id": "pwr-004", "name": "Ryobi Corded Jigsaw 4.8A", "barcode": "8800112266", "category": "Power tools", "icon": "🧩", "description": "Orbital jigsaw with SpeedMatch selector and integrated laser pointer.", "specs": "4.8 Amp, 0-3000 SPM, Toolless blade clamp" },
  { "id": "hnd-001", "name": "Stanley Claw Hammer 16oz", "barcode": "9900112233", "category": "Hand tools", "icon": "🔨", "description": "Fiberglass claw hammer for strength, durability, and shock absorption.", "specs": "16 oz head, Rip claw, Slip-resistant grip" },
  { "id": "hnd-002", "name": "Craftsman Screwdriver Set (8-Piece)", "barcode": "9900112244", "category": "Hand tools", "icon": "🪛", "description": "Assorted Phillips and slotted screwdrivers with magnetic tips.", "specs": "Chrome-plated blades, Satin-grip handles" },
  { "id": "hnd-003", "name": "Crescent Adjustable Wrench 10\"", "barcode": "9900112255", "category": "Hand tools", "icon": "🔧", "description": "Wider jaw opening adjustable wrench, chrome finish.", "specs": "10-inch length, 1-5/16\" jaw capacity" },
  { "id": "mat-001", "name": "Wood Screws Box (100pcs)", "barcode": "7700112233", "category": "Materials", "icon": "🔩", "description": "#8 x 2-inch flat head zinc-plated Phillips wood screws.", "specs": "100-pack, #8 Thread size, 2\" length" },
  { "id": "mat-002", "name": "Gorilla Wood Glue 18oz", "barcode": "7700112244", "category": "Materials", "icon": "🧴", "description": "Water-resistant, high-strength wood adhesive for carpentry and repairs.", "specs": "18 oz, Natural wood color finish" }
];

const COURSE_OPTIONS = [
  "Diploma in Civil Engineering Technology (DCvET)",
  "Diploma in Computer Engineering Technology (DCET)",
  "Diploma in Electrical Engineering Technology (DEET)",
  "Diploma in Electronics Engineering Technology (DECET)",
  "Diploma in Information Communication Technology (DICT)",
  "Diploma in Mechanical Engineering Technology (DMET)",
  "Diploma in Office Management Technology (DOMT)",
  "Diploma in Railway Engineering Technology (DRET)"
];

// ==========================================
// App State Properties Initialization
// ==========================================
let tools = JSON.parse(localStorage.getItem('invent_tools_v2')) || DEFAULT_TOOLS_DATABASE;
let transactions = JSON.parse(localStorage.getItem('invent_txns_v2')) || [];
let session = JSON.parse(localStorage.getItem('invent_session_v2')) || null;

let isSignUpMode = false;
let activeStudentTab = 'borrow';
let activeAdminTab = 'dashboard';
let cart = [];
let searchQuery = '';
let categoryFilter = 'all';
let lastTxn = null;

let isScannerOpen = false;
let scannerMode = 'borrow'; // 'borrow' | 'return'
let html5QrcodeScanner = null;

let editingTool = null;
let sheetSettings = {
  spreadsheetId: localStorage.getItem('invent_sheet_id') || '',
  tabName: localStorage.getItem('invent_sheet_tab') || 'Inventory',
  apiUrl: localStorage.getItem('invent_api_url') || 'https://script.google.com/macros/s/AKfycbzZVyBf-7ZKBgsERA-szrUTt_DsRc4uXa0GNc0OTVu9CHw_gG3MaPpfuA8CLSnrxIKB/exec'
};

// ==========================================
// DOM Elements Registry Cache Reference
// ==========================================
const stepAuth = document.getElementById('step-auth');
const stepProfileSetup = document.getElementById('step-profile-setup');
const stepMain = document.getElementById('step-main');
const stepReceipt = document.getElementById('step-receipt');

const studentWorkspace = document.getElementById('student-workspace');
const adminWorkspace = document.getElementById('admin-workspace');

// Toast container Cache
const toastContainer = document.getElementById('toast-container');
const toastMessage = document.getElementById('toast-message');

// Initialize Lifecycle App
document.addEventListener('DOMContentLoaded', () => {
  setupProfileCoursesDropdown();
  registerGlobalEventListeners();
  checkSessionRouting();
});

function setupProfileCoursesDropdown() {
  const selectNode = document.getElementById('profile-course');
  if (selectNode) {
    COURSE_OPTIONS.forEach(course => {
      const opt = document.createElement('option');
      opt.value = course;
      opt.textContent = course;
      selectNode.appendChild(opt);
    });
  }
}

function checkSessionRouting() {
  // Update Header Badging layout updates
  const userBadge = document.getElementById('header-user-badge');
  const nameLabel = document.getElementById('user-display-name');
  const roleLabel = document.getElementById('user-display-role');

  // Hide all step sections by default wrapper
  document.querySelectorAll('.workspace-step').forEach(node => node.classList.add('hidden'));

  if (session) {
    userBadge.classList.remove('hidden');
    nameLabel.textContent = session.studentInfo ? session.studentInfo.name : session.studentNumber;
    roleLabel.textContent = `${session.role} Account`;

    if (session.role === 'admin') {
      stepMain.classList.remove('hidden');
      studentWorkspace.classList.add('hidden');
      adminWorkspace.classList.remove('hidden');
      renderAdminWorkspace();
    } else if (session.studentInfo && session.studentInfo.name) {
      stepMain.classList.remove('hidden');
      adminWorkspace.classList.add('hidden');
      studentWorkspace.classList.remove('hidden');
      renderStudentWorkspace();
    } else {
      stepProfileSetup.classList.remove('hidden');
    }
  } else {
    userBadge.classList.add('hidden');
    stepAuth.classList.remove('hidden');
    toggleAuthUIElements();
  }
}

// ==========================================
// Notification Toasts & Audio Feedback Synths
// ==========================================
function showToast(msg, type = 'success') {
  toastMessage.textContent = msg;
  toastContainer.className = `toast-container ${type}`;
  toastContainer.classList.remove('hidden');
  
  setTimeout(() => {
    toastContainer.classList.add('hidden');
  }, 3000);
}

function playBeepSynth() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    const audioCtx = new AudioContextClass();
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1200, audioCtx.currentTime);
    
    gainNode.gain.setValueAtTime(0.12, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.12);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 0.15);
  } catch (err) {
    console.log('Web Audio context blocked/unsupported', err);
  }
}

// ==========================================
// Event Dispatcher Listeners Registration
// ==========================================
function registerGlobalEventListeners() {
  // Auth view handlers
  document.getElementById('toggle-auth-mode-btn').addEventListener('click', () => {
    isSignUpMode = !isSignUpMode;
    toggleAuthUIElements();
  });

  document.getElementById('auth-form').addEventListener('submit', handleAuthSubmit);
  document.getElementById('profile-form').addEventListener('submit', handleProfileSubmit);
  document.getElementById('logout-btn').addEventListener('click', handleLogout);

  // Student routing tabs
  document.querySelectorAll('[data-tab]').forEach(tabBtn => {
    tabBtn.addEventListener('click', (e) => {
      document.querySelectorAll('[data-tab]').forEach(btn => btn.classList.remove('active'));
      e.target.classList.add('active');
      activeStudentTab = e.target.getAttribute('data-tab');
      
      document.querySelectorAll('#student-workspace .tab-content').forEach(tc => tc.classList.add('hidden'));
      document.getElementById(`student-tab-${activeStudentTab}`).classList.remove('hidden');
      renderStudentWorkspace();
    });
  });

  // Catalog search filtering listeners
  document.getElementById('catalog-search').addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderStudentCatalog();
  });

  document.getElementById('category-filters-container').addEventListener('click', (e) => {
    if (e.target.classList.contains('pill-btn')) {
      document.querySelectorAll('#category-filters-container .pill-btn').forEach(btn => btn.classList.remove('active'));
      e.target.classList.add('active');
      categoryFilter = e.target.getAttribute('data-cat');
      renderStudentCatalog();
    }
  });

  // Cart handling bindings
  document.getElementById('verify-counts-checkbox').addEventListener('change', (e) => {
    const checkoutBtn = document.getElementById('checkout-btn');
    if (e.target.checked && cart.length > 0) {
      checkoutBtn.removeAttribute('disabled');
    } else {
      checkoutBtn.setAttribute('disabled', true);
    }
  });

  document.getElementById('checkout-btn').addEventListener('click', handleCheckout);

  // Scanner modal bindings
  document.getElementById('open-scanner-borrow-btn').addEventListener('click', () => openScannerModal('borrow'));
  document.getElementById('open-scanner-return-btn').addEventListener('click', () => openScannerModal('return'));
  document.getElementById('close-scanner-modal-btn').addEventListener('click', closeScannerModal);
  document.getElementById('manual-barcode-trigger-btn').addEventListener('click', () => {
    const val = document.getElementById('manual-barcode-input').value;
    if(val.trim()) {
      handleSuccessfulScan(val.trim());
      document.getElementById('manual-barcode-input').value = '';
    } else {
      showToast('Please specify a barcode string value', 'error');
    }
  });

  // Receipt interface close event
  document.getElementById('receipt-close-btn').addEventListener('click', () => {
    checkSessionRouting();
  });

  // Admin routing tabs
  document.querySelectorAll('[data-admin-tab]').forEach(tabBtn => {
    tabBtn.addEventListener('click', (e) => {
      document.querySelectorAll('[data-admin-tab]').forEach(btn => btn.classList.remove('active'));
      e.target.classList.add('active');
      activeAdminTab = e.target.getAttribute('data-admin-tab');
      
      document.querySelectorAll('#admin-workspace .admin-tab-content').forEach(tc => tc.classList.add('hidden'));
      document.getElementById(`admin-tab-${activeAdminTab}`).classList.remove('hidden');
      renderAdminWorkspace();
    });
  });

  // Admin Tool CRUD Form handle
  document.getElementById('admin-tool-form').addEventListener('submit', handleAddOrEditTool);
  document.getElementById('admin-cancel-tool-edit').addEventListener('click', resetAdminToolForm);

  // Admin settings spreadsheet sync
  document.getElementById('sheet-settings-form').addEventListener('submit', (e) => {
    e.preventDefault();
    sheetSettings.spreadsheetId = document.getElementById('sheet-settings-id').value.trim();
    sheetSettings.tabName = document.getElementById('sheet-settings-tabname').value.trim() || 'Inventory';
    sheetSettings.apiUrl = document.getElementById('sheet-settings-apiurl').value.trim();

    localStorage.setItem('invent_sheet_id', sheetSettings.spreadsheetId);
    localStorage.setItem('invent_sheet_tab', sheetSettings.tabName);
    localStorage.setItem('invent_api_url', sheetSettings.apiUrl);

    showToast('Spreadsheet configuration paths saved locally!', 'success');
  });
}

// ==========================================
// Authentication Workflow Pipeline Handling
// ==========================================
function toggleAuthUIElements() {
  const title = document.getElementById('auth-title');
  const desc = document.getElementById('auth-desc');
  const submitBtn = document.getElementById('auth-submit-btn');
  const toggleBtn = document.getElementById('toggle-auth-mode-btn');

  const confirmIdGroup = document.getElementById('signup-confirm-id-group');
  const confirmPwGroup = document.getElementById('signup-confirm-pw-group');

  if (isSignUpMode) {
    title.textContent = 'Create Inventory Account';
    desc.textContent = 'Sign up with your college student format to borrow tools.';
    submitBtn.textContent = 'Create Account';
    toggleBtn.textContent = 'Already have an account? Sign In';
    confirmIdGroup.classList.remove('hidden');
    confirmPwGroup.classList.remove('hidden');
  } else {
    title.textContent = 'Sign In to Proceed';
    desc.textContent = 'Enter your valid pupil credentials or administrator code.';
    submitBtn.textContent = 'Authenticate Access';
    toggleBtn.textContent = "Don't have an account? Sign Up";
    confirmIdGroup.classList.add('hidden');
    confirmPwGroup.classList.add('hidden');
  }
}

function handleAuthSubmit(e) {
  e.preventDefault();
  const studentNum = document.getElementById('auth-student-number').value.trim().toUpperCase();
  const pass = document.getElementById('auth-password').value;

  if (studentNum === 'ADMIN' && pass === 'admin123') {
    session = { studentNumber: 'ADMIN', role: 'admin', studentInfo: { name: 'System Administrator' } };
    localStorage.setItem('invent_session_v2', JSON.stringify(session));
    showToast('Logged in as System Administrator', 'success');
    checkSessionRouting();
    return;
  }

  const PUPPattern = /^\d{4}-\d{5}-[A-Z]{2}-\d$/;
  if (studentNum !== 'ADMIN' && !PUPPattern.test(studentNum)) {
    showToast('Invalid format. Please follow (e.g., 2023-12345-MN-0)', 'error');
    return;
  }

  if (isSignUpMode) {
    const confirmNum = document.getElementById('auth-confirm-student-number').value.trim().toUpperCase();
    const confirmPass = document.getElementById('auth-confirm-password').value;

    if (studentNum !== confirmNum) {
      showToast('Student Numbers do not match', 'error');
      return;
    }
    if (pass !== confirmPass) {
      showToast('Passwords do not match', 'error');
      return;
    }
    if (pass.length < 5) {
      showToast('Password must be at least 5 characters long', 'error');
      return;
    }

    session = { studentNumber: studentNum, role: 'student', studentInfo: null };
  } else {
    if (pass.length < 5) {
      showToast('Password should be at least 5 characters', 'error');
      return;
    }

    const matchedTxn = transactions.find(t => t.studentNumber === studentNum);
    const cachedProfile = matchedTxn ? {
      name: matchedTxn.studentName,
      course: matchedTxn.course,
      section: matchedTxn.section,
      instructor: matchedTxn.professor,
      subject: matchedTxn.subject
    } : null;

    session = { studentNumber: studentNum, role: 'student', studentInfo: cachedProfile };
  }

  localStorage.setItem('invent_session_v2', JSON.stringify(session));
  showToast(session.studentInfo ? `Welcome back, ${session.studentInfo.name}!` : 'Account validated successfully!', 'success');
  checkSessionRouting();
}

function handleProfileSubmit(e) {
  e.preventDefault();
  const profileFormObj = {
    name: document.getElementById('profile-name').value.trim(),
    course: document.getElementById('profile-course').value,
    section: document.getElementById('profile-section').value.trim(),
    instructor: document.getElementById('profile-instructor').value.trim(),
    subject: document.getElementById('profile-subject').value.trim()
  };

  session.studentInfo = profileFormObj;
  localStorage.setItem('invent_session_v2', JSON.stringify(session));
  showToast('Profile configuration records loaded successfully!', 'success');
  checkSessionRouting();
}

function handleLogout() {
  session = null;
  cart = [];
  lastTxn = null;
  localStorage.removeItem('invent_session_v2');
  
  // Clear Auth Inputs
  document.getElementById('auth-student-number').value = '';
  document.getElementById('auth-password').value = '';
  document.getElementById('auth-confirm-student-number').value = '';
  document.getElementById('auth-confirm-password').value = '';
  
  showToast('Logged out successfully from session context.', 'info');
  checkSessionRouting();
}

// ==========================================
// Live Hardware QR/Barcode Engine Handlers
// ==========================================
function openScannerModal(mode) {
  scannerMode = mode;
  isScannerOpen = true;
  
  document.getElementById('scanner-modal-title').textContent = mode === 'borrow' ? 'Scan Equipment to Borrow' : 'Scan Equipment to Return';
  document.getElementById('scanner-modal').classList.remove('hidden');
  document.getElementById('scanner-camera-error').classList.add('hidden');

  setTimeout(() => {
    if (typeof Html5Qrcode !== "undefined") {
      html5QrcodeScanner = new Html5Qrcode("react-scan-camera-feed");
      html5QrcodeScanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 250, height: 250 }, aspectRatio: 1.0 },
        (decodedText) => {
          handleSuccessfulScan(decodedText);
        },
        (errorMessage) => { /* Diagnostic feedback suppressed */ }
      ).catch(err => {
        console.error(err);
        const errFrame = document.getElementById('scanner-camera-error');
        errFrame.textContent = "Camera access denied or secure context (HTTPS) environment required.";
        errFrame.classList.remove('hidden');
      });
    } else {
      showToast('Barcode scanner engine not loaded yet from unpkg network.', 'error');
    }
  }, 350);
}

function closeScannerModal() {
  isScannerOpen = false;
  document.getElementById('scanner-modal').classList.add('hidden');
  if (html5QrcodeScanner && html5QrcodeScanner.isScanning) {
    html5QrcodeScanner.stop().then(() => html5QrcodeScanner.clear()).catch(e => console.error(e));
  }
}

function handleSuccessfulScan(barcode) {
  playBeepSynth();
  const matchedTool = tools.find(t => t.barcode === barcode || t.id.toLowerCase() === barcode.toLowerCase());

  if (matchedTool) {
    if (scannerMode === 'borrow') {
      const existing = cart.find(item => item.tool.id === matchedTool.id);
      if (existing) {
        existing.quantity += 1;
      } else {
        cart.push({ tool: matchedTool, quantity: 1 });
      }
      showToast(`Added: ${matchedTool.name} to borrowing list.`, 'success');
      renderCartUI();
    } else {
      handleDirectScanReturn(matchedTool);
    }
  } else {
    showToast(`Unrecognized barcode signature target: "${barcode}"`, 'warning');
  }
  closeScannerModal();
}

function handleDirectScanReturn(tool) {
  let updatedAny = false;
  let transactionReferenceId = null;

  transactions = transactions.map(t => {
    if (t.studentNumber === session.studentNumber && t.status === 'Active') {
      const containsTool = t.items.some(item => item.toolId === tool.id);
      if (containsTool) {
        updatedAny = true;
        transactionReferenceId = t.transactionId;
        return { ...t, status: 'Returned', returnTimestamp: new Date().toISOString() };
      }
    }
    return t;
  });

  if (updatedAny) {
    localStorage.setItem('invent_txns_v2', JSON.stringify(transactions));
    showToast(`Successfully registered tool return for ${tool.name}!`, 'success');
    renderStudentWorkspace();
    
    if (sheetSettings.apiUrl && transactionReferenceId) {
      sendRemoteSpreadsheetSync(transactionReferenceId, 'Returned');
    }
  } else {
    showToast(`No open borrowing logs found on your account for: ${tool.name}`, 'error');
  }
}

// ==========================================
// Student Panel Logic & Rendering Modules
// ==========================================
function renderStudentWorkspace() {
  if (activeStudentTab === 'borrow') {
    renderStudentCatalog();
    renderCartUI();
  } else if (activeStudentTab === 'returns') {
    renderStudentActiveReturns();
  } else if (activeStudentTab === 'history') {
    renderStudentTransactionLogs();
  }
}

function renderStudentCatalog() {
  const container = document.getElementById('catalog-list');
  container.innerHTML = '';

  const list = tools.filter(t => {
    const matchStr = t.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                     t.id.toLowerCase().includes(searchQuery.toLowerCase()) || 
                     t.barcode.includes(searchQuery);
    const matchCat = categoryFilter === 'all' || t.category === categoryFilter;
    return matchStr && matchCat;
  });

  if (list.length === 0) {
    container.innerHTML = `<div class="empty-state">No tools found matching your filters.</div>`;
    return;
  }

  list.forEach(tool => {
    const card = document.createElement('div');
    card.className = 'tool-catalog-item';
    card.innerHTML = `
      <div class="tool-meta-row">
        <span class="tool-avatar">${tool.icon || '🔧'}</span>
        <div class="tool-info">
          <h4 class="tool-title-text">${tool.name}</h4>
          <p class="tool-category-badge">${tool.category}</p>
        </div>
      </div>
      <p class="tool-desc-text">${tool.description || 'No equipment description specified.'}</p>
      <div class="tool-footer-row">
        <span class="tool-specs-label">${tool.specs || 'N/A Specifications'}</span>
        <button class="btn btn-blue-sm add-cart-btn">Add to List</button>
      </div>
    `;
    card.querySelector('.add-cart-btn').addEventListener('click', () => {
      const existing = cart.find(item => item.tool.id === tool.id);
      if (existing) {
        existing.quantity += 1;
      } else {
        cart.push({ tool, quantity: 1 });
      }
      showToast(`Added ${tool.name} to list`, 'success');
      renderCartUI();
    });
    container.appendChild(card);
  });
}

function renderCartUI() {
  const container = document.getElementById('cart-items-container');
  const actionsBox = document.getElementById('cart-actions-box');
  const checkbox = document.getElementById('verify-counts-checkbox');
  const checkoutBtn = document.getElementById('checkout-btn');
  
  container.innerHTML = '';

  if (cart.length === 0) {
    container.innerHTML = `
      <div class="empty-cart-state text-center py-8">
        <p class="text-xs text-slate-400 font-medium">Your checklist window is empty.</p>
        <p class="text-[10px] text-slate-300 mt-1">Scan or choose tools to start layout.</p>
      </div>
    `;
    actionsBox.classList.add('hidden');
    checkbox.checked = false;
    checkoutBtn.setAttribute('disabled', true);
    return;
  }

  actionsBox.classList.remove('hidden');

  cart.forEach(item => {
    const row = document.createElement('div');
    row.className = 'cart-item-card';
    row.innerHTML = `
      <div class="cart-item-details">
        <span class="cart-item-icon">${item.tool.icon || '🔧'}</span>
        <div>
          <h5 class="cart-item-name">${item.tool.name}</h5>
          <p class="cart-item-sub font-mono">${item.tool.id} | Barcode: ${item.tool.barcode}</p>
        </div>
      </div>
      <div class="cart-qty-controls">
        <button class="qty-btn dec-btn">-</button>
        <span class="qty-value">${item.quantity}</span>
        <button class="qty-btn inc-btn">+</button>
        <button class="cart-trash-btn">×</button>
      </div>
    `;

    row.querySelector('.dec-btn').addEventListener('click', () => {
      item.quantity -= 1;
      cart = cart.filter(i => i.quantity > 0);
      renderCartUI();
    });
    row.querySelector('.inc-btn').addEventListener('click', () => {
      item.quantity += 1;
      renderCartUI();
    });
    row.querySelector('.cart-trash-btn').addEventListener('click', () => {
      cart = cart.filter(i => i.tool.id !== item.tool.id);
      showToast('Removed item from cart', 'info');
      renderCartUI();
    });

    container.appendChild(row);
  });

  if (checkbox.checked) {
    checkoutBtn.removeAttribute('disabled');
  } else {
    checkoutBtn.setAttribute('disabled', true);
  }
}

function handleCheckout() {
  if (cart.length === 0) return;
  if (!document.getElementById('verify-counts-checkbox').checked) {
    showToast('You must verify your physical inventory tool counts match', 'error');
    return;
  }

  const transactionId = 'TXN-' + Math.floor(100000 + Math.random() * 900000);
  const timestamp = new Date().toISOString();

  const newTxn = {
    transactionId,
    timestamp,
    studentNumber: session.studentNumber,
    studentName: session.studentInfo.name,
    course: session.studentInfo.course,
    section: session.studentInfo.section,
    professor: session.studentInfo.instructor,
    subject: session.studentInfo.subject,
    status: 'Active',
    items: cart.map(item => ({
      toolId: item.tool.id,
      name: item.tool.name,
      category: item.tool.category,
      barcode: item.tool.barcode,
      quantity: item.quantity
    }))
  };

  transactions = [newTxn, ...transactions];
  localStorage.setItem('invent_txns_v2', JSON.stringify(transactions));
  
  lastTxn = newTxn;
  cart = [];
  document.getElementById('verify-counts-checkbox').checked = false;

  // View Receipt Render Invoice View Setup
  renderReceiptInvoice(newTxn);
  
  document.querySelectorAll('.workspace-step').forEach(node => node.classList.add('hidden'));
  stepReceipt.classList.remove('hidden');

  if (sheetSettings.apiUrl) {
    sendRemoteSpreadsheetCheckout(newTxn);
  }
}

function renderStudentActiveReturns() {
  const container = document.getElementById('active-borrows-list');
  container.innerHTML = '';

  const activeTxns = transactions.filter(t => t.studentNumber === session.studentNumber && t.status === 'Active');

  if (activeTxns.length === 0) {
    container.innerHTML = `<div class="empty-state text-center py-6">You do not hold any active borrowed equipment items at this moment.</div>`;
    return;
  }

  activeTxns.forEach(txn => {
    const card = document.createElement('div');
    card.className = 'active-borrow-card';
    
    let itemsListHtml = txn.items.map(i => `<li class="text-xs font-medium">${i.name} <span class="text-slate-400 font-bold">x${i.quantity}</span></li>`).join('');

    card.innerHTML = `
      <div class="flex justify-between items-start">
        <div>
          <span class="font-mono font-bold text-xs text-blue-600">${txn.transactionId}</span>
          <p class="text-[10px] text-slate-400 mt-0.5">Checked-out: ${new Date(txn.timestamp).toLocaleString()}</p>
          <ul class="mt-3 space-y-1 list-disc pl-4">${itemsListHtml}</ul>
        </div>
        <button class="btn btn-light-sm manual-return-item-btn">Return Record</button>
      </div>
    `;

    card.querySelector('.manual-return-item-btn').addEventListener('click', () => {
      txn.status = 'Returned';
      txn.returnTimestamp = new Date().toISOString();
      localStorage.setItem('invent_txns_v2', JSON.stringify(transactions));
      showToast('Equipment logged and returned successfully!', 'success');
      renderStudentActiveReturns();
      
      if (sheetSettings.apiUrl) {
        sendRemoteSpreadsheetSync(txn.transactionId, 'Returned');
      }
    });

    container.appendChild(card);
  });
}

function renderStudentTransactionLogs() {
  const body = document.getElementById('student-history-table-body');
  body.innerHTML = '';

  const studentLogs = transactions.filter(t => t.studentNumber === session.studentNumber);

  if(studentLogs.length === 0) {
    body.innerHTML = `<tr><td colspan="4" class="text-center py-4 text-xs text-slate-400">No account history found.</td></tr>`;
    return;
  }

  studentLogs.forEach(txn => {
    const row = document.createElement('tr');
    const labelItems = txn.items.map(i => `${i.name} (x${i.quantity})`).join(', ');
    const statusBadge = txn.status === 'Active' ? '<span class="status-badge amber">Active</span>' : '<span class="status-badge emerald">Returned</span>';

    row.innerHTML = `
      <td class="font-mono font-bold text-xs">${txn.transactionId}</td>
      <td class="text-xs">${new Date(txn.timestamp).toLocaleString()}</td>
      <td class="text-xs max-w-xs truncate" title="${labelItems}">${labelItems}</td>
      <td>${statusBadge}</td>
    `;
    body.appendChild(row);
  });
}

function renderReceiptInvoice(txn) {
  const body = document.getElementById('receipt-invoice-body');
  let itemsHtml = txn.items.map(i => `
    <div class="invoice-item-row flex justify-between text-xs py-1 border-b border-dashed">
      <span class="text-slate-600">${i.name} (Sku: ${i.toolId})</span>
      <span class="font-bold text-slate-800">x${i.quantity}</span>
    </div>
  `).join('');

  body.innerHTML = `
    <div class="invoice-title-block border-b pb-3 mb-4 text-center">
      <h3 class="font-extrabold text-base text-slate-800 tracking-tight">${txn.transactionId}</h3>
      <p class="text-[10px] text-slate-400 font-mono mt-0.5">${new Date(txn.timestamp).toLocaleString()}</p>
    </div>
    <div class="invoice-meta space-y-1 mb-4 bg-slate-50 p-3 rounded-2xl border text-[11px]">
      <p><span class="font-bold text-slate-500">Borrower:</span> ${txn.studentName} (${txn.studentNumber})</p>
      <p class="truncate"><span class="font-bold text-slate-500">Course:</span> ${txn.course}</p>
      <p><span class="font-bold text-slate-500">Class Section:</span> ${txn.section} | <span class="font-bold text-slate-500">Subject:</span> ${txn.subject}</p>
      <p><span class="font-bold text-slate-500">Professor:</span> ${txn.professor}</p>
    </div>
    <div class="invoice-items-heading text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 pl-1">Equipment Handout List</div>
    <div class="invoice-items-container space-y-1">${itemsHtml}</div>
  `;
}

// ==========================================
// Admin Panel Logic & CRUD Data Engines
// ==========================================
function renderAdminWorkspace() {
  calculateAdminAnalytics();
  if (activeAdminTab === 'dashboard') {
    // Analytics calculations loaded inside base call
  } else if (activeAdminTab === 'transactions') {
    renderAdminGlobalTransactions();
  } else if (activeAdminTab === 'inventory') {
    renderAdminInventoryCRUDList();
  }
}

function calculateAdminAnalytics() {
  const totalBorrows = transactions.length;
  const activeBorrows = transactions.filter(t => t.status === 'Active').length;
  const returnedBorrows = totalBorrows - activeBorrows;
  const totalUsers = new Set(transactions.map(t => t.studentNumber)).size;

  document.getElementById('stat-total-borrows').textContent = totalBorrows;
  document.getElementById('stat-active-borrows').textContent = activeBorrows;
  document.getElementById('stat-returned-borrows').textContent = returnedBorrows;
  document.getElementById('stat-total-users').textContent = totalUsers;

  // Chart Rendering Component logic
  const categoryCounts = { "Power tools": 0, "Hand tools": 0, "Materials": 0 };
  transactions.forEach(t => {
    t.items.forEach(i => {
      if (categoryCounts[i.category] !== undefined) {
        categoryCounts[i.category] += i.quantity;
      }
    });
  });

  const maxVolume = Math.max(...Object.values(categoryCounts), 1);
  const chartContainer = document.getElementById('analytics-category-chart');
  chartContainer.innerHTML = '';

  Object.entries(categoryCounts).forEach(([cat, val]) => {
    const pct = (val / maxVolume) * 100;
    const barRow = document.createElement('div');
    barRow.className = 'chart-bar-row';
    barRow.innerHTML = `
      <div class="bar-label-text text-xs font-semibold w-24">${cat}</div>
      <div class="bar-track flex-1 bg-slate-100 h-5 rounded-lg overflow-hidden relative">
        <div class="bar-fill bg-blue-600 h-full rounded-lg transition-all" style="width: ${pct}%"></div>
        <span class="bar-value-text absolute inset-y-0 left-3 flex items-center text-[10px] font-bold text-slate-700">${val} units</span>
      </div>
    `;
    chartContainer.appendChild(barRow);
  });
}

function renderAdminGlobalTransactions() {
  const body = document.getElementById('admin-transactions-table-body');
  body.innerHTML = '';

  if (transactions.length === 0) {
    body.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-xs text-slate-400">No system transaction records.</td></tr>`;
    return;
  }

  transactions.forEach(txn => {
    const row = document.createElement('tr');
    const itemsLabel = txn.items.map(i => `${i.name} (x${i.quantity})`).join(', ');
    const statusLabel = txn.status === 'Active' ? '<span class="status-badge amber">Active</span>' : '<span class="status-badge emerald">Returned</span>';
    
    let actionsHtml = txn.status === 'Active' 
      ? `<button class="btn btn-emerald-xs admin-force-return-btn">Mark Returned</button>` 
      : `<span class="text-[10px] font-bold text-slate-400 uppercase">Closed Logs</span>`;

    row.innerHTML = `
      <td class="font-mono font-bold text-xs">${txn.transactionId}</td>
      <td class="text-xs">
        <div class="font-bold">${txn.studentName}</div>
        <div class="text-[10px] text-slate-400 font-mono">${txn.studentNumber}</div>
      </td>
      <td class="text-xs">
        <div class="truncate max-w-xs">${txn.course}</div>
        <div class="text-[10px] text-blue-500 font-semibold mt-0.5">${txn.subject} - Section ${txn.section}</div>
      </td>
      <td class="text-xs truncate max-w-xs" title="${itemsLabel}">${itemsLabel}</td>
      <td>${statusLabel}</td>
      <td>${actionsHtml}</td>
    `;

    if(txn.status === 'Active') {
      row.querySelector('.admin-force-return-btn').addEventListener('click', () => {
        txn.status = 'Returned';
        txn.returnTimestamp = new Date().toISOString();
        localStorage.setItem('invent_txns_v2', JSON.stringify(transactions));
        showToast('Marked as returned by Administrator override.', 'success');
        renderAdminGlobalTransactions();
        
        if (sheetSettings.apiUrl) {
          sendRemoteSpreadsheetSync(txn.transactionId, 'Returned');
        }
      });
    }

    body.appendChild(row);
  });
}

function renderAdminInventoryCRUDList() {
  const container = document.getElementById('admin-inventory-list');
  container.innerHTML = '';

  tools.forEach(tool => {
    const item = document.createElement('div');
    item.className = 'admin-inventory-item';
    item.innerHTML = `
      <div class="flex justify-between items-center bg-white border rounded-2xl p-4 shadow-sm">
        <div class="flex items-center gap-3">
          <span class="text-xl">${tool.icon || '🔧'}</span>
          <div>
            <h4 class="text-xs font-bold text-slate-800">${tool.name}</h4>
            <p class="text-[10px] font-mono text-slate-400">ID: ${tool.id} | Barcode: ${tool.barcode}</p>
          </div>
        </div>
        <div class="flex gap-2">
          <button class="btn btn-light-xs edit-tool-btn">Edit</button>
          <button class="btn btn-rose-xs delete-tool-btn">Delete</button>
        </div>
      </div>
    `;

    item.querySelector('.edit-tool-btn').addEventListener('click', () => {
      editingTool = tool;
      document.getElementById('tool-form-title').textContent = `Modify Record: ${tool.id}`;
      document.getElementById('admin-cancel-tool-edit').classList.remove('hidden');
      document.getElementById('admin-tool-submit-btn').textContent = 'Update Item Details';
      
      document.getElementById('tool-form-id').value = tool.id;
      document.getElementById('tool-form-id').setAttribute('disabled', true);
      document.getElementById('tool-form-name').value = tool.name;
      document.getElementById('tool-form-barcode').value = tool.barcode;
      document.getElementById('tool-form-category').value = tool.category;
      document.getElementById('tool-form-icon').value = tool.icon || '🔧';
      document.getElementById('tool-form-desc').value = tool.description || '';
      document.getElementById('tool-form-specs').value = tool.specs || '';
    });

    item.querySelector('.delete-tool-btn').addEventListener('click', () => {
      if(confirm(`Are you sure you want to completely drop ${tool.name} from records?`)) {
        tools = tools.filter(t => t.id !== tool.id);
        localStorage.setItem('invent_tools_v2', JSON.stringify(tools));
        showToast('Equipment removed from database catalogs.', 'info');
        renderAdminInventoryCRUDList();
      }
    });

    container.appendChild(item);
  });
}

function handleAddOrEditTool(e) {
  e.preventDefault();
  const idValue = document.getElementById('tool-form-id').value.trim();
  const formPayload = {
    id: idValue,
    name: document.getElementById('tool-form-name').value.trim(),
    barcode: document.getElementById('tool-form-barcode').value.trim(),
    category: document.getElementById('tool-form-category').value,
    icon: document.getElementById('tool-form-icon').value.trim() || '🔧',
    description: document.getElementById('tool-form-desc').value.trim(),
    specs: document.getElementById('tool-form-specs').value.trim()
  };

  if (editingTool) {
    tools = tools.map(t => t.id === editingTool.id ? formPayload : t);
    showToast('Inventory tool data schema updated!', 'success');
  } else {
    if (tools.some(t => t.id.toLowerCase() === idValue.toLowerCase())) {
      showToast('A tool item already exists with this Unique Sku Identifier ID', 'error');
      return;
    }
    tools.push(formPayload);
    showToast('New hardware asset appended into catalog stocks!', 'success');
  }

  localStorage.setItem('invent_tools_v2', JSON.stringify(tools));
  resetAdminToolForm();
  renderAdminInventoryCRUDList();
}

function resetAdminToolForm() {
  editingTool = null;
  document.getElementById('tool-form-title').textContent = 'Add New Tool Catalog Item';
  document.getElementById('admin-cancel-tool-edit').classList.add('hidden');
  document.getElementById('admin-tool-submit-btn').textContent = 'Save Item Record';
  
  document.getElementById('tool-form-id').removeAttribute('disabled');
  document.getElementById('admin-tool-form').reset();
}

// ==========================================
// Google Sheets Webhook Interface Synchronization
// ==========================================
async function sendRemoteSpreadsheetCheckout(txn) {
  try {
    showToast('Syncing checkout records with Google Sheets pipeline...', 'info');
    
    const payload = {
      ...txn,
      cart: txn.items.map(item => ({
        quantity: item.quantity,
        tool: { id: item.toolId, name: item.name, category: item.category, barcode: item.barcode }
      }))
    };

    const res = await fetch(sheetSettings.apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    const parsed = await res.json();
    if(parsed.status === 'success') {
      showToast('Google Spreadsheet transaction logs synchronized!', 'success');
    } else {
      showToast('Spreadsheet Error: ' + parsed.message, 'error');
    }
  } catch(err) {
    console.error(err);
    showToast('Network synchronization timed-out. Record saved to local backup arrays.', 'warning');
  }
}

async function sendRemoteSpreadsheetSync(transactionId, nextStatus) {
  try {
    showToast('Pushing return status synchronization data...', 'info');
    const returnPayload = {
      transactionId: transactionId,
      status: nextStatus,
      returnTimestamp: new Date().toISOString()
    };

    const res = await fetch(sheetSettings.apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(returnPayload)
    });
    const parsed = await res.json();
    if (parsed.status === 'success') {
      showToast('Google Sheet row updated to Returned!', 'success');
    } else {
      showToast('Spreadsheet Sync Refused: ' + parsed.message, 'error');
    }
  } catch (err) {
    console.error(err);
    showToast('Failed to contact Google API Endpoint. Cached change state locally.', 'warning');
  }
}