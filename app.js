// --- Database Initialization (Dexie.js) ---
const db = new Dexie('ONEiPOS_DB');
db.version(1).stores({
    inventory: '++id, sku, category, brand, model, condition, cost, price, stock', 
    tradeins: '++id, date, customerName, category, brand, model, condition, quotedPrice, status',
    sales: '++id, date, totalCost, totalMargin, totalAmount, paymentMethod'
});
db.version(2).stores({
    sales: '++id, date, customerPhone, customerName, staffName, totalCost, totalMargin, totalAmount, paymentMethod',
    customers: '++id, phone, name'
});
db.version(3).stores({
    inout: '++id, date, staff, device, imei, model, storage, color, status'
});

// --- State Variables ---
let currentCart = [];
let currentCategoryFilter = 'All';

// --- Initialization ---
document.addEventListener('DOMContentLoaded', async () => {
    updateDateTime();
    setInterval(updateDateTime, 1000);
    
    // Setup Navigation
    setupNavigation();
    
    // Initialize Data
    await renderDashboard();
    await renderInventory();
    await renderTradeins();
    await renderSalesInventory();
    await renderInout();
    
    // Setup Search Listeners
    document.getElementById('inventorySearch').addEventListener('input', (e) => renderInventory(e.target.value));
    document.getElementById('salesSearchInput').addEventListener('input', (e) => renderSalesInventory(e.target.value));
    document.getElementById('salesCategoryFilter').addEventListener('change', (e) => {
        currentCategoryFilter = e.target.value;
        renderSalesInventory(document.getElementById('salesSearchInput').value);
    });
    
    // Load Receipt Settings
    const rsTitle = localStorage.getItem('rcptTitle') || 'ONEi';
    const rsSubtitle = localStorage.getItem('rcptSubtitle') || 'Pre-Owned POS';
    const rsFooter = localStorage.getItem('rcptFooter') || 'Thank you for your business!\nReturns accepted within 14 days with original receipt.';
    
    document.getElementById('setRcptTitle').value = rsTitle;
    document.getElementById('setRcptSubtitle').value = rsSubtitle;
    document.getElementById('setRcptFooter').value = rsFooter;
});

// --- UI Navigation ---
function setupNavigation() {
    const items = document.querySelectorAll('.sidebar-item[data-target]');
    const sections = document.querySelectorAll('.view-section');
    const title = document.getElementById('pageTitle');
    
    items.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const target = item.getAttribute('data-target');
            
            // Activate Sidebar Item
            items.forEach(i => i.classList.remove('active'));
            item.classList.add('active');
            
            // Switch Section
            sections.forEach(sec => sec.classList.remove('active'));
            document.getElementById(target).classList.add('active');
            
            // Update Title
            title.textContent = item.textContent.trim();
        });
    });
}

function openPOS() {
    const sections = document.querySelectorAll('.view-section');
    sections.forEach(sec => sec.classList.remove('active'));
    document.getElementById('sales').classList.add('active');
    document.getElementById('pageTitle').textContent = 'Retail Sales / POS';
    
    const items = document.querySelectorAll('.sidebar-item');
    items.forEach(i => i.classList.remove('active'));
}

