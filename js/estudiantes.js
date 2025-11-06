// ==========================================
// ESTUDIANTES.JS - Gestión de estudiantes por formato
// ==========================================

let formatoActual = null;

document.addEventListener('DOMContentLoaded', function () {
    cargarFormatoActivo();
});

// ==========================================
// CARGAR FORMATO ACTIVO
// ==========================================

function cargarFormatoActivo() {
    const formatoGuardado = localStorage.getItem('formatoActivo');

    if (!formatoGuardado) {
        mostrarError('⚠️ No hay formato activo. Redirigiendo a configuración...');
        setTimeout(() => {
            window.location.href = 'configuracion.html';
        }, 2000);
        return;
    }

    try {
        formatoActual = JSON.parse(formatoGuardado);
        console.log('Formato activo cargado:', formatoActual);
        cargarDatosFormato();
    } catch (error) {
        console.error('Error al parsear formato:', error);
        mostrarError('Error al cargar formato. Redirigiendo...');
        setTimeout(() => {
            window.location.href = 'configuracion.html';
        }, 2000);
    }
}

// ==========================================
// CARGAR DATOS DEL FORMATO
// ==========================================

async function cargarDatosFormato() {
    try {
        const data = await API.getDatosFormato(formatoActual.idFormato);

        if (!data.success) {
            mostrarError(data.message);
            return;
        }

        // Mostrar información del formato
        mostrarInformacionFormato(data.formato);

        // Mostrar estudiantes
        mostrarEstudiantes(data.estudiantes || []);

    } catch (error) {
        console.error('Error al cargar datos del formato:', error);
        mostrarError('Error al cargar los datos del formato');
    }
}

// ==========================================
// MOSTRAR INFORMACIÓN DEL FORMATO
// ==========================================

function mostrarInformacionFormato(formato) {
    // Actualizar campos de información
    document.getElementById('maestro').textContent = formato.NombreMaestro || '-';
    document.getElementById('materia').textContent = formato.Materia || '-';
    document.getElementById('grupo').textContent = `${formato.Cuatrimestre || '-'} - ${formato.Grupo || '-'}`;
    document.getElementById('periodo').textContent = formato.PeriodoEscolar || '-';

    const planTexto = formato.IdPlan === 1 ? 'Nuevo 2024 (Mínima 7.0)' : 'Anterior 2019 (Mínima 8.0)';
    document.getElementById('plan').textContent = planTexto;
    document.getElementById('unidades').textContent = formato.NumeroUnidades || '-';
}

// ==========================================
// MOSTRAR ESTUDIANTES
// ==========================================

