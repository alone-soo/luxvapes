// ==========================================================================
// CONFIGURACIÓN GLOBAL
// ==========================================================================
// Reemplaza esto con el ID real de tu Google Sheet cuando lo publiques
const SPREADSHEET_ID = '1S-iTVFUeQ5SALKdNgL1k0TEIW4oUIH0E';
const WHATSAPP_NUMBER = '+573237115739'; // Tu número con código de país (ej: 57 para Colombia)

// ==========================================================================
// 1. LOGICA DEL MODAL DE EDAD (UX EFICIENTE)
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
    const modal = document.getElementById('age-modal');
    const btnYes = document.getElementById('btn-yes');
    const btnNo = document.getElementById('btn-no');

    // Verificar si el usuario ya validó su edad anteriormente
    if (localStorage.getItem('isAdult') === 'true') {
        modal.style.display = 'none';
        cargarCatalogo(); // Carga los productos si ya es mayor de edad
    }

    btnYes.addEventListener('click', () => {
        localStorage.setItem('isAdult', 'true');
        modal.style.display = 'none';
        cargarCatalogo();
    });

    btnNo.addEventListener('click', () => {
        alert('Lo sentimos, debes ser mayor de edad para ingresar a Luxu Vapes.');
        window.location.href = 'https://www.google.com'; // Redirección de seguridad
    });
});

// ==========================================================================
// 2. CONEXIÓN CON GOOGLE SHEETS Y RENDERIZADO
// ==========================================================================
async function cargarCatalogo() {
    const gridContainer = document.getElementById('product-grid');

    // Endpoint para leer la hoja de cálculo como JSON de forma nativa y gratuita
    const url = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/gviz/tq?tqx=out:json`;

    try {
        const response = await fetch(url);
        const text = await response.text();

        // Google gviz devuelve un texto con un prefijo que debemos limpiar para tener un JSON puro
        const data = JSON.parse(text.substr(47).slice(0, -2));
        const filas = data.table.rows;

        // Limpiamos el contenedor (quita el mensaje de "Cargando...")
        gridContainer.innerHTML = '';

        // Recorrer cada fila de la hoja de cálculo
        filas.forEach(fila => {
            // Salto de filas (Headers o filas sin un precio numérico válido en la columna G / índice 6)
            if (!fila.c[6] || isNaN(fila.c[6].v)) return;

            // Nuevos índices de columnas según la estructura actualizada
            const marca = fila.c[1] ? fila.c[1].v : '';          // Columna B: Marca
            const modelo = fila.c[2] ? fila.c[2].v : '';         // Columna C: Modelo
            const sabor = fila.c[3] ? fila.c[3].v : '';          // Columna D: Sabor
            const precio = fila.c[6] ? fila.c[6].v : 0;          // Columna G: Precio de Venta
            const stock = fila.c[8] ? parseInt(fila.c[8].v) : 0; // Columna I: Stock Actual
            const imagenUrl = ''; // Sin columna de imagen en este momento (usa placeholder gris)

            // Formatear precio a moneda local
            const precioFormateado = new Intl.NumberFormat('es-CO', {
                style: 'currency',
                currency: 'COP',
                minimumFractionDigits: 0
            }).format(precio);

            // --- LÓGICA DE UI/UX (ESTADOS DE STOCK Y FOMO) ---
            let stockTagHTML = '';
            let cardClass = 'card';
            let botonTexto = 'Pedir por WhatsApp';

            const mensajeWpp = encodeURIComponent(
                `Hola Luxu Vapes! \nMe interesa comprar el siguiente producto:\n\n` +
                `- *Marca:* ${marca}\n` +
                `- *Modelo:* ${modelo}\n` +
                `- *Sabor:* ${sabor}\n` +
                `- *Precio:* ${precioFormateado}\n\n` +
                `¿Está disponible para envío?`
            );

            let urlWhatsapp = `https://wa.me/${WHATSAPP_NUMBER}?text=${mensajeWpp}`;

            if (stock === 0) {
                cardClass = 'card card-out-of-stock';
                stockTagHTML = `<span class="stock-tag" style="background:#444;">Agotado</span>`;
                botonTexto = 'No disponible';
                urlWhatsapp = '#';
            } else if (stock <= 5) {
                stockTagHTML = `<span class="stock-tag stock-low">🔥 ¡Últimas ${stock} uds!</span>`;
            }

            // Crear la estructura HTML de la tarjeta
            const tarjetaHTML = `
                <div class="${cardClass}">
                    ${stockTagHTML}
                    ${imagenUrl ? `<img src="${imagenUrl}" alt="${marca} ${modelo} ${sabor}" loading="lazy">` : `<div style="height:250px; background:#111; border-radius:8px; margin-bottom:15px; display:flex; align-items:center; justify-content:center; color:#555;">Sin Imagen</div>`}
                    <span class="card-brand">${marca}</span>
                    <h3 class="card-title">${modelo} - ${sabor}</h3>
                    <p class="card-price">${precioFormateado}</p>
                    <a href="${urlWhatsapp}" class="btn-wpp" target="_blank">${botonTexto}</a>
                </div>
            `;

            // Inyectar la tarjeta en el Grid
            gridContainer.innerHTML += tarjetaHTML;
        });

    } catch (error) {
        console.error('Error al cargar el inventario:', error);
        gridContainer.innerHTML = `<p style="color: var(--alert-red);">Error al conectar con el inventario. Por favor, intenta más tarde.</p>`;
    }
}