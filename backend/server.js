// ========================================
// Servidor Principal - Montizal Backend
// ========================================

const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// ========================================
// Middleware
// ========================================
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ========================================
// Servir archivos estáticos del frontend
// ========================================
app.use(express.static(path.join(__dirname, '..')));

// Servir uploads
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// ========================================
// Conexión a MySQL
// ========================================
const pool = require('./config/db');

pool.getConnection()
    .then(conn => {
        console.log('✅ Conectado a MySQL');
        conn.release();
    })
    .catch(err => {
        console.log('❌ Error al conectar a MySQL:', err.message);
    });

// ========================================
// Rutas API
// ========================================
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const productRoutes = require('./routes/products');
const cartRoutes = require('./routes/cart');
const checkoutRoutes = require('./routes/checkout');

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/checkout', checkoutRoutes);

// ========================================
// Rutas del Frontend
// ========================================

// Página principal (index.html)
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'index.html'));
});

// Catálogo (protegido - requiere autenticación)
app.get('/catalogo', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'catalogo.html'));
});

// Login
app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'login.html'));
});

// Registro
app.get('/register', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'register.html'));
});

// Perfil (protegido)
app.get('/perfil', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'perfil.html'));
});

// Checkout (protegido)
app.get('/checkout', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'checkout.html'));
});

// ========================================
// Middleware de manejo de errores
// ========================================
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
    });
});

// ========================================
// Iniciar servidor
// ========================================
app.listen(PORT, () => {
    console.log('========================================');
    console.log('🚀 Servidor Montizal iniciado');
    console.log(`📍 http://localhost:${PORT}`);
    console.log('========================================');
});

