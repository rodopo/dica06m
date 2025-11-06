// ==========================================
// CONFIGURACION.JS - Crear formatos de evaluación
// ==========================================

document.addEventListener('DOMContentLoaded', function () {
    cargarDatosIniciales();
    configurarFormulario();
});

// ==========================================
// CARGAR DATOS INICIALES
// ==========================================

function cargarDatosIniciales() {
    cargarCarreras();
    cargarPlanes();
    cargarCuatrimestres();
    cargarNumeroUnidades();
}

// ==========================================
// CARGAR CARRERAS
// ==========================================

async function cargarCarreras() {
    try {
        const data = await API.getCarreras();
        const select = document.getElementById('carrera');

        if (!select) return;

        select.innerHTML = '<option value="">Seleccione una carrera</option>';

        data.forEach(carrera => {
            const option = document.createElement('option');
            option.value = carrera.IdCarrera;
            option.textContent = carrera.NombreCarrera;
            select.appendChild(option);
        });
    } catch (error) {
        console.error('Error al cargar carreras:', error);
        mostrarError('Error al cargar las carreras');
    }
}

// ==========================================
// CARGAR PLANES DE ESTUDIO
// ==========================================

async function cargarPlanes() {
    try {
        const data = await API.getPlanes();
        const select = document.getElementById('plan');

        if (!select) return;

        select.innerHTML = '<option value="">Seleccione un plan</option>';

        data.forEach(plan => {
            const option = document.createElement('option');
            option.value = plan.IdPlan;
            option.textContent = plan.NombrePlan;
            select.appendChild(option);
        });
    } catch (error) {
        console.error('Error al cargar planes:', error);
        mostrarError('Error al cargar los planes de estudio');
    }
}

// ==========================================
// CARGAR CUATRIMESTRES
// ==========================================

function cargarCuatrimestres() {
    const select = document.getElementById('cuatrimestre');

    if (!select) return;

    select.innerHTML = '<option value="">Seleccione un cuatrimestre</option>';

    for (let i = 1; i <= 11; i++) {
        const option = document.createElement('option');
        option.value = i + 'º';
        option.textContent = i + 'º Cuatrimestre';
        select.appendChild(option);
    }
}

// ==========================================
// CARGAR NÚMERO DE UNIDADES
// ==========================================

function cargarNumeroUnidades() {
    const select = document.getElementById('numeroUnidades');

    if (!select) return;

    select.innerHTML = '<option value="">Seleccione número de unidades</option>';

    for (let i = 5; i <= 8; i++) {
        const option = document.createElement('option');
        option.value = i;
        option.textContent = i + ' unidades';
        select.appendChild(option);
    }
}

// ==========================================
// CONFIGURAR FORMULARIO
// ==========================================

function configurarFormulario() {
    const form = document.getElementById('formConfiguracion');

    if (form) {
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            crearFormato();
        });
    }
}

// ==========================================
// CREAR FORMATO
// ==========================================

async function crearFormato() {
    // Recopilar datos del formulario
    const formato = {
        IdCarrera: parseInt(document.getElementById('carrera').value),
        NombreMaestro: document.getElementById('nombreMaestro').value.trim(),
        Materia: document.getElementById('materia').value.trim(),
        Cuatrimestre: document.getElementById('cuatrimestre').value,
        Grupo: document.getElementById('grupo').value.trim().toUpperCase(),
        PeriodoEscolar: document.getElementById('periodoEscolar').value.trim(),
        IdPlan: parseInt(document.getElementById('plan').value),
        NumeroUnidades: parseInt(document.getElementById('numeroUnidades').value)
    };

    // Validar formato
    if (!validarFormato(formato)) {
        return;
    }

    try {
        // Deshabilitar botón mientras se procesa
        const btnSubmit = document.querySelector('button[type="submit"]');
        const textoOriginal = btnSubmit.innerHTML;
        btnSubmit.disabled = true;
        btnSubmit.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creando...';

        // Llamar al API (CORRECCIÓN: CrearFormato, no Crear)
        const data = await API.crearFormato(formato);

        if (data.success) {
            // Guardar formato activo en localStorage
            guardarFormatoActivo({
                idFormato: data.idFormato,
                nombreMaestro: formato.NombreMaestro,
                materia: formato.Materia
            });

            mostrarExito(data.message || 'Formato creado exitosamente');

            // Redirigir a la página de estudiantes
            setTimeout(() => {
                window.location.href = 'estudiantes.html';
            }, 1000);
        } else {
            // Mostrar errores de validación
            let mensajeError = data.message || 'Error al crear formato';

            if (data.errores && data.errores.length > 0) {
                mensajeError += '\n\n' + data.errores.join('\n');
            }

            mostrarError(mensajeError);

            // Restaurar botón
            btnSubmit.disabled = false;
            btnSubmit.innerHTML = textoOriginal;
        }
    } catch (error) {
        console.error('Error:', error);
        mostrarError('Error al crear formato. Por favor, intenta de nuevo.');

        // Restaurar botón
        const btnSubmit = document.querySelector('button[type="submit"]');
        btnSubmit.disabled = false;
        btnSubmit.innerHTML = '<i class="fas fa-save"></i> Crear Formato';
    }
}

// ==========================================
// VALIDAR FORMATO
// ==========================================

function validarFormato(formato) {
    // Validar carrera
    if (!formato.IdCarrera || isNaN(formato.IdCarrera)) {
        mostrarError('⚠️ Por favor, seleccione una carrera');
        document.getElementById('carrera').focus();
        return false;
    }

    // Validar nombre del maestro
    if (!formato.NombreMaestro || formato.NombreMaestro.length < 3) {
        mostrarError('⚠️ Por favor, ingrese el nombre completo del maestro');
        document.getElementById('nombreMaestro').focus();
        return false;
    }

    // Validar materia
    if (!formato.Materia || formato.Materia.length < 3) {
        mostrarError('⚠️ Por favor, ingrese el nombre de la materia');
        document.getElementById('materia').focus();
        return false;
    }

    // Validar cuatrimestre
    if (!formato.Cuatrimestre) {
        mostrarError('⚠️ Por favor, seleccione un cuatrimestre');
        document.getElementById('cuatrimestre').focus();
        return false;
    }

    // Validar grupo
    if (!formato.Grupo) {
        mostrarError('⚠️ Por favor, ingrese el grupo (ej: A, B, C)');
        document.getElementById('grupo').focus();
        return false;
    }

    // Validar período escolar
    if (!formato.PeriodoEscolar) {
        mostrarError('⚠️ Por favor, ingrese el período escolar (ej: Sep - Dic 2025)');
        document.getElementById('periodoEscolar').focus();
        return false;
    }

    // Validar plan de estudios
    if (!formato.IdPlan || isNaN(formato.IdPlan)) {
        mostrarError('⚠️ Por favor, seleccione un plan de estudios');
        document.getElementById('plan').focus();
        return false;
    }

    // Validar número de unidades
    if (!formato.NumeroUnidades || isNaN(formato.NumeroUnidades) || formato.NumeroUnidades < 5 || formato.NumeroUnidades > 8) {
        mostrarError('⚠️ Por favor, seleccione un número de unidades válido (5-8)');
        document.getElementById('numeroUnidades').focus();
        return false;
    }

    return true;
}