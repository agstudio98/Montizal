// ========================================
// Middleware de Autenticación JWT
// ========================================

const jwt = require('jsonwebtoken');
require('dotenv').config();

const authMiddleware = (req, res, next) => {
    // Obtener token del header
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Acceso denegado. No se proporcionó token de autenticación.'
        });
    }

    try {
        // Verificar token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: 'Token de autenticación inválido o expirado.'
        });
    }
};

// Función para generar token JWT
const generateToken = (user) => {
    return jwt.sign(
        { 
            id: user.id, 
            email: user.email,
            first_name: user.first_name,
            last_name: user.last_name
        },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
    );
};

module.exports = { authMiddleware, generateToken };

