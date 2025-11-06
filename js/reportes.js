// ==========================================
// REPORTES.JS - Sistema de Reportes y Análisis
// Sistema DICA06 - UTTN
// ==========================================

let formatoActual = null;
let estudiantesActual = [];
let calificacionesActual = [];

// Charts globales
let chartPromedioUnidad = null;
let chartDistribucion = null;
let chartTendencia = null;
let chartCompetencias = null;

// ==========================================
// INICIALIZACIÓN
// ==========================================

document.addEventListener('DOMContentLoaded', async () => {
    // Obtener formato activo de localStorage
    const formatoGuardado = localStorage.getItem('formatoActivo');

    if (!formatoGuardado) {
        alert('⚠️ No hay formato activo. Redirigiendo a configuración...');
        window.location.href = 'configuracion.html';
        return;
    }

    const formato = JSON.parse(formatoGuardado);
    await cargarDatosReportes(formato.idFormato);
});

// ==========================================
// CARGAR DATOS
// ==========================================

async function cargarDatosReportes(idFormato) {
    try {
        const datos = await API.getDatosEvaluacion(idFormato);

        if (!datos.success) {
            alert('❌ Error al cargar datos: ' + datos.message);
            return;
        }

        formatoActual = datos.formato;
        estudiantesActual = datos.estudiantes;
        calificacionesActual = datos.calificaciones;

        console.log('✅ Datos cargados para reportes:', {
            formato: formatoActual,
            estudiantes: estudiantesActual.length,
            calificaciones: calificacionesActual.length
        });

        // Mostrar formato en navbar
        mostrarFormatoEnNavbar(formatoActual);

        // Actualizar header
        actualizarHeaderReportes();

        // Generar todos los reportes
        generarResumenEjecutivo();
        generarGraficas();
        generarEstadisticasAvanzadas();
        generarTop10();
        generarAnalisisCompetencias();
        generarTimeline();

    } catch (error) {
        console.error('❌ Error:', error);
        alert('Error al cargar datos para reportes: ' + error.message);
    }
}

// ==========================================
// FORMATO EN NAVBAR
// ==========================================

function mostrarFormatoEnNavbar(formato) {
    const textoFormato = `${formato.Materia} - ${formato.Cuatrimestre} ${formato.Grupo}`;
    const navbar = document.getElementById('formatoTextoNavbar');

    if (navbar) {
        navbar.textContent = textoFormato;
        navbar.title = `Maestro: ${formato.NombreMaestro}\nPeríodo: ${formato.PeriodoEscolar}`;
    }
}

// ==========================================
// ACTUALIZAR HEADER
// ==========================================

function actualizarHeaderReportes() {
    const headerInfo = document.getElementById('reportesHeaderInfo');

    const planTexto = formatoActual.IdPlan === 1 ? 'Nuevo 2024' : 'Anterior 2019';
    const minimaAprobatoria = formatoActual.IdPlan === 1 ? 7.0 : 8.0;

    // Calcular promedio general
    let totalPromedio = 0;
    let contadorConCalificacion = 0;

    calificacionesActual.forEach(cal => {
        if (cal.PromedioFinal && cal.PromedioFinal > 0) {
            totalPromedio += cal.PromedioFinal;
            contadorConCalificacion++;
        }
    });

    const promedioGeneral = contadorConCalificacion > 0
        ? (totalPromedio / contadorConCalificacion).toFixed(2)
        : '0.00';

    headerInfo.innerHTML = `
        <div class="reportes-header-info-item">
            <i class="fas fa-user-tie"></i>
            <strong>Maestro:</strong> ${formatoActual.NombreMaestro}
        </div>
        <div class="reportes-header-info-item">
            <i class="fas fa-book"></i>
            <strong>Materia:</strong> ${formatoActual.Materia}
        </div>
        <div class="reportes-header-info-item">
            <i class="fas fa-users-class"></i>
            <strong>Grupo:</strong> ${formatoActual.Cuatrimestre} - ${formatoActual.Grupo}
        </div>
        <div class="reportes-header-info-item">
            <i class="fas fa-calendar"></i>
            <strong>Período:</strong> ${formatoActual.PeriodoEscolar}
        </div>
        <div class="reportes-header-info-item">
            <i class="fas fa-graduation-cap"></i>
            <strong>Plan:</strong> ${planTexto} (Mínima ${minimaAprobatoria})
        </div>
        <div class="reportes-header-info-item">
            <i class="fas fa-users"></i>
            <strong>Estudiantes:</strong> ${estudiantesActual.length}
        </div>
        <div class="reportes-header-info-item">
            <i class="fas fa-chart-line"></i>
            <strong>Promedio General:</strong> ${promedioGeneral}
        </div>
    `;
}

// ==========================================
// SECCIÓN 1: RESUMEN EJECUTIVO
// ==========================================

