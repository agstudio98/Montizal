// ========================================
// Rutas de Usuario - Perfil y Configuración
// ========================================

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const pool = require('../config/db');
const { authMiddleware } = require('../middleware/auth');

// Asegurar que el directorio de uploads existe
const uploadsDir = path.join(__dirname, '..', '..', 'uploads', 'avatars');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configuración de multer para subir avatares
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadsDir)
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
        cb(null, 'avatar-' + req.user.id + '-' + uniqueSuffix + path.extname(file.originalname))
    }
});

const upload = multer({ 
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
    fileFilter: function (req, file, cb) {
        const allowedTypes = /jpeg|jpg|png|gif|webp/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);
        if (extname && mimetype) {
            return cb(null, true);
        }
        cb(new Error('Solo se permiten imágenes (jpeg, jpg, png, gif, webp)'));
    }
});

// ========================================
// GET /api/users/profile - Obtener perfil del usuario
// ========================================
router.get('/profile', authMiddleware, async (req, res) => {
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
        console.error('Error en /profile:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener perfil'
        });
    }
});

// ========================================
// PUT /api/users/profile - Actualizar perfil
// ========================================
router.put('/profile', authMiddleware, async (req, res) => {
    try {
        const { first_name, last_name, phone, avatar } = req.body;

        // Validar que al menos un campo esté presente
        if (!first_name && !last_name && !phone && !avatar) {
            return res.status(400).json({
                success: false,
                message: 'Al menos un campo debe ser actualizado'
            });
        }

        // Construir query dinámico
        let updates = [];
        let values = [];

        if (first_name) {
            updates.push('first_name = ?');
            values.push(first_name);
        }
        if (last_name) {
            updates.push('last_name = ?');
            values.push(last_name);
        }
        if (phone !== undefined) {
            updates.push('phone = ?');
            values.push(phone);
        }
        if (avatar !== undefined) {
            updates.push('avatar = ?');
            values.push(avatar);
        }

        values.push(req.user.id);

        const query = `UPDATE users SET ${updates.join(', ')} WHERE id = ?`;
        await pool.execute(query, values);

        // Obtener usuario actualizado
        const [users] = await pool.execute(
            'SELECT id, email, first_name, last_name, avatar, phone, created_at FROM users WHERE id = ?',
            [req.user.id]
        );

        res.json({
            success: true,
            message: 'Perfil actualizado correctamente',
            data: users[0]
        });

    } catch (error) {
        console.error('Error en /profile PUT:', error);
        res.status(500).json({
            success: false,
            message: 'Error al actualizar perfil'
        });
    }
});

// ========================================
// PUT /api/users/password - Cambiar contraseña
// ========================================
router.put('/password', authMiddleware, async (req, res) => {
    try {
        const { current_password, new_password } = req.body;

        if (!current_password || !new_password) {
            return res.status(400).json({
                success: false,
                message: 'La contraseña actual y nueva son requeridas'
            });
        }

        // Obtener usuario actual
        const [users] = await pool.execute(
            'SELECT password FROM users WHERE id = ?',
            [req.user.id]
        );

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Usuario no encontrado'
            });
        }

        // Verificar contraseña actual
        const isPasswordValid = await bcrypt.compare(current_password, users[0].password);

        if (!isPasswordValid) {
            return res.status(400).json({
                success: false,
                message: 'La contraseña actual es incorrecta'
            });
        }

        // Encriptar nueva contraseña
        const hashedPassword = await bcrypt.hash(new_password, 10);

        // Actualizar contraseña
        await pool.execute(
            'UPDATE users SET password = ? WHERE id = ?',
            [hashedPassword, req.user.id]
        );

        res.json({
            success: true,
            message: 'Contraseña actualizada correctamente'
        });

    } catch (error) {
        console.error('Error en /password PUT:', error);
        res.status(500).json({
            success: false,
            message: 'Error al cambiar contraseña'
        });
    }
});

// ========================================
// GET /api/users/payment-methods - Obtener métodos de pago
// ========================================
router.get('/payment-methods', authMiddleware, async (req, res) => {
    try {
        const [methods] = await pool.execute(
            'SELECT id, type, card_number, card_holder, expiry_date, is_default, created_at FROM payment_methods WHERE user_id = ? ORDER BY is_default DESC, created_at DESC',
            [req.user.id]
        );

        // Enmascarar números de tarjeta (mostrar solo últimos 4 dígitos)
        const maskedMethods = methods.map(method => {
            if (method.card_number) {
                method.card_number = '****' + method.card_number.slice(-4);
            }
            return method;
        });

        res.json({
            success: true,
            data: maskedMethods
        });

    } catch (error) {
        console.error('Error en /payment-methods GET:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener métodos de pago'
        });
    }
});

