// ========================================
// Montizal - Cart Routes
// ========================================

const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { authMiddleware } = require('../middleware/auth');

// ========================================
// Get User Cart
// ========================================
router.get('/', authMiddleware, async (req, res) => {
    try {
        const userId = req.user.id;
        
        const [items] = await pool.query(`
            SELECT 
                c.id,
                c.quantity,
                c.created_at,
                p.id as product_id,
                p.name,
                p.price,
                p.original_price,
                p.discount,
                p.image,
                p.category,
                (p.price * c.quantity) as subtotal
            FROM cart c
            JOIN products p ON c.product_id = p.id
            WHERE c.user_id = ?
            ORDER BY c.created_at DESC
        `, [userId]);
        
        // Calculate totals
        const subtotal = items.reduce((sum, item) => sum + parseFloat(item.subtotal), 0);
        const shipping = subtotal > 5000 ? 0 : 500; // Free shipping over $5000
        const total = subtotal + shipping;
        
        res.json({
            success: true,
            items,
            summary: {
                itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
                subtotal: subtotal.toFixed(2),
                shipping: shipping.toFixed(2),
                total: total.toFixed(2)
            }
        });
    } catch (error) {
        console.error('Error getting cart:', error);
        res.status(500).json({ success: false, message: 'Error al obtener el carrito' });
    }
});

// ========================================
// Add Item to Cart
// ========================================
router.post('/add', authMiddleware, async (req, res) => {
    try {
        const userId = req.user.id;
        const { productId, quantity = 1 } = req.body;
        
        // Check if product exists
        const [products] = await pool.query('SELECT id, price, stock FROM products WHERE id = ? AND is_active = TRUE', [productId]);
        
        if (products.length === 0) {
            return res.status(404).json({ success: false, message: 'Producto no encontrado' });
        }
        
        const product = products[0];
        
        // Check stock
        if (product.stock < quantity) {
            return res.status(400).json({ success: false, message: 'Stock insuficiente' });
        }
        
        // Check if item already in cart
        const [existing] = await pool.query(
            'SELECT id, quantity FROM cart WHERE user_id = ? AND product_id = ?',
            [userId, productId]
        );
        
        if (existing.length > 0) {
            // Update quantity
            const newQuantity = existing[0].quantity + quantity;
            
            if (newQuantity > product.stock) {
                return res.status(400).json({ success: false, message: 'Stock insuficiente' });
            }
            
            await pool.query(
                'UPDATE cart SET quantity = ? WHERE id = ?',
                [newQuantity, existing[0].id]
            );
        } else {
            // Add new item
            await pool.query(
                'INSERT INTO cart (user_id, product_id, quantity) VALUES (?, ?, ?)',
                [userId, productId, quantity]
            );
        }
        
        res.json({ success: true, message: 'Producto agregado al carrito' });
    } catch (error) {
        console.error('Error adding to cart:', error);
        res.status(500).json({ success: false, message: 'Error al agregar al carrito' });
    }
});

// ========================================
// Update Item Quantity
// ========================================
router.put('/update/:itemId', authMiddleware, async (req, res) => {
    try {
        const userId = req.user.id;
        const { itemId } = req.params;
        const { quantity } = req.body;
        
        // Get product stock
        const [cartItems] = await pool.query(`
            SELECT c.id, c.quantity, p.stock
            FROM cart c
            JOIN products p ON c.product_id = p.id
            WHERE c.id = ? AND c.user_id = ?
        `, [itemId, userId]);
        
        if (cartItems.length === 0) {
            return res.status(404).json({ success: false, message: 'Item no encontrado' });
        }
        
        if (quantity > cartItems[0].stock) {
            return res.status(400).json({ success: false, message: 'Stock insuficiente' });
        }
        
        if (quantity <= 0) {
            // Remove item
            await pool.query('DELETE FROM cart WHERE id = ?', [itemId]);
            return res.json({ success: true, message: 'Item eliminado del carrito' });
        }
        
        await pool.query('UPDATE cart SET quantity = ? WHERE id = ?', [quantity, itemId]);
        
        res.json({ success: true, message: 'Cantidad actualizada' });
    } catch (error) {
        console.error('Error updating cart:', error);
        res.status(500).json({ success: false, message: 'Error al actualizar' });
    }
});

// ========================================
// Remove Item from Cart
// ========================================
router.delete('/remove/:itemId', authMiddleware, async (req, res) => {
    try {
        const userId = req.user.id;
        const { itemId } = req.params;
        
        await pool.query('DELETE FROM cart WHERE id = ? AND user_id = ?', [itemId, userId]);
        
        res.json({ success: true, message: 'Item eliminado del carrito' });
    } catch (error) {
        console.error('Error removing from cart:', error);
        res.status(500).json({ success: false, message: 'Error al eliminar' });
    }
});

// ========================================
// Clear Cart
// ========================================
router.delete('/clear', authMiddleware, async (req, res) => {
    try {
        const userId = req.user.id;
        
        await pool.query('DELETE FROM cart WHERE user_id = ?', [userId]);
        
        res.json({ success: true, message: 'Carrito vaciado' });
    } catch (error) {
        console.error('Error clearing cart:', error);
        res.status(500).json({ success: false, message: 'Error al vaciar carrito' });
    }
});

// ========================================
// Get Cart Count
// ========================================
router.get('/count', authMiddleware, async (req, res) => {
    try {
        const userId = req.user.id;
        
        const [result] = await pool.query(
            'SELECT SUM(quantity) as count FROM cart WHERE user_id = ?',
            [userId]
        );
        
        res.json({ success: true, count: result[0].count || 0 });
    } catch (error) {
        console.error('Error getting cart count:', error);
        res.status(500).json({ success: false, count: 0 });
    }
});

module.exports = router;

