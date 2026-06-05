// AetherInvoice Controller Logic
import { firebaseConfig } from './firebase-config.js';

// Initialize Firebase client
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

let currentUser = null;

// Application State
const invoiceData = {
  logo: '',
  sender: {},
  client: {},
  meta: {},
  items: [],
  taxRate: 0,
  discountRate: 0,
  notes: '',
  terms: ''
};

let savedInvoices = [];

// DOM Elements
const elements = {
  // Main container
  appContainer: document.querySelector('.app-container'),

  // Actions
  btnNew: document.getElementById('btn-new'),
  btnSave: document.getElementById('btn-save'),
  btnPrint: document.getElementById('btn-print'),
  btnSavedInvoices: document.getElementById('btn-saved-invoices'),
  savedCount: document.getElementById('saved-count'),
  
  // Firebase Auth Elements
  btnLoginModal: document.getElementById('btn-login-modal'),
  userProfileBlock: document.getElementById('user-profile-block'),
  userAvatar: document.getElementById('user-avatar'),
  syncIcon: document.getElementById('sync-icon'),
  
  authModal: document.getElementById('auth-modal'),
  authModalOverlay: document.getElementById('auth-modal-overlay'),
  btnCloseAuth: document.getElementById('btn-close-auth'),
  btnToggleAuthMode: document.getElementById('btn-toggle-auth-mode'),
  authForm: document.getElementById('auth-form'),
  authEmail: document.getElementById('auth-email'),
  authPassword: document.getElementById('auth-password'),
  btnAuthSubmit: document.getElementById('btn-auth-submit'),
  authModalTitle: document.getElementById('auth-modal-title'),
  authModalSubtitle: document.getElementById('auth-modal-subtitle'),
  authToggleText: document.getElementById('auth-toggle-text'),
  authErrorMsg: document.getElementById('auth-error-message'),
  btnLogout: document.getElementById('btn-logout'),

  // Drawer
  drawer: document.getElementById('saved-invoices-drawer'),
  drawerOverlay: document.getElementById('drawer-overlay'),
  btnCloseDrawer: document.getElementById('btn-close-drawer'),
  savedInvoicesList: document.getElementById('saved-invoices-list'),
  savedSearch: document.getElementById('saved-search'),
  
  // Logo
  logoUpload: document.getElementById('biz-logo-upload'),
  btnRemoveLogo: document.getElementById('btn-remove-logo'),
  logoPreviewContainer: document.getElementById('logo-preview-container'),
  previewLogoWrapper: document.getElementById('preview-logo-wrapper'),

  // Business Inputs
  bizName: document.getElementById('biz-name'),
  bizEmail: document.getElementById('biz-email'),
  bizPhone: document.getElementById('biz-phone'),
  bizAddress: document.getElementById('biz-address'),
  bizCity: document.getElementById('biz-city'),
  bizCountry: document.getElementById('biz-country'),

  // Client Inputs
  clientName: document.getElementById('client-name'),
  clientBiz: document.getElementById('client-biz'),
  clientEmail: document.getElementById('client-email'),
  clientPhone: document.getElementById('client-phone'),
  clientAddress: document.getElementById('client-address'),
  clientCity: document.getElementById('client-city'),
  clientCountry: document.getElementById('client-country'),

  // Meta Inputs
  invoiceNumber: document.getElementById('invoice-number'),
  invoiceCurrency: document.getElementById('invoice-currency'),
  invoiceDate: document.getElementById('invoice-date'),
  invoiceDueDate: document.getElementById('invoice-due-date'),

  // Table Container
  itemsRowsContainer: document.getElementById('items-rows-container'),
  btnAddItem: document.getElementById('btn-add-item'),

  // Tax/Notes
  taxRate: document.getElementById('tax-rate'),
  discountRate: document.getElementById('discount-rate'),
  invoiceNotes: document.getElementById('invoice-notes'),
  invoiceTerms: document.getElementById('invoice-terms'),

  // Preview elements
  pBizName: document.getElementById('p-biz-name'),
  pBizAddressFull: document.getElementById('p-biz-address-full'),
  pBizContact: document.getElementById('p-biz-contact'),
  
  pInvoiceNumber: document.getElementById('p-invoice-number'),
  pInvoiceDate: document.getElementById('p-invoice-date'),
  pInvoiceDueDate: document.getElementById('p-invoice-due-date'),
  pPaymentStatus: document.getElementById('p-payment-status'),
  
  pClientBiz: document.getElementById('p-client-biz'),
  pClientName: document.getElementById('p-client-name'),
  pClientAddressFull: document.getElementById('p-client-address-full'),
  pClientContact: document.getElementById('p-client-contact'),
  
  pTableBody: document.getElementById('p-table-body'),
  pNotesContainer: document.getElementById('p-notes-container'),
  pNotes: document.getElementById('p-notes'),
  pTermsContainer: document.getElementById('p-terms-container'),
  pTerms: document.getElementById('p-terms'),
  
  pSubtotal: document.getElementById('p-subtotal'),
  pDiscountRow: document.getElementById('p-discount-row'),
  pDiscountPct: document.getElementById('p-discount-pct'),
  pDiscount: document.getElementById('p-discount'),
  pTaxRow: document.getElementById('p-tax-row'),
  pTaxPct: document.getElementById('p-tax-pct'),
  pTax: document.getElementById('p-tax'),
  pGrandTotal: document.getElementById('p-grand-total'),
  
  toast: document.getElementById('toast'),
  toastMessage: document.getElementById('toast-message')
};