// ========================================
// POST /api/users/payment-methods - Agregar método de pago
// ========================================
router.post('/payment-methods', authMiddleware, async (req, res) => {
    try {
        const { type, card_number, card_holder, expiry_date, cvv, is_default } = req.body;

        // Validar campos requeridos según el tipo
        if (!type) {
            return res.status(400).json({
                success: false,
                message: 'El tipo de método de pago es requerido'
            });
        }

        // Para tarjetas, validar datos de tarjeta
        if (['visa', 'mastercard', 'amex'].includes(type)) {
            if (!card_number || !card_holder || !expiry_date || !cvv) {
                return res.status(400).json({
                    success: false,
                    message: 'Datos de tarjeta incompletos'
                });
            }
        }

        // Si es método por defecto, quitar el anterior
        if (is_default) {
            await pool.execute(
                'UPDATE payment_methods SET is_default = FALSE WHERE user_id = ?',
                [req.user.id]
            );
        }

        // Enmascarar número de tarjeta (guardar solo últimos 4 dígitos)
        const maskedCardNumber = card_number ? card_number.slice(-4) : null;

        // Insertar método de pago
        const [result] = await pool.execute(
            'INSERT INTO payment_methods (user_id, type, card_number, card_holder, expiry_date, cvv, is_default) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [req.user.id, type, maskedCardNumber, card_holder, expiry_date, cvv, is_default || false]
        );

        res.status(201).json({
            success: true,
            message: 'Método de pago agregado correctamente',
            data: {
                id: result.insertId,
                type,
                card_number: maskedCardNumber ? '****' + maskedCardNumber : null,
                card_holder,
                expiry_date,
                is_default: is_default || false
            }
        });

    } catch (error) {
        console.error('Error en /payment-methods POST:', error);
        res.status(500).json({
            success: false,
            message: 'Error al agregar método de pago'
        });
    }
});

// ========================================
// DELETE /api/users/payment-methods/:id - Eliminar método de pago
// ========================================
router.delete('/payment-methods/:id', authMiddleware, async (req, res) => {
    try {
        const { id } = req.params;

        // Verificar que el método pertenece al usuario
        const [methods] = await pool.execute(
            'SELECT id FROM payment_methods WHERE id = ? AND user_id = ?',
            [id, req.user.id]
        );

        if (methods.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Método de pago no encontrado'
            });
        }

        // Eliminar método de pago
        await pool.execute(
            'DELETE FROM payment_methods WHERE id = ?',
            [id]
        );

        res.json({
            success: true,
            message: 'Método de pago eliminado correctamente'
        });

    } catch (error) {
        console.error('Error en /payment-methods DELETE:', error);
        res.status(500).json({
            success: false,
            message: 'Error al eliminar método de pago'
        });
    }
});

// ========================================
// PUT /api/users/payment-methods/:id/default - Establecer método de pago por defecto
// ========================================
router.put('/payment-methods/:id/default', authMiddleware, async (req, res) => {
    try {
        const { id } = req.params;

        // Verificar que el método pertenece al usuario
        const [methods] = await pool.execute(
            'SELECT id FROM payment_methods WHERE id = ? AND user_id = ?',
            [id, req.user.id]
        );

        if (methods.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Método de pago no encontrado'
            });
        }

        // Quitar método por defecto anterior
        await pool.execute(
            'UPDATE payment_methods SET is_default = FALSE WHERE user_id = ?',
            [req.user.id]
        );

        // Establecer nuevo método por defecto
        await pool.execute(
            'UPDATE payment_methods SET is_default = TRUE WHERE id = ? AND user_id = ?',
            [id, req.user.id]
        );

        res.json({
            success: true,
            message: 'Método de pago establecido como predeterminado'
        });

    } catch (error) {
        console.error('Error en /payment-methods/default PUT:', error);
        res.status(500).json({
            success: false,
            message: 'Error al establecer método de pago predeterminado'
        });
    }
});

// ========================================
// POST /api/users/avatar - Subir avatar
// ========================================
router.post('/avatar', authMiddleware, upload.single('avatar'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'No se ha subido ninguna imagen'
            });
        }

        // Generar URL del avatar
        const avatarUrl = `/uploads/avatars/${req.file.filename}`;

        // Actualizar avatar en la base de datos
        await pool.execute(
            'UPDATE users SET avatar = ? WHERE id = ?',
            [avatarUrl, req.user.id]
        );

        res.json({
            success: true,
            message: 'Avatar actualizado correctamente',
            avatarUrl: avatarUrl
        });

    } catch (error) {
        console.error('Error en /avatar POST:', error);
        res.status(500).json({
            success: false,
            message: 'Error al subir el avatar'
        });
    }
});

module.exports = router;

