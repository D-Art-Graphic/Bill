// --- State Management ---
const STORAGE_PREFIX = 'dart_premium_';

const state = {
    inventory: JSON.parse(localStorage.getItem(STORAGE_PREFIX + 'inventory')) || [],
    bills: JSON.parse(localStorage.getItem(STORAGE_PREFIX + 'bills')) || [],
    cart: []
};

function saveState() {
    localStorage.setItem(STORAGE_PREFIX + 'inventory', JSON.stringify(state.inventory));
    localStorage.setItem(STORAGE_PREFIX + 'bills', JSON.stringify(state.bills));
}

// Generate unique ID
function generateId(prefix) {
    return prefix + '-' + Math.random().toString(36).substr(2, 5).toUpperCase();
}

function formatCurrency(amount) {
    return 'Rs ' + parseFloat(amount).toFixed(2).replace(/\d(?=(\d{3})+\.)/g, '$&,');
}

function formatDate(dateStr) {
    const d = new Date(dateStr);
    return d.toLocaleString('en-US', { year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute:'2-digit' });
}

// --- Init & Clock ---
function initApp() {
    // Populate some default items if empty
    if (state.inventory.length === 0) {
        state.inventory = [
            { id: 'ITM-001', name: 'A4 Color Print', price: 50, stock: '' },
            { id: 'ITM-002', name: 'A4 B/W Print', price: 20, stock: '' },
            { id: 'ITM-003', name: 'Mug Print', price: 850, stock: 15 },
            { id: 'ITM-004', name: 'T-Shirt Print', price: 1500, stock: 20 }
        ];
        saveState();
    }
    
    updateClock();
    setInterval(updateClock, 1000);
    
    switchTab('dashboard');
    
    // Search listeners
    document.getElementById('pos-search').addEventListener('input', (e) => renderPOSItems(e.target.value));
    document.getElementById('inventory-search').addEventListener('input', (e) => renderInventory(e.target.value));
    document.getElementById('bills-search').addEventListener('input', (e) => renderBills(e.target.value));
    
    // Cart inputs
    document.getElementById('cart-discount').addEventListener('input', renderCart);
}

function updateClock() {
    const now = new Date();
    document.getElementById('clock').innerText = now.toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit' });
}

// --- Navigation ---
function switchTab(tabId) {
    // Hide all views
    document.querySelectorAll('.view-section').forEach(el => {
        el.classList.add('hidden');
        el.classList.remove('active');
    });
    
    // Show target view
    const view = document.getElementById(`view-${tabId}`);
    if(view) {
        view.classList.remove('hidden');
        // trigger reflow for animation
        void view.offsetWidth;
        view.classList.add('active');
    }
    
    // Update nav buttons
    document.querySelectorAll('aside nav button').forEach(el => el.classList.remove('active-nav'));
    const btn = document.getElementById(`nav-${tabId}`);
    if(btn) btn.classList.add('active-nav');
    
    // Update Title
    const titles = {
        'dashboard': 'Dashboard',
        'pos': 'Create New Bill',
        'inventory': 'Stock Management',
        'bills': 'Transaction History'
    };
    document.getElementById('page-title').innerText = titles[tabId] || 'D Art Graphic';
    
    // Render specific tab data
    if(tabId === 'dashboard') renderDashboard();
    if(tabId === 'pos') renderPOSItems();
    if(tabId === 'inventory') renderInventory();
    if(tabId === 'bills') renderBills();
}

