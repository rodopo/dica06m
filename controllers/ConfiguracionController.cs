using System;
using System.Configuration;
using System.Linq;
using System.Web.Mvc;
using Dica06.Models;
using System.Data.Entity;

namespace Dica06.Controllers
{
    public class ConfiguracionController : Controller
    {
        private Dica06Context db = new Dica06Context();

        // ====================================
        // MÉTODOS JSON PARA LA API
        // ====================================

        [HttpGet]
        public JsonResult GetCarreras()
        {
            var carreras = ObtenerCarreras();
            return Json(carreras, JsonRequestBehavior.AllowGet);
        }

        [HttpGet]
        public JsonResult GetCuatrimestres()
        {
            var cuatrimestres = ObtenerCuatrimestres();
            return Json(cuatrimestres, JsonRequestBehavior.AllowGet);
        }

        [HttpGet]
        public JsonResult GetPlanes()
        {
            var planes = ObtenerPlanes();
            return Json(planes, JsonRequestBehavior.AllowGet);
        }

        [HttpGet]
        public JsonResult GetNumeroUnidades()
        {
            var unidades = new[]
            {
                new { Value = 5, Text = "5 unidades" },
                new { Value = 6, Text = "6 unidades" },
                new { Value = 7, Text = "7 unidades" },
                new { Value = 8, Text = "8 unidades" }
            };
            return Json(unidades, JsonRequestBehavior.AllowGet);
        }

        [HttpPost]
        public JsonResult CrearFormato(FormatoCalificacion formato)
        {
            try
            {
                if (ModelState.IsValid)
                {
                    formato.IdDocente = 1; // Temporal - después obtener del token JWT
                    formato.FechaCreacion = DateTime.Now;
                    formato.FechaModificacion = DateTime.Now;
                    formato.Habilitado = true;

                    db.FormatoCalificaciones.Add(formato);
                    db.SaveChanges();

                    return Json(new
                    {
                        success = true,
                        idFormato = formato.IdFormatoCalificacion,
                        message = "Formato creado exitosamente"
                    });
                }

                var errores = ModelState.Values
                    .SelectMany(v => v.Errors)
                    .Select(e => e.ErrorMessage)
                    .ToList();

                return Json(new
                {
                    success = false,
                    message = "Datos inválidos",
                    errores = errores
                });
            }
            catch (Exception ex)
            {
                return Json(new
                {
                    success = false,
                    message = ex.Message
                });
            }
        }

        // ====================================
        // API: Obtener formatos del docente
        // ====================================

        [HttpGet]
        public JsonResult GetFormatosDocente(int idDocente = 1)
        {
            try
            {
                var formatos = db.FormatoCalificaciones
                    .Where(f => f.IdDocente == idDocente && f.Habilitado)
                    .OrderByDescending(f => f.FechaCreacion)
                    .Select(f => new
                    {
                        f.IdFormatoCalificacion,
                        f.NombreMaestro,
                        f.Materia,
                        f.Cuatrimestre,
                        f.Grupo,
                        f.PeriodoEscolar,
                        f.IdPlan,
                        PlanTexto = f.IdPlan == 1 ? "Nuevo 2024 (Mín 7.0)" : "Anterior 2019 (Mín 8.0)",
                        f.NumeroUnidades,
                        f.FechaCreacion,
                        // Calcular estado del formato
                        TotalEstudiantes = db.Calificaciones.Count(c => c.IdFormatoCalificacion == f.IdFormatoCalificacion),
                        EstudiantesConCalif = db.Calificaciones
                            .Where(c => c.IdFormatoCalificacion == f.IdFormatoCalificacion)
                            .Count(c => c.PromedioFinal != null && c.PromedioFinal > 0)
                    })
                    .ToList();

                // Calcular estado de cada formato
                var formatosConEstado = formatos.Select(f => new
                {
                    f.IdFormatoCalificacion,
                    f.NombreMaestro,
                    f.Materia,
                    f.Cuatrimestre,
                    f.Grupo,
                    f.PeriodoEscolar,
                    f.IdPlan,
                    f.PlanTexto,
                    f.NumeroUnidades,
                    f.FechaCreacion,
                    f.TotalEstudiantes,
                    f.EstudiantesConCalif,
                    Estado = f.TotalEstudiantes == 0 ? "sin-iniciar" :
                             f.EstudiantesConCalif == 0 ? "sin-iniciar" :
                             f.EstudiantesConCalif == f.TotalEstudiantes ? "finalizado" :
                             f.EstudiantesConCalif > 0 ? "en-progreso" : "sin-iniciar",
                    EstadoTexto = f.TotalEstudiantes == 0 ? "Sin iniciar" :
                                  f.EstudiantesConCalif == 0 ? "Sin iniciar" :
                                  f.EstudiantesConCalif == f.TotalEstudiantes ? "Finalizado" :
                                  f.EstudiantesConCalif > 0 ? "En progreso" : "Sin iniciar",
                    Porcentaje = f.TotalEstudiantes > 0 ? (int)((f.EstudiantesConCalif * 100) / f.TotalEstudiantes) : 0
                }).ToList();

                return Json(new
                {
                    success = true,
                    formatos = formatosConEstado
                }, JsonRequestBehavior.AllowGet);
            }
            catch (Exception ex)
            {
                return Json(new
                {
                    success = false,
                    message = ex.Message
                }, JsonRequestBehavior.AllowGet);
            }
        }

