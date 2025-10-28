// API Base URL - Change this to your FastAPI backend URL
const API_BASE_URL = 'https://inventory-xtlc.onrender.com';

// Global state
let currentEditingId = null;

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initDarkMode();
    
    // Add click handler to header refresh button
    const headerRefreshButton = document.querySelector('header button');
    if (headerRefreshButton && headerRefreshButton.textContent.includes('Refresh Data')) {
        headerRefreshButton.onclick = loadData;
    }
    
    // Pre-load dropdowns first
    Promise.all([
        loadCategoriesForSelect(),
        loadSuppliersForSelect()
    ]).then(() => {
        // Then load the rest of the data
        loadData();
    }).catch(error => {
        console.error('Error initializing dropdowns:', error);
        loadData(); // Still try to load data even if dropdowns fail
    });
});

// Dark Mode functionality
function toggleDarkMode() {
    const html = document.documentElement;
    const icon = document.getElementById('dark-mode-icon');
    
    if (html.classList.contains('dark')) {
        // Switch to light mode
        html.classList.remove('dark');
        icon.classList.remove('fa-sun');
        icon.classList.add('fa-moon');
        localStorage.setItem('darkMode', 'false');
        console.log('Switched to light mode');
    } else {
        // Switch to dark mode
        html.classList.add('dark');
        icon.classList.remove('fa-moon');
        icon.classList.add('fa-sun');
        localStorage.setItem('darkMode', 'true');
        console.log('Switched to dark mode');
    }
}

// Initialize dark mode based on user preference
function initDarkMode() {
    const savedDarkMode = localStorage.getItem('darkMode');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const icon = document.getElementById('dark-mode-icon');
    
    if (savedDarkMode === 'true' || (savedDarkMode === null && prefersDark)) {
        document.documentElement.classList.add('dark');
        if (icon) {
            icon.classList.remove('fa-moon');
            icon.classList.add('fa-sun');
        }
        console.log('Initialized dark mode');
    } else {
        document.documentElement.classList.remove('dark');
        if (icon) {
            icon.classList.remove('fa-sun');
            icon.classList.add('fa-moon');
        }
        console.log('Initialized light mode');
    }
}

// Navigation functions
function showSection(sectionName) {
    // Hide all sections
    document.querySelectorAll('.section').forEach(section => {
        section.classList.remove('active');
    });
    
    // Show selected section
    document.getElementById(`${sectionName}-section`).classList.add('active');
    
    // Update page title
    const titles = {
        'dashboard': 'Dashboard',
        'products': 'Products Management',
        'categories': 'Categories Management',
        'suppliers': 'Suppliers Management'
    };
    document.getElementById('page-title').textContent = titles[sectionName];
    
    // Update active nav item
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    event.target.classList.add('active');
}

// Modal functions
function openModal(type) {
    document.getElementById(`${type}-modal`).classList.remove('hidden');
    currentEditingId = null;
    
    // Only reset form if we're not editing
    if (!currentEditingId) {
        document.getElementById(`${type}-form`).reset();
        document.getElementById(`${type}-modal-title`).textContent = `Add New ${type.charAt(0).toUpperCase() + type.slice(1)}`;
    }
}

function closeModal(type) {
    document.getElementById(`${type}-modal`).classList.add('hidden');
    currentEditingId = null;
}

// Loading state management
function setLoadingState(button, isLoading, loadingText = 'Loading...') {
    if (isLoading) {
        button.disabled = true;
        const originalHTML = button.innerHTML;
        button.setAttribute('data-original-html', originalHTML);
        button.innerHTML = `<i class="fas fa-spinner fa-spin mr-2"></i>${loadingText}`;
    } else {
        button.disabled = false;
        const originalHTML = button.getAttribute('data-original-html');
        if (originalHTML) {
            button.innerHTML = originalHTML;
        }
    }
}

