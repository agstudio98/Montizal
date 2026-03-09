# Montizal E-commerce - Estado de Implementación

## ✅ Completado

### Fase 1: Base de Datos
- [x] Tabla `cart` - items del carrito
- [x] Tabla `shipping_addresses` - direcciones de envío

### Fase 2: Backend - API de Carrito y Checkout
- [x] `backend/routes/cart.js` - Endpoints: agregar, quitar, ver carrito, contar
- [x] `backend/routes/checkout.js` - Crear pedido, gestionar direcciones
- [x] `backend/server.js` - Actualizado con nuevas rutas

### Fase 3: Frontend - Carrito en Navbar
- [x] `index.html` - Carrito en navbar (solo usuarios registrados)
- [x] `catalogo.html` - Carrito en navbar
- [x] `perfil.html` - Carrito en navbar

### Fase 4: Modal de Producto
- [x] HTML del modal en `catalogo.html`
- [x] CSS del modal en `css/catalogo.css`
- [x] JS para abrir/cerrar modal en `js/catalogo.js`

### Fase 5: Checkout y Pago
- [x] `checkout.html` - Página de pago completa
- [x] `js/checkout.js` - Lógica del checkout
- [x] Métodos de pago: Mercado Pago, Visa, Mastercard, American Express, Cordobesa, Efectivo, Transferencia
- [x] CSS en `css/perfil.css`

### Fase 6: Confirmación de Envío
- [x] Modal de dirección de envío
- [x] Tiempo estimado de entrega (3-7 días)
- [x] Mensaje de confirmación con detalles del pedido

## Archivos Creados/Modificados

### Nuevos Archivos
- `database/montizal_db.sql` (actualizado)
- `backend/routes/cart.js`
- `backend/routes/checkout.js`
- `checkout.html`
- `js/checkout.js`

### Archivos Modificados
- `backend/server.js`
- `catalogo.html`
- `index.html`
- `css/catalogo.css`
- `css/perfil.css`
- `js/catalogo.js`

## Para Ejecutar el Proyecto

1. **Iniciar la base de datos MySQL/MariaDB**

2. **Importar la base de datos:**
   ```bash
   mysql -u root -p < database/montizal_db.sql
   ```

3. **Instalar dependencias del backend:**
   ```bash
   cd backend
   npm install
   ```

4. **Iniciar el servidor:**
   ```bash
   npm start
   ```

5. **Acceder a la aplicación:**
   - Homepage: http://localhost:3000/
   - Catálogo: http://localhost:3000/catalogo.html
   - Login: http://localhost:3000/login.html
   - Registro: http://localhost:3000/register.html
