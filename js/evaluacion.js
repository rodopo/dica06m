// ==========================================
// EVALUACION.JS - VERSIÓN MEJORADA COMPLETA
// Sistema DICA06 - UTTN
// ==========================================

let formatoActual = null;
let estudiantesActual = [];
let calificacionesActual = [];

document.addEventListener('DOMContentLoaded', async () => {
    const idFormato = obtenerParametroURL('id');

    if (!idFormato) {
        mostrarError('No se especificó un formato. Redirigiendo...');
        setTimeout(() => {
            window.location.href = 'configuracion.html';
        }, 2000);
        return;
    }

    await cargarDatosEvaluacion(parseInt(idFormato));
    configurarBotones(parseInt(idFormato));
});

// ==========================================
// CARGAR DATOS DE EVALUACIÓN
// ==========================================

async function cargarDatosEvaluacion(idFormato) {
    try {
        const infoElement = document.getElementById('infoFormato');
        if (infoElement) {
            infoElement.innerHTML = `
                <div style="text-align: center; padding: 20px;">
                    <i class="fas fa-spinner fa-spin fa-2x" style="color: #17a2b8;"></i>
                    <p style="margin-top: 10px;">Cargando datos...</p>
                </div>
            `;
        }

        const datos = await API.getDatosEvaluacion(idFormato);

        if (!datos.success) {
            mostrarError('Error al cargar datos: ' + datos.message);
            return;
        }

        // Guardar datos globalmente
        formatoActual = datos.formato;
        estudiantesActual = datos.estudiantes;
        calificacionesActual = datos.calificaciones;

        console.log('✅ Datos cargados:', {
            formato: formatoActual,
            estudiantes: estudiantesActual.length,
            calificaciones: calificacionesActual.length
        });

        // Mostrar información del formato
        mostrarInfoFormato(datos.formato);

        // Mostrar formato activo en el navbar
        mostrarFormatoEnNavbar(datos.formato);

        // Crear tabs de unidades
        crearTabs(datos.formato.NumeroUnidades);

        // Llenar tablas de cada unidad
        llenarTablasEvaluacion();

        // Calcular estadísticas de la Unidad 1 (tab inicial)
        calcularEstadisticasGrupales(1);

    } catch (error) {
        console.error('❌ Error:', error);
        mostrarError('Error al cargar los datos de evaluación: ' + error.message);
    }
}

// ==========================================
// MOSTRAR INFORMACIÓN DEL FORMATO
// ==========================================

function mostrarInfoFormato(formato) {
    const planTexto = formato.IdPlan === 1 ? 'Nuevo 2024 (Mínima 7.0)' : 'Anterior 2019 (Mínima 8.0)';

    const html = `
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px;">
            <div class="info-item"><strong>Maestro:</strong> ${formato.NombreMaestro}</div>
            <div class="info-item"><strong>Materia:</strong> ${formato.Materia}</div>
            <div class="info-item"><strong>Grupo:</strong> ${formato.Cuatrimestre} - ${formato.Grupo}</div>
            <div class="info-item"><strong>Período:</strong> ${formato.PeriodoEscolar}</div>
            <div class="info-item"><strong>Plan:</strong> ${planTexto}</div>
            <div class="info-item"><strong>Unidades:</strong> ${formato.NumeroUnidades}</div>
        </div>
    `;

    document.getElementById('infoFormato').innerHTML = html;
}

// ==========================================
// CREAR TABS DE UNIDADES
// ==========================================

function crearTabs(numeroUnidades) {
    const tabsHeader = document.getElementById('tabsHeader');
    const tabsContent = document.getElementById('tabsContent');

    if (!tabsHeader || !tabsContent) {
        console.error('❌ No se encontraron elementos tabsHeader o tabsContent');
        return;
    }

    let htmlHeader = '';
    let htmlContent = '';

    // Crear tabs de unidades (1 a N)
    for (let i = 1; i <= numeroUnidades; i++) {
        htmlHeader += `
            <button class="tab-button ${i === 1 ? 'active' : ''}" 
                    data-tab="unidad${i}" 
                    onclick="cambiarTab('unidad${i}')">
                <i class="fas fa-book-open"></i> Unidad ${i}
            </button>
        `;

        htmlContent += `
            <div class="tab-content ${i === 1 ? 'active' : ''}" id="unidad${i}">
                <div class="table-responsive">
                    <table class="tabla-evaluacion" id="tabla-unidad${i}">
                        <thead>
                            <tr>
                                <td colspan="100" style="text-align: center; padding: 20px;">
                                    <i class="fas fa-spinner fa-spin"></i> Cargando estudiantes...
                                </td>
                            </tr>
                        </thead>
                    </table>
                </div>
            </div>
        `;
    }

    // 🎯 AGREGAR TAB DE CALIFICACIÓN FINAL
    htmlHeader += `
        <button class="tab-button" 
                data-tab="calificacionFinal" 
                onclick="cambiarTab('calificacionFinal')">
            <i class="fas fa-medal"></i> Calificación Final
        </button>
    `;

    htmlContent += `
        <div class="tab-content" id="calificacionFinal">
            <div class="table-responsive">
                <table class="tabla-evaluacion tabla-final" id="tabla-calificacion-final">
                    <thead>
                        <tr>
                            <td colspan="100" style="text-align: center; padding: 20px;">
                                <i class="fas fa-spinner fa-spin"></i> Cargando...
                            </td>
                        </tr>
                    </thead>
                </table>
            </div>
        </div>
    `;

    tabsHeader.innerHTML = htmlHeader;
    tabsContent.innerHTML = htmlContent;

    console.log('✅ Tabs creados correctamente');
}

// ==========================================
// CAMBIAR TAB ACTIVO
// ==========================================

function cambiarTab(tabId) {
    // Desactivar todos los botones y contenidos
    document.querySelectorAll('.tab-button').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));

    // Activar el botón y contenido seleccionado
    const btnActivo = document.querySelector(`[data-tab="${tabId}"]`);
    const contentActivo = document.getElementById(tabId);

    if (btnActivo) btnActivo.classList.add('active');
    if (contentActivo) contentActivo.classList.add('active');

    // 🎯 ACTUALIZAR ESTADÍSTICAS SEGÚN EL TAB ACTIVO
    if (tabId === 'calificacionFinal') {
        // Tab de calificación final: mostrar estadísticas con promedios finales
        llenarTablaCalificacionFinal();
        calcularEstadisticasGrupales(null); // null = usar PromedioFinal
    } else if (tabId.startsWith('unidad')) {
        // Tab de unidad específica: extraer número de unidad y calcular estadísticas
        const numeroUnidad = parseInt(tabId.replace('unidad', ''));
        calcularEstadisticasGrupales(numeroUnidad); // Calcular para esa unidad

        // Marcar estudiantes en riesgo
        setTimeout(() => {
            marcarEstudiantesEnRiesgo();
        }, 100);
    }

    console.log('✅ Tab cambiado a:', tabId);
}

// ==========================================
// LLENAR TABLAS DE EVALUACIÓN
// ==========================================

function llenarTablasEvaluacion() {
    console.log('🔄 Llenando tablas de evaluación...');

    if (!formatoActual || !estudiantesActual || !calificacionesActual) {
        console.error('❌ Datos no disponibles para llenar tablas');
        return;
    }

    // Llenar cada tabla de unidad
    for (let unidad = 1; unidad <= formatoActual.NumeroUnidades; unidad++) {
        const tabla = document.getElementById(`tabla-unidad${unidad}`);
        if (tabla) {
            console.log(`📝 Llenando tabla de Unidad ${unidad}...`);
            tabla.innerHTML = crearTablaHTML(unidad);
            configurarEventosTabla(tabla, unidad);
        } else {
            console.error(`❌ No se encontró tabla para Unidad ${unidad}`);
        }
    }

    console.log('✅ Todas las tablas llenadas');
}

