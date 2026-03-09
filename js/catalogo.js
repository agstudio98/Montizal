// ========================================
// Montizal - Catalog JavaScript
// ========================================

const API_URL = window.location.hostname === 'localhost' 
    ? 'http://localhost:3000/api' 
    : '/api';

let currentModalProduct = null;

document.addEventListener('DOMContentLoaded', function() {
    // Check authentication first
    if (!checkAuth()) return;
    
    initNavigation();
    initMobileMenu();
    initCatalog();
    loadCartCount();
});

// ========================================
// Authentication Check
// ========================================

function checkAuth() {
    const token = localStorage.getItem('montizal_token');
    if (!token) {
        window.location.href = 'login.html';
        return false;
    }
    
    // Update UI with user info
    const user = JSON.parse(localStorage.getItem('montizal_user'));
    if (user) {
        const authLinks = document.getElementById('authLinks');
        const userMenu = document.getElementById('userMenu');
        const cartLink = document.getElementById('cartLink');
        const mobileAuthLinks = document.getElementById('mobileAuthLinks');
        const mobileUserMenu = document.getElementById('mobileUserMenu');
        
        if (authLinks) authLinks.style.display = 'none';
        if (userMenu) {
            userMenu.style.display = 'block';
            const userNameEl = document.getElementById('userName');
            const navAvatar = document.getElementById('navAvatar');
            if (userNameEl) userNameEl.textContent = user.first_name;
            if (navAvatar && user.avatar) navAvatar.src = user.avatar;
        }
        if (cartLink) cartLink.style.display = 'block';
        if (mobileAuthLinks) mobileAuthLinks.style.display = 'none';
        if (mobileUserMenu) mobileUserMenu.style.display = 'block';
    }
    
    return true;
}

function logout() {
    localStorage.removeItem('montizal_token');
    localStorage.removeItem('montizal_user');
    window.location.href = 'index.html';
}

// ========================================
// Cart Functions
// ========================================

async function loadCartCount() {
    try {
        const token = localStorage.getItem('montizal_token');
        if (!token) return;
        
        const response = await fetch(`${API_URL}/cart/count`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const data = await response.json();
        if (data.success) {
            const cartCountEl = document.getElementById('cartCount');
            if (cartCountEl) {
                cartCountEl.textContent = data.count;
                cartCountEl.style.display = data.count > 0 ? 'flex' : 'none';
            }
        }
    } catch (error) {
        console.error('Error loading cart count:', error);
    }
}

async function addToCart(productId) {
    try {
        const token = localStorage.getItem('montizal_token');
        if (!token) {
            window.location.href = 'login.html';
            return;
        }
        
        const response = await fetch(`${API_URL}/cart/add`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ productId, quantity: 1 })
        });
        
        const data = await response.json();
        
        // Visual feedback
        const btn = event.target.closest('.product-btn');
        const originalText = btn.innerHTML;
        
        if (data.success) {
            btn.innerHTML = '<i class="fas fa-check"></i> Agregado';
            btn.style.background = 'var(--success)';
            loadCartCount(); // Update cart count
            loadCartItems(); // Load cart items to show in modal
            openCartModal(); // Open cart modal
        } else {
            btn.innerHTML = '<i class="fas fa-exclamation-circle"></i> Error';
            btn.style.background = '#e74c3c';
        }
        
        setTimeout(() => {
            btn.innerHTML = originalText;
            btn.style.background = '';
        }, 1500);
        
    } catch (error) {
        console.error('Error adding to cart:', error);
        const btn = event.target.closest('.product-btn');
        btn.innerHTML = '<i class="fas fa-exclamation-circle"></i> Error';
        setTimeout(() => {
            btn.innerHTML = '<i class="fas fa-shopping-cart"></i> Agregar';
            btn.style.background = '';
        }, 1500);
    }
}

// ========================================
// Cart Modal Functions
// ========================================

let cartItems = [];