// Initialize Application
function init() {
  setDefaultDates();
  setupEventListeners();
  loadSavedInvoices();
  setupFirebaseAuthObserver();
  
  // Set default initial items if empty
  invoiceData.items = [
    { id: generateId(), description: 'Enterprise Software Engineering Services', qty: 1, price: 4200.00 },
    { id: generateId(), description: 'Cloud Infrastructure Setup & Optimization', qty: 2, price: 1250.00 }
  ];
  
  // Sync state from HTML default values
  syncStateFromInputs();
  renderItemsEditor();
  updatePreview();
  
  setupThemeToggle();
  lucide.createIcons();
}

// Theme Toggle Setup
function setupThemeToggle() {
  const btnThemeToggle = document.getElementById('btn-theme-toggle');
  if (!btnThemeToggle) return;

  const iconDark = btnThemeToggle.querySelector('.theme-icon-dark');
  const iconLight = btnThemeToggle.querySelector('.theme-icon-light');

  // Load theme from localStorage
  const currentTheme = localStorage.getItem('theme') || 'light';
  if (currentTheme === 'dark') {
    document.body.classList.add('dark-theme');
    if (iconDark) iconDark.classList.add('hidden');
    if (iconLight) iconLight.classList.remove('hidden');
  }

  btnThemeToggle.addEventListener('click', () => {
    const isDark = document.body.classList.toggle('dark-theme');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');

    if (isDark) {
      if (iconDark) iconDark.classList.add('hidden');
      if (iconLight) iconLight.classList.remove('hidden');
    } else {
      if (iconDark) iconDark.classList.remove('hidden');
      if (iconLight) iconLight.classList.add('hidden');
    }
  });
}

// Generate unique ID for items
function generateId() {
  return '_' + Math.random().toString(36).substr(2, 9);
}

// Set Issue & Due Dates
function setDefaultDates() {
  const today = new Date();
  const dueDate = new Date();
  dueDate.setDate(today.getDate() + 14);

  elements.invoiceDate.value = formatDateForInput(today);
  elements.invoiceDueDate.value = formatDateForInput(dueDate);
}