// ==========================================
// CREAR HTML DE TABLA DE UNIDAD
// ==========================================

function crearTablaHTML(numeroUnidad) {
    console.log(`🎨 Creando HTML para Unidad ${numeroUnidad}`);

    // ENCABEZADO DE LA TABLA
    let html = `
        <thead>
            <tr class="header-row-1">
                <th rowspan="2" class="col-numero">No.</th>
                <th rowspan="2" class="col-nombre">Nombre del Alumno</th>
                <th colspan="8" class="bg-actividades">Actividades de Aprendizaje (20%)</th>
                <th colspan="8" class="bg-resultados">Resultados de Aprendizaje (40%)</th>
                <th rowspan="2" class="bg-saber" style="position: relative;">
                    SABER<br/>(20%)
                    <button class="btn-aplicar-todos btn-aplicar-rowspan" onclick="aplicarCalificacionATodos('Saber', ${numeroUnidad})" title="Aplicar calificación a todos">
                        <i class="fas fa-copy"></i>
                    </button>
                </th>
                <th rowspan="2" class="bg-ser" style="position: relative;">
                    SABER SER<br/>(20%)
                    <button class="btn-aplicar-todos btn-aplicar-rowspan" onclick="aplicarCalificacionATodos('SaberSer', ${numeroUnidad})" title="Aplicar calificación a todos">
                        <i class="fas fa-copy"></i>
                    </button>
                </th>
                <th rowspan="2" class="col-promedio">PROMEDIO<br/>UNIDAD ${numeroUnidad}</th>
                <th rowspan="2" class="col-observaciones">OBSERVACIONES</th>
                <th rowspan="2" class="col-acciones">ACCIONES</th>
            </tr>
            <tr class="header-row-2">
    `;

    // Actividades A1-A8
    for (let i = 1; i <= 8; i++) {
        html += `
            <th class="bg-actividades" style="position: relative;">
                A${i}
                <button class="btn-aplicar-todos" onclick="aplicarCalificacionATodos('A${i}', ${numeroUnidad})" title="Aplicar calificación a todos">
                    <i class="fas fa-copy"></i>
                </button>
            </th>`;
    }

    // Resultados R1-R8
    for (let i = 1; i <= 8; i++) {
        html += `
            <th class="bg-resultados" style="position: relative;">
                R${i}
                <button class="btn-aplicar-todos" onclick="aplicarCalificacionATodos('R${i}', ${numeroUnidad})" title="Aplicar calificación a todos">
                    <i class="fas fa-copy"></i>
                </button>
            </th>`;
    }

    html += `</tr></thead><tbody>`;

    // VERIFICAR SI HAY ESTUDIANTES
    if (!estudiantesActual || estudiantesActual.length === 0) {
        html += `
            <tr>
                <td colspan="21" style="text-align: center; padding: 40px; color: #6c757d;">
                    <i class="fas fa-users fa-3x" style="margin-bottom: 15px; display: block;"></i>
                    <p style="font-size: 16px;">No hay estudiantes registrados en este grupo</p>
                </td>
            </tr>
        `;
    } else {
        // LLENAR FILAS DE ESTUDIANTES
        let numeroEstudiante = 1;

        estudiantesActual.forEach(estudiante => {
            const calificacion = calificacionesActual.find(c => c.IdAlumno === estudiante.IdAlumno);
            const detalle = calificacion?.Detalles?.find(d => d.NumeroUnidad === numeroUnidad);

            if (detalle) {
                html += crearFilaEstudiante(numeroEstudiante, estudiante, detalle);
                numeroEstudiante++;
            } else {
                console.warn(`⚠️ No se encontró detalle para estudiante ${estudiante.IdAlumno} en unidad ${numeroUnidad}`);
            }
        });
    }

    html += `</tbody>`;

    return html;
}

// ==========================================
// CREAR FILA DE ESTUDIANTE
// ==========================================

function crearFilaEstudiante(numero, estudiante, detalle) {
    let html = `
        <tr data-id-detalle="${detalle.IdCalificacionDetalle}" data-id-alumno="${estudiante.IdAlumno}">
            <td class="text-center">${numero}</td>
            <td class="nombre-estudiante">${estudiante.NombreCompleto}</td>
    `;

    // Actividades A1-A8
    for (let i = 1; i <= 8; i++) {
        const valor = detalle[`A${i}`];
        const valorFormateado = (valor !== null && valor !== undefined && valor !== 0) 
            ? parseFloat(valor).toFixed(2) 
            : '';
        html += `
            <td class="cell-input">
                <input type="number"
                       step="0.1"
                       min="0"
                       max="10"
                       class="input-calificacion actividad"
                       name="A${i}"
                       value="${valorFormateado}"
                       placeholder="-"
                       data-original="${valorFormateado}" />
            </td>
        `;
    }

    // Resultados R1-R8
    for (let i = 1; i <= 8; i++) {
        const valor = detalle[`R${i}`];
        const valorFormateado = (valor !== null && valor !== undefined && valor !== 0) 
            ? parseFloat(valor).toFixed(2) 
            : '';
        html += `
            <td class="cell-input">
                <input type="number"
                       step="0.1"
                       min="0"
                       max="10"
                       class="input-calificacion resultado"
                       name="R${i}"
                       value="${valorFormateado}"
                       placeholder="-"
                       data-original="${valorFormateado}" />
            </td>
        `;
    }

    // Saber
    const saber = detalle.Saber;
    const saberFormateado = (saber !== null && saber !== undefined && saber !== 0) 
        ? parseFloat(saber).toFixed(2) 
        : '';
    html += `
        <td class="cell-input">
            <input type="number"
                   step="0.1"
                   min="0"
                   max="10"
                   class="input-calificacion saber"
                   name="Saber"
                   value="${saberFormateado}"
                   placeholder="-"
                   data-original="${saberFormateado}" />
        </td>
    `;

    // Saber Ser
    const saberSer = detalle.SaberSer;
    const saberSerFormateado = (saberSer !== null && saberSer !== undefined && saberSer !== 0) 
        ? parseFloat(saberSer).toFixed(2) 
        : '';
    html += `
        <td class="cell-input">
            <input type="number"
                   step="0.1"
                   min="0"
                   max="10"
                   class="input-calificacion saber-ser"
                   name="SaberSer"
                   value="${saberSerFormateado}"
                   placeholder="-"
                   data-original="${saberSerFormateado}" />
        </td>
    `;

    // Promedio de la unidad
    const promedio = detalle.PromedioUnidad;
    const promedioFormateado = (promedio !== null && promedio !== undefined) 
        ? parseFloat(promedio).toFixed(2) 
        : '0.00';
    const colorClass = obtenerColorPromedio(promedio);

    html += `
        <td class="promedio-cell ${colorClass}">
            <span class="promedio-valor">${promedioFormateado}</span>
        </td>
    `;

    // Observaciones
    const observaciones = detalle.Observaciones || '';
    html += `
        <td class="cell-observaciones">
            <textarea name="Observaciones" 
                      rows="2" 
                      placeholder="Observaciones..."
                      class="textarea-observaciones"
                      data-original="${observaciones}">${observaciones}</textarea>
        </td>
    `;

    // Botón de guardar
    html += `
        <td class="text-center cell-acciones">
            <button type="button" 
                    class="btn-guardar-fila" 
                    onclick="guardarFila(this)"
                    title="Guardar calificaciones">
                <i class="fas fa-save"></i>
            </button>
        </td>
    </tr>
    `;

    return html;
}

