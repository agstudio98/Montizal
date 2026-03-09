// ========================================
// Montizal - Perfil JavaScript
// ========================================

const API_URL = window.location.hostname === 'localhost' 
    ? 'http://localhost:3000/api' 
    : '/api';

let currentUser = null;

document.addEventListener('DOMContentLoaded', function() {
    if (!checkAuth()) return;
    loadUserData();
    loadPaymentMethods();
    initTabs();
    initForms();
    initAvatarUpload();
});

// ========================================
// Authentication
// ========================================

function checkAuth() {
    const token = localStorage.getItem('montizal_token');
    if (!token) {
        window.location.href = 'login.html';
        return false;
    }
    
    const user = JSON.parse(localStorage.getItem('montizal_user'));
    if (user) {
        currentUser = user;
        updateUserUI(user);
    }
    
    return true;
}

function updateUserUI(user) {
    const userNameEl = document.getElementById('userName');
    const navAvatar = document.getElementById('navAvatar');
    
    if (userNameEl) userNameEl.textContent = user.first_name;
    if (navAvatar && user.avatar) navAvatar.src = user.avatar;
}

function logout() {
    localStorage.removeItem('montizal_token');
    localStorage.removeItem('montizal_user');
    window.location.href = 'index.html';
}

// ========================================
// Load User Data
// ========================================

async function loadUserData() {
    try {
        const token = localStorage.getItem('montizal_token');
        const response = await fetch(`${API_URL}/users/profile`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            currentUser = data.data;
            updateProfileUI(currentUser);
            localStorage.setItem('montizal_user', JSON.stringify(currentUser));
        }
    } catch (error) {
        console.error('Error loading user data:', error);
        showMessage('profileMessage', 'Error al cargar los datos', 'error');
    }
}