async function loadData() {
    // Get both refresh buttons more specifically
    const headerRefreshButton = document.querySelector('header .bg-blue-600');
    const dashboardRefreshButton = document.querySelector('#dashboard-section .bg-gray-50');
    
    console.log('Header button found:', !!headerRefreshButton);
    console.log('Dashboard button found:', !!dashboardRefreshButton);
    
    // Store original states
    const headerOriginal = headerRefreshButton ? headerRefreshButton.innerHTML : null;
    const dashboardOriginal = dashboardRefreshButton ? dashboardRefreshButton.innerHTML : null;
    
    // Set loading states
    if (headerRefreshButton) {
        headerRefreshButton.disabled = true;
        headerRefreshButton.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Refreshing...';
    }
    
    if (dashboardRefreshButton) {
        dashboardRefreshButton.disabled = true;
        dashboardRefreshButton.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Refreshing...';
    }
    
    try {
        await Promise.all([
            loadProducts(),
            loadCategories(),
            loadSuppliers()
        ]);
        updateDashboard();
        showNotification('Data refreshed successfully!', 'success');
    } catch (error) {
        console.error('Error loading data:', error);
        showNotification('Error loading data', 'error');
    } finally {
        // Reset button states
        if (headerRefreshButton && headerOriginal) {
            headerRefreshButton.disabled = false;
            headerRefreshButton.innerHTML = headerOriginal;
        }
        
        if (dashboardRefreshButton && dashboardOriginal) {
            dashboardRefreshButton.disabled = false;
            dashboardRefreshButton.innerHTML = dashboardOriginal;
        }
    }
}
async function loadProducts() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/products`);
        const products = await response.json();
        
        const tbody = document.getElementById('products-table');
        tbody.innerHTML = '';
        
        products.forEach(product => {
            const row = document.createElement('tr');
            row.className = 'hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors';
            row.innerHTML = `
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">${product.id}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">${product.name}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">${product.sku}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">ksh ${product.price}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm ${product.stock_quantity <= product.reorder_level ? 'text-red-600 dark:text-red-400 font-semibold' : 'text-gray-900 dark:text-white'}">
                    ${product.stock_quantity}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">${product.category?.name || 'N/A'}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">${product.supplier?.name || 'N/A'}</td>
                <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button onclick="editProduct(${product.id})" class="text-blue-600 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300 mr-4">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button onclick="deleteProduct(${product.id})" class="text-red-600 dark:text-red-400 hover:text-red-900 dark:hover:text-red-300">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        });
    } catch (error) {
        console.error('Error loading products:', error);
        showNotification('Error loading products', 'error');
    }
}

async function loadCategories() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/categories`);
        const categories = await response.json();
        
        const tbody = document.getElementById('categories-table');
        tbody.innerHTML = '';
        
        categories.forEach(category => {
            const row = document.createElement('tr');
            row.className = 'hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors';
            row.innerHTML = `
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">${category.id}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">${category.name}</td>
                <td class="px-6 py-4 text-sm text-gray-500 dark:text-gray-300">${category.description || 'No description'}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">${category.products?.length || 0}</td>
                <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button onclick="editCategory(${category.id})" class="text-green-600 dark:text-green-400 hover:text-green-900 dark:hover:text-green-300 mr-4">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button onclick="deleteCategory(${category.id})" class="text-red-600 dark:text-red-400 hover:text-red-900 dark:hover:text-red-300">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        });
    } catch (error) {
        console.error('Error loading categories:', error);
        showNotification('Error loading categories', 'error');
    }
}

async function loadSuppliers() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/suppliers`);
        const suppliers = await response.json();
        
        const tbody = document.getElementById('suppliers-table');
        tbody.innerHTML = '';
        
        suppliers.forEach(supplier => {
            const row = document.createElement('tr');
            row.className = 'hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors';
            row.innerHTML = `
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">${supplier.id}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">${supplier.name}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">${supplier.contact_person || 'N/A'}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">${supplier.email || 'N/A'}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">${supplier.phone || 'N/A'}</td>
                <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button onclick="editSupplier(${supplier.id})" class="text-purple-600 dark:text-purple-400 hover:text-purple-900 dark:hover:text-purple-300 mr-4">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button onclick="deleteSupplier(${supplier.id})" class="text-red-600 dark:text-red-400 hover:text-red-900 dark:hover:text-red-300">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        });
    } catch (error) {
        console.error('Error loading suppliers:', error);
        showNotification('Error loading suppliers', 'error');
    }
}