function formatDateForInput(date) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function formatDateForDisplay(dateStr) {
  if (!dateStr) return '--/--/----';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[1]}/${parts[2]}/${parts[0]}`; // MM/DD/YYYY
}

// Sync Form Values into state Object
function syncStateFromInputs() {
  invoiceData.sender = {
    name: elements.bizName.value,
    email: elements.bizEmail.value,
    phone: elements.bizPhone.value,
    address: elements.bizAddress.value,
    city: elements.bizCity.value,
    country: elements.bizCountry.value
  };

  invoiceData.client = {
    contactName: elements.clientName.value,
    bizName: elements.clientBiz.value,
    email: elements.clientEmail.value,
    phone: elements.clientPhone.value,
    address: elements.clientAddress.value,
    city: elements.clientCity.value,
    country: elements.clientCountry.value
  };

  invoiceData.meta = {
    number: elements.invoiceNumber.value,
    currency: elements.invoiceCurrency.value,
    date: elements.invoiceDate.value,
    dueDate: elements.invoiceDueDate.value
  };

  invoiceData.taxRate = parseFloat(elements.taxRate.value) || 0;
  invoiceData.discountRate = parseFloat(elements.discountRate.value) || 0;
  invoiceData.notes = elements.invoiceNotes.value;
  invoiceData.terms = elements.invoiceTerms.value;
}

// Render dynamic table rows in the Editor panel
function renderItemsEditor() {
  elements.itemsRowsContainer.innerHTML = '';
  
  invoiceData.items.forEach((item, index) => {
    const row = document.createElement('div');
    row.className = 'item-row';
    row.dataset.id = item.id;

    row.innerHTML = `
      <input type="text" class="item-desc" placeholder="Service description" value="${escapeHtml(item.description)}">
      <input type="number" class="item-qty" min="0" step="1" placeholder="1" value="${item.qty}">
      <input type="number" class="item-price" min="0" step="0.01" placeholder="0.00" value="${item.price.toFixed(2)}">
      <span class="item-total-text">${invoiceData.meta.currency}${(item.qty * item.price).toFixed(2)}</span>
      <button type="button" class="btn-icon-delete btn-delete-item" title="Delete item">
        <i data-lucide="trash-2"></i>
      </button>
    `;

    // Attach local input listeners on these fields
    row.querySelector('.item-desc').addEventListener('input', (e) => {
      item.description = e.target.value;
      updatePreview();
    });

    row.querySelector('.item-qty').addEventListener('input', (e) => {
      item.qty = parseFloat(e.target.value) || 0;
      row.querySelector('.item-total-text').innerText = invoiceData.meta.currency + (item.qty * item.price).toFixed(2);
      updatePreview();
    });

    row.querySelector('.item-price').addEventListener('input', (e) => {
      item.price = parseFloat(e.target.value) || 0;
      row.querySelector('.item-total-text').innerText = invoiceData.meta.currency + (item.qty * item.price).toFixed(2);
      updatePreview();
    });

    row.querySelector('.btn-delete-item').addEventListener('click', () => {
      deleteItem(item.id);
    });

    elements.itemsRowsContainer.appendChild(row);
  });
  
  lucide.createIcons({
    attrs: {
      class: "lucide-icon"
    },
    nameAttr: "data-lucide",
    nodeList: elements.itemsRowsContainer.querySelectorAll('[data-lucide]')
  });
}

// Add Item
function addItem() {
  invoiceData.items.push({
    id: generateId(),
    description: '',
    qty: 1,
    price: 0.00
  });
  renderItemsEditor();
  updatePreview();
}

// Delete Item
function deleteItem(id) {
  invoiceData.items = invoiceData.items.filter(item => item.id !== id);
  if (invoiceData.items.length === 0) {
    invoiceData.items.push({
      id: generateId(),
      description: '',
      qty: 1,
      price: 0.00
    });
  }
  renderItemsEditor();
  updatePreview();
}

// Calculate totals and refresh Preview pane
function updatePreview() {
  const currency = invoiceData.meta.currency;

  // 1. Render business header info
  elements.pBizName.innerText = invoiceData.sender.name || 'Your Business Name';
  
  // Format Address lines cleanly
  const senderAddressParts = [invoiceData.sender.address, invoiceData.sender.city, invoiceData.sender.country].filter(Boolean);
  elements.pBizAddressFull.innerText = senderAddressParts.join(', ') || 'Your Business Address';
  
  const senderContactParts = [invoiceData.sender.email, invoiceData.sender.phone].filter(Boolean);
  elements.pBizContact.innerText = senderContactParts.join(' | ') || 'Contact Details';

  // 2. Render client info
  elements.pClientBiz.innerText = invoiceData.client.bizName || 'Client Business Name';
  elements.pClientName.innerText = invoiceData.client.contactName ? `Attn: ${invoiceData.client.contactName}` : '';
  
  const clientAddressParts = [invoiceData.client.address, invoiceData.client.city, invoiceData.client.country].filter(Boolean);
  elements.pClientAddressFull.innerText = clientAddressParts.join(', ') || 'Client Address';
  
  const clientContactParts = [invoiceData.client.email, invoiceData.client.phone].filter(Boolean);
  elements.pClientContact.innerText = clientContactParts.join(' | ') || 'Contact Details';

  // 3. Render Invoice meta details
  elements.pInvoiceNumber.innerText = invoiceData.meta.number || '---';
  elements.pInvoiceDate.innerText = formatDateForDisplay(invoiceData.meta.date);
  elements.pInvoiceDueDate.innerText = formatDateForDisplay(invoiceData.meta.dueDate);

  // Set due status badge
  if (invoiceData.meta.dueDate) {
    const today = new Date();
    today.setHours(0,0,0,0);
    const due = new Date(invoiceData.meta.dueDate);
    due.setHours(0,0,0,0);
    
    const diffTime = due - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    elements.pPaymentStatus.className = 'status-badge';
    if (diffDays < 0) {
      elements.pPaymentStatus.innerText = 'Overdue';
      elements.pPaymentStatus.classList.add('btn-danger'); // Use red bg
      elements.pPaymentStatus.style.backgroundColor = 'hsl(346, 84%, 97%)';
      elements.pPaymentStatus.style.color = 'var(--danger)';
    } else if (diffDays === 0) {
      elements.pPaymentStatus.innerText = 'Due Today';
      elements.pPaymentStatus.classList.add('status-pending');
      elements.pPaymentStatus.style.backgroundColor = 'var(--primary-light)';
      elements.pPaymentStatus.style.color = 'var(--primary)';
    } else {
      elements.pPaymentStatus.innerText = `Due in ${diffDays} Days`;
      elements.pPaymentStatus.classList.add('status-pending');
      elements.pPaymentStatus.style.backgroundColor = 'var(--primary-light)';
      elements.pPaymentStatus.style.color = 'var(--primary)';
    }
  } else {
    elements.pPaymentStatus.innerText = 'Due on Receipt';
    elements.pPaymentStatus.className = 'status-badge status-pending';
  }

  // 4. Render Table items in preview
  elements.pTableBody.innerHTML = '';
  let subtotal = 0;

  invoiceData.items.forEach((item, index) => {
    const itemTotal = item.qty * item.price;
    subtotal += itemTotal;

    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${index + 1}</td>
      <td class="text-left">${escapeHtml(item.description) || '<span class="text-muted">No description</span>'}</td>
      <td class="text-right">${item.qty}</td>
      <td class="text-right">${currency}${item.price.toFixed(2)}</td>
      <td class="text-right">${currency}${itemTotal.toFixed(2)}</td>
    `;
    elements.pTableBody.appendChild(row);
  });

  // 5. Render Notes and Terms
  if (invoiceData.notes.trim()) {
    elements.pNotesContainer.style.display = 'block';
    elements.pNotes.innerText = invoiceData.notes;
  } else {
    elements.pNotesContainer.style.display = 'none';
  }

  if (invoiceData.terms.trim()) {
    elements.pTermsContainer.style.display = 'block';
    elements.pTerms.innerText = invoiceData.terms;
  } else {
    elements.pTermsContainer.style.display = 'none';
  }

  // 6. Calculate summaries
  const discountAmount = subtotal * (invoiceData.discountRate / 100);
  const taxableAmount = subtotal - discountAmount;
  const taxAmount = taxableAmount * (invoiceData.taxRate / 100);
  const grandTotal = taxableAmount + taxAmount;

  // Render totals
  elements.pSubtotal.innerText = currency + subtotal.toFixed(2);
  
  if (invoiceData.discountRate > 0) {
    elements.pDiscountRow.style.display = 'flex';
    elements.pDiscountPct.innerText = invoiceData.discountRate;
    elements.pDiscount.innerText = `-${currency}${discountAmount.toFixed(2)}`;
  } else {
    elements.pDiscountRow.style.display = 'none';
  }

  if (invoiceData.taxRate > 0) {
    elements.pTaxRow.style.display = 'flex';
    elements.pTaxPct.innerText = invoiceData.taxRate;
    elements.pTax.innerText = currency + taxAmount.toFixed(2);
  } else {
    elements.pTaxRow.style.display = 'none';
  }

  elements.pGrandTotal.innerText = currency + grandTotal.toFixed(2);
}