// --- Dashboard ---
function renderDashboard() {
    let totalRev = 0;
    let todayBillsCount = 0;
    
    const today = new Date().toDateString();
    
    state.bills.forEach(b => {
        totalRev += b.total;
        if(new Date(b.date).toDateString() === today) {
            todayBillsCount++;
        }
    });
    
    document.getElementById('stat-revenue').innerText = formatCurrency(totalRev);
    document.getElementById('stat-bills').innerText = state.bills.length;
    document.getElementById('stat-items').innerText = state.inventory.length;
    document.getElementById('stat-today').innerText = todayBillsCount;
    
    // Recent bills
    const recent = [...state.bills].reverse().slice(0, 5);
    const tbody = document.getElementById('recent-bills-tbody');
    tbody.innerHTML = '';
    
    if(recent.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="p-8 text-center text-slate-500">No transactions yet.</td></tr>`;
        return;
    }
    
    recent.forEach(b => {
        tbody.innerHTML += `
            <tr class="hover:bg-white/5 transition-colors">
                <td class="p-4 text-slate-400 text-sm">${b.id}</td>
                <td class="p-4">${formatDate(b.date)}</td>
                <td class="p-4">${b.customerName || '-'}</td>
                <td class="p-4 text-right text-brand-400 font-bold">${formatCurrency(b.total)}</td>
                <td class="p-4 text-center">
                    <button onclick="viewBill('${b.id}')" class="w-8 h-8 rounded bg-slate-800 hover:bg-brand-600 text-slate-300 hover:text-white transition-colors"><i class="fas fa-eye"></i></button>
                </td>
            </tr>
        `;
    });
}

// --- Inventory ---
function renderInventory(query = '') {
    const tbody = document.getElementById('inventory-tbody');
    tbody.innerHTML = '';
    
    const filtered = state.inventory.filter(i => 
        i.name.toLowerCase().includes(query.toLowerCase()) || 
        i.id.toLowerCase().includes(query.toLowerCase())
    );
    
    if(filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="p-8 text-center text-slate-500">No items found.</td></tr>`;
        return;
    }
    
    filtered.forEach((item, index) => {
        const stockBadge = item.stock === '' ? 
            `<span class="px-3 py-1 rounded-full bg-slate-800 text-slate-300 text-xs font-semibold border border-slate-700">Service</span>` : 
            (item.stock <= 5 ? 
                `<span class="px-3 py-1 rounded-full bg-red-500/20 text-red-400 text-xs font-semibold border border-red-500/30">${item.stock} Low Stock</span>` :
                `<span class="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-semibold border border-emerald-500/30">${item.stock} in stock</span>`
            );
            
        tbody.innerHTML += `
            <tr class="hover:bg-white/5 transition-colors group">
                <td class="p-4 text-slate-500 text-sm">${index + 1}</td>
                <td class="p-4 font-medium text-white">${item.name}</td>
                <td class="p-4 text-right text-brand-400">${formatCurrency(item.price)}</td>
                <td class="p-4 text-center">${stockBadge}</td>
                <td class="p-4 text-center">
                    <div class="flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onclick="editItem('${item.id}')" class="w-8 h-8 rounded bg-slate-800 hover:bg-brand-600 text-slate-300 hover:text-white transition-colors"><i class="fas fa-pen text-xs"></i></button>
                        <button onclick="deleteItem('${item.id}')" class="w-8 h-8 rounded bg-slate-800 hover:bg-red-600 text-slate-300 hover:text-white transition-colors"><i class="fas fa-trash text-xs"></i></button>
                    </div>
                </td>
            </tr>
        `;
    });
}

function openItemModal() {
    document.getElementById('form-item').reset();
    document.getElementById('item-id').value = '';
    document.getElementById('modal-item-title').innerText = 'Add New Item';
    
    const modal = document.getElementById('modal-item');
    const content = document.getElementById('modal-item-content');
    modal.classList.remove('pointer-events-none', 'opacity-0');
    content.classList.remove('scale-95');
}

function editItem(id) {
    const item = state.inventory.find(i => i.id === id);
    if(!item) return;
    
    document.getElementById('item-id').value = item.id;
    document.getElementById('item-name').value = item.name;
    document.getElementById('item-price').value = item.price;
    document.getElementById('item-stock').value = item.stock === '' ? '' : item.stock;
    
    document.getElementById('modal-item-title').innerText = 'Edit Item';
    
    const modal = document.getElementById('modal-item');
    const content = document.getElementById('modal-item-content');
    modal.classList.remove('pointer-events-none', 'opacity-0');
    content.classList.remove('scale-95');
}

function saveItem(e) {
    e.preventDefault();
    const id = document.getElementById('item-id').value;
    const name = document.getElementById('item-name').value;
    const price = parseFloat(document.getElementById('item-price').value);
    const stockVal = document.getElementById('item-stock').value;
    const stock = stockVal === '' ? '' : parseInt(stockVal, 10);
    
    if(id) {
        const item = state.inventory.find(i => i.id === id);
        if(item) {
            item.name = name;
            item.price = price;
            item.stock = stock;
            showToast('Item updated successfully!');
        }
    } else {
        state.inventory.push({
            id: generateId('ITM'),
            name, price, stock
        });
        showToast('Item added successfully!');
    }
    
    saveState();
    closeModals();
    renderInventory(document.getElementById('inventory-search').value);
    if(!document.getElementById('view-pos').classList.contains('hidden')) renderPOSItems();
}

