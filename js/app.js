// ==========================================
// APP.JS - Gestión de formato activo y funciones globales
// ==========================================

let formatoActivo = null;

// ==========================================
// FUNCIONES DE GESTIÓN DE FORMATO ACTIVO
// ==========================================

function inicializarFormatoActivo() {
    const formatoGuardado = localStorage.getItem('formatoActivo');

    if (!formatoGuardado) {
        return null;
    }

    try {
        formatoActivo = JSON.parse(formatoGuardado);
        return formatoActivo;
    } catch (error) {
        console.error('Error al parsear formato activo:', error);
        localStorage.removeItem('formatoActivo');
        return null;
    }
}

function guardarFormatoActivo(formato) {
    try {
        localStorage.setItem('formatoActivo', JSON.stringify(formato));
        formatoActivo = formato;
        console.log('Formato activo guardado:', formato);
    } catch (error) {
        console.error('Error al guardar formato activo:', error);
    }
}

function obtenerFormatoActivo() {
    if (!formatoActivo) {
        formatoActivo = inicializarFormatoActivo();
    }
    return formatoActivo;
}

function limpiarFormatoActivo() {
    localStorage.removeItem('formatoActivo');
    formatoActivo = null;
    console.log('Formato activo limpiado');
}

// ==========================================
// ACTUALIZAR NAVBAR CON FORMATO ACTIVO
// ==========================================

async function actualizarFormatoNavbar() {
    const span = document.getElementById('formatoTextoNavbar');
    if (!span) return;

    const formatoActivo = obtenerFormatoActivo();

    if (!formatoActivo || !formatoActivo.idFormato) {
        span.textContent = 'Sin formato activo';
        return;
    }

    try {
        // Obtener datos del formato activo
        const resultado = await API.getDatosFormato(formatoActivo.idFormato);

        if (resultado && resultado.success && resultado.formato) {
            const formato = resultado.formato;
            span.textContent = `${formato.Materia} - ${formato.Cuatrimestre}${formato.Grupo}`;
        } else {
            span.textContent = 'Sin formato activo';
        }
    } catch (error) {
        console.error('Error actualizando navbar:', error);
        span.textContent = 'Sin formato activo';
    }
}

// ==========================================
// FUNCIONES DE FORMATO DE DATOS
// ==========================================