// Render Preview Logo
function renderPreviewLogo() {
  if (invoiceData.logo) {
    elements.previewLogoWrapper.innerHTML = `<img src="${invoiceData.logo}" class="logo-uploaded-preview" alt="Business Logo">`;
    elements.logoPreviewContainer.innerHTML = `<img src="${invoiceData.logo}" class="logo-uploaded-preview" alt="Uploaded Preview">`;
    elements.btnRemoveLogo.classList.remove('hidden');
  } else {
    elements.previewLogoWrapper.innerHTML = `
      <div class="invoice-logo-default">
        <i data-lucide="file-text"></i>
      </div>
    `;
    elements.logoPreviewContainer.innerHTML = `
      <i data-lucide="image" class="logo-placeholder-icon"></i>
      <span>Upload Logo (optional)</span>
    `;
    elements.btnRemoveLogo.classList.add('hidden');
    lucide.createIcons({
      nodeList: [elements.previewLogoWrapper, elements.logoPreviewContainer]
    });
  }
}

// Save Invoice to LocalStorage and Firebase
function saveInvoice() {
  if (!invoiceData.sender.name || !invoiceData.client.bizName || !invoiceData.meta.number) {
    showToast('Please fill Business, Client Name, and Invoice Number.', true);
    return;
  }

  const invoiceToSave = {
    id: invoiceData.id || generateId(),
    logo: invoiceData.logo,
    sender: { ...invoiceData.sender },
    client: { ...invoiceData.client },
    meta: { ...invoiceData.meta },
    items: invoiceData.items.map(item => ({ ...item })),
    taxRate: invoiceData.taxRate,
    discountRate: invoiceData.discountRate,
    notes: invoiceData.notes,
    terms: invoiceData.terms,
    updatedAt: new Date().toISOString()
  };

  // Check if we are updating an existing invoice
  const existingIndex = savedInvoices.findIndex(inv => inv.meta.number === invoiceToSave.meta.number);
  
  if (existingIndex > -1) {
    savedInvoices[existingIndex] = invoiceToSave;
  } else {
    invoiceData.id = invoiceToSave.id; // cache ID in state
    savedInvoices.push(invoiceToSave);
  }

  localStorage.setItem('saved_invoices', JSON.stringify(savedInvoices));
  renderSavedInvoicesList();
  updateSavedBadgeCount();

  if (currentUser) {
    db.collection('users').doc(currentUser.uid).collection('invoices').doc(invoiceToSave.id).set(invoiceToSave)
      .then(() => {
        showToast('Invoice synced to Cloud!');
      })
      .catch(err => {
        console.error('Failed to sync to cloud', err);
        showToast('Saved locally (Sync pending)', true);
      });
  } else {
    showToast('Invoice saved locally!');
  }
}

