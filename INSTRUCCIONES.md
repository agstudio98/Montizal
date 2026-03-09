# 🚀 Guía de Instalación - Montizal E-commerce

## Problema actual: MySQL no está conectado

El servidor está corriendo pero no puede conectar a MySQL porque:
1. MySQL no está instalado o no está corriendo
2. La base de datos no fue importada
3. Las credenciales no están configuradas

---

## 📌 Paso 1: Instalar y configurar MySQL

### En Arch Linux:
```bash
sudo pacman -S mysql
sudo mysql_install_db --user=mysql --basedir=/usr --datadir=/var/lib/mysql
sudo systemctl start mysqld
sudo systemctl enable mysqld
```

### En Ubuntu/Debian:
```bash
sudo apt update
sudo apt install mysql-server
sudo systemctl start mysql
sudo systemctl enable mysql
```

### En Windows:
1. Descarga MySQL Installer desde https://dev.mysql.com/downloads/installer/
2. Instala "MySQL Server"
3. Durante la instalación, configura el usuario "root" y contraseña

---

## 📌 Paso 2: Configurar usuario y contraseña

### En terminal (Linux):
```bash
sudo mysql
```

Luego ejecuta:
```sql
ALTER USER 'root'@'localhost' IDENTIFIED WITH mysql_native_password BY 'root';
FLUSH PRIVILEGES;
EXIT;
```

---

## 📌 Paso 3: Importar la base de datos

### Opción A: Desde MySQL Workbench

1. **Abrir MySQL Workbench**
   - Ejecuta `mysql-workbench` en terminal o busca en el menú de aplicaciones

2. **Conectar al servidor**
   - Click en "Local instance MySQL"
   - Ingresa la contraseña (root)

3. **Importar el script SQL**
   - Menu: `File` → `Open SQL Script...`
   - Navega a: `/run/media/agustin/UNIDAD USB/Proyectos/Web's/Montizal/database/montizal_db.sql`
   - Click en `Execute` (icono de rayo ⚡) o presiona `Ctrl+Enter`

4. **Verificar**
   - En el panel "Schemas", debería aparecer `montizal_db`
   - Expande `montizal_db` → `Tables` → Deberías ver: users, payment_methods, products, orders, order_items

### Opción B: Desde terminal

```bash
mysql -u root -p < "/run/media/agustin/UNIDAD USB/Proyectos/Web's/Montizal/database/montizal_db.sql"
```

---

## 📌 Paso 4: Configurar credenciales

Edita el archivo `backend/.env`:

```env
# ========================================
# Configuración del Backend - Montizal
# ========================================

# Puerto del servidor
PORT=3000

# Configuración de MySQL
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=root
DB_NAME=montizal_db

# Clave secreta para JWT (cambiar en producción)
JWT_SECRET=montizal_secret_key_2026_ag_studios

# Configuración del servidor
NODE_ENV=development
```

⚠️ **Importante**: Cambia `DB_PASSWORD=root` si usaste una contraseña diferente

---

## 📌 Paso 5: Reiniciar el servidor

1. Detén el servidor actual (Ctrl+C)

2. Reinicia:
```bash
cd "/run/media/agustin/UNIDAD USB/Proyectos/Web's/Montizal/backend"
npm start
```

3. Deberías ver:
```
🚀 Servidor Montizal iniciado
📍 http://localhost:3000
✅ Conectado a MySQL
```

---

## 📌 Paso 6: Probar la aplicación

1. Abre en tu navegador: **http://localhost:3000**

2. Intenta acceder al catálogo → Debería redirigirte a login

3. Regístrate con un nuevo usuario

4. ¡Listo! Ya puedes usar el catálogo y el panel de perfil

---

## ❓ Solución de problemas

### Error: "ECONNREFUSED"
- MySQL no está corriendo → Inicia el servicio MySQL

### Error: "Access denied"
- Contraseña incorrecta → Verifica el archivo `.env`

### Error: "Unknown database"
- Base de datos no importada → Ejecuta el script SQL

### Error: "Table 'montizal_db.users' doesn't exist"
- Las tablas no se crearon → Ejecuta el script SQL completo