function updateDateTime() {
    const now = new Date();
    const options = { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit' };
    document.getElementById('currentDateTime').textContent = now.toLocaleDateString('en-US', options);
}

// --- Modals ---
function openTradeinModal() {
    document.getElementById('tradeinModal').classList.remove('hidden');
    document.getElementById('tradeinForm').reset();
}

function openInventoryModal(id = null) {
    document.getElementById('inventoryModal').classList.remove('hidden');
    document.getElementById('inventoryForm').reset();
    document.getElementById('invId').value = '';
    document.getElementById('invModalTitle').textContent = 'Add Inventory Item';
    if(id) {
        // Load data if editing
        db.inventory.get(id).then(item => {
            document.getElementById('invId').value = item.id;
            document.getElementById('invModalTitle').textContent = 'Edit Inventory Item';
            document.getElementById('invSku').value = item.sku;
            document.getElementById('invCategory').value = item.category;
            document.getElementById('invBrand').value = item.brand;
            document.getElementById('invModel').value = item.model;
            document.getElementById('invCondition').value = item.condition;
            document.getElementById('invCost').value = item.cost;
            document.getElementById('invPrice').value = item.price;
            document.getElementById('invStock').value = item.stock;
        });
    } else {
        document.getElementById('invSku').value = 'SKU-' + Math.floor(100000 + Math.random() * 900000);
    }
}

function closeModal(id) {
    document.getElementById(id).classList.add('hidden');
}

// --- Dashboard Logic ---
async function renderDashboard() {
    const todayStr = new Date().toLocaleDateString();
    
    // Get Sales
    const allSales = await db.sales.toArray();
    let todaySales = 0;
    let todayMargin = 0;

    allSales.forEach(sale => {
        if(new Date(sale.date).toLocaleDateString() === todayStr) {
            todaySales += sale.totalAmount;
            todayMargin += sale.totalMargin;
        }
    });
    
    document.getElementById('metricSalesToday').textContent = `$${todaySales.toFixed(2)}`;
    document.getElementById('metricMarginToday').textContent = `$${todayMargin.toFixed(2)}`;
    
    const tradeins = await db.tradeins.toArray();
    document.getElementById('metricTradeins').textContent = tradeins.length;
    
    const inventory = await db.inventory.toArray();
    const totalItems = inventory.reduce((sum, item) => sum + parseInt(item.stock), 0);
    document.getElementById('metricInventory').textContent = totalItems;
    
    // Recent Sales Table
    const recentSales = allSales.sort((a,b) => b.id - a.id).slice(0, 5);
    const salesTbody = document.getElementById('recentSalesTableBody');
    if(recentSales.length > 0) {
        salesTbody.innerHTML = recentSales.map(s => `
            <tr class="border-b border-gray-100 last:border-0">
                <td class="py-3 font-mono text-gray-500">RCPT-${s.id.toString().padStart(5, '0')}</td>
                <td class="py-3 font-semibold text-gray-800">$${s.totalAmount.toFixed(2)}</td>
                <td class="py-3 text-secondary">+$${s.totalMargin.toFixed(2)}</td>
                <td class="py-3"><span class="px-2 py-1 bg-gray-100 rounded text-xs">${s.paymentMethod}</span></td>
            </tr>
        `).join('');
    }
    
    // Recent Tradeins Table
    const recentTi = tradeins.sort((a,b) => b.id - a.id).slice(0, 5);
    const tiTbody = document.getElementById('recentTradeinsTableBody');
    if(recentTi.length > 0) {
        tiTbody.innerHTML = recentTi.map(t => `
            <tr class="border-b border-gray-100 last:border-0">
                <td class="py-3 font-medium text-gray-800">${t.brand} ${t.model}</td>
                <td class="py-3 text-gray-600">${t.customerName}</td>
                <td class="py-3 text-primary font-bold">$${t.quotedPrice.toFixed(2)}</td>
            </tr>
        `).join('');
    }
}

// --- Tradein Logic ---
async function handleTradeinSubmit(e) {
    e.preventDefault();
    const tradein = {
        date: new Date().toISOString(),
        customerName: document.getElementById('tiCustomer').value,
        category: document.getElementById('tiCategory').value,
        brand: document.getElementById('tiBrand').value,
        model: document.getElementById('tiModel').value,
        condition: document.getElementById('tiCondition').value,
        quotedPrice: parseFloat(document.getElementById('tiPrice').value),
        status: 'Acquired'
    };
    
    await db.tradeins.add(tradein);
    
    // Add to inventory automatically as cost
    await db.inventory.add({
        sku: 'TI-' + Math.floor(1000 + Math.random() * 9000),
        category: tradein.category,
        brand: tradein.brand,
        model: tradein.model,
        condition: 'Used - ' + tradein.condition,
        cost: tradein.quotedPrice,
        price: tradein.quotedPrice * 1.5, // Suggest 50% markup
        stock: 1
    });

    closeModal('tradeinModal');
    renderTradeins();
    renderInventory();
    renderDashboard();
    renderSalesInventory();
}

async function renderTradeins() {
    const tradeins = await db.tradeins.toArray();
    const tbody = document.getElementById('tradeinsTableBody');
    
    if(tradeins.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" class="px-6 py-8 text-center text-gray-500 italic">No trade-ins recorded yet.</td></tr>`;
        return;
    }
    
    tbody.innerHTML = tradeins.sort((a,b) => b.id - a.id).map(t => `
        <tr class="bg-white border-b hover:bg-gray-50">
            <td class="px-6 py-4">${new Date(t.date).toLocaleDateString()}</td>
            <td class="px-6 py-4 font-medium text-gray-900">${t.customerName}</td>
            <td class="px-6 py-4 font-medium">${t.brand} ${t.model}</td>
            <td class="px-6 py-4">${t.category}</td>
            <td class="px-6 py-4"><span class="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-lg text-xs font-semibold">${t.condition}</span></td>
            <td class="px-6 py-4 text-gray-800 font-bold">$${t.quotedPrice.toFixed(2)}</td>
            <td class="px-6 py-4"><span class="px-2 py-1 bg-green-100 text-green-800 rounded-lg text-xs font-semibold">${t.status}</span></td>
            <td class="px-6 py-4"><button onclick="deleteTradein(${t.id})" class="text-red-500 hover:text-red-700 transition"><i class="fas fa-trash"></i></button></td>
        </tr>
    `).join('');
}

async function deleteTradein(id) {
    if(confirm('Are you sure you want to delete this trade-in record?')) {
        await db.tradeins.delete(id);
        renderTradeins();
        renderDashboard();
    }
}

// --- Inventory Logic ---
async function handleInventorySubmit(e) {
    e.preventDefault();
    const invId = document.getElementById('invId').value;
    
    const item = {
        sku: document.getElementById('invSku').value,
        category: document.getElementById('invCategory').value,
        brand: document.getElementById('invBrand').value,
        model: document.getElementById('invModel').value,
        condition: document.getElementById('invCondition').value,
        cost: parseFloat(document.getElementById('invCost').value),
        price: parseFloat(document.getElementById('invPrice').value),
        stock: parseInt(document.getElementById('invStock').value)
    };
    
    if(invId) {
        await db.inventory.update(parseInt(invId), item);
    } else {
        await db.inventory.add(item);
    }
    
    closeModal('inventoryModal');
    renderInventory();
    renderDashboard();
    renderSalesInventory();
}

async function renderInventory(query = '') {
    let inventory = await db.inventory.toArray();
    
    if(query) {
        query = query.toLowerCase();
        inventory = inventory.filter(i => 
            i.sku.toLowerCase().includes(query) || 
            i.brand.toLowerCase().includes(query) || 
            i.model.toLowerCase().includes(query)
        );
    }
    
    const tbody = document.getElementById('inventoryTableBody');
    if(inventory.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" class="px-6 py-8 text-center text-gray-500 italic">No inventory found. Add items to get started.</td></tr>`;
        return;
    }
    
    tbody.innerHTML = inventory.sort((a,b) => b.id - a.id).map(i => `
        <tr class="bg-white border-b hover:bg-gray-50 ${i.stock <= 0 ? 'opacity-60 bg-red-50' : ''}">
            <td class="px-6 py-4 font-mono text-gray-500">${i.sku}</td>
            <td class="px-6 py-4"><div class="font-bold text-gray-900">${i.brand}</div><div class="text-xs text-gray-500">${i.model}</div></td>
            <td class="px-6 py-4">${i.category}</td>
            <td class="px-6 py-4"><span class="px-2 py-1 bg-gray-100 text-gray-700 rounded-lg text-xs font-semibold">${i.condition}</span></td>
            <td class="px-6 py-4">$${i.cost.toFixed(2)}</td>
            <td class="px-6 py-4 font-bold text-gray-800">$${i.price.toFixed(2)}</td>
            <td class="px-6 py-4 font-bold ${i.stock <= 0 ? 'text-red-600' : 'text-primary'}">${i.stock}</td>
            <td class="px-6 py-4 w-24">
                <button onclick="openInventoryModal(${i.id})" class="text-blue-500 hover:text-blue-700 mr-2"><i class="fas fa-edit"></i></button>
                <button onclick="deleteInventory(${i.id})" class="text-red-500 hover:text-red-700"><i class="fas fa-trash"></i></button>
            </td>
        </tr>
    `).join('');
}

async function deleteInventory(id) {
    if(confirm('Delete this item from inventory permanently?')) {
        await db.inventory.delete(id);
        renderInventory();
        renderDashboard();
        renderSalesInventory();
    }
}

// --- Sales logic (Cart) ---
async function renderSalesInventory(query = '') {
    let inventory = await db.inventory.toArray();
    
    // Filter stock > 0
    inventory = inventory.filter(i => i.stock > 0);
    
    if(currentCategoryFilter !== 'All') {
        inventory = inventory.filter(i => i.category === currentCategoryFilter);
    }
    
    if(query) {
        query = query.toLowerCase();
        inventory = inventory.filter(i => 
            i.sku.toLowerCase().includes(query) || 
            i.brand.toLowerCase().includes(query) || 
            i.model.toLowerCase().includes(query)
        );
    }
    
    const grid = document.getElementById('salesInventoryGrid');
    if(inventory.length === 0) {
        grid.innerHTML = `<div class="col-span-1 md:col-span-2 lg:col-span-3 text-center py-10 text-gray-400 italic bg-white rounded-xl">No items available for sale matching your criteria.</div>`;
        return;
    }
    
    grid.innerHTML = inventory.map(i => {
        // Icon logic
        let icon = 'fa-box';
        if(i.category === 'Pre-Owned iPhone') icon = 'fa-mobile';
        if(i.category === 'Brand New iPhone') icon = 'fa-mobile-alt';
        if(i.category === 'Android') icon = 'fa-robot';
        if(i.category === 'Gaming, Dyson and Sounds') icon = 'fa-gamepad';

        return `
        <div onclick='addToCart(${JSON.stringify(i).replace(/'/g, "&#39;")})' class="bg-white border border-gray-100 p-4 rounded-xl cursor-pointer hover:shadow-lg transition hover:border-primary group">
            <div class="flex justify-between items-start mb-2">
                <div class="w-10 h-10 rounded-full bg-blue-50 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-white transition"><i class="fas ${icon}"></i></div>
                <span class="text-xs font-semibold px-2 py-1 bg-gray-100 text-gray-600 rounded-md">${i.stock} in stock</span>
            </div>
            <div class="text-gray-900 font-bold truncate">${i.brand}</div>
            <div class="text-sm text-gray-600 truncate mb-3">${i.model}</div>
            <div class="flex justify-between items-center mt-auto border-t pt-2">
                <span class="text-xs text-gray-400 font-mono">${i.sku}</span>
                <span class="font-bold text-lg text-primary">$${i.price.toFixed(2)}</span>
            </div>
        </div>
    `}).join('');
}

function addToCart(item) {
    // Check stock limit in cart
    const existing = currentCart.find(c => c.id === item.id);
    if(existing && existing.qty >= item.stock) {
        alert('Cannot add more than available stock.');
        return;
    }
    
    if(existing) {
        existing.qty += 1;
    } else {
        currentCart.push({ ...item, qty: 1 });
    }
    renderCart();
}

function removeFromCart(index) {
    currentCart.splice(index, 1);
    renderCart();
}

function renderCart() {
    const container = document.getElementById('cartItems');
    if(currentCart.length === 0) {
        container.innerHTML = '<div class="text-center py-10 text-gray-400 italic border-2 border-dashed border-gray-200 rounded-xl m-2">Cart is empty. Select items to sell.</div>';
        document.getElementById('cartSubtotal').textContent = '$0.00';
        document.getElementById('cartTax').textContent = '$0.00';
        document.getElementById('cartTotal').textContent = '$0.00';
        return;
    }
    
    let subtotal = 0;
    container.innerHTML = currentCart.map((item, index) => {
        const itemTotal = item.price * item.qty;
        subtotal += itemTotal;
        return `
            <div class="flex justify-between items-center p-3 bg-white border border-gray-100 rounded-lg shadow-sm">
                <div class="flex-1 truncate pr-2">
                    <div class="font-bold text-gray-800 text-sm truncate">${item.brand} ${item.model}</div>
                    <div class="text-xs text-gray-500 font-mono">${item.sku}</div>
                </div>
                <div class="flex items-center space-x-3">
                    <span class="text-sm font-semibold px-2 bg-gray-100 rounded">x${item.qty}</span>
                    <span class="font-bold text-primary w-16 text-right">$${itemTotal.toFixed(2)}</span>
                    <button onclick="removeFromCart(${index})" class="text-red-400 hover:text-red-600 ml-2"><i class="fas fa-times-circle"></i></button>
                </div>
            </div>
        `;
    }).join('');
    
    const tax = 0; // Tax is 0 as per simplified initial setup
    const total = subtotal + tax;
    
    document.getElementById('cartSubtotal').textContent = `$${subtotal.toFixed(2)}`;
    document.getElementById('cartTax').textContent = `$${tax.toFixed(2)}`;
    document.getElementById('cartTotal').textContent = `$${total.toFixed(2)}`;
}

function clearCart() {
    currentCart = [];
    renderCart();
}

// --- Customer Logic ---
async function lookupCustomer() {
    const phone = document.getElementById('billPhone').value.trim();
    if(phone.length >= 7) {
        const customer = await db.customers.where('phone').equals(phone).first();
        if(customer) {
            document.getElementById('billName').value = customer.name;
            const nameField = document.getElementById('billName');
            nameField.classList.add('bg-green-50');
            setTimeout(() => nameField.classList.remove('bg-green-50'), 1000);
        }
    }
}

async function checkout(method) {
    if(currentCart.length === 0) {
        alert("Cart is empty!");
        return;
    }
    
    // Billing Details
    const billPhone = document.getElementById('billPhone').value.trim();
    const billName = document.getElementById('billName').value.trim();
    const billStaff = document.getElementById('billStaff').value.trim();
    
    if(!billPhone || !billName || !billStaff) {
        alert("Please fill in Customer Phone, Customer Name, and Staff Name before checking out.");
        return;
    }
    
    let totalAmount = 0;
    let totalCost = 0;
    const itemsSold = [];
    
    for(const item of currentCart) {
        totalAmount += (item.price * item.qty);
        totalCost += (item.cost * item.qty);
        itemsSold.push({ sku: item.sku, name: `${item.brand} ${item.model}`, price: item.price, qty: item.qty });
        
        // Deduct Inventory
        const dbItem = await db.inventory.get(item.id);
        if(dbItem) {
            await db.inventory.update(item.id, { stock: dbItem.stock - item.qty });
        }
    }
    
    const margin = totalAmount - totalCost;
    
    const saleId = await db.sales.add({
        date: new Date().toISOString(),
        customerPhone: billPhone,
        customerName: billName,
        staffName: billStaff,
        items: itemsSold,
        totalCost: totalCost,
        totalMargin: margin,
        totalAmount: totalAmount,
        paymentMethod: method
    });
    
    // Handle Customer Record
    const existingCust = await db.customers.where('phone').equals(billPhone).first();
    if(!existingCust) {
        await db.customers.add({ phone: billPhone, name: billName });
    } else if (existingCust.name !== billName) {
        await db.customers.update(existingCust.id, { name: billName });
    }
    
    // Show Receipt
    showReceipt(saleId, itemsSold, totalAmount, method, { phone: billPhone, name: billName, staff: billStaff });
    
    // Clear & Update UI
    clearCart();
    document.getElementById('billPhone').value = '';
    document.getElementById('billName').value = '';
    // Let billStaff persist for convenience
    renderSalesInventory();
    renderInventory();
    renderDashboard();
}

function showReceipt(saleId, items, total, method, customerData = null) {
    const rcptModal = document.getElementById('receiptModal');
    
    const storeTitle = localStorage.getItem('rcptTitle') || 'ONEi';
    const storeSub = localStorage.getItem('rcptSubtitle') || 'Pre-Owned POS';
    const storeFooter = localStorage.getItem('rcptFooter') || 'Thank you for your business!\nReturns accepted within 14 days with original receipt.';
    
    document.getElementById('rcptStoreName').textContent = storeTitle;
    document.getElementById('rcptStoreSubtitle').textContent = storeSub;
    document.getElementById('rcptStoreFooter').textContent = storeFooter;

    document.getElementById('rcptDate').textContent = new Date().toLocaleString();
    document.getElementById('rcptId').textContent = `Receipt #: RCPT-${saleId.toString().padStart(6, '0')}`;
    
    if (customerData) {
        document.getElementById('rcptCustomerInfo').classList.remove('hidden');
        document.getElementById('rcptCustomerInfo').classList.add('block');
        document.getElementById('rcptCustName').textContent = customerData.name;
        document.getElementById('rcptCustPhone').textContent = customerData.phone;
        document.getElementById('rcptStaff').textContent = customerData.staff;
    } else {
        document.getElementById('rcptCustomerInfo').classList.add('hidden');
        document.getElementById('rcptCustomerInfo').classList.remove('block');
    }
    
    document.getElementById('rcptItems').innerHTML = items.map(i => `
        <div class="flex justify-between mb-1">
            <div class="truncate pr-2">${i.qty}x ${i.name}</div>
            <div>$${(i.price * i.qty).toFixed(2)}</div>
        </div>
    `).join('');
    
    document.getElementById('rcptSubtotal').textContent = `$${total.toFixed(2)}`;
    document.getElementById('rcptTotal').textContent = `$${total.toFixed(2)}`;
    document.getElementById('rcptMethod').textContent = method;
    
    rcptModal.classList.remove('hidden');
}

// --- Data Settings ---
async function exportData() {
    const inventory = await db.inventory.toArray();
    const tradeins = await db.tradeins.toArray();
    const sales = await db.sales.toArray();
    const customers = await db.customers.toArray();
    const inout = await db.inout.toArray();
    
    const data = {
        version: "3.0",
        exportDate: new Date().toISOString(),
        inventory,
        tradeins,
        sales,
        customers,
        inout
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ONEi_POS_Backup_${new Date().getTime()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
}

function importData(e) {
    const file = e.target.files[0];
    if(!file) return;
    
    const reader = new FileReader();
    reader.onload = async (event) => {
        try {
            const data = JSON.parse(event.target.result);
            if(confirm('Are you sure you want to restore this backup? Current data will be completely wiped and replaced.')) {
                await db.inventory.clear();
                await db.tradeins.clear();
                await db.sales.clear();
                await db.customers.clear();
                await db.inout.clear();
                
                if(data.inventory) await db.inventory.bulkAdd(data.inventory);
                if(data.tradeins) await db.tradeins.bulkAdd(data.tradeins);
                if(data.sales) await db.sales.bulkAdd(data.sales);
                if(data.customers) await db.customers.bulkAdd(data.customers);
                if(data.inout) await db.inout.bulkAdd(data.inout);
                
                alert('Data Restored Successfully!');
                location.reload();
            }
        } catch(err) {
            alert('Invalid backup file formatting.');
            console.error(err);
        }
    };
    reader.readAsText(file);
    e.target.value = ''; // Reset file input
}

// --- In/Out Logic ---
async function handleInoutSubmit(e) {
    e.preventDefault();
    const staff = document.getElementById('ioStaff').value.trim();
    const device = document.getElementById('ioDevice').value.trim();
    const imei = document.getElementById('ioImei').value.trim();
    const model = document.getElementById('ioModel').value.trim();
    const storage = document.getElementById('ioStorage').value.trim();
    const color = document.getElementById('ioColor').value.trim();
    
    await db.inout.add({
        date: new Date().toISOString(),
        staff,
        device,
        imei,
        model,
        storage,
        color,
        status: 'Pending'
    });
    
    document.getElementById('ioImei').value = '';
    document.getElementById('ioModel').value = '';
    document.getElementById('ioStorage').value = '';
    document.getElementById('ioColor').value = '';
    document.getElementById('ioImei').focus(); // Ready for next scan
    
    renderInout();
}

async function renderInout() {
    const logs = await db.inout.reverse().toArray();
    const tbody = document.getElementById('inoutTableBody');
    if(logs.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="text-center py-6 text-gray-400 italic bg-white">No device transit logs found. Scan a device to track it.</td></tr>`;
        return;
    }
    
    tbody.innerHTML = logs.map(l => {
        const d = new Date(l.date).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' });
        
        let statusBadge = `<span class="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-lg text-xs font-bold border border-yellow-200">Pending</span>`;
        if (l.status === 'In') statusBadge = `<span class="px-3 py-1 bg-green-100 text-green-700 rounded-lg text-xs font-bold border border-green-200"><i class="fas fa-arrow-down mr-1"></i> IN</span>`;
        if (l.status === 'Out') statusBadge = `<span class="px-3 py-1 bg-red-100 text-red-700 rounded-lg text-xs font-bold border border-red-200"><i class="fas fa-arrow-up mr-1"></i> OUT</span>`;
        
        return `
        <tr class="border-b bg-white hover:bg-gray-50 transition">
            <td class="px-4 py-3 whitespace-nowrap text-xs text-gray-500">${d}</td>
            <td class="px-4 py-3 font-semibold text-gray-800">${l.staff}</td>
            <td class="px-4 py-3">
                <div class="font-bold text-gray-800">${l.device}</div>
                <div class="text-xs text-gray-500">${l.model}</div>
            </td>
            <td class="px-4 py-3 font-mono text-xs">${l.imei}</td>
            <td class="px-4 py-3 text-xs text-gray-600">${l.storage} | ${l.color}</td>
            <td class="px-4 py-3">${statusBadge}</td>
            <td class="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                ${l.status === 'Pending' ? `
                    <button onclick="updateInoutStatus(${l.id}, 'In')" class="px-4 py-1.5 bg-green-500 text-white rounded-lg shadow-md text-xs font-bold hover:bg-green-600 transition"><i class="fas fa-arrow-down mr-1"></i> IN</button>
                    <button onclick="updateInoutStatus(${l.id}, 'Out')" class="px-4 py-1.5 bg-red-500 text-white rounded-lg shadow-md text-xs font-bold hover:bg-red-600 transition"><i class="fas fa-arrow-up mr-1"></i> OUT</button>
                ` : `<button onclick="deleteInout(${l.id})" class="text-red-400 hover:text-red-600 text-lg" title="Delete Log"><i class="fas fa-trash-alt"></i></button>`}
            </td>
        </tr>`;
    }).join('');
}

async function updateInoutStatus(id, newStatus) {
    await db.inout.update(id, {
        status: newStatus,
        date: new Date().toISOString()
    });
    renderInout();
}

async function deleteInout(id) {
    if(confirm('Delete this transit log record forever?')) {
        await db.inout.delete(id);
        renderInout();
    }
}

// --- Invoice Editor Logic ---
async function loadInvoiceForEdit() {
    const rawId = document.getElementById('editInvoiceId').value.trim();
    if(!rawId) {
        alert("Please enter a valid Receipt ID.");
        return;
    }
    const saleId = parseInt(rawId);
    const sale = await db.sales.get(saleId);
    if(!sale) {
        alert(`Invoice RCPT-${saleId.toString().padStart(6, '0')} not found!`);
        return;
    }
    
    document.getElementById('eiId').value = sale.id;
    document.getElementById('eiPhone').value = sale.customerPhone || '';
    document.getElementById('eiName').value = sale.customerName || '';
    document.getElementById('eiStaff').value = sale.staffName || '';
    document.getElementById('eiTotal').value = sale.totalAmount.toFixed(2);
    document.getElementById('eiMethod').value = sale.paymentMethod;
    
    document.getElementById('editInvTitle').textContent = `Edit Invoice (RCPT-${sale.id.toString().padStart(6, '0')})`;
    document.getElementById('editInvoiceModal').classList.remove('hidden');
}

async function saveEditedInvoice(e) {
    e.preventDefault();
    const id = parseInt(document.getElementById('eiId').value);
    
    const updatedData = {
        customerPhone: document.getElementById('eiPhone').value,
        customerName: document.getElementById('eiName').value,
        staffName: document.getElementById('eiStaff').value,
        totalAmount: parseFloat(document.getElementById('eiTotal').value),
        paymentMethod: document.getElementById('eiMethod').value
    };
    
    try {
        await db.sales.update(id, updatedData);
        alert(`Invoice RCPT-${id.toString().padStart(6, '0')} updated successfully!`);
        closeModal('editInvoiceModal');
        renderDashboard(); // Refresh today's metrics
    } catch(err) {
        console.error(err);
        alert("Failed to update invoice.");
    }
}

function saveReceiptSettings() {
    const title = document.getElementById('setRcptTitle').value.trim() || 'ONEi';
    const sub = document.getElementById('setRcptSubtitle').value.trim() || 'Pre-Owned POS';
    const footer = document.getElementById('setRcptFooter').value.trim() || 'Thank you for your business!\nReturns accepted within 14 days with original receipt.';
    
    localStorage.setItem('rcptTitle', title);
    localStorage.setItem('rcptSubtitle', sub);
    localStorage.setItem('rcptFooter', footer);
    
    alert('Receipt Templates saved successfully!');
}

async function wipeDatabase() {
    if(confirm('WARNING: THIS WILL DELETE ALL INVENTORY, TRADE-INS, AND SALES RECORDS FOREVER. Are you 100% sure?')) {
        await db.inventory.clear();
        await db.tradeins.clear();
        await db.sales.clear();
        await db.customers.clear();
        await db.inout.clear();
        alert('All database records cleared.');
        location.reload();
    }
}

// --- Login Logic ---
function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('loginUsername').value;
    const passcode = document.getElementById('loginPasscode').value;
    const errorMsg = document.getElementById('loginError');
    const loginInput = document.getElementById('loginPasscode');
    
    if (username === 'admin' && passcode === 'ramaaz123') {
        errorMsg.classList.add('hidden');
        
        // Hide Login Screen
        const loginScreen = document.getElementById('loginScreen');
        loginScreen.classList.add('opacity-0');
        loginScreen.classList.add('pointer-events-none');
        
        setTimeout(() => {
            loginScreen.classList.add('hidden');
        }, 500);
        
        // Show App Wrapper
        const appWrapper = document.getElementById('appWrapper');
        appWrapper.classList.remove('opacity-0');
        appWrapper.classList.remove('pointer-events-none');
        
    } else {
        errorMsg.classList.remove('hidden');
        loginInput.value = '';
        loginInput.focus();
        
        // Shake animation effect for invalid try
        const loginBox = loginInput.closest('.bg-white');
        loginBox.classList.add('translate-x-2');
        setTimeout(() => loginBox.classList.remove('translate-x-2'), 100);
        setTimeout(() => loginBox.classList.add('-translate-x-2'), 200);
        setTimeout(() => loginBox.classList.remove('-translate-x-2'), 300);
    }
}