function updateProfileUI(user) {
    // Header
    const profileName = document.getElementById('profileName');
    const profileEmail = document.getElementById('profileEmail');
    const profileAvatar = document.getElementById('profileAvatar');
    const navAvatar = document.getElementById('navAvatar');
    
    if (profileName) profileName.textContent = `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Usuario';
    if (profileEmail) profileEmail.textContent = user.email;
    if (profileAvatar && user.avatar) profileAvatar.src = user.avatar;
    if (navAvatar && user.avatar) navAvatar.src = user.avatar;
    
    // Form
    const firstName = document.getElementById('first_name');
    const lastName = document.getElementById('last_name');
    const email = document.getElementById('email');
    const phone = document.getElementById('phone');
    
    if (firstName) firstName.value = user.first_name || '';
    if (lastName) lastName.value = user.last_name || '';
    if (email) email.value = user.email;
    if (phone) phone.value = user.phone || '';
}

// ========================================
// Tabs Navigation
// ========================================

function initTabs() {
    const navItems = document.querySelectorAll('.profile-nav-item');
    const tabs = document.querySelectorAll('.profile-tab');
    
    navItems.forEach(item => {
        item.addEventListener('click', function(e) {
            e.preventDefault();
            
            const tabId = this.getAttribute('data-tab');
            
            // Update nav
            navItems.forEach(nav => nav.classList.remove('active'));
            this.classList.add('active');
            
            // Update tabs
            tabs.forEach(tab => {
                tab.classList.remove('active');
                if (tab.id === `tab-${tabId}`) {
                    tab.classList.add('active');
                }
            });
        });
    });
}

// ========================================
// Forms
// ========================================

function initForms() {
    // Profile form
    const profileForm = document.getElementById('profileForm');
    if (profileForm) {
        profileForm.addEventListener('submit', handleProfileUpdate);
    }
    
    // Password form
    const passwordForm = document.getElementById('passwordForm');
    if (passwordForm) {
        passwordForm.addEventListener('submit', handlePasswordChange);
    }
    
    // Payment form
    const paymentForm = document.getElementById('paymentForm');
    if (paymentForm) {
        paymentForm.addEventListener('submit', handlePaymentAdd);
    }
    
    // Payment type change
    const paymentTypes = document.querySelectorAll('input[name="payment_type"]');
    paymentTypes.forEach(radio => {
        radio.addEventListener('change', handlePaymentTypeChange);
    });
}

async function handleProfileUpdate(e) {
    e.preventDefault();
    
    const token = localStorage.getItem('montizal_token');
    const firstName = document.getElementById('first_name').value.trim();
    const lastName = document.getElementById('last_name').value.trim();
    const phone = document.getElementById('phone').value.trim();
    
    if (!firstName || !lastName) {
        showMessage('profileMessage', 'Por favor completa todos los campos', 'error');
        return;
    }
    
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Guardando...';
    
    try {
        const response = await fetch(`${API_URL}/users/profile`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ first_name: firstName, last_name: lastName, phone })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showMessage('profileMessage', 'Datos actualizados correctamente', 'success');
            currentUser = { ...currentUser, first_name: firstName, last_name: lastName, phone };
            localStorage.setItem('montizal_user', JSON.stringify(currentUser));
            
            // Update header name
            document.getElementById('profileName').textContent = `${firstName} ${lastName}`;
            document.getElementById('userName').textContent = firstName;
        } else {
            showMessage('profileMessage', data.message || 'Error al actualizar', 'error');
        }
    } catch (error) {
        console.error('Error updating profile:', error);
        showMessage('profileMessage', 'Error de conexión', 'error');
    }
    
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-save"></i> Guardar Cambios';
}

async function handlePasswordChange(e) {
    e.preventDefault();
    
    const token = localStorage.getItem('montizal_token');
    const currentPassword = document.getElementById('current_password').value;
    const newPassword = document.getElementById('new_password').value;
    const confirmPassword = document.getElementById('confirm_password').value;
    
    if (newPassword !== confirmPassword) {
        showMessage('passwordMessage', 'Las contraseñas no coinciden', 'error');
        return;
    }
    
    if (newPassword.length < 6) {
        showMessage('passwordMessage', 'La contraseña debe tener al menos 6 caracteres', 'error');
        return;
    }
    
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Cambiando...';
    
    try {
        const response = await fetch(`${API_URL}/users/password`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ current_password: currentPassword, new_password: newPassword })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showMessage('passwordMessage', 'Contraseña cambiada correctamente', 'success');
            document.getElementById('passwordForm').reset();
        } else {
            showMessage('passwordMessage', data.message || 'Error al cambiar la contraseña', 'error');
        }
    } catch (error) {
        console.error('Error changing password:', error);
        showMessage('passwordMessage', 'Error de conexión', 'error');
    }
    
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-lock"></i> Cambiar Contraseña';
}

// ========================================
// Avatar Upload
// ========================================

function initAvatarUpload() {
    const avatarInput = document.getElementById('avatarInput');
    if (!avatarInput) return;
    
    avatarInput.addEventListener('change', async function(e) {
        const file = e.target.files[0];
        if (!file) return;
        
        // Validate file
        if (!file.type.startsWith('image/')) {
            alert('Por favor selecciona una imagen');
            return;
        }
        
        if (file.size > 5 * 1024 * 1024) {
            alert('La imagen debe ser menor a 5MB');
            return;
        }
        
        await uploadAvatar(file);
    });
}

async function uploadAvatar(file) {
    const token = localStorage.getItem('montizal_token');
    
    const formData = new FormData();
    formData.append('avatar', file);
    
    try {
        const response = await fetch(`${API_URL}/users/avatar`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            // Update avatar in UI
            const avatarUrl = data.avatarUrl;
            document.getElementById('profileAvatar').src = avatarUrl;
            document.getElementById('navAvatar').src = avatarUrl;
            
            // Update local storage
            currentUser.avatar = avatarUrl;
            localStorage.setItem('montizal_user', JSON.stringify(currentUser));
            
            alert('Avatar actualizado correctamente');
        } else {
            alert(data.message || 'Error al subir la imagen');
        }
    } catch (error) {
        console.error('Error uploading avatar:', error);
        alert('Error de conexión');
    }
}

// ========================================
// Payment Methods
// ========================================

async function loadPaymentMethods() {
    try {
        const token = localStorage.getItem('montizal_token');
        const response = await fetch(`${API_URL}/users/payment-methods`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            renderPaymentMethods(data.data);
        }
    } catch (error) {
        console.error('Error loading payment methods:', error);
    }
}

function renderPaymentMethods(methods) {
    const container = document.getElementById('paymentMethodsList');
    if (!container) return;
    
    if (methods.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-credit-card"></i>
                <p>No tienes métodos de pago agregados</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = methods.map(method => `
        <div class="payment-method-card ${method.is_default ? 'default' : ''}">
            <div class="payment-method-icon">
                ${getPaymentIcon(method.type)}
            </div>
            <div class="payment-method-info">
                <h4>${getPaymentName(method.type)}</h4>
                ${method.last4 ? `<p>•••• ${method.last4}</p>` : ''}
                ${method.card_holder ? `<small>${method.card_holder}</small>` : ''}
            </div>
            ${method.is_default ? '<span class="default-badge">Predeterminado</span>' : ''}
            <div class="payment-method-actions">
                ${!method.is_default ? `
                    <button onclick="setDefaultPayment(${method.id})" class="action-btn" title="Establecer como predeterminado">
                        <i class="fas fa-star"></i>
                    </button>
                ` : ''}
                <button onclick="deletePaymentMethod(${method.id})" class="action-btn delete" title="Eliminar">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
}

function getPaymentIcon(type) {
    const icons = {
        'visa': '<i class="fab fa-cc-visa"></i>',
        'mastercard': '<i class="fab fa-cc-mastercard"></i>',
        'amex': '<i class="fab fa-cc-amex"></i>',
        'mercadopago': '<i class="fas fa-wallet"></i>',
        'transferencia': '<i class="fas fa-university"></i>',
        'efectivo': '<i class="fas fa-money-bill-wave"></i>'
    };
    return icons[type] || '<i class="fas fa-credit-card"></i>';
}