async function loadCategoriesForSelect() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/categories`);
        const categories = await response.json();
        
        const select = document.getElementById('product-category');
        const currentValue = select.value; // Save current value
        
        select.innerHTML = '<option value="">Select Category</option>';
        
        categories.forEach(category => {
            const option = document.createElement('option');
            option.value = category.id;
            option.textContent = category.name;
            select.appendChild(option);
        });
        
        // Restore value if it exists
        if (currentValue) {
            select.value = currentValue;
        }
        
        console.log('📋 Categories dropdown loaded with', categories.length, 'options');
    } catch (error) {
        console.error('Error loading categories for select:', error);
    }
}

async function loadSuppliersForSelect() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/suppliers`);
        const suppliers = await response.json();
        
        const select = document.getElementById('product-supplier');
        const currentValue = select.value; // Save current value
        
        select.innerHTML = '<option value="">Select Supplier</option>';
        
        suppliers.forEach(supplier => {
            const option = document.createElement('option');
            option.value = supplier.id;
            option.textContent = supplier.name;
            select.appendChild(option);
        });
        
        // Restore value if it exists
        if (currentValue) {
            select.value = currentValue;
        }
        
        console.log('📋 Suppliers dropdown loaded with', suppliers.length, 'options');
    } catch (error) {
        console.error('Error loading suppliers for select:', error);
    }
}

