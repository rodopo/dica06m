using System;
using System.Linq;
using System.Web.Mvc;
using Dica06.Models;
using System.Data.Entity;
using System.Collections.Generic;

namespace Dica06.Controllers
{
    public class EvaluacionController : Controller
    {
        private Dica06Context db = new Dica06Context();

        // ====================================
        // API: Obtener datos de evaluación
        // ====================================

        [HttpGet]
        public JsonResult GetDatosEvaluacion(int id)
        {
            try
            {
                var formato = db.FormatoCalificaciones.Find(id);

                if (formato == null)
                {
                    return Json(new
                    {
                        success = false,
                        message = "Formato no encontrado"
                    }, JsonRequestBehavior.AllowGet);
                }

                // Cargar las calificaciones con sus detalles
                var calificaciones = db.Calificaciones
                    .Include(c => c.CalificacionesDetalle)
                    .Where(c => c.IdFormatoCalificacion == id)
                    .ToList();

                // Cargar información de los estudiantes
                var estudiantes = CargarEstudiantesDelGrupo(formato.IdGrupoCuatrimestre);

                return Json(new
                {
                    success = true,
                    formato = new
                    {
                        formato.IdFormatoCalificacion,
                        formato.NombreMaestro,
                        formato.Materia,
                        formato.Cuatrimestre,
                        formato.Grupo,
                        formato.PeriodoEscolar,
                        formato.IdPlan,
                        formato.NumeroUnidades
                    },
                    estudiantes = estudiantes,
                    calificaciones = calificaciones.Select(c => new
                    {
                        c.IdCalificacion,
                        c.IdAlumno,
                        c.U1,
                        c.U2,
                        c.U3,
                        c.U4,
                        c.U5,
                        c.U6,
                        c.U7,
                        c.U8,
                        c.PromedioFinal,
                        c.ObservacionesGenerales,
                        Detalles = c.CalificacionesDetalle.Select(d => new
                        {
                            d.IdCalificacionDetalle,
                            d.NumeroUnidad,
                            d.A1,
                            d.A2,
                            d.A3,
                            d.A4,
                            d.A5,
                            d.A6,
                            d.A7,
                            d.A8,
                            d.R1,
                            d.R2,
                            d.R3,
                            d.R4,
                            d.R5,
                            d.R6,
                            d.R7,
                            d.R8,
                            d.Saber,
                            d.SaberSer,
                            d.PromedioActividades,
                            d.PromedioResultados,
                            d.PromedioUnidad,
                            d.Observaciones
                        }).ToList()
                    }).ToList()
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
        // API: Guardar calificación detalle
        // ====================================

        [HttpPost]
        public JsonResult GuardarCalificacionDetalle(CalificacionDetalle detalle)
        {
            try
            {
                var detalleExistente = db.CalificacionesDetalle.Find(detalle.IdCalificacionDetalle);

                if (detalleExistente == null)
                {
                    return Json(new
                    {
                        success = false,
                        message = "Registro no encontrado"
                    });
                }

                // Actualizar valores
                detalleExistente.A1 = detalle.A1;
                detalleExistente.A2 = detalle.A2;
                detalleExistente.A3 = detalle.A3;
                detalleExistente.A4 = detalle.A4;
                detalleExistente.A5 = detalle.A5;
                detalleExistente.A6 = detalle.A6;
                detalleExistente.A7 = detalle.A7;
                detalleExistente.A8 = detalle.A8;
                detalleExistente.R1 = detalle.R1;
                detalleExistente.R2 = detalle.R2;
                detalleExistente.R3 = detalle.R3;
                detalleExistente.R4 = detalle.R4;
                detalleExistente.R5 = detalle.R5;
                detalleExistente.R6 = detalle.R6;
                detalleExistente.R7 = detalle.R7;
                detalleExistente.R8 = detalle.R8;
                detalleExistente.Saber = detalle.Saber;
                detalleExistente.SaberSer = detalle.SaberSer;
                detalleExistente.Observaciones = detalle.Observaciones;
                detalleExistente.FechaModificacion = DateTime.Now;

                // Calcular promedios
                CalcularPromedios(detalleExistente);

                db.Entry(detalleExistente).State = EntityState.Modified;
                db.SaveChanges();

                // Actualizar promedio final del alumno
                ActualizarPromedioFinal(detalleExistente.IdCalificacion);

                return Json(new
                {
                    success = true,
                    message = "Calificación guardada exitosamente",
                    promedioUnidad = detalleExistente.PromedioUnidad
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
        // MÉTODOS AUXILIARES PRIVADOS
        // ====================================

        private void CalcularPromedios(CalificacionDetalle detalle)
        {
            // Calcular promedio de actividades
            var actividades = new[] { detalle.A1, detalle.A2, detalle.A3, detalle.A4,
                                     detalle.A5, detalle.A6, detalle.A7, detalle.A8 }
                .Where(a => a.HasValue && a.Value > 0)
                .Select(a => a.Value)
                .ToList();

            detalle.PromedioActividades = actividades.Any()
                ? actividades.Average()
                : 0;

            // Calcular promedio de resultados
            var resultados = new[] { detalle.R1, detalle.R2, detalle.R3, detalle.R4,
                                    detalle.R5, detalle.R6, detalle.R7, detalle.R8 }
                .Where(r => r.HasValue && r.Value > 0)
                .Select(r => r.Value)
                .ToList();

            detalle.PromedioResultados = resultados.Any()
                ? resultados.Average()
                : 0;

            // Calcular promedio ponderado de la unidad
            // Actividades: 20%, Resultados: 40%, Saber: 20%, Saber Ser: 20%
            detalle.PromedioUnidad =
                (detalle.PromedioActividades ?? 0) * 0.20m +
                (detalle.PromedioResultados ?? 0) * 0.40m +
                (detalle.Saber ?? 0) * 0.20m +
                (detalle.SaberSer ?? 0) * 0.20m;
        }

        private void ActualizarPromedioFinal(int idCalificacion)
        {
            var calificacion = db.Calificaciones
                .Include(c => c.CalificacionesDetalle)
                .FirstOrDefault(c => c.IdCalificacion == idCalificacion);

            if (calificacion != null)
            {
                // Actualizar columnas U1-U8
                foreach (var detalle in calificacion.CalificacionesDetalle)
                {
                    switch (detalle.NumeroUnidad)
                    {
                        case 1: calificacion.U1 = detalle.PromedioUnidad; break;
                        case 2: calificacion.U2 = detalle.PromedioUnidad; break;
                        case 3: calificacion.U3 = detalle.PromedioUnidad; break;
                        case 4: calificacion.U4 = detalle.PromedioUnidad; break;
                        case 5: calificacion.U5 = detalle.PromedioUnidad; break;
                        case 6: calificacion.U6 = detalle.PromedioUnidad; break;
                        case 7: calificacion.U7 = detalle.PromedioUnidad; break;
                        case 8: calificacion.U8 = detalle.PromedioUnidad; break;
                    }
                }

                // Calcular promedio final
                var promedios = calificacion.CalificacionesDetalle
                    .Where(d => d.PromedioUnidad.HasValue && d.PromedioUnidad.Value > 0)
                    .Select(d => d.PromedioUnidad.Value)
                    .ToList();

                calificacion.PromedioFinal = promedios.Any()
                    ? promedios.Average()
                    : 0;

                calificacion.FechaModificacion = DateTime.Now;
                db.Entry(calificacion).State = EntityState.Modified;
                db.SaveChanges();
            }
        }

        private List<StudentDTO> CargarEstudiantesDelGrupo(int? idGrupoCuatrimestre)
        {
            if (!idGrupoCuatrimestre.HasValue)
            {
                // Si no hay grupo, retornar lista vacía
                return new List<StudentDTO>();
            }

            try
            {
                // Cargar estudiantes REALES de la base de datos
                var estudiantes = db.Database.SqlQuery<StudentDTO>(@"
                    SELECT
                        a.IdAlumno,
                        a.Matricula,
                        CONCAT(a.Nombre, ' ', a.ApellidoPaterno, ' ', ISNULL(a.ApellidoMaterno, '')) AS NombreCompleto,
                        a.CorreoElectronico
                    FROM dbo.Alumnos a
                    WHERE a.IdGrupoCuatrimestre = @p0
                      AND a.Habilitado = 1
                    ORDER BY a.ApellidoPaterno, a.ApellidoMaterno, a.Nombre
                ", idGrupoCuatrimestre.Value).ToList();

                return estudiantes;
            }
            catch (Exception)
            {
                // En caso de error, retornar lista vacía
                return new List<StudentDTO>();
            }
        }

        protected override void Dispose(bool disposing)
        {
            if (disposing)
            {
                db.Dispose();
            }
            base.Dispose(disposing);
        }
    }
}