// Reset Form to New Template
function resetForm() {
  // Retain Sender Details & Logo for convenience, clear the rest.
  elements.clientName.value = '';
  elements.clientBiz.value = '';
  elements.clientEmail.value = '';
  elements.clientPhone.value = '';
  elements.clientAddress.value = '';
  elements.clientCity.value = '';
  elements.clientCountry.value = '';

  // Generate a random increment or reset invoice number
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  elements.invoiceNumber.value = `INV-${new Date().getFullYear()}-${randomNum}`;
  
  elements.taxRate.value = '0';
  elements.discountRate.value = '0';
  elements.invoiceNotes.value = '';
  elements.invoiceTerms.value = '';
  
  setDefaultDates();

  invoiceData.id = null; // New state
  invoiceData.items = [{ id: generateId(), description: '', qty: 1, price: 0.00 }];
  
  syncStateFromInputs();
  renderItemsEditor();
  updatePreview();
  showToast('New invoice draft created');
}

// Load Saved Invoice into form
function loadInvoice(id) {
  const inv = savedInvoices.find(item => item.id === id);
  if (!inv) return;

  // Restore logo
  invoiceData.logo = inv.logo || '';
  renderPreviewLogo();

  // Restore fields
  elements.bizName.value = inv.sender.name || '';
  elements.bizEmail.value = inv.sender.email || '';
  elements.bizPhone.value = inv.sender.phone || '';
  elements.bizAddress.value = inv.sender.address || '';
  elements.bizCity.value = inv.sender.city || '';
  elements.bizCountry.value = inv.sender.country || '';

  elements.clientName.value = inv.client.contactName || '';
  elements.clientBiz.value = inv.client.bizName || '';
  elements.clientEmail.value = inv.client.email || '';
  elements.clientPhone.value = inv.client.phone || '';
  elements.clientAddress.value = inv.client.address || '';
  elements.clientCity.value = inv.client.city || '';
  elements.clientCountry.value = inv.client.country || '';

  elements.invoiceNumber.value = inv.meta.number || '';
  elements.invoiceCurrency.value = inv.meta.currency || '$';
  elements.invoiceDate.value = inv.meta.date || '';
  elements.invoiceDueDate.value = inv.meta.dueDate || '';

  elements.taxRate.value = inv.taxRate || 0;
  elements.discountRate.value = inv.discountRate || 0;
  elements.invoiceNotes.value = inv.notes || '';
  elements.invoiceTerms.value = inv.terms || '';

  // Restore items
  invoiceData.id = inv.id;
  invoiceData.items = inv.items.map(item => ({ ...item }));

  syncStateFromInputs();
  renderItemsEditor();
  updatePreview();
  
  toggleDrawer(false);
  showToast(`Loaded Invoice ${inv.meta.number}`);
}

// Delete Invoice from saved list & Firestore
function deleteSavedInvoice(id, e) {
  if (e) e.stopPropagation(); // Avoid triggering loadInvoice
  
  savedInvoices = savedInvoices.filter(item => item.id !== id);
  localStorage.setItem('saved_invoices', JSON.stringify(savedInvoices));
  
  renderSavedInvoicesList();
  updateSavedBadgeCount();

  if (currentUser) {
    db.collection('users').doc(currentUser.uid).collection('invoices').doc(id).delete()
      .then(() => {
        showToast('Invoice deleted from Cloud');
      })
      .catch(err => {
        console.error('Failed to delete from cloud', err);
        showToast('Deleted locally (Sync pending)', true);
      });
  } else {
    showToast('Invoice deleted');
  }
}