async function loadCartItems() {
    try {
        const token = localStorage.getItem('montizal_token');
        if (!token) return;
        
        const response = await fetch(`${API_URL}/cart`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const data = await response.json();
        
        if (data.success && data.cart) {
            cartItems = data.cart.items || [];
            renderCartItems();
        }
    } catch (error) {
        console.error('Error loading cart:', error);
    }
}

function renderCartItems() {
    const cartItemsEl = document.getElementById('cartItems');
    const cartFooter = document.getElementById('cartFooter');
    const cartEmpty = document.getElementById('cartEmpty');
    const cartTotal = document.getElementById('cartTotal');
    
    if (cartItems.length === 0) {
        cartItemsEl.innerHTML = '';
        cartFooter.style.display = 'none';
        cartEmpty.style.display = 'flex';
        return;
    }
    
    cartFooter.style.display = 'block';
    cartEmpty.style.display = 'none';
    
    let total = 0;
    cartItemsEl.innerHTML = cartItems.map(item => {
        const itemTotal = item.price * item.quantity;
        total += itemTotal;
        return `
            <div class="cart-item">
                <img src="${item.image}" alt="${item.name}" class="cart-item-image">
                <div class="cart-item-info">
                    <h4>${item.name}</h4>
                    <p class="cart-item-price">$${item.price.toLocaleString()}</p>
                    <div class="cart-item-quantity">
                        <button onclick="updateQuantity(${item.product_id}, ${item.quantity - 1})">-</button>
                        <span>${item.quantity}</span>
                        <button onclick="updateQuantity(${item.product_id}, ${item.quantity + 1})">+</button>
                    </div>
                </div>
                <button class="cart-item-remove" onclick="removeFromCart(${item.product_id})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
    }).join('');
    
    cartTotal.textContent = `$${total.toLocaleString()}`;
}

function openCartModal() {
    loadCartItems();
    document.getElementById('cartModal').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeCartModal() {
    document.getElementById('cartModal').classList.remove('active');
    document.body.style.overflow = 'auto';
}

async function updateQuantity(productId, quantity) {
    if (quantity < 1) return;
    
    try {
        const token = localStorage.getItem('montizal_token');
        await fetch(`${API_URL}/cart/update`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ productId, quantity })
        });
        
        loadCartItems();
        loadCartCount();
    } catch (error) {
        console.error('Error updating quantity:', error);
    }
}

async function removeFromCart(productId) {
    try {
        const token = localStorage.getItem('montizal_token');
        await fetch(`${API_URL}/cart/remove`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ productId })
        });
        
        loadCartItems();
        loadCartCount();
    } catch (error) {
        console.error('Error removing from cart:', error);
    }
}

async function processCheckout() {
    if (cartItems.length === 0) {
        alert('Tu carrito está vacío');
        return;
    }
    
    const paymentMethod = document.querySelector('input[name="payment"]:checked').value;
    
    try {
        const token = localStorage.getItem('montizal_token');
        const response = await fetch(`${API_URL}/checkout/process`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ paymentMethod })
        });
        
        const data = await response.json();
        
        if (data.success) {
            closeCartModal();
            showSuccessModal();
            // Clear local cart
            cartItems = [];
            loadCartCount();
        } else {
            alert('Error al procesar el pago: ' + data.message);
        }
    } catch (error) {
        console.error('Error processing checkout:', error);
        alert('Error al procesar el pago');
    }
}

function showSuccessModal() {
    // Random delivery time between 15-45 minutes
    const deliveryTime = Math.floor(Math.random() * (45 - 15 + 1)) + 15;
    document.getElementById('deliveryTime').textContent = deliveryTime;
    document.getElementById('successModal').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeSuccessModal() {
    document.getElementById('successModal').classList.remove('active');
    document.body.style.overflow = 'auto';
    window.location.href = 'catalogo.html';
}

// ========================================
// Product Modal Functions
// ========================================

function openProductModal(product) {
    currentModalProduct = product;
    
    // Set product details
    document.getElementById('modalProductImage').src = product.image;
    document.getElementById('modalCategory').textContent = getCategoryName(product.category);
    document.getElementById('modalTitle').textContent = product.name;
    document.getElementById('modalDescription').textContent = product.description;
    document.getElementById('modalAroma').textContent = getAromaName(product.aroma);
    document.getElementById('modalPrice').textContent = `$${product.price.toLocaleString()}`;
    
    // Original price
    const originalPriceEl = document.getElementById('modalOriginalPrice');
    if (product.originalPrice) {
        originalPriceEl.textContent = `$${product.originalPrice.toLocaleString()}`;
        originalPriceEl.style.display = 'inline';
    } else {
        originalPriceEl.style.display = 'none';
    }
    
    // Discount
    const discountEl = document.getElementById('modalDiscount');
    if (product.discount) {
        discountEl.textContent = `-${product.discount}%`;
        discountEl.style.display = 'block';
    } else {
        discountEl.style.display = 'none';
    }
    
    // Show modal
    document.getElementById('productModal').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeProductModal() {
    document.getElementById('productModal').classList.remove('active');
    document.body.style.overflow = 'auto';
    currentModalProduct = null;
}

async function buyNow() {
    if (!currentModalProduct) return;
    
    try {
        const token = localStorage.getItem('montizal_token');
        if (!token) {
            window.location.href = 'login.html';
            return;
        }
        
        // Add to cart and go to checkout
        await fetch(`${API_URL}/cart/add`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ productId: currentModalProduct.id, quantity: 1 })
        });
        
        window.location.href = 'checkout.html';
        
    } catch (error) {
        console.error('Error buying now:', error);
        alert('Error al procesar la compra');
    }
}

async function addToCartFromModal() {
    if (!currentModalProduct) return;
    
    try {
        const token = localStorage.getItem('montizal_token');
        if (!token) {
            window.location.href = 'login.html';
            return;
        }
        
        const response = await fetch(`${API_URL}/cart/add`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ productId: currentModalProduct.id, quantity: 1 })
        });
        
        const data = await response.json();
        
        const btn = document.querySelector('.btn-add-cart');
        const originalText = btn.innerHTML;
        
        if (data.success) {
            btn.innerHTML = '<i class="fas fa-check"></i> Agregado';
            btn.style.background = 'var(--success)';
            loadCartCount();
        } else {
            btn.innerHTML = '<i class="fas fa-exclamation-circle"></i> Error';
            btn.style.background = '#e74c3c';
        }
        
        setTimeout(() => {
            btn.innerHTML = originalText;
            btn.style.background = '';
        }, 1500);
        
    } catch (error) {
        console.error('Error adding to cart:', error);
    }
}

// Close modal on escape key
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        closeProductModal();
        closeCartModal();
        closeSuccessModal();
    }
});

// ========================================
// Buy Product (opens modal)
// ========================================

function buyProduct(productId) {
    const product = window.catalogProducts.find(p => p.id === productId);
    if (product) {
        openProductModal(product);
    }
}

// ========================================
// Navigation
// ========================================
function initNavigation() {
    const navbar = document.getElementById('navbar');
    const navLinks = document.querySelectorAll('.nav-link');
    
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    });
}

// ========================================
// Mobile Menu
// ========================================
function initMobileMenu() {
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const mobileMenu = document.getElementById('mobileMenu');
    const mobileLinks = document.querySelectorAll('.mobile-link');
    
    if (mobileMenuBtn) {
        mobileMenuBtn.addEventListener('click', () => {
            mobileMenu.classList.toggle('active');
            const icon = mobileMenuBtn.querySelector('i');
            if (mobileMenu.classList.contains('active')) {
                icon.classList.remove('fa-bars');
                icon.classList.add('fa-times');
            } else {
                icon.classList.remove('fa-times');
                icon.classList.add('fa-bars');
            }
        });
    }
    
    mobileLinks.forEach(link => {
        link.addEventListener('click', () => {
            mobileMenu.classList.remove('active');
            const icon = mobileMenuBtn.querySelector('i');
            icon.classList.remove('fa-times');
            icon.classList.add('fa-bars');
        });
    });
}

// ========================================
// Catalog & Products
// ========================================
function initCatalog() {
    // Perfumery product data
    const products = [
        {
            id: 1,
            name: 'Perfume Floral Rosa Encantada',
            category: 'perfumes',
            aroma: 'floral',
            price: 2500,
            originalPrice: 2999,
            discount: 17,
            image: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=400',
            description: 'Fragancia floral con notas de rosa búlgara y jazmín'
        },
        {
            id: 2,
            name: 'Loción Fresca Océano',
            category: 'lociones',
            aroma: 'fresco',
            price: 1200,
            originalPrice: 1500,
            discount: 20,
            image: 'https://images.unsplash.com/photo-1523293188086-b431e93f9afb?w=400',
            description: 'Loción corporal con aroma Marino fresco'
        },
        {
            id: 3,
            name: 'Crema Hidratante Vainilla Dream',
            category: 'cremas',
            aroma: 'dulce',
            price: 1800,
            originalPrice: 2100,
            discount: 14,
            image: 'https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?w=400',
            description: 'Crema corporal nutritiva con aroma a vainilla'
        },
        {
            id: 4,
            name: 'Set Maquillaje Nude Natural',
            category: 'maquillajes',
            aroma: 'fresco',
            price: 4500,
            originalPrice: 5500,
            discount: 18,
            image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400',
            description: 'Kit completo de maquillaje nude para look diario'
        },
        {
            id: 5,
            name: 'Perfume Amaderado Midnight',
            category: 'perfumes',
            aroma: 'amaderado',
            price: 3200,
            originalPrice: 3800,
            discount: 16,
            image: 'https://images.unsplash.com/photo-1541643600914-78b084683601?w=400',
            description: 'Fragancia intensa con notas de sándalo y cedro'
        },
        {
            id: 6,
            name: 'Difusor Aromas Lavanda',
            category: 'accesorios',
            aroma: 'fresco',
            price: 2800,
            originalPrice: 3200,
            discount: 13,
            image: 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?w=400',
            description: 'Difusor de varillas con aroma a lavanda relajante'
        },
        {
            id: 7,
            name: 'Loción Corporal Coco Paradise',
            category: 'lociones',
            aroma: 'dulce',
            price: 1400,
            originalPrice: 1699,
            discount: 18,
            image: 'https://images.unsplash.com/photo-1571781535014-53bd94aa31d8?w=400',
            description: 'Loción corporal con aroma tropical de coco'
        },
        {
            id: 8,
            name: 'Perfume Dulce Caramelito',
            category: 'perfumes',
            aroma: 'dulce',
            price: 2100,
            originalPrice: 2500,
            discount: 16,
            image: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?w=400',
            description: 'Fragancia dulce con notas de caramelo y vainilla'
        },
        {
            id: 9,
            name: 'Crema Facial Anti edad',
            category: 'cremas',
            aroma: 'floral',
            price: 3500,
            originalPrice: 4200,
            discount: 17,
            image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=400',
            description: 'Crema facial con extractos de rosa y vitamina E'
        },
        {
            id: 10,
            name: 'Paleta Sombras Glitter',
            category: 'maquillajes',
            aroma: 'floral',
            price: 2200,
            originalPrice: 2600,
            discount: 15,
            image: 'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=400',
            description: 'Paleta de sombras con finish glitter colores pastel'
        },
        {
            id: 11,
            name: 'Perfume Fresco Citrus Burst',
            category: 'perfumes',
            aroma: 'fresco',
            price: 1900,
            originalPrice: 2299,
            discount: 17,
            image: 'https://images.unsplash.com/photo-1564890369478-c89ca6d9cde9?w=400',
            description: 'Fragancia cítricos frescos con bergamota y limón'
        },
        {
            id: 12,
            name: 'Vela Aromática Vainilla',
            category: 'accesorios',
            aroma: 'dulce',
            price: 1500,
            originalPrice: 1800,
            discount: 17,
            image: 'https://images.unsplash.com/photo-1602607934580-6f7c75440c10?w=400',
            description: 'Vela de soja con aroma a vainilla francesa'
        },
        {
            id: 13,
            name: 'Crema Manos Intensive',
            category: 'cremas',
            aroma: 'amaderado',
            price: 900,
            originalPrice: 1100,
            discount: 18,
            image: 'https://images.unsplash.com/photo-1611930022073-b7a4ba5fcccd?w=400',
            description: 'Crema para manos con aceite de almendra y miel'
        },
        {
            id: 14,
            name: 'Gloss Labios Ruby',
            category: 'maquillajes',
            aroma: 'dulce',
            price: 1100,
            originalPrice: 1300,
            discount: 15,
            image: 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=400',
            description: 'Gloss labial con brillo y aroma a frutos rojos'
        },
        {
            id: 15,
            name: 'Perfume Oriental Gold',
            category: 'perfumes',
            aroma: 'amaderado',
            price: 4500,
            originalPrice: 5200,
            discount: 13,
            image: 'https://images.unsplash.com/photo-1472211067781-f85b1a04b71a?w=400',
            description: 'Fragancia oriental con notas de ámbar y Patchouli'
        },
        {
            id: 16,
            name: 'Atomizador Refresh',
            category: 'accesorios',
            aroma: 'fresco',
            price: 800,
            originalPrice: 999,
            discount: 20,
            image: 'https://images.unsplash.com/photo-1526947425960-945c6e72858f?w=400',
            description: 'Atomizador pequeño para retocar tu fragancia'
        }
    ];
    
    // Store products globally
    window.catalogProducts = products;
    
    // Render products
    renderProducts(products);
    
    // Filter functionality
    setupFilters();
    
    // Sort functionality
    setupSorting();
}

// ========================================
// Render Products
// ========================================
function renderProducts(products) {
    const productsGrid = document.getElementById('productsGrid');
    const resultsCount = document.getElementById('resultsCount');
    const noResults = document.getElementById('noResults');
    
    if (products.length === 0) {
        productsGrid.style.display = 'none';
        noResults.style.display = 'block';
        resultsCount.textContent = '0 productos encontrados';
        return;
    }
    
    productsGrid.style.display = 'grid';
    noResults.style.display = 'none';
    resultsCount.textContent = `${products.length} producto${products.length !== 1 ? 's' : ''} encontrado${products.length !== 1 ? 's' : ''}`;
    
    productsGrid.innerHTML = products.map(product => `
        <div class="product-card" onclick="openProductModal(${JSON.stringify(product).replace(/"/g, '"')})">
            <div class="product-image">
                <img src="${product.image}" alt="${product.name}" loading="lazy">
                ${product.discount ? `<span class="product-discount">-${product.discount}%</span>` : ''}
            </div>
            <div class="product-info">
                <span class="product-category">${getCategoryName(product.category)}</span>
                <h3 class="product-title">${product.name}</h3>
                <p class="product-aroma">
                    <i class="fas fa-spa"></i>
                    ${getAromaName(product.aroma)}
                </p>
                <div class="product-price">
                    <span class="current-price">$${product.price.toLocaleString()}</span>
                    ${product.originalPrice ? `<span class="original-price">$${product.originalPrice.toLocaleString()}</span>` : ''}
                </div>
                <div class="product-btn-group">
                    <button class="product-btn btn-add-to-cart" onclick="event.stopPropagation(); addToCart(${product.id})">
                        <i class="fas fa-shopping-cart"></i> Agregar
                    </button>
                    <button class="product-btn btn-buy-product" onclick="event.stopPropagation(); buyProduct(${product.id})">
                        <i class="fas fa-bolt"></i> Comprar
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

function getCategoryName(category) {
    const names = {
        'perfumes': 'Perfumes',
        'lociones': 'Lociones',
        'cremas': 'Cremas',
        'maquillajes': 'Maquillajes',
        'accesorios': 'Accesorios'
    };
    return names[category] || category;
}

function getAromaName(aroma) {
    const names = {
        'floral': 'Floral',
        'fresco': 'Fresco',
        'amaderado': 'Amaderado',
        'dulce': 'Dulce'
    };
    return names[aroma] || aroma;
}

// ========================================
// Setup Filters
// ========================================
function setupFilters() {
    const searchInput = document.getElementById('searchInput');
    const minPriceInput = document.getElementById('minPrice');
    const maxPriceInput = document.getElementById('maxPrice');
    const applyFiltersBtn = document.getElementById('applyFilters');
    const clearFiltersBtn = document.getElementById('clearFilters');
    
    // Apply filters button
    applyFiltersBtn.addEventListener('click', applyFilters);
    
    // Clear filters button
    clearFiltersBtn.addEventListener('click', clearFilters);
    
    // Enter key for price inputs
    minPriceInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') applyFilters();
    });
    
    maxPriceInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') applyFilters();
    });
}