// Form handlers
async function handleProductSubmit(event) {
    event.preventDefault();
    
    const submitButton = event.target.querySelector('button[type="submit"]');
    setLoadingState(submitButton, true, 'Saving Product...');
    
    const formData = {
        name: document.getElementById('product-name').value,
        description: document.getElementById('product-description').value,
        sku: document.getElementById('product-sku').value,
        price: parseFloat(document.getElementById('product-price').value),
        stock_quantity: parseInt(document.getElementById('product-stock').value),
        reorder_level: parseInt(document.getElementById('product-reorder').value),
        category_id: document.getElementById('product-category').value ? parseInt(document.getElementById('product-category').value) : null,
        supplier_id: document.getElementById('product-supplier').value ? parseInt(document.getElementById('product-supplier').value) : null
    };
    
    try {
        let response;
        if (currentEditingId) {
            response = await fetch(`${API_BASE_URL}/api/products/${currentEditingId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
        } else {
            response = await fetch(`${API_BASE_URL}/api/products`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
        }
        
        if (response.ok) {
            closeModal('product');
            await loadData();
            showNotification(`Product ${currentEditingId ? 'updated' : 'created'} successfully!`, 'success');
        } else {
            throw new Error('Failed to save product');
        }
    } catch (error) {
        console.error('Error saving product:', error);
        showNotification('Error saving product', 'error');
    } finally {
        setLoadingState(submitButton, false);
    }
}

async function handleCategorySubmit(event) {
    event.preventDefault();
    
    const submitButton = event.target.querySelector('button[type="submit"]');
    setLoadingState(submitButton, true, 'Saving Category...');
    
    const formData = {
        name: document.getElementById('category-name').value,
        description: document.getElementById('category-description').value
    };
    
    try {
        let response;
        if (currentEditingId) {
            response = await fetch(`${API_BASE_URL}/api/categories/${currentEditingId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
        } else {
            response = await fetch(`${API_BASE_URL}/api/categories`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
        }
        
        if (response.ok) {
            closeModal('category');
            await loadData();
            loadCategoriesForSelect();
            showNotification(`Category ${currentEditingId ? 'updated' : 'created'} successfully!`, 'success');
        } else {
            throw new Error('Failed to save category');
        }
    } catch (error) {
        console.error('Error saving category:', error);
        showNotification('Error saving category', 'error');
    } finally {
        setLoadingState(submitButton, false);
    }
}

async function handleSupplierSubmit(event) {
    event.preventDefault();
    
    const submitButton = event.target.querySelector('button[type="submit"]');
    setLoadingState(submitButton, true, 'Saving Supplier...');
    
    const formData = {
        name: document.getElementById('supplier-name').value,
        contact_person: document.getElementById('supplier-contact').value,
        email: document.getElementById('supplier-email').value,
        phone: document.getElementById('supplier-phone').value,
        address: document.getElementById('supplier-address').value
    };
    
    try {
        let response;
        if (currentEditingId) {
            response = await fetch(`${API_BASE_URL}/api/suppliers/${currentEditingId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
        } else {
            response = await fetch(`${API_BASE_URL}/api/suppliers`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
        }
        
        if (response.ok) {
            closeModal('supplier');
            await loadData();
            loadSuppliersForSelect();
            showNotification(`Supplier ${currentEditingId ? 'updated' : 'created'} successfully!`, 'success');
        } else {
            throw new Error('Failed to save supplier');
        }
    } catch (error) {
        console.error('Error saving supplier:', error);
        showNotification('Error saving supplier', 'error');
    } finally {
        setLoadingState(submitButton, false);
    }
}

// Edit functions
async function editProduct(id) {
    try {
        console.log('🔄 Editing product ID:', id);
        
        const response = await fetch(`${API_BASE_URL}/api/products/${id}`);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const product = await response.json();
        console.log('📦 Product data received:', product);
        
        // First, ensure dropdowns are loaded
        await loadCategoriesForSelect();
        await loadSuppliersForSelect();
        
        // Populate form fields
        document.getElementById('product-name').value = product.name || '';
        document.getElementById('product-description').value = product.description || '';
        document.getElementById('product-sku').value = product.sku || '';
        document.getElementById('product-price').value = product.price || '';
        document.getElementById('product-stock').value = product.stock_quantity || '';
        document.getElementById('product-reorder').value = product.reorder_level || '';
        
        // Set category and supplier - wait a bit for DOM to update
        setTimeout(() => {
            if (product.category_id) {
                const categorySelect = document.getElementById('product-category');
                categorySelect.value = product.category_id;
                console.log('✅ Category set to:', product.category_id, 'Current value:', categorySelect.value);
            }
            if (product.supplier_id) {
                const supplierSelect = document.getElementById('product-supplier');
                supplierSelect.value = product.supplier_id;
                console.log('✅ Supplier set to:', product.supplier_id, 'Current value:', supplierSelect.value);
            }
        }, 100);
        
        // Update UI for edit mode
        currentEditingId = id;
        document.getElementById('product-modal-title').textContent = 'Edit Product';
        
        // Open modal
        document.getElementById('product-modal').classList.remove('hidden');
        
        console.log('✅ Form populated and modal opened for editing');
        
    } catch (error) {
        console.error('❌ Error loading product for edit:', error);
        showNotification('Error loading product details', 'error');
    }
}

async function editCategory(id) {
    try {
        const response = await fetch(`${API_BASE_URL}/api/categories/${id}`);
        const category = await response.json();
        
        document.getElementById('category-name').value = category.name;
        document.getElementById('category-description').value = category.description || '';
        
        document.getElementById('category-modal-title').textContent = 'Edit Category';
        currentEditingId = id;
        document.getElementById('category-modal').classList.remove('hidden');
    } catch (error) {
        console.error('Error loading category for edit:', error);
        showNotification('Error loading category', 'error');
    }
}

async function editSupplier(id) {
    try {
        const response = await fetch(`${API_BASE_URL}/api/suppliers/${id}`);
        const supplier = await response.json();
        
        document.getElementById('supplier-name').value = supplier.name;
        document.getElementById('supplier-contact').value = supplier.contact_person || '';
        document.getElementById('supplier-email').value = supplier.email || '';
        document.getElementById('supplier-phone').value = supplier.phone || '';
        document.getElementById('supplier-address').value = supplier.address || '';
        
        document.getElementById('supplier-modal-title').textContent = 'Edit Supplier';
        currentEditingId = id;
        document.getElementById('supplier-modal').classList.remove('hidden');
    } catch (error) {
        console.error('Error loading supplier for edit:', error);
        showNotification('Error loading supplier', 'error');
    }
}

// Delete functions
async function deleteProduct(id) {
    if (confirm('Are you sure you want to delete this product?')) {
        const deleteButton = event.target;
        const originalHTML = deleteButton.innerHTML;
        deleteButton.innerHTML = '<i class="fas fa-spinner fa-spin mr-1"></i> Deleting...';
        deleteButton.disabled = true;
        
        try {
            const response = await fetch(`${API_BASE_URL}/api/products/${id}`, {
                method: 'DELETE'
            });
            
            if (response.ok) {
                await loadData();
                showNotification('Product deleted successfully!', 'success');
            } else {
                throw new Error('Failed to delete product');
            }
        } catch (error) {
            console.error('Error deleting product:', error);
            showNotification('Error deleting product', 'error');
        } finally {
            deleteButton.innerHTML = originalHTML;
            deleteButton.disabled = false;
        }
    }
}

async function deleteCategory(id) {
    if (confirm('Are you sure you want to delete this category?')) {
        const deleteButton = event.target;
        const originalHTML = deleteButton.innerHTML;
        deleteButton.innerHTML = '<i class="fas fa-spinner fa-spin mr-1"></i> Deleting...';
        deleteButton.disabled = true;
        
        try {
            const response = await fetch(`${API_BASE_URL}/api/categories/${id}`, {
                method: 'DELETE'
            });
            
            if (response.ok) {
                await loadData();
                loadCategoriesForSelect();
                showNotification('Category deleted successfully!', 'success');
            } else {
                throw new Error('Failed to delete category');
            }
        } catch (error) {
            console.error('Error deleting category:', error);
            showNotification('Error deleting category', 'error');
        } finally {
            deleteButton.innerHTML = originalHTML;
            deleteButton.disabled = false;
        }
    }
}

async function deleteSupplier(id) {
    if (confirm('Are you sure you want to delete this supplier?')) {
        const deleteButton = event.target;
        const originalHTML = deleteButton.innerHTML;
        deleteButton.innerHTML = '<i class="fas fa-spinner fa-spin mr-1"></i> Deleting...';
        deleteButton.disabled = true;
        
        try {
            const response = await fetch(`${API_BASE_URL}/api/suppliers/${id}`, {
                method: 'DELETE'
            });
            
            if (response.ok) {
                await loadData();
                loadSuppliersForSelect();
                showNotification('Supplier deleted successfully!', 'success');
            } else {
                throw new Error('Failed to delete supplier');
            }
        } catch (error) {
            console.error('Error deleting supplier:', error);
            showNotification('Error deleting supplier', 'error');
        } finally {
            deleteButton.innerHTML = originalHTML;
            deleteButton.disabled = false;
        }
    }
}

// Dashboard functions
async function updateDashboard() {
    try {
        const [productsRes, categoriesRes, suppliersRes] = await Promise.all([
            fetch(`${API_BASE_URL}/api/products`),
            fetch(`${API_BASE_URL}/api/categories`),
            fetch(`${API_BASE_URL}/api/suppliers`)
        ]);
        
        const products = await productsRes.json();
        const categories = await categoriesRes.json();
        const suppliers = await suppliersRes.json();
        
        // Update counters
        document.getElementById('total-products').textContent = products.length;
        document.getElementById('total-categories').textContent = categories.length;
        document.getElementById('total-suppliers').textContent = suppliers.length;
        
        // Calculate low stock items
        const lowStockCount = products.filter(p => p.stock_quantity <= p.reorder_level).length;
        document.getElementById('low-stock').textContent = lowStockCount;
        
        // Update recent products
        const recentProductsContainer = document.getElementById('recent-products');
        recentProductsContainer.innerHTML = '';
        
        const recentProducts = products.slice(-4).reverse();
        recentProducts.forEach(product => {
            const productEl = document.createElement('div');
            productEl.className = 'flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg transition-colors';
            productEl.innerHTML = `
                <div>
                    <p class="font-medium text-gray-800 dark:text-white">${product.name}</p>
                    <p class="text-sm text-gray-500 dark:text-gray-300">SKU: ${product.sku} | Stock: ${product.stock_quantity}</p>
                </div>
                <span class="text-lg font-semibold text-gray-700 dark:text-white">ksh ${product.price}</span>
            `;
            recentProductsContainer.appendChild(productEl);
        });
    } catch (error) {
        console.error('Error updating dashboard:', error);
    }
}

// Notification function
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `fixed top-4 right-4 p-4 rounded-lg shadow-lg text-white ${
        type === 'success' ? 'bg-green-500' : 
        type === 'error' ? 'bg-red-500' : 'bg-blue-500'
    }`;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    // Remove notification after 3 seconds
    setTimeout(() => {
        notification.remove();
    }, 3000);
}

// Debug function to check dropdown status
function checkDropdowns() {
    const categorySelect = document.getElementById('product-category');
    const supplierSelect = document.getElementById('product-supplier');
    
    console.log('📊 Dropdown Status:');
    console.log('Category options:', categorySelect.options.length);
    console.log('Category value:', categorySelect.value);
    console.log('Supplier options:', supplierSelect.options.length);
    console.log('Supplier value:', supplierSelect.value);
    
    // Log all category options
    console.log('All category options:');
    for (let i = 0; i < categorySelect.options.length; i++) {
        console.log(`  ${categorySelect.options[i].value}: ${categorySelect.options[i].text}`);
    }
    
    // Log all supplier options
    console.log('All supplier options:');
    for (let i = 0; i < supplierSelect.options.length; i++) {
        console.log(`  ${supplierSelect.options[i].value}: ${supplierSelect.options[i].text}`);
    }
}
