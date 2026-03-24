# 📦 ONEi POS System – Full Technical & Business Specifications

## 1. 🏪 Business Overview
* **Business Name:** ONEi
* **Type:** Mobile Phone Retail Store
* **Model:** Retail sales sourced from Wholesalers and Trade-ins.
* **Scope:** Single-branch standalone system (Local-first).

---

## 2. 🏬 Store Sections
All inventory must be categorized into one of these four sections:
1.  **Pre-Owned iPhone**
2.  **Brand New iPhone**
3.  **Android**
4.  **Gaming, Dyson & Sounds**

---

## 3. 🎯 Core Objectives
* Replace manual notebook tracking with a digital barcode system.
* Track unique **IMEI** numbers for every single device (1 Product = 1 IMEI).
* Manage stock via **IN/OUT** status.
* Automate customer history, receipts, and WhatsApp-based communication.
* Support a secure Return/Refund workflow.

---

## 4. 🧠 Tech Stack
* **Language:** HTML5, JavaScript (ES6+)
* **Styling:** CSS3, Tailwind CSS (for modern, responsive UI)
* **Database:** Dexie.js (Wrapper for IndexedDB) — No backend/server required.
* **Libraries:** `jsbarcode` (Code 128), `html5-qrcode` (Scanning).

---

## 5. 🗄️ Database Design (Dexie.js)

### Table: `products`
* `id` (auto-increment)
* `code` (unique barcode identifier, starts at 1001)
* `product_name`, `model_storage`, `imei` (unique)
* `category`, `price`, `status` (IN / OUT)
* `date_added`, `staff_name`

### Table: `sales`
* `id`, `product_code`, `imei`, `product_name`, `price`
* `sold_date`, `sold_by`
* `customer_name`, `customer_phone`, `customer_address`

### Table: `returns`
* `id`, `product_code`, `imei`, `return_date`, `reason`, `handled_by`

### Table: `users`
* `id`, `username`, `password`, `role` (Admin/Staff)
* *Default Users:* Admin (`ramaaz123`), Staff (`kandy123`).

---

## 6. 🔐 Authentication & Roles
* **Login System:** Required access; sessions stored in `localStorage`.
* **Admin Role:** Full system control (Add/Edit/Delete).
* **Staff Role:** Limited access (No deletion of records).

---

## 7. 📦 Inventory & Barcode Workflow
### Add Product Page
* **Fields:** Name, Model/Storage, IMEI, Category, Price.
* **Auto-Logic:** Generate unique code (1001+), set status to "IN", capture staff name.
* **Barcode:** Generate **Code 128** visually.
* **Print:** Option to print a sticker containing: ONEi Name, Product Name, Barcode, and Code.

### Scan System
* Uses camera via `html5-qrcode`.
* Scanning redirects to: `product.html?code=XXXX`.

### Product Details Page
* Display full info including **Bold IMEI** and current Status.
* Action Buttons: **"Sell"** and **"Return"**.

---

## 8. 💰 Sales & Receipt Module
### Customer Sales
* Clicking "Sell" opens a modal.
* **Required:** Customer Name, Phone Number.
* **Optional:** Address.

### Transaction Logic
* Status changes from **IN** to **OUT**.
* Record is written to the `sales` table.
* Generate a digital receipt grouped by store section.

### WhatsApp Integration
* **"Send via WhatsApp" Button:** Opens `https://wa.me/` link.
* **Message Format:** *"Thank you for your purchase from ONEi! Product: [Name], IMEI: [IMEI], Price: [Price]. Customer: [Name], Date: [Date]. - ONEi"*

---

## 9. 📊 Advanced Features
### Dashboard
* Visual summary: Total Stock, Total Sold, Revenue, Category Breakdown.

### Customer History
* Search by Phone Number to display all previous purchases, IMEIs, and dates.

### Return / Refund System
* Update product status back to **IN**.
* Log the reason and staff name in the `returns` table.
* (Optional) Mark item as "Returned Item" for transparency.

---

## 10. 🎨 UI/UX Design (StoreMate Style)
* **Layout:** Sidebar (Left), Topbar (User info), Main Content (Cards).
* **Sidebar Links:** Dashboard, Add Product, Scan, Inventory, Customer History.
* **Colors:**
    * Primary: `#0F172A` (Slate)
    * Accent: `#3B82F6` (Blue)
    * Success: `#22C55E` (Green for "IN")
    * Danger: `#EF4444` (Red for "OUT")
* **Mobile:** 100% responsive with large, touch-friendly buttons.

---

## 📌 Footer
**Developed by Ramaaz Fazlan**