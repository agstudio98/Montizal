// ========================================
// Montizal - Checkout Routes
// ========================================

const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { authMiddleware } = require('../middleware/auth');

// ========================================
// Create Order (Checkout)
// ========================================
router.post('/create', authMiddleware, async (req, res) => {
    const connection = await pool.getConnection();
    
    try {
        const userId = req.user.id;
        const { 
            shippingAddressId, 
            paymentMethodId, 
            paymentType,
            notes 
        } = req.body;
        
        await connection.beginTransaction();
        
        // Get cart items
        const [cartItems] = await connection.query(`
            SELECT 
                c.product_id,
                c.quantity,
                p.price,
                p.stock,
                (p.price * c.quantity) as subtotal
            FROM cart c
            JOIN products p ON c.product_id = p.id
            WHERE c.user_id = ?
        `, [userId]);
        
        if (cartItems.length === 0) {
            await connection.rollback();
            return res.status(400).json({ success: false, message: 'El carrito está vacío' });
        }
        
        // Check stock
        for (const item of cartItems) {
            if (item.stock < item.quantity) {
                await connection.rollback();
                return res.status(400).json({ 
                    success: false, 
                    message: `Stock insuficiente para: ${item.product_id}` 
                });
            }
        }
        
        // Calculate totals
        const subtotal = cartItems.reduce((sum, item) => sum + parseFloat(item.subtotal), 0);
        const shipping = subtotal > 5000 ? 0 : 500;
        const total = subtotal + shipping;
        
        // Get shipping address
        let shippingAddress = null;
        if (shippingAddressId) {
            const [address] = await connection.query(
                'SELECT * FROM shipping_addresses WHERE id = ? AND user_id = ?',
                [shippingAddressId, userId]
            );
            if (address.length > 0) {
                shippingAddress = address[0];
            }
        }
        
        // Create order
        const [orderResult] = await connection.query(`
            INSERT INTO orders (user_id, status, total, shipping_address, payment_method_id, notes)
            VALUES (?, 'pendiente', ?, ?, ?, ?)
        `, [
            userId, 
            total.toFixed(2), 
            shippingAddress ? JSON.stringify(shippingAddress) : null,
            paymentMethodId,
            notes || null
        ]);
        
        const orderId = orderResult.insertId;
        
        // Create order items and update stock
        for (const item of cartItems) {
            await connection.query(`
                INSERT INTO order_items (order_id, product_id, quantity, unit_price, subtotal)
                VALUES (?, ?, ?, ?, ?)
            `, [orderId, item.product_id, item.quantity, item.price, item.subtotal.toFixed(2)]);
            
            // Update stock
            await connection.query(
                'UPDATE products SET stock = stock - ? WHERE id = ?',
                [item.quantity, item.product_id]
            );
        }
        
        // Clear cart
        await connection.query('DELETE FROM cart WHERE user_id = ?', [userId]);
        
        await connection.commit();
        
        // Calculate estimated delivery time (3-7 days in Córdoba)
        const estimatedDays = Math.floor(Math.random() * 5) + 3; // 3-7 days
        
        res.json({ 
            success: true, 
            message: 'Pedido creado exitosamente',
            orderId,
            order: {
                id: orderId,
                subtotal: subtotal.toFixed(2),
                shipping: shipping.toFixed(2),
                total: total.toFixed(2),
                estimatedDelivery: `${estimatedDays} días hábiles`,
                paymentType
            }
        });
    } catch (error) {
        await connection.rollback();
        console.error('Error creating order:', error);
        res.status(500).json({ success: false, message: 'Error al crear el pedido' });
    } finally {
        connection.release();
    }
});

// ========================================
// Get User Orders
// ========================================
router.get('/orders', authMiddleware, async (req, res) => {
    try {
        const userId = req.user.id;
        
        const [orders] = await pool.query(`
            SELECT 
                o.*,
                JSON_EXTRACT(o.shipping_address, '$.city') as city,
                JSON_EXTRACT(o.shipping_address, '$.street') as street
            FROM orders o
            WHERE o.user_id = ?
            ORDER BY o.created_at DESC
        `, [userId]);
        
        res.json({ success: true, orders });
    } catch (error) {
        console.error('Error getting orders:', error);
        res.status(500).json({ success: false, message: 'Error al obtener pedidos' });
    }
});