function applyFilters() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const minPrice = parseFloat(document.getElementById('minPrice').value) || 0;
    const maxPrice = parseFloat(document.getElementById('maxPrice').value) || Infinity;
    
    // Get selected categories
    const selectedCategories = Array.from(document.querySelectorAll('input[name="category"]:checked'))
        .map(checkbox => checkbox.value);
    
    // Get selected aromas
    const selectedAromas = Array.from(document.querySelectorAll('input[name="aroma"]:checked'))
        .map(checkbox => checkbox.value);
    
    // Filter products
    let filtered = window.catalogProducts.filter(product => {
        // Search filter
        const matchesSearch = product.name.toLowerCase().includes(searchTerm) || 
                            product.description.toLowerCase().includes(searchTerm);
        
        // Price filter
        const matchesPrice = product.price >= minPrice && product.price <= maxPrice;
        
        // Category filter
        const matchesCategory = selectedCategories.length === 0 || 
                               selectedCategories.includes(product.category);
        
        // Aroma filter
        const matchesAroma = selectedAromas.length === 0 || 
                            selectedAromas.includes(product.aroma);
        
        return matchesSearch && matchesPrice && matchesCategory && matchesAroma;
    });
    
    // Apply current sort
    const sortValue = document.getElementById('sortSelect').value;
    filtered = sortProducts(filtered, sortValue);
    
    renderProducts(filtered);
}

function clearFilters() {
    // Clear search
    document.getElementById('searchInput').value = '';
    
    // Clear price
    document.getElementById('minPrice').value = '';
    document.getElementById('maxPrice').value = '';
    
    // Clear checkboxes
    document.querySelectorAll('.filter-checkbox input').forEach(checkbox => {
        checkbox.checked = false;
    });
    
    // Reset sort
    document.getElementById('sortSelect').value = 'relevance';
    
    // Show all products
    renderProducts(window.catalogProducts);
}

// ========================================
// Setup Sorting
// ========================================
function setupSorting() {
    const sortSelect = document.getElementById('sortSelect');
    
    sortSelect.addEventListener('change', function() {
        applyFilters();
    });
}

function sortProducts(products, sortValue) {
    const sorted = [...products];
    
    switch(sortValue) {
        case 'price-asc':
            sorted.sort((a, b) => a.price - b.price);
            break;
        case 'price-desc':
            sorted.sort((a, b) => b.price - a.price);
            break;
        case 'name':
            sorted.sort((a, b) => a.name.localeCompare(b.name));
            break;
        default:
            // relevance - keep original order
            break;
    }
    
    return sorted;
}