function deleteItem(id) {
    if(confirm('Are you sure you want to delete this item?')) {
        state.inventory = state.inventory.filter(i => i.id !== id);
        saveState();
        renderInventory(document.getElementById('inventory-search').value);
        showToast('Item deleted.');
    }
}

// --- POS ---
function renderPOSItems(query = '') {
    const grid = document.getElementById('pos-items-grid');
    grid.innerHTML = '';
    
    const filtered = state.inventory.filter(i => 
        i.name.toLowerCase().includes(query.toLowerCase()) || 
        i.id.toLowerCase().includes(query.toLowerCase())
    );
    
    if(filtered.length === 0) {
        grid.innerHTML = `<div class="col-span-full p-8 text-center text-slate-500">No items match your search.</div>`;
        return;
    }
    
    filtered.forEach(item => {
        const outOfStock = item.stock !== '' && item.stock <= 0;
        const opacity = outOfStock ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-brand-500 hover:-translate-y-1 shadow-lg hover:shadow-brand-500/20';
        const stockText = item.stock === '' ? 'Service' : `${item.stock} left`;
        const iconLetter = item.name.charAt(0).toUpperCase();
        
        grid.innerHTML += `
            <div onclick="${outOfStock ? '' : `addToCart('${item.id}')`}" class="glass-card border border-glassBorder rounded-xl p-4 flex flex-col items-center text-center transition-all duration-300 ${opacity}">
                <div class="w-12 h-12 rounded-full bg-gradient-to-br from-slate-700 to-slate-800 border border-slate-600 flex items-center justify-center text-xl font-bold text-white mb-3 shadow-inner">
                    ${iconLetter}
                </div>
                <h4 class="text-sm font-semibold text-white mb-1 leading-tight h-10 overflow-hidden">${item.name}</h4>
                <p class="text-brand-400 font-bold mb-2">${formatCurrency(item.price)}</p>
                <div class="mt-auto px-2 py-1 bg-black/30 rounded text-xs text-slate-400 w-full">${stockText}</div>
            </div>
        `;
    });
}

function addToCart(id) {
    const item = state.inventory.find(i => i.id === id);
    if(!item) return;
    
    const existing = state.cart.find(c => c.item.id === id);
    if(existing) {
        if(item.stock === '' || existing.qty < item.stock) {
            existing.qty++;
        } else {
            showToast('Not enough stock!', 'error');
            return;
        }
    } else {
        if(item.stock === '' || item.stock > 0) {
            state.cart.push({ item, qty: 1 });
        } else {
            showToast('Item out of stock!', 'error');
            return;
        }
    }
    renderCart();
}

function updateCartQty(id, change) {
    const index = state.cart.findIndex(c => c.item.id === id);
    if(index > -1) {
        const c = state.cart[index];
        const newQty = c.qty + change;
        
        if(newQty <= 0) {
            state.cart.splice(index, 1);
        } else if(c.item.stock !== '' && newQty > c.item.stock) {
            showToast('Not enough stock!', 'error');
        } else {
            c.qty = newQty;
        }
        renderCart();
    }
}

function renderCart() {
    const container = document.getElementById('cart-items-container');
    container.innerHTML = '';
    
    let subtotal = 0;
    
    if(state.cart.length === 0) {
        container.innerHTML = `<div class="text-center text-slate-500 mt-10 text-sm">Cart is empty.<br>Select items to begin.</div>`;
    } else {
        state.cart.forEach(c => {
            const itemTotal = c.item.price * c.qty;
            subtotal += itemTotal;
            
            container.innerHTML += `
                <div class="bg-dark/40 border border-slate-700/50 rounded-xl p-3 flex justify-between items-center group">
                    <div class="flex-1">
                        <h4 class="text-sm font-semibold text-white truncate max-w-[150px]">${c.item.name}</h4>
                        <p class="text-xs text-brand-400 font-medium">${formatCurrency(c.item.price)}</p>
                    </div>
                    <div class="flex items-center gap-2 bg-dark rounded-lg p-1 border border-slate-700">
                        <button onclick="updateCartQty('${c.item.id}', -1)" class="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center text-xs"><i class="fas fa-minus"></i></button>
                        <span class="text-sm font-bold w-6 text-center text-white">${c.qty}</span>
                        <button onclick="updateCartQty('${c.item.id}', 1)" class="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center text-xs"><i class="fas fa-plus"></i></button>
                    </div>
                    <button onclick="updateCartQty('${c.item.id}', -999)" class="w-8 h-8 ml-2 rounded hover:bg-red-500/20 text-slate-500 hover:text-red-400 flex items-center justify-center transition-colors"><i class="fas fa-times"></i></button>
                </div>
            `;
        });
    }
    
    const discountPerc = parseFloat(document.getElementById('cart-discount').value) || 0;
    const discountAmt = subtotal * (discountPerc / 100);
    const total = subtotal - discountAmt;
    
    document.getElementById('cart-subtotal').innerText = formatCurrency(subtotal);
    document.getElementById('cart-total').innerText = formatCurrency(total);
}