// ==========================================
// OBTENER COLOR SEGÚN PROMEDIO
// ==========================================

function obtenerColorPromedio(promedio) {
    if (promedio === null || promedio === undefined || promedio === 0) {
        return '';
    }

    const minimaAprobatoria = formatoActual.IdPlan === 1 ? 7.0 : 8.0;

    if (promedio >= minimaAprobatoria) {
        return 'texto-verde'; // Aprobado
    } else if (promedio >= (minimaAprobatoria - 1)) {
        return 'texto-amarillo'; // En riesgo
    } else {
        return 'texto-rojo'; // Reprobado
    }
}

// ==========================================
// CONFIGURAR EVENTOS DE TABLA
// ==========================================

function configurarEventosTabla(tabla, numeroUnidad) {
    const inputs = tabla.querySelectorAll('input[type="number"], textarea');

    inputs.forEach(input => {
        // Calcular promedio al escribir (solo para inputs numéricos)
        if (input.type === 'number') {
            input.addEventListener('input', function () {
                validarInput(this);
                const fila = this.closest('tr');
                calcularPromedio(fila);
                marcarFilaModificada(fila);
            });

            // Validar rango 0-10 al salir del campo
            input.addEventListener('blur', function () {
                validarYFormatear(this);
                const fila = this.closest('tr');
                calcularPromedio(fila);
            });

            // Seleccionar todo el texto al hacer focus
            input.addEventListener('focus', function () {
                this.select();
            });

            // Permitir navegación con Enter y Tab
            input.addEventListener('keydown', function (e) {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    const nextInput = encontrarSiguienteInput(this);
                    if (nextInput) nextInput.focus();
                }
            });
        }

        // Para textareas, solo marcar como modificado
        if (input.tagName === 'TEXTAREA') {
            input.addEventListener('input', function () {
                const fila = this.closest('tr');
                marcarFilaModificada(fila);
            });
        }
    });

    console.log(`✅ Eventos configurados para tabla de Unidad ${numeroUnidad}`);
}

// ==========================================
// VALIDAR INPUT EN TIEMPO REAL
// ==========================================

function validarInput(input) {
    const valor = parseFloat(input.value);
    
    // Remover clases previas
    input.classList.remove('input-invalido', 'input-warning');
    
    if (input.value === '') {
        return; // Vacío es válido
    }
    
    if (isNaN(valor) || valor < 0 || valor > 10) {
        input.classList.add('input-invalido');
    } else if (valor < 6) {
        input.classList.add('input-warning');
    }
}

// ==========================================
// VALIDAR Y FORMATEAR AL SALIR DEL CAMPO
// ==========================================

function validarYFormatear(input) {
    let valor = parseFloat(input.value);

    if (input.value === '') {
        input.classList.remove('input-invalido', 'input-warning');
        return;
    }

    if (!isNaN(valor)) {
        if (valor < 0) {
            input.value = '0.00';
            valor = 0;
        }
        if (valor > 10) {
            input.value = '10.00';
            valor = 10;
        }

        // Formatear a 2 decimales
        input.value = valor.toFixed(2);
        validarInput(input);
    } else {
        input.value = '';
        input.classList.remove('input-invalido', 'input-warning');
    }
}

// ==========================================
// MARCAR FILA COMO MODIFICADA
// ==========================================

function marcarFilaModificada(fila) {
    const inputs = fila.querySelectorAll('input[type="number"], textarea');
    let modificado = false;

    inputs.forEach(input => {
        const valorActual = input.value.trim();
        const valorOriginal = input.dataset.original || '';
        
        if (valorActual !== valorOriginal) {
            modificado = true;
        }
    });

    if (modificado) {
        fila.classList.add('fila-modificada');
    } else {
        fila.classList.remove('fila-modificada');
    }
}

// ==========================================
// ENCONTRAR SIGUIENTE INPUT
// ==========================================

function encontrarSiguienteInput(currentInput) {
    const fila = currentInput.closest('tr');
    const inputs = Array.from(fila.querySelectorAll('input[type="number"]'));
    const currentIndex = inputs.indexOf(currentInput);
    
    if (currentIndex < inputs.length - 1) {
        return inputs[currentIndex + 1];
    }
    
    // Si es el último input de la fila, ir a la siguiente fila
    const siguienteFila = fila.nextElementSibling;
    if (siguienteFila) {
        const primerInput = siguienteFila.querySelector('input[type="number"]');
        return primerInput;
    }
    
    return null;
}

// ==========================================
// CALCULAR PROMEDIO DE UNA FILA
// ==========================================

function calcularPromedio(fila) {
    // Obtener todas las actividades
    const actividades = [];
    fila.querySelectorAll('.actividad').forEach(input => {
        const val = parseFloat(input.value);
        if (!isNaN(val) && val > 0) {
            actividades.push(val);
        }
    });

    // Obtener todos los resultados
    const resultados = [];
    fila.querySelectorAll('.resultado').forEach(input => {
        const val = parseFloat(input.value);
        if (!isNaN(val) && val > 0) {
            resultados.push(val);
        }
    });

    // Obtener Saber y Saber Ser
    const saberInput = fila.querySelector('.saber');
    const saberSerInput = fila.querySelector('.saber-ser');

    const saber = parseFloat(saberInput?.value) || 0;
    const saberSer = parseFloat(saberSerInput?.value) || 0;

    // Calcular promedios parciales
    const promedioActividades = actividades.length > 0
        ? actividades.reduce((a, b) => a + b, 0) / actividades.length
        : 0;

    const promedioResultados = resultados.length > 0
        ? resultados.reduce((a, b) => a + b, 0) / resultados.length
        : 0;

    // Calcular promedio ponderado de la unidad
    // Actividades: 20%, Resultados: 40%, Saber: 20%, Saber Ser: 20%
    const promedioFinal = (promedioActividades * 0.20) +
        (promedioResultados * 0.40) +
        (saber * 0.20) +
        (saberSer * 0.20);

    // Actualizar el promedio en la celda
    const spanPromedio = fila.querySelector('.promedio-valor');
    if (spanPromedio) {
        spanPromedio.textContent = promedioFinal.toFixed(2);
    }

    // Aplicar color según el promedio
    const celdaPromedio = fila.querySelector('.promedio-cell');
    if (celdaPromedio) {
        // Remover clases de color anteriores
        celdaPromedio.classList.remove('texto-verde', 'texto-amarillo', 'texto-rojo');

        // Aplicar nueva clase
        const colorClass = obtenerColorPromedio(promedioFinal);
        if (colorClass) {
            celdaPromedio.classList.add(colorClass);
        }
    }

    // ⚠️ Verificar si el estudiante está en riesgo y marcarlo
    const minimaAprobatoria = formatoActual.IdPlan === 1 ? 7.0 : 8.0;
    if (promedioFinal > 0 && promedioFinal < minimaAprobatoria) {
        fila.classList.add('fila-en-riesgo');
    } else {
        fila.classList.remove('fila-en-riesgo');
    }
}

// ==========================================
// GUARDAR UNA FILA
// ==========================================

