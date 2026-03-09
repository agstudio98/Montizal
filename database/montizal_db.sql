-- ========================================
-- Montizal E-commerce Database
-- MySQL Workbench Script
-- ========================================

-- Crear base de datos
CREATE DATABASE IF NOT EXISTS montizal_db 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

USE montizal_db;

-- ========================================
-- Tabla de Usuarios
-- ========================================
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    avatar VARCHAR(500) DEFAULT NULL,
    phone VARCHAR(20) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    INDEX idx_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ========================================
-- Tabla de Métodos de Pago
-- ========================================
CREATE TABLE IF NOT EXISTS payment_methods (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    type ENUM('visa', 'mastercard', 'amex', 'mercadopago', 'transferencia', 'efectivo') NOT NULL,
    card_number VARCHAR(20) DEFAULT NULL,
    card_holder VARCHAR(200) DEFAULT NULL,
    expiry_date VARCHAR(7) DEFAULT NULL,
    cvv VARCHAR(4) DEFAULT NULL,
    is_default BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ========================================
-- Tabla de Productos (CORREGIDA)
-- ========================================
CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    category ENUM('perfumes', 'lociones', 'cremas', 'maquillajes', 'accesorios') NOT NULL,
    aroma ENUM('floral', 'fresco', 'amaderado', 'dulce') NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    original_price DECIMAL(10, 2) DEFAULT NULL,
    discount INT DEFAULT 0,
    image VARCHAR(500),
    stock INT DEFAULT 100,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_category (category),
    INDEX idx_aroma (aroma),
    INDEX idx_price (price)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ========================================
-- Tabla de Pedidos
-- ========================================
CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    status ENUM('pendiente', 'confirmado', 'enviado', 'entregado', 'cancelado') DEFAULT 'pendiente',
    total DECIMAL(10, 2) NOT NULL,
    shipping_address TEXT,
    payment_method_id INT DEFAULT NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (payment_method_id) REFERENCES payment_methods(id) ON DELETE SET NULL,
    INDEX idx_user_id (user_id),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ========================================
-- Tabla de Detalles de Pedido
-- ========================================
CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    unit_price DECIMAL(10, 2) NOT NULL,
    subtotal DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    INDEX idx_order_id (order_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ========================================
-- Tabla de Carrito
-- ========================================
CREATE TABLE IF NOT EXISTS cart (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_product (user_id, product_id),
    INDEX idx_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ========================================
-- Tabla de Direcciones de Envío
-- ========================================
CREATE TABLE IF NOT EXISTS shipping_addresses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    street VARCHAR(200) NOT NULL,
    number VARCHAR(20) NOT NULL,
    apartment VARCHAR(50) DEFAULT NULL,
    neighborhood VARCHAR(100) NOT NULL,
    city VARCHAR(100) NOT NULL,
    province VARCHAR(100) NOT NULL,
    postal_code VARCHAR(20) DEFAULT NULL,
    phone VARCHAR(20) DEFAULT NULL,
    is_default BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ========================================
-- Insertar Productos de Ejemplo
-- ========================================
INSERT INTO products (name, category, aroma, description, price, original_price, discount, image) VALUES
('Perfume Floral Rosa Encantada', 'perfumes', 'floral', 'Fragancia floral con notas de rosa búlgara y jazmín', 2500.00, 2999.00, 17, 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=400'),
('Loción Fresca Océano', 'lociones', 'fresco', 'Loción corporal con aroma Marino fresco', 1200.00, 1500.00, 20, 'https://images.unsplash.com/photo-1523293188086-b431e93f9afb?w=400'),
('Crema Hidratante Vainilla Dream', 'cremas', 'dulce', 'Crema corporal nutritiva con aroma a vainilla', 1800.00, 2100.00, 14, 'https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?w=400'),
('Set Maquillaje Nude Natural', 'maquillajes', 'fresco', 'Kit completo de maquillaje nude para look diario', 4500.00, 5500.00, 18, 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400'),
('Perfume Amaderado Midnight', 'perfumes', 'amaderado', 'Fragancia intensa con notas de sándalo y cedro', 3200.00, 3800.00, 16, 'https://images.unsplash.com/photo-1541643600914-78b084683601?w=400'),
('Difusor Aromas Lavanda', 'accesorios', 'fresco', 'Difusor de varillas con aroma a lavanda relajante', 2800.00, 3200.00, 13, 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?w=400'),
('Loción Corporal Coco Paradise', 'lociones', 'dulce', 'Loción corporal con aroma tropical de coco', 1400.00, 1699.00, 18, 'https://images.unsplash.com/photo-1571781535014-53bd94aa31d8?w=400'),
('Perfume Dulce Caramelito', 'perfumes', 'dulce', 'Fragancia dulce con notas de caramelo y vainilla', 2100.00, 2500.00, 16, 'https://images.unsplash.com/photo-1594035910387-fea47794261f?w=400'),
('Crema Facial Anti edad', 'cremas', 'floral', 'Crema facial con extractos de rosa y vitamina E', 3500.00, 4200.00, 17, 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=400'),
('Paleta Sombras Glitter', 'maquillajes', 'floral', 'Paleta de sombras con finish glitter colores pastel', 2200.00, 2600.00, 15, 'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=400'),
('Perfume Fresco Citrus Burst', 'perfumes', 'fresco', 'Fragancia cítricos frescos con bergamota y limón', 1900.00, 2299.00, 17, 'https://images.unsplash.com/photo-1564890369478-c89ca6d9cde9?w=400'),
('Vela Aromática Vainilla', 'accesorios', 'dulce', 'Vela de soja con aroma a vainilla francesa', 1500.00, 1800.00, 17, 'https://images.unsplash.com/photo-1602607934580-6f7c75440c10?w=400'),
('Crema Manos Intensive', 'cremas', 'amaderado', 'Crema para manos con aceite de almendra y miel', 900.00, 1100.00, 18, 'https://images.unsplash.com/photo-1611930022073-b7a4ba5fcccd?w=400'),
('Gloss Labios Ruby', 'maquillajes', 'dulce', 'Gloss labial con brillo y aroma a frutos rojos', 1100.00, 1300.00, 15, 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=400'),
('Perfume Oriental Gold', 'perfumes', 'amaderado', 'Fragancia oriental con notas de ámbar y Patchouli', 4500.00, 5200.00, 13, 'https://images.unsplash.com/photo-1472211067781-f85b1a04b71a?w=400'),
('Atomizador Refresh', 'accesorios', 'fresco', 'Atomizador pequeño para retocar tu fragancia', 800.00, 999.00, 20, 'https://images.unsplash.com/photo-1526947425960-945c6e72858f?w=400');

-- ========================================
-- Verificar que todo se creó correctamente
-- ========================================
SELECT 'Base de datos creada exitosamente!' AS mensaje;
SELECT COUNT(*) AS total_productos FROM products;