        // ====================================
        // API: Eliminar formato
        // ====================================

        // ====================================
        // API: Eliminar formato
        // ====================================

        [HttpPost]
        public JsonResult EliminarFormato(int idFormato)
        {
            try
            {
                var formato = db.FormatoCalificaciones.Find(idFormato);

                if (formato == null)
                {
                    return Json(new
                    {
                        success = false,
                        message = "Formato no encontrado"
                    });
                }

                // PASO 1: Obtener todas las calificaciones del formato
                var calificaciones = db.Calificaciones
                    .Where(c => c.IdFormatoCalificacion == idFormato)
                    .ToList();

                // PASO 2: Para cada calificación, eliminar sus detalles
                foreach (var calificacion in calificaciones)
                {
                    var detalles = db.CalificacionesDetalle
                        .Where(d => d.IdCalificacion == calificacion.IdCalificacion)
                        .ToList();

                    // Eliminar detalles
                    db.CalificacionesDetalle.RemoveRange(detalles);
                }

                // PASO 3: Eliminar las calificaciones
                db.Calificaciones.RemoveRange(calificaciones);

                // PASO 4: Finalmente eliminar el formato
                db.FormatoCalificaciones.Remove(formato);

                // PASO 5: Guardar todos los cambios
                db.SaveChanges();

                return Json(new
                {
                    success = true,
                    message = "Formato eliminado exitosamente"
                });
            }
            catch (Exception ex)
            {
                return Json(new
                {
                    success = false,
                    message = "Error al eliminar: " + ex.Message + (ex.InnerException != null ? " | " + ex.InnerException.Message : "")
                });
            }
        }

        // ====================================
        // MÉTODOS AUXILIARES PRIVADOS
        // ====================================

        private dynamic ObtenerCarreras()
        {
            return new[]
            {
                new { IdCarrera = 1, NombreCarrera = "Ingeniería en Sistemas Computacionales" },
                new { IdCarrera = 2, NombreCarrera = "Ingeniería Industrial" },
                new { IdCarrera = 3, NombreCarrera = "Licenciatura en Administración" },
                new { IdCarrera = 4, NombreCarrera = "Ingeniería en Logística Internacional" },
                new { IdCarrera = 5, NombreCarrera = "Ingeniería en Mantenimiento Industrial" }
            };
        }

        private dynamic ObtenerPlanes()
        {
            return new[]
            {
                new { IdPlan = 1, NombrePlan = "Plan Nuevo (2024)" },
                new { IdPlan = 2, NombrePlan = "Plan Anterior (2019)" }
            };
        }

        private dynamic ObtenerCuatrimestres()
        {
            return new[]
            {
                new { Value = "1", Text = "Primer Cuatrimestre" },
                new { Value = "2", Text = "Segundo Cuatrimestre" },
                new { Value = "3", Text = "Tercer Cuatrimestre" },
                new { Value = "4", Text = "Cuarto Cuatrimestre" },
                new { Value = "5", Text = "Quinto Cuatrimestre" },
                new { Value = "6", Text = "Sexto Cuatrimestre" },
                new { Value = "7", Text = "Séptimo Cuatrimestre" },
                new { Value = "8", Text = "Octavo Cuatrimestre" },
                new { Value = "9", Text = "Noveno Cuatrimestre" },
                new { Value = "10", Text = "Décimo Cuatrimestre" },
                new { Value = "11", Text = "Onceavo Cuatrimestre" }
            };
        }

        protected override void Dispose(bool disposing)
        {
            if (disposing)
            {
                db.Dispose();
            }
            base.Dispose(disposing);
        }

    } // <- Cierre de clase ConfiguracionController
} // <- Cierre de namespace