// ========================================
// Get Order Details
// ========================================
router.get('/orders/:orderId', authMiddleware, async (req, res) => {
    try {
        const userId = req.user.id;
        const { orderId } = req.params;
        
        const [orders] = await pool.query(`
            SELECT * FROM orders WHERE id = ? AND user_id = ?
        `, [orderId, userId]);
        
        if (orders.length === 0) {
            return res.status(404).json({ success: false, message: 'Pedido no encontrado' });
        }
        
        const [items] = await pool.query(`
            SELECT 
                oi.*,
                p.name,
                p.image
            FROM order_items oi
            JOIN products p ON oi.product_id = p.id
            WHERE oi.order_id = ?
        `, [orderId]);
        
        res.json({ 
            success: true, 
            order: orders[0],
            items 
        });
    } catch (error) {
        console.error('Error getting order:', error);
        res.status(500).json({ success: false, message: 'Error al obtener pedido' });
    }
});

// ========================================
// Shipping Addresses Routes
// ========================================

// Get addresses
router.get('/addresses', authMiddleware, async (req, res) => {
    try {
        const userId = req.user.id;
        
        const [addresses] = await pool.query(
            'SELECT * FROM shipping_addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC',
            [userId]
        );
        
        res.json({ success: true, addresses });
    } catch (error) {
        console.error('Error getting addresses:', error);
        res.status(500).json({ success: false, message: 'Error al obtener direcciones' });
    }
});

// Add address
router.post('/addresses', authMiddleware, async (req, res) => {
    try {
        const userId = req.user.id;
        const { 
            street, 
            number, 
            apartment, 
            neighborhood, 
            city, 
            province, 
            postal_code, 
            phone,
            is_default = false 
        } = req.body;
        
        // If setting as default, remove default from others
        if (is_default) {
            await pool.query(
                'UPDATE shipping_addresses SET is_default = FALSE WHERE user_id = ?',
                [userId]
            );
        }
        
        const [result] = await pool.query(`
            INSERT INTO shipping_addresses 
            (user_id, street, number, apartment, neighborhood, city, province, postal_code, phone, is_default)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [userId, street, number, apartment, neighborhood, city, province, postal_code, phone, is_default]);
        
        res.json({ success: true, message: 'Dirección guardada', addressId: result.insertId });
    } catch (error) {
        console.error('Error adding address:', error);
        res.status(500).json({ success: false, message: 'Error al guardar dirección' });
    }
});

// Update address
router.put('/addresses/:addressId', authMiddleware, async (req, res) => {
    try {
        const userId = req.user.id;
        const { addressId } = req.params;
        const { 
            street, 
            number, 
            apartment, 
            neighborhood, 
            city, 
            province, 
            postal_code, 
            phone,
            is_default 
        } = req.body;
        
        // Check ownership
        const [existing] = await pool.query(
            'SELECT id FROM shipping_addresses WHERE id = ? AND user_id = ?',
            [addressId, userId]
        );
        
        if (existing.length === 0) {
            return res.status(404).json({ success: false, message: 'Dirección no encontrada' });
        }
        
        // If setting as default, remove default from others
        if (is_default) {
            await pool.query(
                'UPDATE shipping_addresses SET is_default = FALSE WHERE user_id = ?',
                [userId]
            );
        }
        
        await pool.query(`
            UPDATE shipping_addresses 
            SET street = ?, number = ?, apartment = ?, neighborhood = ?, 
                city = ?, province = ?, postal_code = ?, phone = ?, is_default = ?
            WHERE id = ? AND user_id = ?
        `, [street, number, apartment, neighborhood, city, province, postal_code, phone, is_default, addressId, userId]);
        
        res.json({ success: true, message: 'Dirección actualizada' });
    } catch (error) {
        console.error('Error updating address:', error);
        res.status(500).json({ success: false, message: 'Error al actualizar dirección' });
    }
});

// Delete address
router.delete('/addresses/:addressId', authMiddleware, async (req, res) => {
    try {
        const userId = req.user.id;
        const { addressId } = req.params;
        
        await pool.query(
            'DELETE FROM shipping_addresses WHERE id = ? AND user_id = ?',
            [addressId, userId]
        );
        
        res.json({ success: true, message: 'Dirección eliminada' });
    } catch (error) {
        console.error('Error deleting address:', error);
        res.status(500).json({ success: false, message: 'Error al eliminar dirección' });
    }
});

module.exports = router;