function generarResumenEjecutivo() {
    const minimaAprobatoria = formatoActual.IdPlan === 1 ? 7.0 : 8.0;

    // Calcular estadísticas
    let totalPromedio = 0;
    let aprobados = 0;
    let reprobados = 0;
    let enRiesgo = 0;
    let contadorConCalificacion = 0;

    calificacionesActual.forEach(cal => {
        if (cal.PromedioFinal && cal.PromedioFinal > 0) {
            totalPromedio += cal.PromedioFinal;
            contadorConCalificacion++;

            if (cal.PromedioFinal >= minimaAprobatoria) {
                aprobados++;
            } else {
                reprobados++;

                // En riesgo si está cerca del límite
                if (cal.PromedioFinal >= minimaAprobatoria - 1.0) {
                    enRiesgo++;
                }
            }
        }
    });

    const promedioGeneral = contadorConCalificacion > 0
        ? (totalPromedio / contadorConCalificacion).toFixed(2)
        : 0.00;

    const porcentajeAprobados = estudiantesActual.length > 0
        ? ((aprobados / estudiantesActual.length) * 100).toFixed(1)
        : 0;

    // Tarjetas grandes
    const tarjetasHTML = `
        <div class="tarjeta-grande">
            <div class="tarjeta-grande-icono"><i class="fas fa-users"></i></div>
            <div class="tarjeta-grande-titulo">Total Estudiantes</div>
            <div class="tarjeta-grande-valor">${estudiantesActual.length}</div>
        </div>

        <div class="tarjeta-grande">
            <div class="tarjeta-grande-icono"><i class="fas fa-chart-line"></i></div>
            <div class="tarjeta-grande-titulo">Promedio General</div>
            <div class="tarjeta-grande-valor" style="color: ${promedioGeneral >= minimaAprobatoria ? '#28a745' : '#dc3545'}">
                ${promedioGeneral}
            </div>
        </div>

        <div class="tarjeta-grande">
            <div class="tarjeta-grande-icono" style="background: linear-gradient(135deg, #28a745 0%, #218838 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;">
                <i class="fas fa-check-circle"></i>
            </div>
            <div class="tarjeta-grande-titulo">Aprobados</div>
            <div class="tarjeta-grande-valor" style="color: #28a745">
                ${aprobados} <span style="font-size: 16px; color: #6c757d;">(${porcentajeAprobados}%)</span>
            </div>
        </div>

        <div class="tarjeta-grande">
            <div class="tarjeta-grande-icono" style="background: linear-gradient(135deg, #dc3545 0%, #c82333 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;">
                <i class="fas fa-times-circle"></i>
            </div>
            <div class="tarjeta-grande-titulo">Reprobados</div>
            <div class="tarjeta-grande-valor" style="color: #dc3545">
                ${reprobados} <span style="font-size: 16px; color: #6c757d;">(${(100 - porcentajeAprobados).toFixed(1)}%)</span>
            </div>
        </div>

        <div class="tarjeta-grande">
            <div class="tarjeta-grande-icono" style="background: linear-gradient(135deg, #ffc107 0%, #e0a800 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;">
                <i class="fas fa-exclamation-triangle"></i>
            </div>
            <div class="tarjeta-grande-titulo">En Riesgo</div>
            <div class="tarjeta-grande-valor" style="color: #ffc107">${enRiesgo}</div>
        </div>

        <div class="tarjeta-grande">
            <div class="tarjeta-grande-icono"><i class="fas fa-layers"></i></div>
            <div class="tarjeta-grande-titulo">Unidades</div>
            <div class="tarjeta-grande-valor">${formatoActual.NumeroUnidades}</div>
        </div>
    `;

    const tarjetasElement = document.getElementById('tarjetasResumen');
    if (tarjetasElement) {
        tarjetasElement.innerHTML = tarjetasHTML;
    }

    // Contenido adicional
    const contenidoHTML = `
        <div style="background: white; padding: 25px; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.08); margin-top: 20px;">
            <h3 style="color: #1ab192; margin-bottom: 20px;"><i class="fas fa-info-circle"></i> Información Detallada</h3>

            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px;">
                <div>
                    <strong style="color: #6c757d; font-size: 13px; text-transform: uppercase;">Meta de Aprobación:</strong>
                    <div style="font-size: 24px; font-weight: 700; color: #212529; margin-top: 5px;">90%</div>
                    <div style="margin-top: 10px;">
                        <div class="barra-progreso">
                            <div class="barra-progreso-fill ${porcentajeAprobados >= 90 ? 'alto' : porcentajeAprobados >= 70 ? 'medio' : 'bajo'}"
                                 style="width: ${Math.min(porcentajeAprobados, 100)}%">
                                ${porcentajeAprobados}%
                            </div>
                        </div>
                    </div>
                    <div style="margin-top: 8px; font-size: 12px; color: #6c757d;">
                        ${porcentajeAprobados >= 90 ? '✅ Meta alcanzada' : `⚠️ Faltan ${(90 - porcentajeAprobados).toFixed(1)}% para cumplir meta`}
                    </div>
                </div>

                <div>
                    <strong style="color: #6c757d; font-size: 13px; text-transform: uppercase;">Promedio Mínimo Aprobatorio:</strong>
                    <div style="font-size: 24px; font-weight: 700; color: #1ab192; margin-top: 5px;">${minimaAprobatoria}</div>
                    <div style="margin-top: 10px; font-size: 14px; color: #6c757d;">
                        Plan: ${formatoActual.IdPlan === 1 ? 'Nuevo 2024' : 'Anterior 2019'}
                    </div>
                </div>

                <div>
                    <strong style="color: #6c757d; font-size: 13px; text-transform: uppercase;">Progreso de Calificación:</strong>
                    <div style="font-size: 24px; font-weight: 700; color: #212529; margin-top: 5px;">
                        ${contadorConCalificacion} / ${estudiantesActual.length}
                    </div>
                    <div style="margin-top: 10px;">
                        <div class="barra-progreso">
                            <div class="barra-progreso-fill alto" style="width: ${(contadorConCalificacion / estudiantesActual.length * 100).toFixed(1)}%">
                                ${(contadorConCalificacion / estudiantesActual.length * 100).toFixed(1)}%
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    const resumenElement = document.getElementById('resumenContenido');
    if (resumenElement) {
        resumenElement.innerHTML = contenidoHTML;
    }
}

// ==========================================
// SECCIÓN 2: GRÁFICAS
// ==========================================

function generarGraficas() {
    generarGraficaPromedioUnidad();
    generarGraficaDistribucion();
    generarGraficaTendencia();
    generarGraficaCompetencias();
}

function generarGraficaPromedioUnidad() {
    const ctx = document.getElementById('graficaPromedioUnidad');
    if (!ctx) return;

    // Calcular promedios por unidad
    const promediosPorUnidad = [];
    const labels = [];

    for (let u = 1; u <= formatoActual.NumeroUnidades; u++) {
        labels.push(`U${u}`);

        let sumaUnidad = 0;
        let contadorUnidad = 0;

        calificacionesActual.forEach(cal => {
            const detalle = cal.Detalles?.find(d => d.NumeroUnidad === u);
            if (detalle && detalle.PromedioUnidad && detalle.PromedioUnidad > 0) {
                sumaUnidad += detalle.PromedioUnidad;
                contadorUnidad++;
            }
        });

        const promedio = contadorUnidad > 0 ? (sumaUnidad / contadorUnidad) : 0;
        promediosPorUnidad.push(promedio.toFixed(2));
    }

    if (chartPromedioUnidad) {
        chartPromedioUnidad.destroy();
    }

    chartPromedioUnidad = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Promedio Grupal',
                data: promediosPorUnidad,
                backgroundColor: 'rgba(26, 177, 146, 0.8)',
                borderColor: 'rgba(26, 177, 146, 1)',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: 10,
                    ticks: {
                        callback: function(value) {
                            return value.toFixed(1);
                        }
                    }
                }
            }
        }
    });
}

function generarGraficaDistribucion() {
    const ctx = document.getElementById('graficaDistribucion');
    if (!ctx) return;

    const minimaAprobatoria = formatoActual.IdPlan === 1 ? 7.0 : 8.0;

    // Contar por rangos
    let rango9_10 = 0;
    let rango8_9 = 0;
    let rango7_8 = 0;
    let rango6_7 = 0;
    let rango0_6 = 0;
    let sinCalificar = 0;

    calificacionesActual.forEach(cal => {
        const promedio = cal.PromedioFinal || 0;

        if (promedio === 0) {
            sinCalificar++;
        } else if (promedio >= 9.0) {
            rango9_10++;
        } else if (promedio >= 8.0) {
            rango8_9++;
        } else if (promedio >= 7.0) {
            rango7_8++;
        } else if (promedio >= 6.0) {
            rango6_7++;
        } else {
            rango0_6++;
        }
    });

    if (chartDistribucion) {
        chartDistribucion.destroy();
    }

    chartDistribucion = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: ['9.0-10.0', '8.0-8.9', '7.0-7.9', '6.0-6.9', '<6.0', 'Sin Calif.'],
            datasets: [{
                data: [rango9_10, rango8_9, rango7_8, rango6_7, rango0_6, sinCalificar],
                backgroundColor: [
                    'rgba(40, 167, 69, 0.8)',
                    'rgba(26, 177, 146, 0.8)',
                    'rgba(255, 193, 7, 0.8)',
                    'rgba(255, 152, 0, 0.8)',
                    'rgba(220, 53, 69, 0.8)',
                    'rgba(108, 117, 125, 0.8)'
                ],
                borderWidth: 2,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
}

function generarGraficaTendencia() {
    const ctx = document.getElementById('graficaTendencia');
    if (!ctx) return;

    const promediosPorUnidad = [];
    const labels = [];

    for (let u = 1; u <= formatoActual.NumeroUnidades; u++) {
        labels.push(`Unidad ${u}`);

        let sumaUnidad = 0;
        let contadorUnidad = 0;

        calificacionesActual.forEach(cal => {
            const detalle = cal.Detalles?.find(d => d.NumeroUnidad === u);
            if (detalle && detalle.PromedioUnidad && detalle.PromedioUnidad > 0) {
                sumaUnidad += detalle.PromedioUnidad;
                contadorUnidad++;
            }
        });

        const promedio = contadorUnidad > 0 ? (sumaUnidad / contadorUnidad) : 0;
        promediosPorUnidad.push(promedio.toFixed(2));
    }

    if (chartTendencia) {
        chartTendencia.destroy();
    }

    chartTendencia = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Promedio Grupal',
                data: promediosPorUnidad,
                fill: true,
                backgroundColor: 'rgba(26, 177, 146, 0.2)',
                borderColor: 'rgba(26, 177, 146, 1)',
                borderWidth: 3,
                tension: 0.4,
                pointRadius: 5,
                pointBackgroundColor: 'rgba(26, 177, 146, 1)'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: 10
                }
            }
        }
    });
}

function generarGraficaCompetencias() {
    const ctx = document.getElementById('graficaCompetencias');
    if (!ctx) return;

    // Calcular promedios por tipo
    let sumaActividades = 0;
    let sumaResultados = 0;
    let sumaSaber = 0;
    let sumaSaberSer = 0;
    let contador = 0;

    calificacionesActual.forEach(cal => {
        if (!cal.Detalles) return;

        cal.Detalles.forEach(det => {
            // Actividades
            let promedioAct = 0;
            let countAct = 0;
            for (let i = 1; i <= 8; i++) {
                const val = det[`A${i}`];
                if (val && val > 0) {
                    promedioAct += val;
                    countAct++;
                }
            }
            if (countAct > 0) {
                sumaActividades += (promedioAct / countAct);
            }

            // Resultados
            let promedioRes = 0;
            let countRes = 0;
            for (let i = 1; i <= 8; i++) {
                const val = det[`R${i}`];
                if (val && val > 0) {
                    promedioRes += val;
                    countRes++;
                }
            }
            if (countRes > 0) {
                sumaResultados += (promedioRes / countRes);
            }

            // Saber
            if (det.Saber && det.Saber > 0) {
                sumaSaber += det.Saber;
            }

            // Saber Ser
            if (det.SaberSer && det.SaberSer > 0) {
                sumaSaberSer += det.SaberSer;
            }

            contador++;
        });
    });

    const promedioActividades = contador > 0 ? (sumaActividades / contador).toFixed(2) : 0;
    const promedioResultados = contador > 0 ? (sumaResultados / contador).toFixed(2) : 0;
    const promedioSaber = contador > 0 ? (sumaSaber / contador).toFixed(2) : 0;
    const promedioSaberSer = contador > 0 ? (sumaSaberSer / contador).toFixed(2) : 0;

    if (chartCompetencias) {
        chartCompetencias.destroy();
    }

    chartCompetencias = new Chart(ctx, {
        type: 'radar',
        data: {
            labels: ['Actividades (20%)', 'Resultados (40%)', 'Saber (20%)', 'Saber Ser (20%)'],
            datasets: [{
                label: 'Promedio',
                data: [promedioActividades, promedioResultados, promedioSaber, promedioSaberSer],
                fill: true,
                backgroundColor: 'rgba(26, 177, 146, 0.2)',
                borderColor: 'rgba(26, 177, 146, 1)',
                borderWidth: 2,
                pointBackgroundColor: 'rgba(26, 177, 146, 1)',
                pointBorderColor: '#fff',
                pointHoverBackgroundColor: '#fff',
                pointHoverBorderColor: 'rgba(26, 177, 146, 1)'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                r: {
                    beginAtZero: true,
                    max: 10
                }
            }
        }
    });
}

// ==========================================
// SECCIÓN 3: ESTADÍSTICAS AVANZADAS
// ==========================================

function generarEstadisticasAvanzadas() {
    const minimaAprobatoria = formatoActual.IdPlan === 1 ? 7.0 : 8.0;

    // Obtener array de promedios finales
    const promedios = calificacionesActual
        .map(cal => cal.PromedioFinal || 0)
        .filter(p => p > 0)
        .sort((a, b) => a - b);

    if (promedios.length === 0) {
        document.getElementById('estadisticasContenido').innerHTML = `
            <p style="text-align: center; padding: 40px; color: #6c757d;">
                <i class="fas fa-info-circle fa-2x"></i><br>
                No hay calificaciones registradas aún.
            </p>
        `;
        return;
    }

    // Calcular estadísticas
    const media = promedios.reduce((a, b) => a + b, 0) / promedios.length;
    const mediana = calcularMediana(promedios);
    const moda = calcularModa(promedios);
    const desviacionEstandar = calcularDesviacionEstandar(promedios, media);
    const varianza = desviacionEstandar ** 2;
    const rango = promedios[promedios.length - 1] - promedios[0];
    const coeficienteVariacion = (desviacionEstandar / media) * 100;

    // Contar por rangos
    let rango9_10 = promedios.filter(p => p >= 9.0 && p <= 10.0).length;
    let rango8_9 = promedios.filter(p => p >= 8.0 && p < 9.0).length;
    let rango7_8 = promedios.filter(p => p >= 7.0 && p < 8.0).length;
    let rango6_7 = promedios.filter(p => p >= 6.0 && p < 7.0).length;
    let rango0_6 = promedios.filter(p => p < 6.0).length;

    const totalCalificados = promedios.length;
    const sinCalificar = estudiantesActual.length - totalCalificados;

    const html = `
        <div style="background: white; padding: 25px; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.08); margin-bottom: 20px;">
            <h3 style="color: #1ab192; margin-bottom: 20px;"><i class="fas fa-calculator"></i> Estadísticas Descriptivas</h3>

            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px;">
                <div style="text-align: center; padding: 15px; background: #f8f9fa; border-radius: 8px;">
                    <div style="font-size: 13px; color: #6c757d; margin-bottom: 5px;">MEDIA</div>
                    <div style="font-size: 28px; font-weight: 700; color: #1ab192;">${media.toFixed(2)}</div>
                </div>

                <div style="text-align: center; padding: 15px; background: #f8f9fa; border-radius: 8px;">
                    <div style="font-size: 13px; color: #6c757d; margin-bottom: 5px;">MEDIANA</div>
                    <div style="font-size: 28px; font-weight: 700; color: #1ab192;">${mediana.toFixed(2)}</div>
                </div>

                <div style="text-align: center; padding: 15px; background: #f8f9fa; border-radius: 8px;">
                    <div style="font-size: 13px; color: #6c757d; margin-bottom: 5px;">MODA</div>
                    <div style="font-size: 28px; font-weight: 700; color: #1ab192;">${moda.toFixed(2)}</div>
                </div>

                <div style="text-align: center; padding: 15px; background: #f8f9fa; border-radius: 8px;">
                    <div style="font-size: 13px; color: #6c757d; margin-bottom: 5px;">DESVIACIÓN ESTÁNDAR</div>
                    <div style="font-size: 28px; font-weight: 700; color: #1ab192;">${desviacionEstandar.toFixed(2)}</div>
                </div>

                <div style="text-align: center; padding: 15px; background: #f8f9fa; border-radius: 8px;">
                    <div style="font-size: 13px; color: #6c757d; margin-bottom: 5px;">RANGO</div>
                    <div style="font-size: 28px; font-weight: 700; color: #1ab192;">${rango.toFixed(2)}</div>
                </div>

                <div style="text-align: center; padding: 15px; background: #f8f9fa; border-radius: 8px;">
                    <div style="font-size: 13px; color: #6c757d; margin-bottom: 5px;">COEF. VARIACIÓN</div>
                    <div style="font-size: 28px; font-weight: 700; color: #1ab192;">${coeficienteVariacion.toFixed(1)}%</div>
                </div>
            </div>
        </div>

        <div style="background: white; padding: 25px; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.08);">
            <h3 style="color: #1ab192; margin-bottom: 20px;"><i class="fas fa-chart-bar"></i> Distribución por Rangos</h3>

            <table class="tabla-estadisticas">
                <thead>
                    <tr>
                        <th>Rango</th>
                        <th style="text-align: center;">Estudiantes</th>
                        <th style="text-align: center;">Porcentaje</th>
                        <th>Barra</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td><strong>9.0 - 10.0</strong> <span style="color: #28a745;">(Excelente)</span></td>
                        <td style="text-align: center;"><strong>${rango9_10}</strong></td>
                        <td style="text-align: center;">${((rango9_10 / totalCalificados) * 100).toFixed(1)}%</td>
                        <td>
                            <div class="barra-progreso">
                                <div class="barra-progreso-fill alto" style="width: ${(rango9_10 / totalCalificados) * 100}%">
                                    ${rango9_10}
                                </div>
                            </div>
                        </td>
                    </tr>
                    <tr>
                        <td><strong>8.0 - 8.9</strong> <span style="color: #1ab192;">(Muy Bien)</span></td>
                        <td style="text-align: center;"><strong>${rango8_9}</strong></td>
                        <td style="text-align: center;">${((rango8_9 / totalCalificados) * 100).toFixed(1)}%</td>
                        <td>
                            <div class="barra-progreso">
                                <div class="barra-progreso-fill medio" style="width: ${(rango8_9 / totalCalificados) * 100}%">
                                    ${rango8_9}
                                </div>
                            </div>
                        </td>
                    </tr>
                    <tr>
                        <td><strong>7.0 - 7.9</strong> <span style="color: #ffc107;">(Bien)</span></td>
                        <td style="text-align: center;"><strong>${rango7_8}</strong></td>
                        <td style="text-align: center;">${((rango7_8 / totalCalificados) * 100).toFixed(1)}%</td>
                        <td>
                            <div class="barra-progreso">
                                <div class="barra-progreso-fill medio" style="width: ${(rango7_8 / totalCalificados) * 100}%">
                                    ${rango7_8}
                                </div>
                            </div>
                        </td>
                    </tr>
                    <tr>
                        <td><strong>6.0 - 6.9</strong> <span style="color: #ff9800;">(Regular)</span></td>
                        <td style="text-align: center;"><strong>${rango6_7}</strong></td>
                        <td style="text-align: center;">${((rango6_7 / totalCalificados) * 100).toFixed(1)}%</td>
                        <td>
                            <div class="barra-progreso">
                                <div class="barra-progreso-fill bajo" style="width: ${(rango6_7 / totalCalificados) * 100}%">
                                    ${rango6_7}
                                </div>
                            </div>
                        </td>
                    </tr>
                    <tr>
                        <td><strong>&lt; 6.0</strong> <span style="color: #dc3545;">(Insuficiente)</span></td>
                        <td style="text-align: center;"><strong>${rango0_6}</strong></td>
                        <td style="text-align: center;">${((rango0_6 / totalCalificados) * 100).toFixed(1)}%</td>
                        <td>
                            <div class="barra-progreso">
                                <div class="barra-progreso-fill bajo" style="width: ${(rango0_6 / totalCalificados) * 100}%">
                                    ${rango0_6}
                                </div>
                            </div>
                        </td>
                    </tr>
                    ${sinCalificar > 0 ? `
                    <tr>
                        <td><strong>Sin Calificar</strong></td>
                        <td style="text-align: center;"><strong>${sinCalificar}</strong></td>
                        <td style="text-align: center;">${((sinCalificar / estudiantesActual.length) * 100).toFixed(1)}%</td>
                        <td>
                            <div class="barra-progreso">
                                <div class="barra-progreso-fill" style="width: ${(sinCalificar / estudiantesActual.length) * 100}%; background: #6c757d;">
                                    ${sinCalificar}
                                </div>
                            </div>
                        </td>
                    </tr>
                    ` : ''}
                </tbody>
            </table>
        </div>
    `;

    const estadisticasElement = document.getElementById('estadisticasContenido');
    if (estadisticasElement) {
        estadisticasElement.innerHTML = html;
    }
}

function calcularMediana(arr) {
    const sorted = [...arr].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 !== 0
        ? sorted[mid]
        : (sorted[mid - 1] + sorted[mid]) / 2;
}

function calcularModa(arr) {
    const frecuencias = {};
    let maxFrecuencia = 0;
    let moda = arr[0];

    arr.forEach(val => {
        const redondo = Math.round(val * 10) / 10;
        frecuencias[redondo] = (frecuencias[redondo] || 0) + 1;

        if (frecuencias[redondo] > maxFrecuencia) {
            maxFrecuencia = frecuencias[redondo];
            moda = redondo;
        }
    });

    return moda;
}

function calcularDesviacionEstandar(arr, media) {
    const varianza = arr.reduce((sum, val) => sum + Math.pow(val - media, 2), 0) / arr.length;
    return Math.sqrt(varianza);
}

// ==========================================
// SECCIÓN 4: TOP 10 Y BOTTOM 5
// ==========================================

function generarTop10() {
    // Ordenar por promedio final
    const estudiantesConPromedio = estudiantesActual.map(est => {
        const cal = calificacionesActual.find(c => c.IdAlumno === est.IdAlumno);
        return {
            ...est,
            PromedioFinal: cal?.PromedioFinal || 0
        };
    }).sort((a, b) => b.PromedioFinal - a.PromedioFinal);

    const top10 = estudiantesConPromedio.slice(0, 10);
    const bottom5 = estudiantesConPromedio.filter(e => e.PromedioFinal > 0).slice(-5).reverse();

    let html = '';

    // Top 10
    html += `
        <div style="background: white; padding: 25px; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.08); margin-bottom: 20px;">
            <h3 style="color: #28a745; margin-bottom: 20px;"><i class="fas fa-trophy"></i> Top 10 Estudiantes</h3>

            <table class="tabla-estadisticas">
                <thead>
                    <tr>
                        <th style="width: 60px; text-align: center;">Posición</th>
                        <th>Matrícula</th>
                        <th>Nombre</th>
                        <th style="text-align: center;">Promedio</th>
                        <th>Rendimiento</th>
                    </tr>
                </thead>
                <tbody>
    `;

    top10.forEach((est, idx) => {
        const emoji = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : '';
        const porcentaje = (est.PromedioFinal / 10) * 100;

        html += `
            <tr>
                <td style="text-align: center; font-size: 20px;">${emoji} ${idx + 1}</td>
                <td><strong>${est.Matricula}</strong></td>
                <td>${est.NombreCompleto}</td>
                <td style="text-align: center; font-size: 18px; font-weight: 700; color: #28a745;">
                    ${est.PromedioFinal.toFixed(2)}
                </td>
                <td>
                    <div class="barra-progreso">
                        <div class="barra-progreso-fill alto" style="width: ${porcentaje}%">
                            ${porcentaje.toFixed(0)}%
                        </div>
                    </div>
                </td>
            </tr>
        `;
    });

    html += `
                </tbody>
            </table>
        </div>
    `;

    // Bottom 5
    if (bottom5.length > 0) {
        html += `
            <div style="background: white; padding: 25px; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.08);">
                <h3 style="color: #dc3545; margin-bottom: 20px;"><i class="fas fa-exclamation-triangle"></i> Bottom 5 - Requieren Atención</h3>

                <table class="tabla-estadisticas">
                    <thead>
                        <tr>
                            <th style="width: 60px; text-align: center;">Posición</th>
                            <th>Matrícula</th>
                            <th>Nombre</th>
                            <th style="text-align: center;">Promedio</th>
                            <th>Rendimiento</th>
                        </tr>
                    </thead>
                    <tbody>
        `;

        bottom5.forEach((est, idx) => {
            const porcentaje = (est.PromedioFinal / 10) * 100;
            const minimaAprobatoria = formatoActual.IdPlan === 1 ? 7.0 : 8.0;
            const clase = est.PromedioFinal < minimaAprobatoria ? 'bajo' : 'medio';

            html += `
                <tr>
                    <td style="text-align: center; font-weight: 700; color: #dc3545;">
                        ${estudiantesConPromedio.indexOf(est) + 1}
                    </td>
                    <td><strong>${est.Matricula}</strong></td>
                    <td>${est.NombreCompleto}</td>
                    <td style="text-align: center; font-size: 18px; font-weight: 700; color: ${est.PromedioFinal < minimaAprobatoria ? '#dc3545' : '#ffc107'};">
                        ${est.PromedioFinal.toFixed(2)}
                    </td>
                    <td>
                        <div class="barra-progreso">
                            <div class="barra-progreso-fill ${clase}" style="width: ${porcentaje}%">
                                ${porcentaje.toFixed(0)}%
                            </div>
                        </div>
                    </td>
                </tr>
            `;
        });

        html += `
                    </tbody>
                </table>
            </div>
        `;
    }

    const top10Element = document.getElementById('top10Contenido');
    if (top10Element) {
        top10Element.innerHTML = html;
    }
}

// ==========================================
// SECCIÓN 7: ANÁLISIS POR COMPETENCIAS
// ==========================================

function generarAnalisisCompetencias() {
    // Calcular promedios por tipo
    let sumaActividades = 0;
    let sumaResultados = 0;
    let sumaSaber = 0;
    let sumaSaberSer = 0;
    let contador = 0;

    calificacionesActual.forEach(cal => {
        if (!cal.Detalles) return;

        cal.Detalles.forEach(det => {
            // Actividades
            let promedioAct = 0;
            let countAct = 0;
            for (let i = 1; i <= 8; i++) {
                const val = det[`A${i}`];
                if (val && val > 0) {
                    promedioAct += val;
                    countAct++;
                }
            }
            if (countAct > 0) {
                sumaActividades += (promedioAct / countAct);
            }

            // Resultados
            let promedioRes = 0;
            let countRes = 0;
            for (let i = 1; i <= 8; i++) {
                const val = det[`R${i}`];
                if (val && val > 0) {
                    promedioRes += val;
                    countRes++;
                }
            }
            if (countRes > 0) {
                sumaResultados += (promedioRes / countRes);
            }

            // Saber
            if (det.Saber && det.Saber > 0) {
                sumaSaber += det.Saber;
            }

            // Saber Ser
            if (det.SaberSer && det.SaberSer > 0) {
                sumaSaberSer += det.SaberSer;
            }

            contador++;
        });
    });

    const promedioActividades = contador > 0 ? (sumaActividades / contador) : 0;
    const promedioResultados = contador > 0 ? (sumaResultados / contador) : 0;
    const promedioSaber = contador > 0 ? (sumaSaber / contador) : 0;
    const promedioSaberSer = contador > 0 ? (sumaSaberSer / contador) : 0;

    const minimaAprobatoria = formatoActual.IdPlan === 1 ? 7.0 : 8.0;

    const html = `
        <div style="background: white; padding: 25px; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.08);">
            <h3 style="color: #1ab192; margin-bottom: 20px;"><i class="fas fa-graduation-cap"></i> Rendimiento por Tipo de Evaluación</h3>

            <table class="tabla-estadisticas">
                <thead>
                    <tr>
                        <th>Competencia</th>
                        <th style="text-align: center;">Ponderación</th>
                        <th style="text-align: center;">Promedio</th>
                        <th>Rendimiento</th>
                        <th style="text-align: center;">Estado</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td><strong>Actividades de Aprendizaje (A1-A8)</strong></td>
                        <td style="text-align: center;"><strong>20%</strong></td>
                        <td style="text-align: center; font-size: 18px; font-weight: 700; color: ${promedioActividades >= minimaAprobatoria ? '#28a745' : '#dc3545'};">
                            ${promedioActividades.toFixed(2)}
                        </td>
                        <td>
                            <div class="barra-progreso">
                                <div class="barra-progreso-fill ${promedioActividades >= 8 ? 'alto' : promedioActividades >= minimaAprobatoria ? 'medio' : 'bajo'}"
                                     style="width: ${(promedioActividades / 10) * 100}%">
                                    ${((promedioActividades / 10) * 100).toFixed(0)}%
                                </div>
                            </div>
                        </td>
                        <td style="text-align: center;">
                            ${promedioActividades >= 8.0 ? '✅ Excelente' :
                              promedioActividades >= minimaAprobatoria ? '⚠️ Regular' :
                              '🔴 Bajo'}
                        </td>
                    </tr>
                    <tr>
                        <td><strong>Resultados de Aprendizaje (R1-R8)</strong></td>
                        <td style="text-align: center;"><strong>40%</strong></td>
                        <td style="text-align: center; font-size: 18px; font-weight: 700; color: ${promedioResultados >= minimaAprobatoria ? '#28a745' : '#dc3545'};">
                            ${promedioResultados.toFixed(2)}
                        </td>
                        <td>
                            <div class="barra-progreso">
                                <div class="barra-progreso-fill ${promedioResultados >= 8 ? 'alto' : promedioResultados >= minimaAprobatoria ? 'medio' : 'bajo'}"
                                     style="width: ${(promedioResultados / 10) * 100}%">
                                    ${((promedioResultados / 10) * 100).toFixed(0)}%
                                </div>
                            </div>
                        </td>
                        <td style="text-align: center;">
                            ${promedioResultados >= 8.0 ? '✅ Excelente' :
                              promedioResultados >= minimaAprobatoria ? '⚠️ Regular' :
                              '🔴 Bajo'}
                        </td>
                    </tr>
                    <tr>
                        <td><strong>Saber (Exámenes)</strong></td>
                        <td style="text-align: center;"><strong>20%</strong></td>
                        <td style="text-align: center; font-size: 18px; font-weight: 700; color: ${promedioSaber >= minimaAprobatoria ? '#28a745' : '#dc3545'};">
                            ${promedioSaber.toFixed(2)}
                        </td>
                        <td>
                            <div class="barra-progreso">
                                <div class="barra-progreso-fill ${promedioSaber >= 8 ? 'alto' : promedioSaber >= minimaAprobatoria ? 'medio' : 'bajo'}"
                                     style="width: ${(promedioSaber / 10) * 100}%">
                                    ${((promedioSaber / 10) * 100).toFixed(0)}%
                                </div>
                            </div>
                        </td>
                        <td style="text-align: center;">
                            ${promedioSaber >= 8.0 ? '✅ Excelente' :
                              promedioSaber >= minimaAprobatoria ? '⚠️ Regular' :
                              '🔴 Bajo'}
                        </td>
                    </tr>
                    <tr>
                        <td><strong>Saber Ser (Actitud y Valores)</strong></td>
                        <td style="text-align: center;"><strong>20%</strong></td>
                        <td style="text-align: center; font-size: 18px; font-weight: 700; color: ${promedioSaberSer >= minimaAprobatoria ? '#28a745' : '#dc3545'};">
                            ${promedioSaberSer.toFixed(2)}
                        </td>
                        <td>
                            <div class="barra-progreso">
                                <div class="barra-progreso-fill ${promedioSaberSer >= 8 ? 'alto' : promedioSaberSer >= minimaAprobatoria ? 'medio' : 'bajo'}"
                                     style="width: ${(promedioSaberSer / 10) * 100}%">
                                    ${((promedioSaberSer / 10) * 100).toFixed(0)}%
                                </div>
                            </div>
                        </td>
                        <td style="text-align: center;">
                            ${promedioSaberSer >= 8.0 ? '✅ Excelente' :
                              promedioSaberSer >= minimaAprobatoria ? '⚠️ Regular' :
                              '🔴 Bajo'}
                        </td>
                    </tr>
                </tbody>
            </table>

            <div style="margin-top: 20px; padding: 15px; background: #f8f9fa; border-radius: 8px; border-left: 4px solid #1ab192;">
                <h4 style="margin-bottom: 10px; color: #1ab192;"><i class="fas fa-lightbulb"></i> Recomendaciones</h4>
                <ul style="margin: 0; padding-left: 20px;">
                    ${promedioActividades < minimaAprobatoria ?
                      '<li style="margin-bottom: 8px;">⚠️ <strong>Actividades:</strong> Considerar reforzar las actividades de aprendizaje con talleres prácticos.</li>' : ''}
                    ${promedioResultados < minimaAprobatoria ?
                      '<li style="margin-bottom: 8px;">⚠️ <strong>Resultados:</strong> Los resultados de aprendizaje requieren mayor atención, considerar retroalimentación continua.</li>' : ''}
                    ${promedioSaber < minimaAprobatoria ?
                      '<li style="margin-bottom: 8px;">🔴 <strong>Saber:</strong> Los exámenes están bajando el promedio grupal. Considerar repasos y asesorías.</li>' : ''}
                    ${promedioSaberSer >= 9.0 ?
                      '<li style="margin-bottom: 8px;">✅ <strong>Saber Ser:</strong> Excelente actitud del grupo, mantener motivación.</li>' : ''}
                    ${promedioActividades >= 8 && promedioResultados >= 8 && promedioSaber >= 8 && promedioSaberSer >= 8 ?
                      '<li style="margin-bottom: 8px;">✅ <strong>General:</strong> Rendimiento excelente en todas las competencias. ¡Felicidades!</li>' : ''}
                </ul>
            </div>
        </div>
    `;

    const elemento = document.getElementById('competenciasContenido');
    if (elemento) {
        elemento.innerHTML = html;
    }
}

// ==========================================
// SECCIÓN 10: TIMELINE
// ==========================================

function generarTimeline() {
    const html = `
        <div style="background: white; padding: 25px; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.08); margin-bottom: 20px;">
            <h3 style="color: #1ab192; margin-bottom: 20px;"><i class="fas fa-clock-rotate-left"></i> Historial de Actividad</h3>

            <div class="timeline">
                <div class="timeline-item">
                    <div class="timeline-item-fecha">HOY - ${new Date().toLocaleTimeString('es-MX')}</div>
                    <div class="timeline-item-descripcion">
                        <i class="fas fa-chart-pie" style="color: #1ab192;"></i>
                        Visualización de reportes y análisis
                    </div>
                </div>

                <div class="timeline-item">
                    <div class="timeline-item-fecha">${new Date().toLocaleDateString('es-MX')}</div>
                    <div class="timeline-item-descripcion">
                        <i class="fas fa-users" style="color: #6c757d;"></i>
                        Formato cargado con ${estudiantesActual.length} estudiantes
                    </div>
                </div>

                <div class="timeline-item">
                    <div class="timeline-item-fecha">${formatoActual.PeriodoEscolar}</div>
                    <div class="timeline-item-descripcion">
                        <i class="fas fa-folder-plus" style="color: #1ab192;"></i>
                        Formato creado: ${formatoActual.Materia} - ${formatoActual.Cuatrimestre} ${formatoActual.Grupo}
                    </div>
                </div>
            </div>
        </div>

        <div style="background: white; padding: 25px; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.08);">
            <h3 style="color: #1ab192; margin-bottom: 20px;"><i class="fas fa-tasks"></i> Progreso por Unidad</h3>

            ${generarProgresoUnidades()}
        </div>
    `;

    const timelineElement = document.getElementById('timelineContenido');
    if (timelineElement) {
        timelineElement.innerHTML = html;
    }
}

function generarProgresoUnidades() {
    let html = '';

    for (let u = 1; u <= formatoActual.NumeroUnidades; u++) {
        let estudiantesCalificados = 0;

        calificacionesActual.forEach(cal => {
            const detalle = cal.Detalles?.find(d => d.NumeroUnidad === u);
            if (detalle && detalle.PromedioUnidad && detalle.PromedioUnidad > 0) {
                estudiantesCalificados++;
            }
        });

        const porcentaje = estudiantesActual.length > 0
            ? (estudiantesCalificados / estudiantesActual.length) * 100
            : 0;

        const clase = porcentaje >= 100 ? 'alto' : porcentaje >= 50 ? 'medio' : 'bajo';

        html += `
            <div style="margin-bottom: 20px;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                    <strong style="font-size: 15px;">Unidad ${u}</strong>
                    <span style="font-size: 13px; color: #6c757d;">
                        ${estudiantesCalificados} / ${estudiantesActual.length} estudiantes
                    </span>
                </div>
                <div class="barra-progreso" style="height: 24px;">
                    <div class="barra-progreso-fill ${clase}" style="width: ${porcentaje}%; font-size: 12px;">
                        ${porcentaje.toFixed(1)}%
                    </div>
                </div>
                <div style="margin-top: 5px; font-size: 12px; color: #6c757d;">
                    ${porcentaje >= 100 ? '✅ Completo' :
                      porcentaje >= 50 ? '⚠️ En progreso' :
                      porcentaje > 0 ? '🔴 Iniciado' :
                      '⭕ Sin iniciar'}
                </div>
            </div>
        `;
    }

    return html;
}

// ==========================================
// CAMBIAR TAB
// ==========================================

window.cambiarTabReporte = function(tabId) {
    // Actualizar botones
    document.querySelectorAll('.tab-reporte-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    const btnActivo = Array.from(document.querySelectorAll('.tab-reporte-btn'))
        .find(btn => btn.textContent.toLowerCase().includes(tabId.replace('top10', 'top 10')));

    if (btnActivo) {
        btnActivo.classList.add('active');
    }

    // Actualizar contenido
    document.querySelectorAll('.tab-reporte-content').forEach(content => {
        content.classList.remove('active');
    });

    document.getElementById(`tab-${tabId}`)?.classList.add('active');
};

// ==========================================
// EXPORTACIONES
// ==========================================

window.actualizarReportes = async function() {
    const formatoGuardado = localStorage.getItem('formatoActivo');
    if (!formatoGuardado) return;

    const formato = JSON.parse(formatoGuardado);
    await cargarDatosReportes(formato.idFormato);

    alert('✅ Reportes actualizados');
};

window.exportarReporteAPDF = function() {
    alert('🚧 Exportación a PDF en desarrollo. Usa Ctrl+P para imprimir.');
    window.print();
};

window.exportarReporteAExcel = function() {
    alert('🚧 Exportación a Excel desde reportes en desarrollo.');
};

window.capturarPantalla = async function() {
    const elemento = document.querySelector('.tabs-reportes');

    if (!elemento) {
        alert('❌ No se encontró el elemento para capturar');
        return;
    }

    try {
        const canvas = await html2canvas(elemento, {
            scale: 2,
            useCORS: true,
            logging: false
        });

        const link = document.createElement('a');
        link.download = `Reportes_${formatoActual.Materia}_${new Date().toISOString().slice(0,10)}.png`;
        link.href = canvas.toDataURL();
        link.click();

        alert('✅ Captura guardada exitosamente');
    } catch (error) {
        console.error('Error al capturar:', error);
        alert('❌ Error al capturar pantalla');
    }
};

// Función para selector de formatos rápido (igual que en evaluacion.js)
window.mostrarSelectorFormatosRapido = async function() {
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

    try {
        const resultado = await API.getFormatosDocente(1);
        const listaDiv = document.getElementById('listaFormatosRapido');

        if (!resultado || !resultado.success || !resultado.formatos || resultado.formatos.length === 0) {
            listaDiv.innerHTML = `
                <div style="text-align:center; padding: 40px; color: #6c757d;">
                    <p>No hay formatos disponibles.</p>
                </div>
            `;
            return;
        }

        let html = '';
        resultado.formatos.forEach(formato => {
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
                        </div>
                    </div>
                </div>
            `;
        });

        listaDiv.innerHTML = html;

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
    localStorage.setItem('formatoActivo', JSON.stringify({ idFormato: idFormato }));
    cerrarModalFormatosRapido();
    window.location.reload();
};

console.log('✅ reportes.js cargado completamente');