function mostrarEstudiantes(estudiantes) {
    const tbody = document.getElementById('tablaEstudiantes');
    const contador = document.getElementById('totalEstudiantes');

    if (!tbody || !contador) return;

    tbody.innerHTML = '';
    contador.textContent = estudiantes.length;

    if (estudiantes.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align: center; padding: 50px;">
                    <i class="fa fa-users fa-4x" style="opacity: 0.3; color: #6c757d;"></i>
                    <p style="margin-top: 20px; font-size: 16px; color: #6c757d;">No hay estudiantes cargados</p>
                    <p style="color: #6c757d;">Haz clic en "Cargar Grupo" para agregar estudiantes</p>
                </td>
            </tr>
        `;
        return;
    }

    estudiantes.forEach((estudiante, index) => {
        const row = tbody.insertRow();
        row.innerHTML = `
            <td style="text-align: center;">${index + 1}</td>
            <td>${estudiante.Matricula || 'N/A'}</td>
            <td>${estudiante.NombreCompleto || 'Sin nombre'}</td>
            <td>${estudiante.CorreoElectronico || 'N/A'}</td>
            <td style="text-align: center;">
                <button onclick="eliminarEstudiante(${estudiante.IdCalificacion || 0}, '${(estudiante.NombreCompleto || '').replace(/'/g, "\\'")}')" 
                        class="btn-eliminar"
                        style="background: #dc3545; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer; font-size: 13px;">
                    <i class="fa fa-trash"></i> Eliminar
                </button>
            </td>
        `;
    });
}

// ==========================================
// ABRIR MODAL DE GRUPOS
// ==========================================

function abrirModalGrupos() {
    const modal = document.getElementById('modalGrupos');
    if (modal) {
        modal.style.display = 'block';
        cargarFiltros();
        cargarGrupos();
    }
}

// ==========================================
// CERRAR MODAL DE GRUPOS
// ==========================================

function cerrarModalGrupos() {
    const modal = document.getElementById('modalGrupos');
    if (modal) {
        modal.style.display = 'none';
    }
}

// ==========================================
// CARGAR FILTROS DEL MODAL
// ==========================================

async function cargarFiltros() {
    try {
        // Cargar carreras para filtro (CORRECCIÓN: usar endpoint de Estudiantes)
        const dataCarreras = await API.getCarrerasParaFiltro();

        if (dataCarreras.success && dataCarreras.carreras) {
            const selectCarrera = document.getElementById('filtroCarrera');
            if (selectCarrera) {
                selectCarrera.innerHTML = '<option value="">Todas las carreras</option>';
                dataCarreras.carreras.forEach(carrera => {
                    const option = document.createElement('option');
                    option.value = carrera.IdCarrera;
                    option.textContent = carrera.NombreCarrera;
                    selectCarrera.appendChild(option);
                });
            }
        }

        // Cargar cuatrimestres para filtro
        const dataCuatrimestres = await API.getCuatrimestresParaFiltro();

        if (dataCuatrimestres.success && dataCuatrimestres.cuatrimestres) {
            const selectCuatrimestre = document.getElementById('filtroCuatrimestre');
            if (selectCuatrimestre) {
                selectCuatrimestre.innerHTML = '<option value="">Todos los cuatrimestres</option>';
                dataCuatrimestres.cuatrimestres.forEach(cuatri => {
                    const option = document.createElement('option');
                    option.value = cuatri.IdCuatrimestre;
                    option.textContent = cuatri.NombreCuatrimestre + '°';
                    selectCuatrimestre.appendChild(option);
                });
            }
        }
    } catch (error) {
        console.error('Error al cargar filtros:', error);
    }
}

// ==========================================
// CARGAR GRUPOS DISPONIBLES
// ==========================================

async function cargarGrupos() {
    const idCarrera = document.getElementById('filtroCarrera')?.value || null;
    const idCuatrimestre = document.getElementById('filtroCuatrimestre')?.value || null;

    const loadingElement = document.getElementById('loadingGrupos');
    const listaElement = document.getElementById('listaGrupos');

    if (loadingElement) loadingElement.style.display = 'block';
    if (listaElement) listaElement.innerHTML = '';

    try {
        const data = await API.getGruposDisponibles(idCarrera, idCuatrimestre);

        if (loadingElement) loadingElement.style.display = 'none';

        if (!data.success) {
            mostrarError(data.message);
            return;
        }

        mostrarGrupos(data.grupos || []);
    } catch (error) {
        if (loadingElement) loadingElement.style.display = 'none';
        console.error('Error al cargar grupos:', error);
        mostrarError('Error al cargar los grupos disponibles');
    }
}

// ==========================================
// MOSTRAR GRUPOS EN EL MODAL
// ==========================================

function mostrarGrupos(grupos) {
    const container = document.getElementById('listaGrupos');

    if (!container) return;

    container.innerHTML = '';

    if (grupos.length === 0) {
        container.innerHTML = `
            <div style="text-align: center; padding: 40px;">
                <i class="fa fa-search fa-3x" style="opacity: 0.3; color: #6c757d;"></i>
                <p style="margin-top: 15px; color: #6c757d;">No se encontraron grupos con los filtros aplicados</p>
            </div>
        `;
        return;
    }

    grupos.forEach(grupo => {
        const deshabilitado = grupo.TotalAlumnos === 0;
        const card = document.createElement('div');

        card.style.cssText = `
            background: ${deshabilitado ? '#f8f9fa' : 'white'};
            border: 2px solid ${deshabilitado ? '#dee2e6' : '#17a2b8'};
            border-radius: 8px;
            padding: 20px;
            margin-bottom: 15px;
            cursor: ${deshabilitado ? 'not-allowed' : 'pointer'};
            opacity: ${deshabilitado ? '0.6' : '1'};
            transition: all 0.3s;
        `;

        if (!deshabilitado) {
            card.onclick = () => seleccionarGrupo(grupo.IdGrupoCuatrimestre, grupo, grupo.TotalAlumnos);
            card.onmouseover = () => card.style.background = '#e7f6f8';
            card.onmouseout = () => card.style.background = 'white';
        }

        card.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: start;">
                <div style="flex: 1;">
                    <div style="font-size: 18px; font-weight: bold; color: #333; margin-bottom: 8px;">
                        ${grupo.NombrePeriodo || 'Sin período'} | ${grupo.NombreCuatrimestre}° - ${grupo.NombreGrupo}
                    </div>
                    <div style="font-size: 14px; color: #666; margin-top: 5px;">
                        ${grupo.NombreCarrera}
                    </div>
                </div>
                <div style="text-align: center; margin-left: 20px; min-width: 80px;">
                    <div style="font-size: 36px; font-weight: bold; color: ${deshabilitado ? '#6c757d' : '#28a745'};">
                        ${grupo.TotalAlumnos}
                    </div>
                    <div style="font-size: 12px; color: #666;">
                        ${grupo.TotalAlumnos === 1 ? 'alumno' : 'alumnos'}
                    </div>
                </div>
            </div>
        `;

        container.appendChild(card);
    });
}

// ==========================================
// SELECCIONAR GRUPO
// ==========================================

