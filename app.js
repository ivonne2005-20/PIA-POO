// 1. CONFIGURACIÓN DE CREDENCIALES (Asegúrate de poner tus datos reales aquí)
const SUPABASE_URL = "https://fhtovxtfuhwfchwdurik.supabase.co"; 
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZodG92eHRmdWh3ZmNod2R1cmlrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkzMDk0ODIsImV4cCI6MjA5NDg4NTQ4Mn0.INxZo3wuZWNZoRsDxIehtVF6uWA820ZhA27C5KuYIms"; 

const supabaseDB = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Ejecutar todas las consultas e inicializar los menús al cargar la página
document.addEventListener('DOMContentLoaded', () => {
    actualizarSelectAutores();
    actualizarSelectLectores();
    actualizarSelectLibros();
    actualizarSelectPrestamos(); // Llenar el menú de multas
    mostrarPrestamos();
    mostrarMultas();
});

// --- FUNCIONES PARA REFRESCAR LOS MENÚS DESPLEGABLES (SELECTS) ---

async function actualizarSelectAutores() {
    const select = document.getElementById('lib-autor-select');
    if (!select) return;

    const { data, error } = await supabaseDB.from('autor').select('id_autor, nombre');
    if (error) {
        console.error("Error en tabla autor:", error.message);
        select.innerHTML = '<option value="">⚠️ Error al cargar autores</option>';
        return;
    }
    
    if (data && data.length > 0) {
        select.innerHTML = '<option value="">-- Selecciona un Autor --</option>';
        data.forEach(a => {
            select.innerHTML += `<option value="${a.id_autor}">${a.nombre}</option>`;
        });
    } else {
        select.innerHTML = '<option value="">(Registra un autor primero en la sección Autores)</option>';
    }
}

async function actualizarSelectLectores() {
    const select = document.getElementById('pres-lector-select');
    if (!select) return;

    const { data, error } = await supabaseDB.from('lectores').select('id_lector, nombre');
    if (error) { console.error(error.message); return; }

    if (data && data.length > 0) {
        select.innerHTML = '<option value="">-- Selecciona un Lector --</option>';
        data.forEach(l => {
            select.innerHTML += `<option value="${l.id_lector}">${l.nombre}</option>`;
        });
    } else {
        select.innerHTML = '<option value="">(Registra un lector en la sección Lectores)</option>';
    }
}

async function actualizarSelectLibros() {
    const select = document.getElementById('pres-libro-select');
    if (!select) return;

    const { data, error } = await supabaseDB.from('libro').select('id_libro, nombre');
    if (error) { console.error(error.message); return; }

    if (data && data.length > 0) {
        select.innerHTML = '<option value="">-- Selecciona un Libro --</option>';
        data.forEach(lib => {
            select.innerHTML += `<option value="${lib.id_libro}">${lib.nombre}</option>`;
        });
    } else {
        select.innerHTML = '<option value="">(Registra un libro en la sección Libros)</option>';
    }
}

// Carga los préstamos activos para que puedas aplicarles una multa
async function actualizarSelectPrestamos() {
    const select = document.getElementById('mul-prestamo-select');
    if (!select) return;

    // Pedimos el ID del préstamo y el nombre del lector asociado usando la relación
    const { data, error } = await supabaseDB.from('prestamo').select('id_prestamo, lectores(nombre)');
    
    if (error) {
        console.error("Error al cargar select de préstamos:", error.message);
        select.innerHTML = '<option value="">⚠️ Error al cargar préstamos</option>';
        return;
    }

    if (data && data.length > 0) {
        select.innerHTML = '<option value="">-- Selecciona un Folio de Préstamo --</option>';
        data.forEach(p => {
            const nombreLector = p.lectores?.nombre || "Lector Desconocido";
            select.innerHTML += `<option value="${p.id_prestamo}">Folio: ${p.id_prestamo} - Lector: ${nombreLector}</option>`;
        });
    } else {
        // Al estar la base de datos limpia, aparecerá este mensaje instructivo
        select.innerHTML = '<option value="">(No hay préstamos registrados. Crea uno en Servicios)</option>';
    }
}

// --- PROCESAMIENTO DE FORMULARIOS (INSERTS) ---

// Guardar Autor
document.getElementById('form-autor').addEventListener('submit', async (e) => {
    e.preventDefault();
    const nombre = document.getElementById('aut-nombre').value;
    const nacionalidad = document.getElementById('aut-nacionalidad').value;
    const anio = document.getElementById('aut-anio').value;

    const { error } = await supabaseDB.from('autor').insert([{ nombre, nacionalidad, anio_nacimiento: anio || null }]);
    if (!error) { 
        alert("¡Autor guardado con éxito!"); 
        document.getElementById('form-autor').reset(); 
        actualizarSelectAutores(); 
    } else { alert("Error al guardar: " + error.message); }
});