// Render Saved Invoices Drawer list
function renderSavedInvoicesList() {
  const searchTerm = elements.savedSearch.value.toLowerCase().trim();
  const listContainer = elements.savedInvoicesList;
  listContainer.innerHTML = '';

  const filtered = savedInvoices.filter(inv => {
    return (inv.meta.number && inv.meta.number.toLowerCase().includes(searchTerm)) ||
           (inv.client.bizName && inv.client.bizName.toLowerCase().includes(searchTerm)) ||
           (inv.client.contactName && inv.client.contactName.toLowerCase().includes(searchTerm));
  });

  if (filtered.length === 0) {
    listContainer.innerHTML = `
      <div class="empty-state">
        <i data-lucide="search"></i>
        <p>No matching invoices</p>
        <span>Try searching for another keyword</span>
      </div>
    `;
    lucide.createIcons({ nodeList: listContainer.querySelectorAll('[data-lucide]') });
    return;
  }

  filtered.forEach(inv => {
    // Calculate total due for this saved invoice
    let sub = 0;
    inv.items.forEach(item => sub += (item.qty * item.price));
    const disc = sub * (inv.discountRate / 100);
    const tax = (sub - disc) * (inv.taxRate / 100);
    const total = sub - disc + tax;

    const formattedDate = formatDateForDisplay(inv.meta.date);

    const div = document.createElement('div');
    div.className = 'saved-item';
    div.addEventListener('click', () => loadInvoice(inv.id));

    div.innerHTML = `
      <div class="saved-item-header">
        <span class="saved-inv-num">${escapeHtml(inv.meta.number)}</span>
        <span class="saved-inv-total">${inv.meta.currency}${total.toFixed(2)}</span>
      </div>
      <div class="saved-client-name">${escapeHtml(inv.client.bizName)}</div>
      <div class="saved-item-footer">
        <span>Issued: ${formattedDate}</span>
        <div class="saved-actions">
          <button class="btn-icon-delete btn-delete-saved" title="Delete Saved Invoice">
            <i data-lucide="trash-2"></i>
          </button>
        </div>
      </div>
    `;

    div.querySelector('.btn-delete-saved').addEventListener('click', (e) => {
      deleteSavedInvoice(inv.id, e);
    });

    listContainer.appendChild(div);
  });

  lucide.createIcons({
    nodeList: listContainer.querySelectorAll('[data-lucide]')
  });
}

// Load Invoices from Local Storage
function loadSavedInvoices() {
  try {
    const raw = localStorage.getItem('saved_invoices');
    if (raw) {
      savedInvoices = JSON.parse(raw);
    }
  } catch (err) {
    console.error('Failed to load saved invoices', err);
    savedInvoices = [];
  }
  updateSavedBadgeCount();
}

function updateSavedBadgeCount() {
  elements.savedCount.innerText = savedInvoices.length;
}

// Collapsible Drawer Trigger
function toggleDrawer(isOpen) {
  if (isOpen) {
    elements.drawer.classList.add('active');
    elements.drawerOverlay.classList.add('active');
    renderSavedInvoicesList();
  } else {
    elements.drawer.classList.remove('active');
    elements.drawerOverlay.classList.remove('active');
  }
}

// Display Toast Alert
let toastTimeout;
function showToast(message, isDanger = false) {
  clearTimeout(toastTimeout);
  elements.toastMessage.innerText = message;
  
  if (isDanger) {
    elements.toast.style.borderLeft = '4px solid var(--danger)';
  } else {
    elements.toast.style.borderLeft = '4px solid var(--success)';
  }
  
  elements.toast.classList.add('show');
  
  toastTimeout = setTimeout(() => {
    elements.toast.classList.remove('show');
  }, 3000);
}