function clearCart() {
    if(state.cart.length > 0 && confirm('Clear current bill?')) {
        state.cart = [];
        document.getElementById('cart-discount').value = 0;
        document.getElementById('cart-cust-name').value = '';
        document.getElementById('cart-cust-phone').value = '';
        renderCart();
    }
}

function generateBill() {
    if(state.cart.length === 0) {
        showToast('Cart is empty!', 'error');
        return;
    }
    
    let subtotal = 0;
    const billItems = state.cart.map(c => {
        const t = c.item.price * c.qty;
        subtotal += t;
        
        // Deduct stock
        const invItem = state.inventory.find(i => i.id === c.item.id);
        if(invItem && invItem.stock !== '') invItem.stock -= c.qty;
        
        return {
            id: c.item.id,
            name: c.item.name,
            price: c.item.price,
            qty: c.qty,
            total: t
        };
    });
    
    const discountPerc = parseFloat(document.getElementById('cart-discount').value) || 0;
    const discountAmt = subtotal * (discountPerc / 100);
    const total = subtotal - discountAmt;
    
    const custName = document.getElementById('cart-cust-name').value.trim();
    const custPhone = document.getElementById('cart-cust-phone').value.trim();
    
    // Generate Bill ID
    let nextId = 100;
    if(state.bills.length > 0) {
        const ids = state.bills.map(b => parseInt(b.id.replace('INV-', '')) || 0);
        nextId = Math.max(...ids) + 1;
    }
    const newBill = {
        id: `INV-${nextId.toString().padStart(3, '0')}`,
        date: new Date().toISOString(),
        customerName: custName,
        customerPhone: custPhone,
        items: billItems,
        subtotal,
        discountPercentage: discountPerc,
        discountAmount: discountAmt,
        total
    };
    
    state.bills.push(newBill);
    saveState();
    
    state.cart = [];
    document.getElementById('cart-discount').value = 0;
    document.getElementById('cart-cust-name').value = '';
    document.getElementById('cart-cust-phone').value = '';
    renderCart();
    renderPOSItems(); // to reflect stock changes
    
    showToast('Bill generated successfully!');
    viewBill(newBill.id);
}