async function seleccionarGrupo(idGrupoCuatrimestre, grupoInfo, totalAlumnos) {
    const confirmar = confirm(
        `¿Deseas cargar ${totalAlumnos} estudiante${totalAlumnos !== 1 ? 's' : ''} del grupo ${grupoInfo.NombreCuatrimestre}° - ${grupoInfo.NombreGrupo}?\n\n` +
        `⚠️ ADVERTENCIA: Esto eliminará los estudiantes actuales del formato (si los hay) y los reemplazará con los del grupo seleccionado.`
    );

    if (!confirmar) return;

    cerrarModalGrupos();

    try {
        // Mostrar loading en la tabla
        const tbody = document.getElementById('tablaEstudiantes');
        if (tbody) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" style="text-align: center; padding: 40px;">
                        <i class="fa fa-spinner fa-spin fa-3x" style="color: #17a2b8;"></i>
                        <p style="margin-top: 15px; color: #6c757d;">Cargando estudiantes...</p>
                    </td>
                </tr>
            `;
        }

        const data = await API.cargarEstudiantesPorGrupo(
            formatoActual.idFormato,
            idGrupoCuatrimestre
        );

        if (data.success) {
            mostrarExito(data.message || `Se cargaron ${data.totalEstudiantes} estudiantes exitosamente`);
            // Recargar datos
            await cargarDatosFormato();
        } else {
            mostrarError(data.message || 'Error al cargar estudiantes');
            // Recargar datos por si acaso
            await cargarDatosFormato();
        }
    } catch (error) {
        console.error('Error:', error);
        mostrarError('Error al cargar los estudiantes del grupo');
        // Recargar datos
        await cargarDatosFormato();
    }
}

// ==========================================
// APLICAR FILTROS
// ==========================================

function aplicarFiltros() {
    cargarGrupos();
}

// ==========================================
// LIMPIAR FILTROS
// ==========================================

function limpiarFiltros() {
    document.getElementById('filtroCarrera').value = '';
    document.getElementById('filtroCuatrimestre').value = '';
    cargarGrupos();
}

// ==========================================
// ELIMINAR ESTUDIANTE INDIVIDUAL
// ==========================================

async function eliminarEstudiante(idCalificacion, nombreCompleto) {
    if (!idCalificacion || idCalificacion === 0) {
        mostrarError('⚠️ ID de calificación no válido');
        return;
    }

    const confirmar = confirm(`¿Estás seguro de eliminar a:\n\n${nombreCompleto}?`);

    if (!confirmar) return;

    try {
        const data = await API.eliminarEstudiante(idCalificacion);

        if (data.success) {
            mostrarExito(data.message || 'Estudiante eliminado exitosamente');
            // Recargar tabla
            await cargarDatosFormato();
        } else {
            mostrarError(data.message || 'Error al eliminar estudiante');
        }
    } catch (error) {
        console.error('Error:', error);
        mostrarError('Error al eliminar el estudiante');
    }
}

// ==========================================
// ELIMINAR TODOS LOS ESTUDIANTES
// ==========================================

async function eliminarTodosEstudiantes() {
    const total = parseInt(document.getElementById('totalEstudiantes')?.textContent || '0');

    if (total === 0) {
        mostrarError('⚠️ No hay estudiantes para eliminar');
        return;
    }

    const confirmar1 = confirm(
        `⚠️ ADVERTENCIA\n\n` +
        `Estás a punto de eliminar TODOS los ${total} estudiante${total !== 1 ? 's' : ''} del formato.\n\n` +
        `Esta acción NO se puede deshacer.\n\n` +
        `¿Deseas continuar?`
    );

    if (!confirmar1) return;

    const confirmar2 = confirm(
        `⚠️⚠️ ÚLTIMA CONFIRMACIÓN ⚠️⚠️\n\n` +
        `Se eliminarán ${total} estudiante${total !== 1 ? 's' : ''} y todas sus calificaciones.\n\n` +
        `¿Estás COMPLETAMENTE SEGURO?`
    );

    if (!confirmar2) return;

    try {
        const data = await API.eliminarTodosEstudiantes(formatoActual.idFormato);

        if (data.success) {
            mostrarExito(data.message || `Se eliminaron ${data.totalEliminados} estudiantes exitosamente`);
            // Recargar tabla
            await cargarDatosFormato();
        } else {
            mostrarError(data.message || 'Error al eliminar estudiantes');
        }
    } catch (error) {
        console.error('Error:', error);
        mostrarError('Error al eliminar los estudiantes');
    }
}

// ==========================================
// CONTINUAR A EVALUACIÓN
// ==========================================

async function continuarEvaluacion() {
    const total = parseInt(document.getElementById('totalEstudiantes')?.textContent || '0');

    if (total === 0) {
        mostrarError('⚠️ Primero debes cargar estudiantes antes de continuar a la evaluación');
        return;
    }

    try {
        // Verificar que existan registros de calificaciones
        const data = await API.crearCalificaciones(formatoActual.idFormato);

        if (data.success) {
            // Redirigir a evaluación con el ID del formato
            window.location.href = `evaluacion.html?id=${formatoActual.idFormato}`;
        } else {
            mostrarError(data.message || 'Error al preparar las calificaciones');
        }
    } catch (error) {
        console.error('Error:', error);
        mostrarError('Error al continuar a evaluación');
    }
}