// Setup Event Handlers
function setupEventListeners() {
  // Input triggers for live updates
  const textInputs = [
    elements.bizName, elements.bizEmail, elements.bizPhone, elements.bizAddress, elements.bizCity, elements.bizCountry,
    elements.clientName, elements.clientBiz, elements.clientEmail, elements.clientPhone, elements.clientAddress, elements.clientCity, elements.clientCountry,
    elements.invoiceNumber, elements.invoiceCurrency, elements.invoiceDate, elements.invoiceDueDate,
    elements.taxRate, elements.discountRate, elements.invoiceNotes, elements.invoiceTerms
  ];

  textInputs.forEach(input => {
    input.addEventListener('input', () => {
      syncStateFromInputs();
      updatePreview();
    });
  });

  // Currency selector requires full render to update items preview headers
  elements.invoiceCurrency.addEventListener('change', () => {
    syncStateFromInputs();
    renderItemsEditor();
    updatePreview();
  });

  // Accordion Expand/Collapse
  const accordionHeaders = document.querySelectorAll('.card-header');
  accordionHeaders.forEach(hdr => {
    hdr.addEventListener('click', () => {
      const parentCard = hdr.parentElement;
      parentCard.classList.toggle('collapsed');
    });
  });

  // Action Buttons
  elements.btnAddItem.addEventListener('click', addItem);
  elements.btnNew.addEventListener('click', resetForm);
  elements.btnSave.addEventListener('click', saveInvoice);
  elements.btnPrint.addEventListener('click', () => {
    window.print();
  });
  
  // Drawer toggles
  elements.btnSavedInvoices.addEventListener('click', () => toggleDrawer(true));
  elements.btnCloseDrawer.addEventListener('click', () => toggleDrawer(false));
  elements.drawerOverlay.addEventListener('click', () => toggleDrawer(false));
  elements.savedSearch.addEventListener('input', renderSavedInvoicesList);

  // Logo upload
  elements.logoUpload.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) { // 2MB restriction
        showToast('Logo file size must be less than 2MB', true);
        return;
      }
      const reader = new FileReader();
      reader.onload = function(evt) {
        invoiceData.logo = evt.target.result;
        renderPreviewLogo();
      };
      reader.readAsDataURL(file);
    }
  });

  elements.btnRemoveLogo.addEventListener('click', () => {
    invoiceData.logo = '';
    elements.logoUpload.value = '';
    renderPreviewLogo();
  });

  // Authentication Modals & Actions
  let isSignUpMode = false;

  function showAuthError(message) {
    if (elements.authErrorMsg) {
      elements.authErrorMsg.innerText = message;
      elements.authErrorMsg.classList.remove('hidden');
    }
  }

  function hideAuthError() {
    if (elements.authErrorMsg) {
      elements.authErrorMsg.innerText = '';
      elements.authErrorMsg.classList.add('hidden');
    }
  }

  elements.btnLoginModal.addEventListener('click', () => {
    isSignUpMode = false;
    updateAuthModalState();
    elements.authForm.reset();
    hideAuthError();
    elements.authModal.classList.add('active');
    elements.authModalOverlay.classList.add('active');
  });

  elements.btnCloseAuth.addEventListener('click', () => {
    if (!currentUser) {
      showToast('Please sign in or sign up first.', true);
      return;
    }
    elements.authModal.classList.remove('active');
    elements.authModalOverlay.classList.remove('active');
  });

  elements.authModalOverlay.addEventListener('click', () => {
    if (!currentUser) return;
    elements.authModal.classList.remove('active');
    elements.authModalOverlay.classList.remove('active');
  });

  elements.btnToggleAuthMode.addEventListener('click', (e) => {
    e.preventDefault();
    isSignUpMode = !isSignUpMode;
    updateAuthModalState();
  });

  function updateAuthModalState() {
    hideAuthError();
    if (isSignUpMode) {
      elements.authModalTitle.innerText = "Create Account";
      if (elements.authModalSubtitle) {
        elements.authModalSubtitle.innerText = "Start generating professional invoices";
      }
      elements.btnAuthSubmit.innerText = "Sign Up";
      elements.authToggleText.innerText = "Already have an account?";
      elements.btnToggleAuthMode.innerText = "Sign in";
    } else {
      elements.authModalTitle.innerText = "Sign In";
      if (elements.authModalSubtitle) {
        elements.authModalSubtitle.innerText = "Access your saved invoices in the cloud";
      }
      elements.btnAuthSubmit.innerText = "Sign In";
      elements.authToggleText.innerText = "Don't have an account?";
      elements.btnToggleAuthMode.innerText = "Create Account";
    }
  }

  elements.authForm.addEventListener('submit', (e) => {
    e.preventDefault();
    hideAuthError();
    const email = elements.authEmail.value;
    const password = elements.authPassword.value;

    if (isSignUpMode) {
      auth.createUserWithEmailAndPassword(email, password)
        .then(() => {
          showToast('Account registered successfully!');
          elements.authModal.classList.remove('active');
          elements.authModalOverlay.classList.remove('active');
          elements.authForm.reset();
        })
        .catch((error) => {
          showAuthError(getFriendlyErrorMessage(error));
        });
    } else {
      auth.signInWithEmailAndPassword(email, password)
        .then(() => {
          showToast('Signed in successfully!');
          elements.authModal.classList.remove('active');
          elements.authModalOverlay.classList.remove('active');
          elements.authForm.reset();
        })
        .catch((error) => {
          showAuthError(getFriendlyErrorMessage(error));
        });
    }
  });

  elements.btnLogout.addEventListener('click', () => {
    auth.signOut()
      .then(() => {
        showToast('Signed out of Cloud');
      })
      .catch((error) => {
        showToast('Logout failed', true);
      });
  });
}