function formatearFecha(fecha) {
    if (!fecha) return '-';
    const d = new Date(fecha);
    return d.toLocaleDateString('es-MX', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

function formatearFechaCorta(fecha) {
    if (!fecha) return '-';
    const d = new Date(fecha);
    return d.toLocaleDateString('es-MX');
}

function formatearHora(fecha) {
    if (!fecha) return '-';
    const d = new Date(fecha);
    return d.toLocaleTimeString('es-MX', {
        hour: '2-digit',
        minute: '2-digit'
    });
}

// ==========================================
// FUNCIONES DE VALIDACIÓN
// ==========================================

function validarCalificacion(valor) {
    const num = parseFloat(valor);
    return !isNaN(num) && num >= 0 && num <= 10;
}

function validarCampoRequerido(valor) {
    return valor !== null && valor !== undefined && valor.toString().trim() !== '';
}

function validarEmail(email) {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
}

// ==========================================
// FUNCIONES DE UI
// ==========================================

function mostrarCargando(elemento, mostrar = true) {
    if (!elemento) return;

    if (mostrar) {
        elemento.innerHTML = `
            <div style="text-align: center; padding: 40px;">
                <i class="fa fa-spinner fa-spin fa-3x" style="color: #17a2b8;"></i>
                <p style="margin-top: 15px; color: #6c757d;">Cargando...</p>
            </div>
        `;
    }
}

function mostrarMensajeVacio(elemento, mensaje = 'No hay datos disponibles') {
    if (!elemento) return;

    elemento.innerHTML = `
        <div style="text-align: center; padding: 40px;">
            <i class="fa fa-inbox fa-3x" style="color: #6c757d; opacity: 0.5;"></i>
            <p style="margin-top: 15px; color: #6c757d;">${mensaje}</p>
        </div>
    `;
}

function deshabilitarBoton(boton, deshabilitar = true) {
    if (!boton) return;
    boton.disabled = deshabilitar;
    if (deshabilitar) {
        boton.style.opacity = '0.6';
        boton.style.cursor = 'not-allowed';
    } else {
        boton.style.opacity = '1';
        boton.style.cursor = 'pointer';
    }
}

// ==========================================
// FUNCIÓN PARA MOSTRAR SELECTOR DE FORMATOS
// Abre modal inmediatamente y luego carga datos (con reintento)
// ==========================================

async function mostrarSelectorFormatos() {
    // Insertar modal básico con loading
    const existing = document.getElementById('modalFormatos');
    if (existing) return; // ya abierto

    const modalHtml = `
        <div id="modalFormatos" class="modal-overlay">
            <div class="modal-formatos" role="dialog" aria-modal="true" aria-labelledby="modalFormatosTitle">
                <div class="modal-header">
                    <h2 id="modalFormatosTitle"><i class="fa fa-folder-open" style="margin-right:8px;color:#17a2b8;"></i> Mis Formatos</h2>
                    <button class="btn-cerrar" onclick="cerrarModalFormatos()" aria-label="Cerrar">×</button>
                </div>
                <div class="modal-body" id="modalFormatosBody">
                    <div style="text-align:center; padding:40px;">
                        <i class="fa fa-spinner fa-spin" style="font-size:28px; color:#17a2b8;"></i>
                        <p style="margin-top:12px; color:#6c757d;">Cargando formatos...</p>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn-secundario" onclick="cerrarModalFormatos()">Cancelar</button>
                </div>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHtml);

    // Intentar cargar formatos y renderizarlos (con reintento)
    await cargarYMostrarFormatos();
}

async function cargarYMostrarFormatos() {
    const body = document.getElementById('modalFormatosBody');
    if (!body) return;

    // Muestra loading
    mostrarCargando(body, true);

    try {
        const resultado = await API.getFormatosDocente();

        if (!resultado || !resultado.success) {
            const mensaje = (resultado && resultado.message) ? resultado.message : 'No se pudieron cargar los formatos';
            body.innerHTML = `
                <div style="text-align:center; padding: 30px; color:#6c757d;">
                    <p style="margin-bottom:12px;">${mensaje}</p>
                    <button class="btn-principal" id="btnReintentarFormatos">Reintentar</button>
                </div>
            `;
            document.getElementById('btnReintentarFormatos').addEventListener('click', cargarYMostrarFormatos);
            return;
        }

        const formatos = resultado.formatos;

        if (!formatos || formatos.length === 0) {
            body.innerHTML = `<div style="text-align:center; padding: 40px; color: #6c757d;">No tienes formatos creados. Ve a Configuración para crear uno nuevo.</div>`;
            return;
        }

        // Renderizar lista usando las clases CSS
        let html = '';
        formatos.forEach(formato => {
            const estadoClass = formato.Estado === 'finalizado' ? 'finalizado' :
                formato.Estado === 'en-progreso' ? 'en-progreso' : 'sin-iniciar';

            html += `
                <div id="formato-card-${formato.IdFormatoCalificacion}" class="formato-item" data-id="${formato.IdFormatoCalificacion}" onclick="seleccionarFormato(${formato.IdFormatoCalificacion})" style="position:relative;">
                    <div class="formato-icono">
                        <i class="fa fa-folder" style="color:#17a2b8;"></i>
                    </div>
                    <div class="formato-detalle">
                        <div class="formato-titulo">${formato.Materia}</div>
                        <div class="formato-subtitulo">
                            <div><strong>Maestro:</strong> ${formato.NombreMaestro}</div>
                            <div><strong>Período:</strong> ${formato.PeriodoEscolar}</div>
                            <div><strong>Estudiantes:</strong> ${formato.TotalEstudiantes}</div>
                        </div>
                        <div style="display:grid; grid-template-columns: repeat(2, 1fr); gap:6px; margin-top:8px; color:#6c757d; font-size:0.95rem;">
                            <div><strong>Grupo:</strong> ${formato.Cuatrimestre} - ${formato.Grupo}</div>
                            <div><strong>Plan:</strong> ${formato.PlanTexto}</div>
                            <div><strong>Unidades:</strong> ${formato.NumeroUnidades}</div>
                            <div style="text-align:right;">
                                <span class="badge-estado ${estadoClass}" style="margin-right:8px;">${formato.EstadoTexto}</span>
                                <span class="badge-progreso">${formato.Porcentaje}%</span>
                            </div>
                        </div>
                    </div>
                    <div class="formato-acciones" aria-hidden="true" style="position:absolute; top:12px; right:12px;">
                        <button title="Eliminar formato" class="btn-eliminar" onclick="event.stopPropagation(); eliminarFormatoUI(${formato.IdFormatoCalificacion}, this)">
                            <i class="fa fa-trash"></i>
                        </button>
                    </div>
                </div>
            `;
        });

        body.innerHTML = html;
    } catch (error) {
        console.error('Error cargando formatos:', error);
        body.innerHTML = `
            <div style="text-align:center; padding: 30px; color:#6c757d;">
                <p style="margin-bottom:12px;">Error al conectar con el servidor. Revisa la consola o tu configuración de red.</p>
                <button class="btn-principal" id="btnReintentarFormatos">Reintentar</button>
            </div>
        `;
        document.getElementById('btnReintentarFormatos').addEventListener('click', cargarYMostrarFormatos);
    }
}

function cerrarModalFormatos() {
    const modal = document.getElementById('modalFormatos');
    if (modal) {
        modal.remove();
    }
}

function seleccionarFormato(idFormato) {
    guardarFormatoActivo({ idFormato: idFormato });
    cerrarModalFormatos();
    window.location.href = 'estudiantes.html';      
}

// ==========================================
// ELIMINAR FORMATO (UI + API)
// ==========================================

async function eliminarFormatoUI(idFormato, boton) {
    if (!confirm('¿Deseas eliminar este formato y todos sus datos asociados? Esta acción no se puede deshacer.')) {
        return;
    }

    try {
        // Deshabilitar botón y mostrar spinner
        boton.disabled = true;
        const originalHTML = boton.innerHTML;
        boton.innerHTML = '<i class="fa fa-spinner fa-spin"></i>';

        const resultado = await API.eliminarFormato(idFormato);

        if (!resultado) {
            mostrarError('Respuesta inválida del servidor');
            boton.disabled = false;
            boton.innerHTML = originalHTML;
            return;
        }

        if (!resultado.success) {
            mostrarError(resultado.message || 'Error al eliminar formato');
            boton.disabled = false;
            boton.innerHTML = originalHTML;
            return;
        }

        // Remover la tarjeta del DOM con transición suave
        const card = document.getElementById(`formato-card-${idFormato}`);
        if (card) {
            card.style.transition = 'opacity 300ms ease, transform 300ms ease';
            card.style.opacity = '0';
            card.style.transform = 'translateY(8px)';
            setTimeout(() => card.remove(), 300);
        }

        // Si no quedan formatos, mostrar mensaje
        const lista = document.querySelector('.modal-body');
        if (lista && lista.children.length === 0) {
            lista.innerHTML = `<div style="text-align:center; padding: 40px; color: #6c757d;">No tienes formatos creados. Ve a Configuración para crear uno nuevo.</div>`;
        }

        mostrarExito(resultado.message || 'Formato eliminado');
    } catch (error) {
        console.error('Error al eliminar formato:', error);
        mostrarError('Error al eliminar formato. Intenta de nuevo.');
        boton.disabled = false;
        boton.innerHTML = '<i class="fa fa-trash"></i>';
    }
}

// ==========================================
// INICIALIZACIÓN AL CARGAR PÁGINA
// ==========================================

document.addEventListener('DOMContentLoaded', function () {
    // Inicializar formato activo si existe
    const formato = inicializarFormatoActivo();

    if (formato) {
        console.log('Formato activo detectado:', formato);
    }

    // Actualizar navbar si existe en la página
    if (document.getElementById('formatoTextoNavbar')) {
        actualizarFormatoNavbar();
    }
});