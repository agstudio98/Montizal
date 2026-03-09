# Montizal - Website Specification

## 1. Project Overview
- **Project Name:** Montizal
- **Type:** E-commerce / Business Website for Perfumery
- **Core Functionality:** A complete website for Montizal (Perfumes Caseros) featuring company information, brands, history, payment methods, and a separate marketplace-style catalog for perfumery products.
- **Target Users:** Customers looking for perfumes, lotions, creams, makeup products
- **Brand Story:** Founded in 2025 in Alberdi, Córdoba by Abel, Manuela y Lucia Vittore

---

## 2. Brand Information
- **Business Name:** Montizal - Perfumes Caseros
- **Founded:** 2025
- **Location:** Alberdi, Córdoba, Argentina
- **Owners:** Abel, Manuela y Lucia Vittore

---

## 3. Color Palette
- Primary (Verde Oscuro): `#1a3d2e`
- Secondary (Verde Beige): `#8f9e8a`
- Accent (Marrón Claro): `#c4a77d`
- Background: `#f5f5f0`
- Text Primary: `#1a1a1a`
- Text Secondary: `#5a5a5a`
- White: `#ffffff`
- Card Background: `#ffffff`

---

## 4. Typography
- **Headings:** Mea Culpa (from assets/fonts)
- **Body:** Montserrat (from assets/fonts)
- Font files: 
  - `assets/fonts/MeaCulpa-Regular.ttf`
  - `assets/fonts/Montserrat-VariableFont_wght.ttf`

---

## 5. UI/UX Specification

### Layout Structure

**Header/Navigation:**
- Fixed navigation bar at top
- Logo on left
- Navigation links: Inicio | Catálogo (redirects to separate catalog.html)
- Light theme with earth tones

**Page Sections:**
1. **Hero Section (Inicio)** - Full viewport intro with brand tagline
2. **Nuestras Marcas** - Brand showcase grid
3. **Sobre Nosotros** - Company information
4. **Nuestra Historia** - Timeline (2025 founding in Alberdi, Córdoba)
5. **Medios de Pago** - Payment methods icons
6. **Footer** - Complete footer with Ag Studios 2026

### Visual Effects
- Fade animations on scroll (fade-in-up)
- Smooth transitions
- Hover effects on cards
- Soft shadows

---

## 6. Catalog (Separate Page - catalogo.html)

### Categories:
- Perfumes
- Lociones
- Cremas
- Maquillajes
- Accesorios

### Features:
- Search by filters
- Category filter
- Price range filter
- Brand filter
- Product grid with images, prices, descriptions

---

## 7. File Structure
- `index.html` - Main HTML file with all sections
- `catalogo.html` - Separate catalog page for perfumery
- `css/styles.css` - All styles
- `css/catalogo.css` - Catalog specific styles
- `js/main.js` - Main interactive functionality
- `js/catalogo.js` - Catalog specific functionality
- `assets/fonts/` - Mea Culpa and Montserrat fonts

---

## 8. Acceptance Criteria

1. ✅ Page loads without errors
2. ✅ All sections visible with correct brand info
3. ✅ Founded 2025 in Alberdi, Córdoba
4. ✅ Owners: Abel, Manuela y Lucia Vittore
5. ✅ Correct color palette (greens, beige, brown, white)
6. ✅ Fonts: Mea Culpa and Montserrat
7. ✅ Fade animations implemented
8. ✅ Separate catalog page for perfumery
9. ✅ Footer displays "Ag Studios 2026"
10. ✅ Responsive design

