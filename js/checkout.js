// ========================================
// Montizal - Checkout JavaScript
// ========================================

const API_URL = window.location.hostname === 'localhost' 
    ? 'http://localhost:3000/api' 
    : '/api';

let cartData = null;
let selectedAddressId = null;

document.addEventListener('DOMContentLoaded', function() {
    if (!checkAuth()) return;
    loadCart();
    loadAddresses();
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
    
    const user = JSON.parse(localStorage.getItem('montizal_user'));
    if (user) {
        const userMenu = document.getElementById('userMenu');
        const userNameEl = document.getElementById('userName');
        const navAvatar = document.getElementById('navAvatar');
        
        if (userMenu) userMenu.style.display = 'block';
        if (userNameEl) userNameEl.textContent = user.first_name;
        if (navAvatar && user.avatar) navAvatar.src = user.avatar;
    }
    
    return true;
}

function logout() {
    localStorage.removeItem('montizal_token');
    localStorage.removeItem('montizal_user');
    window.location.href = 'index.html';
}

// ========================================
// Load Cart
// ========================================

async function loadCart() {
    try {
        const token = localStorage.getItem('montizal_token');
        const response = await fetch(`${API_URL}/cart`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            cartData = data;
            renderCartItems(data.items);
            updateOrderSummary(data.summary);
        } else {
            showEmptyCart();
        }
    } catch (error) {
        console.error('Error loading cart:', error);
        document.getElementById('cartItemsContainer').innerHTML = `
            <div class="error-message">
                <i class="fas fa-exclamation-circle"></i>
                <p>Error al cargar el carrito</p>
            </div>
        `;
    }
}

function renderCartItems(items) {
    const container = document.getElementById('cartItemsContainer');
    const emptyCart = document.getElementById('emptyCart');
    
    if (items.length === 0) {
        showEmptyCart();
        return;
    }
    
    container.style.display = 'block';
    emptyCart.style.display = 'none';
    
    container.innerHTML = items.map(item => `
        <div class="cart-item">
            <div class="cart-item-image">
                <img src="${item.image}" alt="${item.name}">
            </div>
            <div class="cart-item-details">
                <h3>${item.name}</h3>
                <p class="item-category">${getCategoryName(item.category)}</p>
                <p class="item-price">$${parseFloat(item.price).toLocaleString()}</p>
            </div>
            <div class="cart-item-quantity">
                <button onclick="updateQuantity(${item.id}, ${item.quantity - 1})">
                    <i class="fas fa-minus"></i>
                </button>
                <span>${item.quantity}</span>
                <button onclick="updateQuantity(${item.id}, ${item.quantity + 1})">
                    <i class="fas fa-plus"></i>
                </button>
            </div>
            <div class="cart-item-subtotal">
                <span>$${parseFloat(item.subtotal).toLocaleString()}</span>
            </div>
            <button class="btn-remove-item" onclick="removeItem(${item.id})">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `).join('');
}

function showEmptyCart() {
    document.getElementById('cartItemsContainer').style.display = 'none';
    document.getElementById('emptyCart').style.display = 'block';
}

function updateOrderSummary(summary) {
    document.getElementById('itemCount').textContent = summary.itemCount;
    document.getElementById('subtotal').textContent = `$${parseFloat(summary.subtotal).toLocaleString()}`;
    
    const shipping = parseFloat(summary.shipping);
    document.getElementById('shippingCost').textContent = shipping === 0 ? 'GRATIS' : `$${shipping.toLocaleString()}`;
    document.getElementById('total').textContent = `$${parseFloat(summary.total).toLocaleString()}`;
    
    // Enable checkout if there are items
    document.getElementById('checkoutBtn').disabled = summary.itemCount === 0;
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

// ========================================
// Cart Actions
// ========================================

async function updateQuantity(itemId, newQuantity) {
    if (newQuantity < 1) {
        removeItem(itemId);
        return;
    }
    
    try {
        const token = localStorage.getItem('montizal_token');
        await fetch(`${API_URL}/cart/update/${itemId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ quantity: newQuantity })
        });
        
        loadCart();
    } catch (error) {
        console.error('Error updating quantity:', error);
    }
}

async function removeItem(itemId) {
    try {
        const token = localStorage.getItem('montizal_token');
        await fetch(`${API_URL}/cart/remove/${itemId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        loadCart();
    } catch (error) {
        console.error('Error removing item:', error);
    }
}

async function clearCart() {
    if (!confirm('¿Estás seguro de que quieres vaciar el carrito?')) return;
    
    try {
        const token = localStorage.getItem('montizal_token');
        await fetch(`${API_URL}/cart/clear`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        loadCart();
    } catch (error) {
        console.error('Error clearing cart:', error);
    }
}

// ========================================
// Addresses
// ========================================

async function loadAddresses() {
    try {
        const token = localStorage.getItem('montizal_token');
        const response = await fetch(`${API_URL}/checkout/addresses`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const data = await response.json();
        
        if (data.success && data.addresses.length > 0) {
            renderAddresses(data.addresses);
        }
    } catch (error) {
        console.error('Error loading addresses:', error);
    }
}

function renderAddresses(addresses) {
    const container = document.getElementById('savedAddresses');
    
    container.innerHTML = addresses.map(addr => `
        <div class="address-card ${addr.is_default ? 'default' : ''}" onclick="selectAddress(${addr.id})">
            <label class="address-radio">
                <input type="radio" name="selectedAddress" value="${addr.id}" ${addr.is_default ? 'checked' : ''}>
                <div class="address-details">
                    <p class="address-street">${addr.street} ${addr.number}${addr.apartment ? ', ' + addr.apartment : ''}</p>
                    <p class="address-location">${addr.neighborhood}, ${addr.city}, ${addr.province}</p>
                    <p class="address-phone"><i class="fas fa-phone"></i> ${addr.phone}</p>
                    ${addr.is_default ? '<span class="default-badge">Predeterminada</span>' : ''}
                </div>
            </label>
        </div>
    `).join('');
    
    // Select default address
    const defaultAddr = addresses.find(a => a.is_default);
    if (defaultAddr) {
        selectedAddressId = defaultAddr.id;
    }
}

function selectAddress(addressId) {
    selectedAddressId = addressId;
    document.querySelectorAll('.address-card').forEach(card => {
        card.classList.remove('selected');
    });
    event.currentTarget.classList.add('selected');
}

// ========================================
// Address Modal
// ========================================

function openAddressModal() {
    document.getElementById('addressModal').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeAddressModal() {
    document.getElementById('addressModal').classList.remove('active');
    document.body.style.overflow = 'auto';
    document.getElementById('addressForm').reset();
}

async function saveAddress(event) {
    event.preventDefault();
    
    const form = event.target;
    const formData = new FormData(form);
    
    const addressData = {
        street: formData.get('street'),
        number: formData.get('number'),
        apartment: formData.get('apartment'),
        neighborhood: formData.get('neighborhood'),
        city: formData.get('city'),
        province: formData.get('province'),
        postal_code: formData.get('postal_code'),
        phone: formData.get('phone'),
        is_default: form.querySelector('input[name="is_default"]').checked
    };
    
    try {
        const token = localStorage.getItem('montizal_token');
        const response = await fetch(`${API_URL}/checkout/addresses`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(addressData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            closeAddressModal();
            loadAddresses();
            selectedAddressId = data.addressId;
        } else {
            alert('Error al guardar la dirección');
        }
    } catch (error) {
        console.error('Error saving address:', error);
        alert('Error al guardar la dirección');
    }
}

// ========================================
// Checkout
// ========================================

async function processCheckout() {
    if (!selectedAddressId) {
        alert('Por favor selecciona una dirección de envío');
        return;
    }
    
    const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked').value;
    const btn = document.getElementById('checkoutBtn');
    
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Procesando...';
    
    try {
        const token = localStorage.getItem('montizal_token');
        const response = await fetch(`${API_URL}/checkout/create`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                shippingAddressId: selectedAddressId,
                paymentType: paymentMethod
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showSuccessModal(data.order);
        } else {
            alert(data.message || 'Error al procesar el pedido');
            btn.disabled = false;
            btn.innerHTML = '<i class="fas fa-lock"></i> Finalizar Compra';
        }
    } catch (error) {
        console.error('Error processing checkout:', error);
        alert('Error al procesar el pedido');
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-lock"></i> Finalizar Compra';
    }
}

function showSuccessModal(order) {
    document.getElementById('orderId').textContent = `#${order.orderId.toString().padStart(4, '0')}`;
    document.getElementById('orderTotal').textContent = `$${parseFloat(order.total).toLocaleString()}`;
    document.getElementById('deliveryTime').textContent = order.estimatedDelivery;
    
    // Get selected address for display
    const selectedRadio = document.querySelector('input[name="selectedAddress"]:checked');
    if (selectedRadio) {
        const addressCard = selectedRadio.closest('.address-card');
        const street = addressCard.querySelector('.address-street').textContent;
        const location = addressCard.querySelector('.address-location').textContent;
        document.getElementById('deliveryAddress').textContent = `${street}, ${location}`;
    }
    
    document.getElementById('successModal').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeSuccessModal() {
    document.getElementById('successModal').classList.remove('active');
    document.body.style.overflow = 'auto';
    window.location.href = 'catalogo.html';
}

// Close modals on escape
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        closeAddressModal();
        closeSuccessModal();
    }
});