window.guardarFila = async function (boton) {
    const fila = boton.closest('tr');
    const idDetalle = fila.dataset.idDetalle;

    if (!idDetalle) {
        mostrarError('ID de detalle no válido');
        return;
    }

    // Validar que no haya inputs inválidos
    const inputsInvalidos = fila.querySelectorAll('.input-invalido');
    if (inputsInvalidos.length > 0) {
        mostrarError('Hay calificaciones inválidas. Por favor corrige los valores en rojo.');
        inputsInvalidos[0].focus();
        return;
    }

    // Recopilar todos los datos de la fila
    const datos = {
        IdCalificacionDetalle: parseInt(idDetalle),
        Observaciones: fila.querySelector('[name="Observaciones"]')?.value || ''
    };

    // Actividades A1-A8
    for (let i = 1; i <= 8; i++) {
        const input = fila.querySelector(`[name="A${i}"]`);
        const valor = input?.value.trim();
        datos[`A${i}`] = (valor !== '' && valor !== null && valor !== undefined)
            ? parseFloat(valor)
            : null;
    }

    // Resultados R1-R8
    for (let i = 1; i <= 8; i++) {
        const input = fila.querySelector(`[name="R${i}"]`);
        const valor = input?.value.trim();
        datos[`R${i}`] = (valor !== '' && valor !== null && valor !== undefined)
            ? parseFloat(valor)
            : null;
    }

    // Saber
    const saberInput = fila.querySelector('[name="Saber"]');
    const saberValor = saberInput?.value.trim();
    datos.Saber = (saberValor !== '' && saberValor !== null && saberValor !== undefined)
        ? parseFloat(saberValor)
        : null;

    // Saber Ser
    const saberSerInput = fila.querySelector('[name="SaberSer"]');
    const saberSerValor = saberSerInput?.value.trim();
    datos.SaberSer = (saberSerValor !== '' && saberSerValor !== null && saberSerValor !== undefined)
        ? parseFloat(saberSerValor)
        : null;

    try {
        // Deshabilitar botón mientras guarda
        boton.disabled = true;
        const originalHTML = boton.innerHTML;
        boton.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';

        // Llamar al API
        const resultado = await API.guardarCalificacion(datos);

        if (resultado.success) {
            // Mostrar éxito
            boton.innerHTML = '<i class="fas fa-check"></i>';
            boton.style.background = '#28a745';
            fila.classList.remove('fila-modificada');

            // Actualizar data-original para todos los inputs
            fila.querySelectorAll('input[type="number"], textarea').forEach(input => {
                input.dataset.original = input.value;
            });

            // Actualizar promedio con el valor del servidor (si viene)
            if (resultado.promedioUnidad !== undefined) {
                const spanPromedio = fila.querySelector('.promedio-valor');
                if (spanPromedio) {
                    spanPromedio.textContent = parseFloat(resultado.promedioUnidad).toFixed(2);
                }
            }

            // Actualizar las calificaciones en memoria
            const idAlumno = parseInt(fila.dataset.idAlumno);
            const cal = calificacionesActual.find(c => c.IdAlumno === idAlumno);
            if (cal) {
                // Actualizar el detalle específico
                const detalleIndex = cal.Detalles.findIndex(d => d.IdCalificacionDetalle === parseInt(idDetalle));
                if (detalleIndex !== -1) {
                    cal.Detalles[detalleIndex].PromedioUnidad = resultado.promedioUnidad;
                }

                // 🔄 ACTUALIZAR PROMEDIO FINAL DEL ESTUDIANTE
                // Recalcular promedio final con todas las unidades
                const promediosUnidades = cal.Detalles
                    .filter(d => d.PromedioUnidad && d.PromedioUnidad > 0)
                    .map(d => d.PromedioUnidad);

                if (promediosUnidades.length > 0) {
                    cal.PromedioFinal = promediosUnidades.reduce((a, b) => a + b, 0) / promediosUnidades.length;
                }
            }

            // Recalcular estadísticas de la unidad activa
            const tabActivo = document.querySelector('.tab-button.active')?.dataset.tab;
            if (tabActivo && tabActivo.startsWith('unidad')) {
                const numeroUnidad = parseInt(tabActivo.replace('unidad', ''));
                calcularEstadisticasGrupales(numeroUnidad);
            } else if (tabActivo === 'calificacionFinal') {
                calcularEstadisticasGrupales(null);
            }

            // Restaurar botón después de 2 segundos
            setTimeout(() => {
                boton.disabled = false;
                boton.innerHTML = originalHTML;
                boton.style.background = '';
            }, 2000);

        } else {
            mostrarError('Error: ' + resultado.message);
            boton.disabled = false;
            boton.innerHTML = originalHTML;
        }
    } catch (error) {
        console.error('❌ Error al guardar:', error);
        mostrarError('Error al guardar calificación: ' + error.message);
        boton.disabled = false;
        boton.innerHTML = '<i class="fas fa-save"></i>';
    }
};

// ==========================================
// 📊 CALCULAR ESTADÍSTICAS GRUPALES (POR UNIDAD O FINALES)
// ==========================================

function calcularEstadisticasGrupales(numeroUnidad = null) {
    const totalEstudiantes = estudiantesActual.length;
    let sumaPromedios = 0;
    let contadorConPromedios = 0;
    let aprobados = 0;
    let reprobados = 0;

    // Determinar la calificación mínima según el plan
    const minimaAprobatoria = formatoActual.IdPlan === 1 ? 7.0 : 8.0;

    // Si numeroUnidad es null, calcular con PromedioFinal (para tab "Calificación Final")
    // Si numeroUnidad tiene valor, calcular con el promedio de esa unidad específica
    if (numeroUnidad === null) {
        // ESTADÍSTICAS FINALES (tab "Calificación Final")
        calificacionesActual.forEach(cal => {
            if (cal.PromedioFinal && cal.PromedioFinal > 0) {
                sumaPromedios += cal.PromedioFinal;
                contadorConPromedios++;

                if (cal.PromedioFinal >= minimaAprobatoria) {
                    aprobados++;
                } else {
                    reprobados++;
                }
            } else {
                // Si no tiene promedio final, se cuenta como reprobado
                reprobados++;
            }
        });
    } else {
        // ESTADÍSTICAS POR UNIDAD (tabs "Unidad 1", "Unidad 2", etc.)
        calificacionesActual.forEach(cal => {
            // Buscar el detalle de la unidad específica
            const detalle = cal.Detalles?.find(d => d.NumeroUnidad === numeroUnidad);

            if (detalle && detalle.PromedioUnidad && detalle.PromedioUnidad > 0) {
                sumaPromedios += detalle.PromedioUnidad;
                contadorConPromedios++;

                if (detalle.PromedioUnidad >= minimaAprobatoria) {
                    aprobados++;
                } else {
                    reprobados++;
                }
            } else {
                // Si no tiene promedio en esta unidad, se cuenta como reprobado
                reprobados++;
            }
        });
    }

    // Calcular promedio grupal
    const promedioGrupal = contadorConPromedios > 0
        ? (sumaPromedios / contadorConPromedios).toFixed(1)
        : '0.0';

    // Actualizar los valores en las tarjetas
    const elemTotal = document.getElementById('totalEstudiantes');
    const elemPromedio = document.getElementById('promedioGrupal');
    const elemAprobados = document.getElementById('aprobados');
    const elemReprobados = document.getElementById('reprobados');

    if (elemTotal) elemTotal.textContent = totalEstudiantes;
    if (elemPromedio) elemPromedio.textContent = promedioGrupal;
    if (elemAprobados) elemAprobados.textContent = aprobados;
    if (elemReprobados) elemReprobados.textContent = reprobados;

    const tipoCalculo = numeroUnidad === null ? 'FINALES' : `UNIDAD ${numeroUnidad}`;
    console.log(`📊 Estadísticas ${tipoCalculo}:`, {
        total: totalEstudiantes,
        promedio: promedioGrupal,
        aprobados,
        reprobados
    });
}