// Guardar Libro
document.getElementById('form-libro').addEventListener('submit', async (e) => {
    e.preventDefault();
    const nombre = document.getElementById('lib-nombre').value;
    const tipo = document.getElementById('lib-tipo').value;
    const editorial = document.getElementById('lib-editorial').value;
    const anio = document.getElementById('lib-anio').value;
    const id_autor = document.getElementById('lib-autor-select').value;

    const { error } = await supabaseDB.from('libro').insert([{ nombre, tipo, editorial, anio: anio || null, id_autor }]);
    if (!error) { 
        alert("¡Libro guardado con éxito!"); 
        document.getElementById('form-libro').reset(); 
        actualizarSelectLibros(); 
    } else { alert("Error al guardar libro: " + error.message); }
});

// Guardar Lector (ACTUALIZADO: Incluye el teléfono celular de alertas)
document.getElementById('form-lector').addEventListener('submit', async (e) => {
    e.preventDefault();
    const nombre = document.getElementById('lec-nombre').value;
    const facultad = document.getElementById('lec-facultad').value;
    const telefono = document.getElementById('lec-telefono').value; // <-- Captura el número del input nuevo

    const { error } = await supabaseDB.from('lectores').insert([{ 
        nombre: nombre, 
        facultad: facultad, 
        telefono: telefono // <-- Envía el teléfono a la base de datos
    }]);

    if (!error) { 
        alert("¡Lector registrado con éxito! Sistema de alertas SMS/WhatsApp preparado."); 
        document.getElementById('form-lector').reset(); 
        actualizarSelectLectores(); // <-- Actualiza los dropdowns en tiempo real
    } else { 
        alert("Error al guardar lector: " + error.message); 
    }
});

// Guardar Préstamo
document.getElementById('form-prestamo').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id_lector = document.getElementById('pres-lector-select').value;
    const id_libro = document.getElementById('pres-libro-select').value;
    const fecha_devolucion = document.getElementById('pres-fecha-dev').value;

    const { error } = await supabaseDB.from('prestamo').insert([{ id_lector, id_libro, fecha_devolucion }]);
    if (!error) { 
        alert("¡Préstamo registrado correctamente!"); 
        document.getElementById('form-prestamo').reset(); 
        mostrarPrestamos(); 
        actualizarSelectPrestamos(); // Alerta inmediata al módulo de multas
    } else { alert("Error al registrar préstamo: " + error.message); }
});

// Guardar Multa
document.getElementById('form-multa').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id_prestamo = document.getElementById('mul-prestamo-select').value;
    const dias_retraso = document.getElementById('mul-dias').value;
    const monto = document.getElementById('mul-monto').value;

    const { error } = await supabaseDB.from('multa').insert([{ id_prestamo, dias_retraso, monto }]);
    if (!error) { 
        alert("¡Multa aplicada con éxito!"); 
        document.getElementById('form-multa').reset(); 
        mostrarMultas(); 
    } else { alert("Error al aplicar multa: " + error.message); }
});

// --- CONSULTAS PARA TABLAS Y BITÁCORAS (SELECT JOINS) ---

async function mostrarPrestamos() {
    const tbody = document.querySelector('#tabla-prestamos tbody');
    if (!tbody) return;
    
    tbody.innerHTML = "<tr><td colspan='5'>Cargando bitácora...</td></tr>";

    const { data, error } = await supabaseDB.from('prestamo').select('id_prestamo, fecha_retiro, fecha_devolucion, lectores(nombre), libro(nombre)');
    if (error) { 
        console.error(error.message);
        tbody.innerHTML = "<tr><td colspan='5'>⚠️ Error al cargar la bitácora.</td></tr>";
        return; 
    }

    tbody.innerHTML = "";
    if (data.length === 0) {
        tbody.innerHTML = "<tr><td colspan='5'>No hay préstamos activos registrados.</td></tr>";
    } else {
        data.forEach(p => {
            tbody.innerHTML += `
                <tr>
                    <td>${p.id_prestamo}</td>
                    <td>${p.lectores?.nombre || 'Desconocido'}</td>
                    <td>${p.libro?.nombre || 'Desconocido'}</td>
                    <td>${p.fecha_retiro}</td>
                    <td>${p.fecha_devolucion}</td>
                </tr>`;
        });
    }
}

async function mostrarMultas() {
    const tbody = document.querySelector('#tabla-multas tbody');
    if (!tbody) return;
    
    tbody.innerHTML = "<tr><td colspan='5'>Cargando multas...</td></tr>";

    const { data, error } = await supabaseDB.from('multa').select('id_multa, id_prestamo, dias_retraso, monto, prestamo(lectores(nombre))');
    if (error) { 
        console.error(error.message);
        tbody.innerHTML = "<tr><td colspan='5'>⚠️ Error al cargar historial.</td></tr>";
        return; 
    }

    tbody.innerHTML = "";
    if (data.length === 0) {
        tbody.innerHTML = "<tr><td colspan='5'>No hay multas registradas en el sistema.</td></tr>";
    } else {
        data.forEach(m => {
            tbody.innerHTML += `
                <tr>
                    <td>${m.id_multa}</td>
                    <td>${m.id_prestamo}</td>
                    <td>${m.prestamo?.lectores?.nombre || 'Desconocido'}</td>
                    <td>${m.dias_retraso} días</td>
                    <td>$${parseFloat(m.monto).toFixed(2)}</td>
                </tr>`;
        });
    }
}