// Firebase Auth Observer Setup
function setupFirebaseAuthObserver() {
  auth.onAuthStateChanged(user => {
    if (user) {
      currentUser = user;
      elements.appContainer.removeAttribute('inert');
      elements.btnLoginModal.classList.add('hidden');
      elements.userProfileBlock.classList.remove('hidden');
      elements.userAvatar.innerText = user.email.substring(0, 2).toUpperCase();
      elements.userAvatar.title = `Logged in as ${user.email}`;

      elements.syncIcon.classList.remove('local-mode');
      elements.syncIcon.classList.add('cloud-mode');
      elements.syncIcon.title = "Cloud Sync Active";
      elements.syncIcon.style.color = "var(--success)";

      // Allow closing modal
      elements.btnCloseAuth.style.display = 'flex';
      elements.authModal.classList.remove('active');
      elements.authModalOverlay.classList.remove('active');

      syncInvoicesFromFirestore();
    } else {
      currentUser = null;
      elements.appContainer.setAttribute('inert', '');
      elements.btnLoginModal.classList.remove('hidden');
      elements.userProfileBlock.classList.add('hidden');

      elements.syncIcon.classList.add('local-mode');
      elements.syncIcon.classList.remove('cloud-mode');
      elements.syncIcon.title = "Local Storage Only";
      elements.syncIcon.style.color = "var(--text-muted)";

      // Clear all user details and local invoices
      clearAllUserData();

      // Show auth modal and hide its close button to force sign in/up
      elements.btnCloseAuth.style.display = 'none';
      elements.authModal.classList.add('active');
      elements.authModalOverlay.classList.add('active');
    }
    
    lucide.createIcons({
      nodeList: [elements.syncIcon, elements.userProfileBlock]
    });
  });
}

// Fetch invoices from cloud & merge
function syncInvoicesFromFirestore() {
  if (!currentUser) return;

  db.collection('users').doc(currentUser.uid).collection('invoices')
    .orderBy('updatedAt', 'desc')
    .get()
    .then(snapshot => {
      const cloudInvoices = [];
      snapshot.forEach(doc => {
        cloudInvoices.push(doc.data());
      });

      if (cloudInvoices.length > 0) {
        savedInvoices = cloudInvoices;
        localStorage.setItem('saved_invoices', JSON.stringify(savedInvoices));
      } else {
        // Auto-upload local invoices if cloud profile is fresh
        if (savedInvoices.length > 0) {
          const batch = db.batch();
          savedInvoices.forEach(inv => {
            const ref = db.collection('users').doc(currentUser.uid).collection('invoices').doc(inv.id);
            batch.set(ref, inv);
          });
          batch.commit()
            .then(() => console.log('Merged local invoices to cloud'))
            .catch(err => console.error('Cloud merge error', err));
        }
      }
      renderSavedInvoicesList();
      updateSavedBadgeCount();
    })
    .catch(err => {
      console.error('Firestore sync error', err);
      showToast('Could not load Cloud invoices', true);
    });
}

// Clear all user details and local storage on logout
function clearAllUserData() {
  // Clear Business Details
  elements.bizName.value = '';
  elements.bizEmail.value = '';
  elements.bizPhone.value = '';
  elements.bizAddress.value = '';
  elements.bizCity.value = '';
  elements.bizCountry.value = '';

  // Clear logo
  invoiceData.logo = '';
  elements.logoUpload.value = '';
  renderPreviewLogo();

  // Clear Client Details
  elements.clientName.value = '';
  elements.clientBiz.value = '';
  elements.clientEmail.value = '';
  elements.clientPhone.value = '';
  elements.clientAddress.value = '';
  elements.clientCity.value = '';
  elements.clientCountry.value = '';

  // Clear invoice details
  elements.taxRate.value = '0';
  elements.discountRate.value = '0';
  elements.invoiceNotes.value = '';
  elements.invoiceTerms.value = '';

  const randomNum = Math.floor(1000 + Math.random() * 9000);
  elements.invoiceNumber.value = `INV-${new Date().getFullYear()}-${randomNum}`;
  setDefaultDates();

  invoiceData.id = null;
  invoiceData.items = [{ id: generateId(), description: '', qty: 1, price: 0.00 }];

  // Reset invoices list
  savedInvoices = [];
  localStorage.removeItem('saved_invoices');
  updateSavedBadgeCount();
  renderSavedInvoicesList();

  // Sync state and refresh preview
  syncStateFromInputs();
  renderItemsEditor();
  updatePreview();
}

// Map Firebase error codes to user-friendly messages
function getFriendlyErrorMessage(error) {
  if (!error || !error.code) return error ? error.message : 'An unknown error occurred.';
  
  switch (error.code) {
    case 'auth/invalid-login-credentials':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please try again.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password is too weak. Please use at least 6 characters.';
    case 'auth/network-request-failed':
      return 'Network connection failed. Please check your internet connection.';
    case 'auth/too-many-requests':
      return 'Too many login attempts. Please try again later.';
    case 'auth/user-disabled':
      return 'This user account has been disabled. Please contact support.';
    default:
      return error.message.replace(/^Firebase:\s*/i, '');
  }
}

// Helper to escape HTML characters
function escapeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Kickstart
document.addEventListener('DOMContentLoaded', init);