// ==========================================
// 📋 LLENAR TABLA DE CALIFICACIÓN FINAL
// ==========================================

function llenarTablaCalificacionFinal() {
    const tabla = document.getElementById('tabla-calificacion-final');
    if (!tabla) {
        console.error('❌ No se encontró tabla de calificación final');
        return;
    }

    console.log('📋 Llenando tabla de Calificación Final...');

    // ENCABEZADO
    let html = `
        <thead>
            <tr>
                <th class="col-numero">No.</th>
                <th class="col-matricula">MATRÍCULA</th>
                <th class="col-nombre">ESTUDIANTE</th>
    `;

    // Agregar columnas de unidades
    for (let i = 1; i <= formatoActual.NumeroUnidades; i++) {
        html += `<th class="col-unidad">U${i}</th>`;
    }

    html += `
                <th class="col-promedio-final">PROMEDIO<br/>FINAL</th>
                <th class="col-estado">ESTADO</th>
            </tr>
        </thead>
        <tbody>
    `;

    // Determinar la calificación mínima según el plan
    const minimaAprobatoria = formatoActual.IdPlan === 1 ? 7.0 : 8.0;

    // LLENAR FILAS DE ESTUDIANTES
    if (!estudiantesActual || estudiantesActual.length === 0) {
        html += `
            <tr>
                <td colspan="${3 + formatoActual.NumeroUnidades + 2}" 
                    style="text-align: center; padding: 40px; color: #6c757d;">
                    <i class="fas fa-users fa-3x" style="margin-bottom: 15px; display: block;"></i>
                    <p style="font-size: 16px;">No hay estudiantes registrados</p>
                </td>
            </tr>
        `;
    } else {
        let numeroEstudiante = 1;
        
        estudiantesActual.forEach(estudiante => {
            const calificacion = calificacionesActual.find(c => c.IdAlumno === estudiante.IdAlumno);

            html += `
                <tr>
                    <td class="text-center">${numeroEstudiante}</td>
                    <td class="text-center">${estudiante.Matricula || 'N/A'}</td>
                    <td class="nombre-estudiante">${estudiante.NombreCompleto}</td>
            `;

            // Mostrar calificaciones de cada unidad
            for (let i = 1; i <= formatoActual.NumeroUnidades; i++) {
                let valorUnidad = '-';
                let colorClass = '';

                if (calificacion && calificacion.Detalles) {
                    // Buscar el detalle de esta unidad
                    const detalle = calificacion.Detalles.find(d => d.NumeroUnidad === i);

                    if (detalle && detalle.PromedioUnidad && detalle.PromedioUnidad > 0) {
                        valorUnidad = parseFloat(detalle.PromedioUnidad).toFixed(2);
                        colorClass = obtenerColorPromedio(detalle.PromedioUnidad);
                    }
                }

                html += `<td class="text-center ${colorClass}">${valorUnidad}</td>`;
            }

            // Promedio final y estado
            const promedioFinal = calificacion && calificacion.PromedioFinal
                ? calificacion.PromedioFinal
                : 0;

            const estado = promedioFinal >= minimaAprobatoria ? 'APROBADO' : 'REPROBADO';
            const colorEstado = promedioFinal >= minimaAprobatoria ? 'texto-verde' : 'texto-rojo';

            html += `
                    <td class="promedio-cell ${colorEstado} text-center">
                        <strong>${parseFloat(promedioFinal).toFixed(2)}</strong>
                    </td>
                    <td class="${colorEstado} text-center">
                        <strong>${estado}</strong>
                    </td>
                </tr>
            `;
            
            numeroEstudiante++;
        });
    }

    html += `</tbody>`;
    tabla.innerHTML = html;

    console.log('✅ Tabla de Calificación Final completada');
}

// ==========================================
// CONFIGURAR BOTONES
// ==========================================

function configurarBotones(idFormato) {
    // Botón regresar
    const btnRegresar = document.getElementById('btnRegresar');
    if (btnRegresar) {
        btnRegresar.addEventListener('click', () => {
            // Verificar si hay cambios sin guardar
            const filasModificadas = document.querySelectorAll('.fila-modificada');
            if (filasModificadas.length > 0) {
                const confirmar = confirm(
                    `Tienes ${filasModificadas.length} fila(s) con cambios sin guardar. ¿Deseas salir sin guardar?`
                );
                if (!confirmar) return;
            }
            window.location.href = 'estudiantes.html';
        });
    }

    // Botón guardar todo
    const btnGuardarTodo = document.getElementById('btnGuardarTodo');
    if (btnGuardarTodo) {
        btnGuardarTodo.addEventListener('click', async () => {
            const tabActiva = document.querySelector('.tab-content.active');
            if (!tabActiva) {
                mostrarError('No hay tab activo');
                return;
            }

            const filas = tabActiva.querySelectorAll('tr[data-id-detalle]');

            if (filas.length === 0) {
                mostrarError('No hay registros para guardar');
                return;
            }

            // Verificar si hay inputs inválidos
            const inputsInvalidos = tabActiva.querySelectorAll('.input-invalido');
            if (inputsInvalidos.length > 0) {
                mostrarError('Hay calificaciones inválidas. Por favor corrige los valores en rojo antes de guardar.');
                return;
            }

            const confirmar = confirm(
                `¿Guardar todas las calificaciones de esta unidad (${filas.length} estudiantes)?`
            );

            if (!confirmar) return;

            btnGuardarTodo.disabled = true;
            btnGuardarTodo.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Guardando...';

            let guardados = 0;
            let errores = 0;

            for (const fila of filas) {
                const btnFila = fila.querySelector('.btn-guardar-fila');
                try {
                    await guardarFila(btnFila);
                    guardados++;
                } catch (error) {
                    console.error('Error al guardar fila:', error);
                    errores++;
                }

                // Pequeña pausa para no saturar el servidor
                await new Promise(resolve => setTimeout(resolve, 300));
            }

            btnGuardarTodo.innerHTML = '<i class="fas fa-check-circle"></i> ¡Guardado!';

            const mensaje = errores > 0
                ? `Se guardaron ${guardados} registros con ${errores} errores`
                : `✅ Se guardaron ${guardados} registros exitosamente`;

            alert(mensaje);

            setTimeout(() => {
                btnGuardarTodo.disabled = false;
                btnGuardarTodo.innerHTML = '<i class="fas fa-save"></i> Guardar Todo';
            }, 3000);
        });
    }

    console.log('✅ Botones configurados');
}

// ==========================================
// FUNCIONES AUXILIARES
// ==========================================

function obtenerParametroURL(nombre) {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get(nombre);
}

function mostrarError(mensaje) {
    console.error('❌', mensaje);
    alert('❌ Error: ' + mensaje);
}

function mostrarExito(mensaje) {
    console.log('✅', mensaje);
    alert('✅ ' + mensaje);
}

// ==========================================
// 🌟 MOSTRAR FORMATO ACTIVO EN NAVBAR
// ==========================================

function mostrarFormatoEnNavbar(formato) {
    const formatoTextoElem = document.getElementById('formatoTextoNavbar');
    if (formatoTextoElem) {
        const texto = `${formato.Materia} - ${formato.Cuatrimestre} ${formato.Grupo}`;
        formatoTextoElem.textContent = texto;
        formatoTextoElem.title = `${formato.NombreMaestro} | ${formato.PeriodoEscolar}`;
    }
}

// ==========================================
// 🔄 SELECTOR RÁPIDO DE FORMATOS
// ==========================================

