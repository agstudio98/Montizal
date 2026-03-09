// ========================================
// Rutas de Productos
// ========================================

const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { authMiddleware } = require('../middleware/auth');

// ========================================
// GET /api/products - Obtener todos los productos
// ========================================
router.get('/', async (req, res) => {
    try {
        const { category, aroma, min_price, max_price, search, sort } = req.query;

        let query = 'SELECT * FROM products WHERE is_active = TRUE';
        let countQuery = 'SELECT COUNT(*) as total FROM products WHERE is_active = TRUE';
        let params = [];
        let conditions = [];

        // Filtro por categoría
        if (category) {
            const categories = category.split(',');
            conditions.push(`category IN (${categories.map(() => '?').join(',')})`);
            params.push(...categories);
        }

        // Filtro por aroma
        if (aroma) {
            const aromas = aroma.split(',');
            conditions.push(`aroma IN (${aromas.map(() => '?').join(',')})`);
            params.push(...aromas);
        }

        // Filtro por precio
        if (min_price) {
            conditions.push('price >= ?');
            params.push(parseFloat(min_price));
        }
        if (max_price) {
            conditions.push('price <= ?');
            params.push(parseFloat(max_price));
        }

        // Búsqueda por nombre o descripción
        if (search) {
            conditions.push('(name LIKE ? OR description LIKE ?)');
            params.push(`%${search}%`, `%${search}%`);
        }

        // Agregar condiciones a las queries
        if (conditions.length > 0) {
            const whereClause = ' AND ' + conditions.join(' AND ');
            query += whereClause;
            countQuery += whereClause;
        }

        // Ordenar
        let orderBy = 'created_at DESC';
        if (sort) {
            switch (sort) {
                case 'price-asc':
                    orderBy = 'price ASC';
                    break;
                case 'price-desc':
                    orderBy = 'price DESC';
                    break;
                case 'name':
                    orderBy = 'name ASC';
                    break;
                case 'discount':
                    orderBy = 'discount DESC';
                    break;
            }
        }
        query += ` ORDER BY ${orderBy}`;

        // Obtener total
        const [countResult] = await pool.execute(countQuery, params);
        const total = countResult[0].total;

        // Obtener productos
        const [products] = await pool.execute(query, params);

        res.json({
            success: true,
            data: products,
            pagination: {
                total,
                count: products.length
            }
        });

    } catch (error) {
        console.error('Error en /products:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener productos'
        });
    }
});

// ========================================
// GET /api/products/:id - Obtener producto por ID
// ========================================
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const [products] = await pool.execute(
            'SELECT * FROM products WHERE id = ? AND is_active = TRUE',
            [id]
        );

        if (products.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Producto no encontrado'
            });
        }

        res.json({
            success: true,
            data: products[0]
        });

    } catch (error) {
        console.error('Error en /products/:id:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener producto'
        });
    }
});

// ========================================
// GET /api/products/categories - Obtener categorías
// ========================================
router.get('/categories', async (req, res) => {
    try {
        const [categories] = await pool.execute(
            `SELECT category, COUNT(*) as count 
             FROM products 
             WHERE is_active = TRUE 
             GROUP BY category 
             ORDER BY count DESC`
        );

        res.json({
            success: true,
            data: categories
        });

    } catch (error) {
        console.error('Error en /products/categories:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener categorías'
        });
    }
});

// ========================================
// GET /api/products/aromas - Obtener aromas
// ========================================
router.get('/aromas', async (req, res) => {
    try {
        const [aromas] = await pool.execute(
            `SELECT aroma, COUNT(*) as count 
             FROM products 
             WHERE is_active = TRUE 
             GROUP BY aroma 
             ORDER BY count DESC`
        );

        res.json({
            success: true,
            data: aromas
        });

    } catch (error) {
        console.error('Error en /products/aromas:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener aromas'
        });
    }
});

// ========================================
// Rutas protegidas (solo usuarios autenticados)
// ========================================

// GET /api/products/admin - Obtener todos los productos (incluyendo inactivos) - Admin
router.get('/admin/all', authMiddleware, async (req, res) => {
    try {
        const [products] = await pool.execute(
            'SELECT * FROM products ORDER BY created_at DESC'
        );

        res.json({
            success: true,
            data: products
        });

    } catch (error) {
        console.error('Error en /products/admin:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener productos (admin)'
        });
    }
});

module.exports = router;

