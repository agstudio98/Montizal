// ========================================
// Rutas de Autenticación
// ========================================

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { generateToken, authMiddleware } = require('../middleware/auth');

// ========================================
// POST /api/auth/register - Registrar nuevo usuario
// ========================================
router.post('/register', async (req, res) => {
    try {
        const { email, password, first_name, last_name, phone } = req.body;

        // Validar campos requeridos
        if (!email || !password || !first_name || !last_name) {
            return res.status(400).json({
                success: false,
                message: 'Todos los campos son requeridos (email, password, first_name, last_name)'
            });
        }

        // Verificar si el email ya existe
        const [existingUser] = await pool.execute(
            'SELECT id FROM users WHERE email = ?',
            [email]
        );

        if (existingUser.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'El email ya está registrado'
            });
        }

        // Encriptar contraseña
        const hashedPassword = await bcrypt.hash(password, 10);

        // Insertar usuario
        const [result] = await pool.execute(
            'INSERT INTO users (email, password, first_name, last_name, phone) VALUES (?, ?, ?, ?, ?)',
            [email, hashedPassword, first_name, last_name, phone || null]
        );

        // Generar token
        const token = generateToken({
            id: result.insertId,
            email,
            first_name,
            last_name
        });

        res.status(201).json({
            success: true,
            message: 'Usuario registrado exitosamente',
            data: {
                user: {
                    id: result.insertId,
                    email,
                    first_name,
                    last_name,
                    phone
                },
                token
            }
        });

    } catch (error) {
        console.error('Error en register:', error);
        res.status(500).json({
            success: false,
            message: 'Error al registrar usuario'
        });
    }
});

// ========================================
// POST /api/auth/login - Iniciar sesión
// ========================================
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validar campos
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Email y contraseña son requeridos'
            });
        }

        // Buscar usuario
        const [users] = await pool.execute(
            'SELECT * FROM users WHERE email = ?',
            [email]
        );

        if (users.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Email o contraseña incorrectos'
            });
        }

        const user = users[0];

        // Verificar contraseña
        const isPasswordValid = await bcrypt.compare(password, user.password);

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: 'Email o contraseña incorrectos'
            });
        }

        // Verificar si usuario está activo
        if (!user.is_active) {
            return res.status(403).json({
                success: false,
                message: 'Tu cuenta ha sido desactivada'
            });
        }

        // Generar token
        const token = generateToken(user);

        res.json({
            success: true,
            message: 'Login exitoso',
            data: {
                user: {
                    id: user.id,
                    email: user.email,
                    first_name: user.first_name,
                    last_name: user.last_name,
                    avatar: user.avatar,
                    phone: user.phone
                },
                token
            }
        });

    } catch (error) {
        console.error('Error en login:', error);
        res.status(500).json({
            success: false,
            message: 'Error al iniciar sesión'
        });
    }
});

// ========================================
// GET /api/auth/me - Obtener datos del usuario actual
// ========================================
router.get('/me', authMiddleware, async (req, res) => {
    try {
        const [users] = await pool.execute(
            'SELECT id, email, first_name, last_name, avatar, phone, created_at FROM users WHERE id = ?',
            [req.user.id]
        );

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Usuario no encontrado'
            });
        }

        res.json({
            success: true,
            data: users[0]
        });

    } catch (error) {
        console.error('Error en /me:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener datos del usuario'
        });
    }
});

// ========================================
// POST /api/auth/logout - Cerrar sesión
// ========================================
router.post('/logout', (req, res) => {
    // En el lado del cliente se elimina el token
    // Aquí solo confirmamos la acción
    res.json({
        success: true,
        message: 'Sesión cerrada correctamente'
    });
});

module.exports = router;