window.mostrarSelectorFormatosRapido = async function() {
    // Crear modal de selección de formatos
    const existing = document.getElementById('modalFormatosRapido');
    if (existing) {
        existing.remove();
    }

    const modalHtml = `
        <div id="modalFormatosRapido" style="display: block; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.7); z-index: 9999; overflow-y: auto;">
            <div style="background: white; margin: 50px auto; max-width: 900px; border-radius: 16px; padding: 30px; max-height: 85vh; overflow-y: auto; box-shadow: 0 20px 60px rgba(0,0,0,0.3);">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; border-bottom: 3px solid #1ab192; padding-bottom: 15px;">
                    <h2 style="margin: 0; color: #1ab192; font-weight: 700;">
                        <i class="fa fa-folder-open"></i> Seleccionar Formato
                    </h2>
                    <button onclick="cerrarModalFormatosRapido()" style="background: none; border: none; font-size: 32px; cursor: pointer; color: #666;">×</button>
                </div>
                <div id="listaFormatosRapido" style="padding: 20px;">
                    <div style="text-align:center; padding:40px;">
                        <i class="fa fa-spinner fa-spin" style="font-size:28px; color:#1ab192;"></i>
                        <p style="margin-top:12px; color:#6c757d;">Cargando formatos...</p>
                    </div>
                </div>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);

    // Cargar formatos
    try {
        const resultado = await API.getFormatosDocente(1); // ID de docente hardcoded
        const listaDiv = document.getElementById('listaFormatosRapido');

        if (!resultado || !resultado.success || !resultado.formatos || resultado.formatos.length === 0) {
            listaDiv.innerHTML = `
                <div style="text-align:center; padding: 40px; color: #6c757d;">
                    <p>No hay formatos disponibles.</p>
                    <button class="btn-principal" onclick="window.location.href='configuracion.html'" style="margin-top: 15px;">
                        Crear Nuevo Formato
                    </button>
                </div>
            `;
            return;
        }

        let html = '';
        resultado.formatos.forEach(formato => {
            const estadoClass = formato.Estado === 'finalizado' ? 'finalizado' :
                formato.Estado === 'en-progreso' ? 'en-progreso' : 'sin-iniciar';

            html += `
                <div class="formato-item" onclick="seleccionarFormatoRapido(${formato.IdFormatoCalificacion})" style="cursor: pointer; padding: 15px; border: 2px solid #e9ecef; border-radius: 8px; margin-bottom: 15px; transition: all 0.3s; background: white;">
                    <div style="display: flex; gap: 15px; align-items: center;">
                        <div style="font-size: 32px; color: #1ab192;">
                            <i class="fa fa-folder"></i>
                        </div>
                        <div style="flex: 1;">
                            <div style="font-weight: 700; font-size: 16px; color: #212529; margin-bottom: 5px;">
                                ${formato.Materia}
                            </div>
                            <div style="font-size: 14px; color: #6c757d;">
                                <strong>Maestro:</strong> ${formato.NombreMaestro} |
                                <strong>Grupo:</strong> ${formato.Cuatrimestre} - ${formato.Grupo} |
                                <strong>Período:</strong> ${formato.PeriodoEscolar}
                            </div>
                            <div style="margin-top: 5px; font-size: 13px; color: #6c757d;">
                                <strong>Estudiantes:</strong> ${formato.TotalEstudiantes} |
                                <strong>Plan:</strong> ${formato.PlanTexto} |
                                <strong>Progreso:</strong> ${formato.Porcentaje}%
                            </div>
                        </div>
                    </div>
                </div>
            `;
        });

        listaDiv.innerHTML = html;

        // Agregar estilos hover
        const items = listaDiv.querySelectorAll('.formato-item');
        items.forEach(item => {
            item.addEventListener('mouseenter', () => {
                item.style.borderColor = '#1ab192';
                item.style.transform = 'translateY(-2px)';
                item.style.boxShadow = '0 4px 12px rgba(26, 177, 146, 0.2)';
            });
            item.addEventListener('mouseleave', () => {
                item.style.borderColor = '#e9ecef';
                item.style.transform = 'translateY(0)';
                item.style.boxShadow = 'none';
            });
        });

    } catch (error) {
        console.error('Error al cargar formatos:', error);
        const listaDiv = document.getElementById('listaFormatosRapido');
        listaDiv.innerHTML = `
            <div style="text-align:center; padding: 40px; color: #dc3545;">
                <p>Error al conectar con el servidor.</p>
                <p style="font-size: 14px; margin-top: 10px;">Verifica tu conexión e intenta de nuevo.</p>
                <button class="btn-principal" onclick="mostrarSelectorFormatosRapido()" style="margin-top: 15px;">
                    Reintentar
                </button>
            </div>
        `;
    }
};

window.cerrarModalFormatosRapido = function() {
    const modal = document.getElementById('modalFormatosRapido');
    if (modal) {
        modal.remove();
    }
};

window.seleccionarFormatoRapido = function(idFormato) {
    // Guardar formato activo
    guardarFormatoActivo({ idFormato: idFormato });

    // Cerrar modal
    cerrarModalFormatosRapido();

    // Recargar página actual con nuevo formato
    window.location.href = `evaluacion.html?id=${idFormato}`;
};

// ==========================================
// 💾 AUTOGUARDADO CADA 2 MINUTOS
// ==========================================

let intervaloAutoguardado = null;
let cambiosPendientesAutoguardado = false;

function iniciarAutoguardado() {
    // Limpiar intervalo anterior si existe
    if (intervaloAutoguardado) {
        clearInterval(intervaloAutoguardado);
    }

    // Autoguardar cada 2 minutos (120000 ms)
    intervaloAutoguardado = setInterval(async () => {
        if (!cambiosPendientesAutoguardado) {
            console.log('🔄 Autoguardado: No hay cambios pendientes');
            return;
        }

        console.log('💾 Autoguardado: Guardando cambios...');
        mostrarIndicadorAutoguardado('Guardando automáticamente...');

        // Obtener tab activo
        const tabActivo = document.querySelector('.tab-content.active');
        if (!tabActivo) {
            ocultarIndicadorAutoguardado();
            return;
        }

        // Obtener solo las filas modificadas
        const filasModificadas = tabActivo.querySelectorAll('.fila-modificada');

        if (filasModificadas.length === 0) {
            cambiosPendientesAutoguardado = false;
            ocultarIndicadorAutoguardado();
            return;
        }

        let guardados = 0;
        for (const fila of filasModificadas) {
            const btnGuardar = fila.querySelector('.btn-guardar-fila');
            if (btnGuardar) {
                try {
                    await guardarFila(btnGuardar);
                    guardados++;
                } catch (error) {
                    console.error('Error en autoguardado:', error);
                }
            }
        }

        cambiosPendientesAutoguardado = false;
        mostrarIndicadorAutoguardado(`✅ Guardados ${guardados} registro(s)`, true);

        setTimeout(() => {
            ocultarIndicadorAutoguardado();
        }, 3000);

    }, 120000); // 2 minutos

    console.log('✅ Autoguardado iniciado (cada 2 minutos)');
}

function mostrarIndicadorAutoguardado(texto, exito = false) {
    const indicator = document.getElementById('autoguardadoIndicator');
    const textoElem = document.getElementById('autoguardadoTexto');

    if (indicator && textoElem) {
        textoElem.textContent = texto;
        indicator.classList.add('show');

        if (exito) {
            indicator.style.background = 'linear-gradient(135deg, #28a745 0%, #20903d 100%)';
        } else {
            indicator.style.background = 'linear-gradient(135deg, #1ab192 0%, #0f8f7a 100%)';
        }
    }
}

function ocultarIndicadorAutoguardado() {
    const indicator = document.getElementById('autoguardadoIndicator');
    if (indicator) {
        indicator.classList.remove('show');
    }
}

// ==========================================
// ✅ VALIDACIONES INTELIGENTES
// ==========================================

// Validar inputs de calificación en tiempo real
document.addEventListener('input', (e) => {
    if (e.target.classList.contains('input-calificacion')) {
        validarInputCalificacion(e.target);
        cambiosPendientesAutoguardado = true;
    }

    if (e.target.classList.contains('textarea-observaciones')) {
        cambiosPendientesAutoguardado = true;
    }
});

function validarInputCalificacion(input) {
    let valor = input.value;

    // Si está vacío, permitir
    if (valor === '' || valor === null) {
        input.setCustomValidity('');
        input.style.borderColor = '';
        return;
    }

    // Convertir a número
    let numero = parseFloat(valor);

    // ❌ VALIDACIÓN 1: Máximo 10.0
    if (numero > 10) {
        input.value = '10.0';
        numero = 10.0;
        mostrarAlertaValidacion(input, '⚠️ Máximo permitido: 10.0');
    }

    // ❌ VALIDACIÓN 2: Mínimo 0.0
    if (numero < 0) {
        input.value = '0.0';
        numero = 0.0;
        mostrarAlertaValidacion(input, '⚠️ Mínimo permitido: 0.0');
    }

    // Limpiar validación
    input.setCustomValidity('');
    input.style.borderColor = '';
}

function mostrarAlertaValidacion(input, mensaje, tipo = 'info') {
    // Quitar alerta anterior si existe
    const alertaAnterior = input.parentElement.querySelector('.alerta-validacion');
    if (alertaAnterior) {
        alertaAnterior.remove();
    }

    // Crear nueva alerta
    const alerta = document.createElement('div');
    alerta.className = `alerta-validacion alerta-${tipo}`;
    alerta.textContent = mensaje;
    alerta.style.cssText = `
        position: absolute;
        bottom: -25px;
        left: 0;
        background: ${tipo === 'warning' ? '#fff3cd' : tipo === 'success' ? '#d1e7dd' : '#cfe2ff'};
        color: ${tipo === 'warning' ? '#856404' : tipo === 'success' ? '#0f5132' : '#084298'};
        border: 1px solid ${tipo === 'warning' ? '#ffc107' : tipo === 'success' ? '#28a745' : '#0d6efd'};
        padding: 5px 8px;
        border-radius: 4px;
        font-size: 11px;
        white-space: nowrap;
        z-index: 1000;
        animation: fadeIn 0.3s ease;
    `;

    // Asegurar que la celda tenga position relative
    input.parentElement.style.position = 'relative';

    input.parentElement.appendChild(alerta);

    // Quitar alerta después de 3 segundos
    setTimeout(() => {
        alerta.style.animation = 'fadeOut 0.3s ease';
        setTimeout(() => alerta.remove(), 300);
    }, 3000);
}

// ==========================================
// ⚠️ MARCAR ESTUDIANTES EN RIESGO
// ==========================================

function marcarEstudiantesEnRiesgo() {
    if (!formatoActual) return;

    const minimaAprobatoria = formatoActual.IdPlan === 1 ? 7.0 : 8.0;

    // Obtener tab activo
    const tabActivo = document.querySelector('.tab-content.active');
    if (!tabActivo) return;

    const tabId = tabActivo.id;

    // Solo marcar en tabs de unidades, no en calificación final
    if (!tabId || !tabId.startsWith('unidad')) return;

    const numeroUnidad = parseInt(tabId.replace('unidad', ''));

    // Recorrer todas las filas
    const filas = tabActivo.querySelectorAll('tr[data-id-alumno]');

    filas.forEach(fila => {
        const idAlumno = parseInt(fila.dataset.idAlumno);
        const calificacion = calificacionesActual.find(c => c.IdAlumno === idAlumno);

        if (calificacion) {
            const detalle = calificacion.Detalles?.find(d => d.NumeroUnidad === numeroUnidad);

            if (detalle && detalle.PromedioUnidad) {
                if (detalle.PromedioUnidad < minimaAprobatoria) {
                    fila.classList.add('fila-en-riesgo');
                } else {
                    fila.classList.remove('fila-en-riesgo');
                }
            } else {
                fila.classList.remove('fila-en-riesgo');
            }
        }
    });

    console.log('⚠️ Estudiantes en riesgo marcados (Plan: mínima ' + minimaAprobatoria + ')');
}

// ==========================================
// 📥 EXPORTAR A EXCEL
// ==========================================

window.exportarAExcel = function() {
    if (!estudiantesActual || !formatoActual) {
        alert('No hay datos para exportar');
        return;
    }

    try {
        // Crear workbook
        const wb = XLSX.utils.book_new();

        // Crear hoja de resumen
        const resumenData = [
            ['Sistema de Evaluación - UTTN'],
            [''],
            ['Maestro:', formatoActual.NombreMaestro],
            ['Materia:', formatoActual.Materia],
            ['Grupo:', `${formatoActual.Cuatrimestre} - ${formatoActual.Grupo}`],
            ['Período:', formatoActual.PeriodoEscolar],
            ['Plan:', formatoActual.IdPlan === 1 ? 'Nuevo 2024 (Mín 7.0)' : 'Anterior 2019 (Mín 8.0)'],
            ['Unidades:', formatoActual.NumeroUnidades],
            ['Total Estudiantes:', estudiantesActual.length],
            [''],
        ];

        const wsResumen = XLSX.utils.aoa_to_sheet(resumenData);
        XLSX.utils.book_append_sheet(wb, wsResumen, 'Resumen');

        // Crear hoja por cada unidad
        for (let u = 1; u <= formatoActual.NumeroUnidades; u++) {
            const unidadData = [
                [`Unidad ${u} - ${formatoActual.Materia}`],
                [''],
                ['No.', 'Matrícula', 'Nombre', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8',
                 'R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8', 'Saber', 'Saber Ser', 'Promedio']
            ];

            estudiantesActual.forEach((est, idx) => {
                const cal = calificacionesActual.find(c => c.IdAlumno === est.IdAlumno);
                const detalle = cal?.Detalles?.find(d => d.NumeroUnidad === u);

                const fila = [
                    idx + 1,
                    est.Matricula,
                    est.NombreCompleto,
                    detalle?.A1 || '',
                    detalle?.A2 || '',
                    detalle?.A3 || '',
                    detalle?.A4 || '',
                    detalle?.A5 || '',
                    detalle?.A6 || '',
                    detalle?.A7 || '',
                    detalle?.A8 || '',
                    detalle?.R1 || '',
                    detalle?.R2 || '',
                    detalle?.R3 || '',
                    detalle?.R4 || '',
                    detalle?.R5 || '',
                    detalle?.R6 || '',
                    detalle?.R7 || '',
                    detalle?.R8 || '',
                    detalle?.Saber || '',
                    detalle?.SaberSer || '',
                    detalle?.PromedioUnidad ? detalle.PromedioUnidad.toFixed(2) : ''
                ];

                unidadData.push(fila);
            });

            const wsUnidad = XLSX.utils.aoa_to_sheet(unidadData);
            XLSX.utils.book_append_sheet(wb, wsUnidad, `Unidad ${u}`);
        }

        // Crear hoja de calificación final
        const finalData = [
            ['Calificación Final'],
            [''],
            ['No.', 'Matrícula', 'Nombre', ...Array.from({length: formatoActual.NumeroUnidades}, (_, i) => `U${i+1}`), 'Promedio Final', 'Estado']
        ];

        const minimaAprobatoria = formatoActual.IdPlan === 1 ? 7.0 : 8.0;

        estudiantesActual.forEach((est, idx) => {
            const cal = calificacionesActual.find(c => c.IdAlumno === est.IdAlumno);
            const fila = [idx + 1, est.Matricula, est.NombreCompleto];

            for (let i = 1; i <= formatoActual.NumeroUnidades; i++) {
                const unidadKey = `U${i}`;
                fila.push(cal && cal[unidadKey] ? parseFloat(cal[unidadKey]).toFixed(2) : '');
            }

            const promedioFinal = cal?.PromedioFinal || 0;
            const estado = promedioFinal >= minimaAprobatoria ? 'APROBADO' : 'REPROBADO';

            fila.push(promedioFinal.toFixed(2), estado);
            finalData.push(fila);
        });

        const wsFinal = XLSX.utils.aoa_to_sheet(finalData);
        XLSX.utils.book_append_sheet(wb, wsFinal, 'Calificación Final');

        // Descargar archivo
        const nombreArchivo = `Evaluacion_${formatoActual.Materia}_${formatoActual.Grupo}_${new Date().toISOString().slice(0,10)}.xlsx`;
        XLSX.writeFile(wb, nombreArchivo);

        alert('✅ Excel exportado exitosamente');
    } catch (error) {
        console.error('Error al exportar Excel:', error);
        alert('❌ Error al exportar a Excel');
    }
};

// ==========================================
// 📄 EXPORTAR A PDF
// ==========================================

window.exportarAPDF = function() {
    if (!estudiantesActual || !formatoActual) {
        alert('No hay datos para exportar');
        return;
    }

    try {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF('l', 'mm', 'a4'); // landscape

        // Página de portada
        doc.setFontSize(20);
        doc.text('Sistema de Evaluación - UTTN', 148, 20, { align: 'center' });

        doc.setFontSize(12);
        let y = 40;
        doc.text(`Maestro: ${formatoActual.NombreMaestro}`, 20, y); y += 10;
        doc.text(`Materia: ${formatoActual.Materia}`, 20, y); y += 10;
        doc.text(`Grupo: ${formatoActual.Cuatrimestre} - ${formatoActual.Grupo}`, 20, y); y += 10;
        doc.text(`Período: ${formatoActual.PeriodoEscolar}`, 20, y); y += 10;
        doc.text(`Plan: ${formatoActual.IdPlan === 1 ? 'Nuevo 2024 (Mín 7.0)' : 'Anterior 2019 (Mín 8.0)'}`, 20, y); y += 10;
        doc.text(`Total de Estudiantes: ${estudiantesActual.length}`, 20, y);

        // Tabla de calificación final
        doc.addPage();
        doc.setFontSize(16);
        doc.text('Calificación Final', 148, 15, { align: 'center' });

        const minimaAprobatoria = formatoActual.IdPlan === 1 ? 7.0 : 8.0;

        const headers = [['No.', 'Matrícula', 'Nombre', ...Array.from({length: formatoActual.NumeroUnidades}, (_, i) => `U${i+1}`), 'Promedio', 'Estado']];

        const rows = estudiantesActual.map((est, idx) => {
            const cal = calificacionesActual.find(c => c.IdAlumno === est.IdAlumno);
            const fila = [idx + 1, est.Matricula, est.NombreCompleto];

            for (let i = 1; i <= formatoActual.NumeroUnidades; i++) {
                const unidadKey = `U${i}`;
                fila.push(cal && cal[unidadKey] ? parseFloat(cal[unidadKey]).toFixed(2) : '-');
            }

            const promedioFinal = cal?.PromedioFinal || 0;
            const estado = promedioFinal >= minimaAprobatoria ? 'APROBADO' : 'REPROBADO';

            fila.push(promedioFinal.toFixed(2), estado);
            return fila;
        });

        doc.autoTable({
            head: headers,
            body: rows,
            startY: 25,
            theme: 'grid',
            headStyles: { fillColor: [26, 177, 146] },
            styles: { fontSize: 8, cellPadding: 2 },
            columnStyles: {
                0: { cellWidth: 10 },
                1: { cellWidth: 25 }
            }
        });

        // Descargar PDF
        const nombreArchivo = `Evaluacion_${formatoActual.Materia}_${formatoActual.Grupo}_${new Date().toISOString().slice(0,10)}.pdf`;
        doc.save(nombreArchivo);

        alert('✅ PDF exportado exitosamente');
    } catch (error) {
        console.error('Error al exportar PDF:', error);
        alert('❌ Error al exportar a PDF. Asegúrate de que las librerías estén cargadas.');
    }
};

// Configurar botones de exportación
document.addEventListener('DOMContentLoaded', () => {
    const btnExcel = document.getElementById('btnExportarExcel');
    const btnPDF = document.getElementById('btnExportarPDF');

    if (btnExcel) {
        btnExcel.addEventListener('click', exportarAExcel);
    }

    if (btnPDF) {
        btnPDF.addEventListener('click', exportarAPDF);
    }

    // Iniciar autoguardado
    setTimeout(() => {
        iniciarAutoguardado();
    }, 3000); // Esperar 3 segundos después de cargar
});

// ==========================================
// ⚡ APLICAR CALIFICACIÓN A TODOS
// ==========================================

window.aplicarCalificacionATodos = function(nombreCampo, numeroUnidad) {
    // Pedir calificación al usuario
    const calificacion = prompt(`¿Qué calificación deseas aplicar a todos en el campo "${nombreCampo}"?\n\nIngresa un valor entre 0 y 10 (máximo 1 decimal):`);

    if (calificacion === null) return; // Usuario canceló

    // Validar calificación
    const valor = parseFloat(calificacion);

    if (isNaN(valor)) {
        alert('❌ Debes ingresar un número válido');
        return;
    }

    if (valor < 0 || valor > 10) {
        alert('❌ La calificación debe estar entre 0 y 10');
        return;
    }

    // Redondear a 1 decimal
    const valorRedondeado = Math.round(valor * 10) / 10;

    // Confirmar acción
    const confirmar = confirm(`¿Estás seguro de aplicar ${valorRedondeado} a TODOS los estudiantes en ${nombreCampo}?`);
    if (!confirmar) return;

    // Obtener tab activo
    const tabActivo = document.querySelector(`#unidad${numeroUnidad}`);
    if (!tabActivo) return;

    const tbody = tabActivo.querySelector('tbody');
    if (!tbody) return;

    const filas = tbody.querySelectorAll('tr');
    let contador = 0;

    filas.forEach(fila => {
        // Solo aplicar a filas visibles (no filtradas)
        if (fila.classList.contains('fila-oculta')) return;

        const input = fila.querySelector(`[name="${nombreCampo}"]`);
        if (input) {
            input.value = valorRedondeado.toFixed(1);

            // Marcar fila como modificada
            fila.classList.add('fila-modificada');

            // Marcar que hay cambios
            cambiosPendientesAutoguardado = true;

            contador++;
        }
    });

    alert(`✅ Calificación ${valorRedondeado} aplicada a ${contador} estudiante(s) en ${nombreCampo}`);

    // Recalcular promedios si es necesario
    filas.forEach(fila => {
        if (!fila.classList.contains('fila-oculta')) {
            calcularPromedio(fila);
        }
    });

    // Actualizar estadísticas
    calcularEstadisticasGrupales(numeroUnidad);
    marcarEstudiantesEnRiesgo();
};

// ==========================================
// LOG DE INICIO
// ==========================================

console.log('✅ evaluacion.js MEJORADO con validaciones, autoguardado y exportación');