function getPaymentName(type) {
    const names = {
        'visa': 'Visa',
        'mastercard': 'Mastercard',
        'amex': 'American Express',
        'mercadopago': 'Mercado Pago',
        'transferencia': 'Transferencia Bancaria',
        'efectivo': 'Pago en Efectivo'
    };
    return names[type] || 'Método de Pago';
}

// ========================================
// Payment Modal
// ========================================

function showAddPaymentModal() {
    document.getElementById('addPaymentModal').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closePaymentModal() {
    document.getElementById('addPaymentModal').classList.remove('active');
    document.body.style.overflow = 'auto';
    document.getElementById('paymentForm').reset();
    document.getElementById('cardFields').style.display = 'none';
    document.getElementById('paymentMessage').textContent = '';
    document.getElementById('paymentMessage').className = 'form-message';
}

function handlePaymentTypeChange() {
    const selected = document.querySelector('input[name="payment_type"]:checked');
    const cardFields = document.getElementById('cardFields');
    const cardTypes = ['visa', 'mastercard', 'amex'];
    
    if (selected && cardTypes.includes(selected.value)) {
        cardFields.style.display = 'block';
    } else {
        cardFields.style.display = 'none';
    }
}

async function handlePaymentAdd(e) {
    e.preventDefault();
    
    const token = localStorage.getItem('montizal_token');
    const paymentType = document.querySelector('input[name="payment_type"]:checked')?.value;
    
    if (!paymentType) {
        showMessage('paymentMessage', 'Por favor selecciona un tipo de pago', 'error');
        return;
    }
    
    const paymentData = {
        type: paymentType,
        is_default: document.getElementById('is_default')?.checked || false
    };
    
    // Card fields for credit cards
    const cardTypes = ['visa', 'mastercard', 'amex'];
    if (cardTypes.includes(paymentType)) {
        const cardNumber = document.getElementById('card_number')?.value.trim();
        const cardHolder = document.getElementById('card_holder')?.value.trim().toUpperCase();
        const expiryDate = document.getElementById('expiry_date')?.value.trim();
        const cvv = document.getElementById('cvv')?.value.trim();
        
        if (!cardNumber || !cardHolder || !expiryDate || !cvv) {
            showMessage('paymentMessage', 'Por favor completa todos los datos de la tarjeta', 'error');
            return;
        }
        
        // Validate card number (basic)
        if (cardNumber.length < 13 || cardNumber.length > 19) {
            showMessage('paymentMessage', 'Número de tarjeta inválido', 'error');
            return;
        }
        
        paymentData.card_number = cardNumber;
        paymentData.card_holder = cardHolder;
        paymentData.expiry_date = expiryDate;
        paymentData.cvv = cvv;
    } else if (paymentType === 'mercadopago') {
        // For Mercado Pago, show a message about authentication
        showMessage('paymentMessage', 'Serás redirigido a Mercado Pago para vincular tu cuenta', 'info');
        // In a real app, you would redirect to MP OAuth
        paymentData.mp_linked = true;
    }
    
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Agregando...';
    
    try {
        const response = await fetch(`${API_URL}/users/payment-methods`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(paymentData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            showMessage('paymentMessage', 'Método de pago agregado correctamente', 'success');
            closePaymentModal();
            loadPaymentMethods();
        } else {
            showMessage('paymentMessage', data.message || 'Error al agregar el método de pago', 'error');
        }
    } catch (error) {
        console.error('Error adding payment method:', error);
        showMessage('paymentMessage', 'Error de conexión', 'error');
    }
    
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-plus"></i> Agregar';
}

async function setDefaultPayment(id) {
    const token = localStorage.getItem('montizal_token');
    
    try {
        const response = await fetch(`${API_URL}/users/payment-methods/${id}/default`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            loadPaymentMethods();
        } else {
            alert(data.message || 'Error al establecer como predeterminado');
        }
    } catch (error) {
        console.error('Error setting default payment:', error);
        alert('Error de conexión');
    }
}

async function deletePaymentMethod(id) {
    if (!confirm('¿Estás seguro de que quieres eliminar este método de pago?')) return;
    
    const token = localStorage.getItem('montizal_token');
    
    try {
        const response = await fetch(`${API_URL}/users/payment-methods/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            loadPaymentMethods();
        } else {
            alert(data.message || 'Error al eliminar el método de pago');
        }
    } catch (error) {
        console.error('Error deleting payment method:', error);
        alert('Error de conexión');
    }
}

// ========================================
// Helper Functions
// ========================================

function showMessage(elementId, message, type) {
    const element = document.getElementById(elementId);
    if (!element) return;
    
    element.textContent = message;
    element.className = `form-message ${type}`;
    
    // Auto hide after 5 seconds
    setTimeout(() => {
        element.textContent = '';
        element.className = 'form-message';
    }, 5000);
}

// Close modals on escape
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        closePaymentModal();
    }
});

// Close modals on overlay click
document.querySelectorAll('.modal').forEach(modal => {
    modal.addEventListener('click', function(e) {
        if (e.target === this) {
            this.classList.remove('active');
            document.body.style.overflow = 'auto';
        }
    });
});

