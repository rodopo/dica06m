// ==========================================
// API.JS - Funciones centralizadas para llamadas al backend
// ==========================================

const API_BASE_URL = 'https://dica06.localhost.local:5000';

// ==========================================
// FUNCIÓN PRINCIPAL DE LLAMADAS API
// ==========================================

async function apiCall(method, endpoint, data = null) {
    const url = `${API_BASE_URL}${endpoint}`;

    const options = {
        method: method,
        headers: {
            'Content-Type': 'application/json',
        },
        credentials: 'include' // Importante para cookies/sesiones
    };

    if (data && (method === 'POST' || method === 'PUT')) {
        options.body = JSON.stringify(data);
    }

    try {
        const response = await fetch(url, options);

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        return result;

    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

// ==========================================
// OBJETO API CON MÉTODOS ORGANIZADOS
// ==========================================

const API = {
    // === CONFIGURACIÓN ===
    getCarreras: () => apiCall('GET', '/Configuracion/GetCarreras'),
    getPlanes: () => apiCall('GET', '/Configuracion/GetPlanes'),
    crearFormato: (formato) => apiCall('POST', '/Configuracion/CrearFormato', formato),
    getFormatosDocente: (idDocente = 1) => apiCall('GET', `/Configuracion/GetFormatosDocente?idDocente=${idDocente}`),
    eliminarFormato: (idFormato) => apiCall('POST', '/Configuracion/EliminarFormato', { idFormato }),

    // === ESTUDIANTES ===
    getDatosFormato: (id) => apiCall('GET', `/Estudiantes/GetDatosFormato?id=${id}`),
    getCarrerasParaFiltro: () => apiCall('GET', '/Estudiantes/GetCarrerasParaFiltro'),
    getCuatrimestresParaFiltro: () => apiCall('GET', '/Estudiantes/GetCuatrimestresParaFiltro'),
    getGruposDisponibles: (idCarrera, idCuatrimestre) => {
        let url = '/Estudiantes/GetGruposDisponibles?';
        if (idCarrera) url += `idCarrera=${idCarrera}&`;
        if (idCuatrimestre) url += `idCuatrimestre=${idCuatrimestre}`;
        return apiCall('GET', url);
    },
    cargarEstudiantesPorGrupo: (idFormatoCalificacion, idGrupoCuatrimestre) =>
        apiCall('POST', '/Estudiantes/CargarEstudiantesPorGrupo', { idFormatoCalificacion, idGrupoCuatrimestre }),
    eliminarEstudiante: (idCalificacion) => apiCall('POST', '/Estudiantes/EliminarEstudiante', { idCalificacion }),
    eliminarTodosEstudiantes: (idFormatoCalificacion) =>
        apiCall('POST', '/Estudiantes/EliminarTodosEstudiantes', { idFormatoCalificacion }),
    crearCalificaciones: (idFormatoCalificacion) =>
        apiCall('POST', '/Estudiantes/CrearCalificaciones', { idFormatoCalificacion }),

    // === EVALUACIÓN ===
    getDatosEvaluacion: (id) => apiCall('GET', `/Evaluacion/GetDatosEvaluacion?id=${id}`),
    guardarCalificacion: (detalle) => apiCall('POST', '/Evaluacion/GuardarCalificacionDetalle', detalle)
};

// ==========================================
// FUNCIONES DE UTILIDAD
// ==========================================

function mostrarError(mensaje) {
    alert('❌ Error: ' + mensaje);
}

function mostrarExito(mensaje) {
    alert('✅ ' + mensaje);
}

function mostrarMensaje(mensaje, tipo = 'info') {
    const icono = tipo === 'error' ? '❌' : tipo === 'success' ? '✅' : 'ℹ️';
    alert(`${icono} ${mensaje}`);
}

function mostrarLoading(mostrar, elemento = null) {
    if (elemento) {
        elemento.style.display = mostrar ? 'block' : 'none';
    }
}

// ==========================================
// FUNCIÓN PARA OBTENER PARÁMETROS DE URL
// ==========================================

function obtenerParametroURL(nombre) {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get(nombre);
}

// ==========================================
// FUNCIÓN PARA FORMATEAR NÚMEROS
// ==========================================

function formatearNumero(numero) {
    if (numero === null || numero === undefined) return '';
    return parseFloat(numero).toFixed(2);
}