// --- Bills Management ---
function renderBills(query = '') {
    const tbody = document.getElementById('bills-tbody');
    tbody.innerHTML = '';
    
    const filtered = state.bills.filter(b => 
        b.id.toLowerCase().includes(query.toLowerCase()) || 
        (b.customerName && b.customerName.toLowerCase().includes(query.toLowerCase()))
    ).reverse();
    
    if(filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="p-8 text-center text-slate-500">No bills found.</td></tr>`;
        return;
    }
    
    filtered.forEach(b => {
        const itemsCount = b.items.reduce((acc, i) => acc + i.qty, 0);
        
        tbody.innerHTML += `
            <tr class="hover:bg-white/5 transition-colors group">
                <td class="p-4 text-brand-400 font-semibold">${b.id}</td>
                <td class="p-4 text-white">${formatDate(b.date)}</td>
                <td class="p-4 text-slate-300">${b.customerName || '-'}</td>
                <td class="p-4 text-center text-slate-300">${itemsCount} items</td>
                <td class="p-4 text-right font-bold text-white">${formatCurrency(b.total)}</td>
                <td class="p-4 text-center">
                    <div class="flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onclick="viewBill('${b.id}')" class="w-8 h-8 rounded bg-brand-600 hover:bg-brand-500 text-white transition-colors" title="View"><i class="fas fa-eye text-xs"></i></button>
                        <button onclick="deleteBill('${b.id}')" class="w-8 h-8 rounded bg-slate-800 hover:bg-red-600 text-slate-300 hover:text-white transition-colors" title="Delete & Restock"><i class="fas fa-trash text-xs"></i></button>
                    </div>
                </td>
            </tr>
        `;
    });
}

function deleteBill(id) {
    if(confirm('Delete this bill forever and restore stock?')) {
        const index = state.bills.findIndex(b => b.id === id);
        if(index > -1) {
            // Restore stock
            state.bills[index].items.forEach(item => {
                const invItem = state.inventory.find(i => i.id === item.id);
                if(invItem && invItem.stock !== '') invItem.stock += item.qty;
            });
            
            state.bills.splice(index, 1);
            saveState();
            renderBills(document.getElementById('bills-search').value);
            showToast('Bill deleted and stock restored.');
        }
    }
}

// --- Print & PDF Preview ---
let currentViewBill = null;

function viewBill(id) {
    const bill = state.bills.find(b => b.id === id);
    if(!bill) return;
    currentViewBill = bill;
    
    document.getElementById('print-bill-id').innerText = bill.id;
    document.getElementById('print-bill-date').innerText = new Date(bill.date).toISOString().split('T')[0];
    document.getElementById('print-cust-name').innerText = bill.customerName || 'Walk-in Customer';
    document.getElementById('print-cust-phone').innerText = bill.customerPhone || '';
    
    const tbody = document.getElementById('print-bill-items');
    tbody.innerHTML = '';
    
    bill.items.forEach(item => {
        tbody.innerHTML += `
            <tr class="text-slate-800">
                <td class="py-6 px-8 text-[32px] font-medium border-b border-slate-200">${item.name}</td>
                <td class="py-6 px-8 text-[32px] text-center border-b border-slate-200">${item.qty}</td>
                <td class="py-6 px-8 text-[32px] text-right border-b border-slate-200">${item.price.toFixed(2)}</td>
                <td class="py-6 px-8 text-[32px] font-bold text-right border-b border-slate-200">${item.total.toFixed(2)}</td>
            </tr>
        `;
    });
    
    document.getElementById('print-bill-subtotal').innerText = 'Rs ' + bill.subtotal.toFixed(2);
    
    const discRow = document.getElementById('print-discount-row');
    if(bill.discountAmount > 0) {
        discRow.classList.remove('hidden');
        document.getElementById('print-bill-discount').innerText = `- Rs ${bill.discountAmount.toFixed(2)} (${bill.discountPercentage}%)`;
    } else {
        discRow.classList.add('hidden');
    }
    
    document.getElementById('print-bill-total').innerText = 'Rs ' + bill.total.toFixed(2);
    
    const modal = document.getElementById('modal-bill');
    modal.classList.remove('pointer-events-none', 'opacity-0');
}

function printBill() {
    window.print();
}

function downloadPDF() {
    if(!currentViewBill) return;
    
    const element = document.getElementById('bill-canvas');
    // Save current transform to restore later
    const originalTransform = element.style.transform;
    
    // We want to render the canvas at scale(1) for high res PDF
    element.style.transform = 'scale(1)';
    
    // html2pdf options
    // A5 is 210 x 148 mm. 
    const opt = {
        margin:       0,
        filename:     `${currentViewBill.id}.pdf`,
        image:        { type: 'jpeg', quality: 1.0 },
        html2canvas:  { scale: 2, useCORS: true, logging: false },
        jsPDF:        { unit: 'mm', format: 'a5', orientation: 'landscape' }
    };
    
    html2pdf().set(opt).from(element).save().then(() => {
        // Restore transform (handled by CSS class usually, but just in case)
        element.style.transform = originalTransform || '';
        showToast('PDF Downloaded');
    });
}

// --- Utils ---
function closeModals() {
    document.getElementById('modal-item').classList.add('pointer-events-none', 'opacity-0');
    document.getElementById('modal-item-content').classList.add('scale-95');
    
    document.getElementById('modal-bill').classList.add('pointer-events-none', 'opacity-0');
    currentViewBill = null;
}

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    const msg = document.getElementById('toast-message');
    const icon = document.getElementById('toast-icon');
    
    msg.innerText = message;
    
    if(type === 'error') {
        icon.className = 'fas fa-exclamation-circle text-red-400 text-xl';
    } else {
        icon.className = 'fas fa-check-circle text-emerald-400 text-xl';
    }
    
    toast.classList.remove('translate-y-20', 'opacity-0');
    
    setTimeout(() => {
        toast.classList.add('translate-y-20', 'opacity-0');
    }, 3000);
}

// Boot
window.onload = initApp;
