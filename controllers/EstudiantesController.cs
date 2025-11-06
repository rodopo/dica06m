using System;
using System.Linq;
using System.Web.Mvc;
using Dica06.Models;
using System.Data.Entity;
using System.Collections.Generic;

namespace Dica06.Controllers
{
    public class EstudiantesController : Controller
    {
        private Dica06Context db = new Dica06Context();

        // ====================================
        // API: Obtener formato y estudiantes
        // ====================================

        [HttpGet]
        public JsonResult GetDatosFormato(int id)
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

                // Obtener estudiantes que actualmente están en el formato
                // (es decir: aquellos con una calificación creada para este IdFormatoCalificacion)
                var estudiantes = db.Database.SqlQuery<StudentDTO>(@"
                    SELECT 
                        a.IdAlumno,
                        a.Matricula,
                        CONCAT(a.Nombre, ' ', a.ApellidoPaterno, ' ', ISNULL(a.ApellidoMaterno, '')) AS NombreCompleto,
                        a.CorreoElectronico,
                        c.IdCalificacion
                    FROM Dica06.Calificaciones c
                    INNER JOIN dbo.Alumnos a ON c.IdAlumno = a.IdAlumno
                    WHERE c.IdFormatoCalificacion = @p0
                      AND a.Habilitado = 1
                    ORDER BY a.ApellidoPaterno, a.ApellidoMaterno, a.Nombre
                ", id).ToList();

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
                    totalEstudiantes = estudiantes.Count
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
        // API: Obtener carreras para filtro
        // ====================================

        [HttpGet]
        public JsonResult GetCarrerasParaFiltro()
        {
            try
            {
                var carreras = db.Database.SqlQuery<CarreraDTO>(@"
                    SELECT DISTINCT 
                        a.IdArea AS IdCarrera,
                        a.Nombre AS NombreCarrera
                    FROM dbo.Areas a
                    INNER JOIN dbo.GruposCuatrimestres gc ON a.IdArea = gc.IdArea
                    WHERE gc.Habilitado = 1
                    ORDER BY a.Nombre
                ").ToList();

                return Json(new
                {
                    success = true,
                    carreras = carreras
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
        // API: Obtener cuatrimestres para filtro
        // ====================================

        [HttpGet]
        public JsonResult GetCuatrimestresParaFiltro()
        {
            try
            {
                var cuatrimestres = db.Database.SqlQuery<CuatrimestreDTO>(@"
                    SELECT DISTINCT 
                        c.IdCuatrimestre,
                        c.Nombre AS NombreCuatrimestre
                    FROM dbo.Cuatrimestres c
                    INNER JOIN dbo.GruposCuatrimestres gc ON c.IdCuatrimestre = gc.IdCuatrimestre
                    WHERE gc.Habilitado = 1
                    ORDER BY c.IdCuatrimestre
                ").ToList();

                return Json(new
                {
                    success = true,
                    cuatrimestres = cuatrimestres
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
        // API: Obtener grupos disponibles con filtros
        // ====================================

        [HttpGet]
        public JsonResult GetGruposDisponibles(int? idCarrera = null, int? idCuatrimestre = null)
        {
            try
            {
                var query = @"
                    SELECT 
                        gc.IdGrupoCuatrimestre,
                        g.Nombre AS NombreGrupo,
                        c.Nombre AS NombreCuatrimestre,
                        a.Nombre AS NombreCarrera,
                        p.Nombre AS NombrePeriodo,
                        gc.Habilitado,
                        COUNT(al.IdAlumno) AS TotalAlumnos
                    FROM dbo.GruposCuatrimestres gc
                    INNER JOIN dbo.Grupos g ON gc.IdGrupo = g.IdGrupo
                    INNER JOIN dbo.Cuatrimestres c ON gc.IdCuatrimestre = c.IdCuatrimestre
                    INNER JOIN dbo.Areas a ON gc.IdArea = a.IdArea
                    LEFT JOIN dbo.Periodos p ON gc.IdPeriodo = p.IdPeriodo
                    LEFT JOIN dbo.Alumnos al ON gc.IdGrupoCuatrimestre = al.IdGrupoCuatrimestre AND al.Habilitado = 1
                    WHERE gc.Habilitado = 1";

                // Agregar filtros si se proporcionan
                if (idCarrera.HasValue)
                {
                    query += " AND gc.IdArea = " + idCarrera.Value;
                }

                if (idCuatrimestre.HasValue)
                {
                    query += " AND gc.IdCuatrimestre = " + idCuatrimestre.Value;
                }

                query += @"
                    GROUP BY gc.IdGrupoCuatrimestre, g.Nombre, c.Nombre, a.Nombre, p.Nombre, gc.Habilitado
                    ORDER BY a.Nombre, c.Nombre, g.Nombre";

                var grupos = db.Database.SqlQuery<GrupoDisponibleDTO>(query).ToList();

                return Json(new
                {
                    success = true,
                    grupos = grupos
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
        // API: Cargar estudiantes REALES por grupo
        // ====================================

        [HttpPost]
        public JsonResult CargarEstudiantesPorGrupo(int idFormatoCalificacion, int idGrupoCuatrimestre)
        {
            try
            {
                var formato = db.FormatoCalificaciones.Find(idFormatoCalificacion);

                if (formato == null)
                {
                    return Json(new
                    {
                        success = false,
                        message = "Formato no encontrado"
                    });
                }

                // Obtener estudiantes REALES del grupo
                var estudiantesReales = db.Database.SqlQuery<StudentDTO>(@"
                    SELECT 
                        a.IdAlumno,
                        a.Matricula,
                        CONCAT(a.Nombre, ' ', a.ApellidoPaterno, ' ', ISNULL(a.ApellidoMaterno, '')) AS NombreCompleto,
                        a.CorreoElectronico
                    FROM dbo.Alumnos a
                    WHERE a.IdGrupoCuatrimestre = @p0
                      AND a.Habilitado = 1
                    ORDER BY a.ApellidoPaterno, a.ApellidoMaterno, a.Nombre
                ", idGrupoCuatrimestre).ToList();

                if (!estudiantesReales.Any())
                {
                    return Json(new
                    {
                        success = false,
                        message = "El grupo seleccionado no tiene estudiantes activos"
                    });
                }

                // IMPORTANTE: Eliminar calificaciones anteriores de este formato
                var calificacionesAnteriores = db.Calificaciones
                    .Where(c => c.IdFormatoCalificacion == idFormatoCalificacion)
                    .ToList();

                foreach (var cal in calificacionesAnteriores)
                {
                    // Primero eliminar detalles
                    var detalles = db.CalificacionesDetalle
                        .Where(d => d.IdCalificacion == cal.IdCalificacion)
                        .ToList();

                    db.CalificacionesDetalle.RemoveRange(detalles);
                }

                // Luego eliminar calificaciones
                db.Calificaciones.RemoveRange(calificacionesAnteriores);
                db.SaveChanges();

                // Actualizar el IdGrupoCuatrimestre del formato
                formato.IdGrupoCuatrimestre = idGrupoCuatrimestre;
                formato.FechaModificacion = DateTime.Now;

                // Crear nuevas calificaciones
                foreach (var estudiante in estudiantesReales)
                {
                    var calificacion = new Calificacion
                    {
                        IdFormatoCalificacion = idFormatoCalificacion,
                        IdAlumno = estudiante.IdAlumno,
                        FechaCreacion = DateTime.Now,
                        FechaModificacion = DateTime.Now
                    };

                    db.Calificaciones.Add(calificacion);
                }

                db.SaveChanges();

                // Crear detalles por unidad
                var calificacionesCreadas = db.Calificaciones
                    .Where(c => c.IdFormatoCalificacion == idFormatoCalificacion)
                    .ToList();

                foreach (var calificacion in calificacionesCreadas)
                {
                    for (int i = 1; i <= formato.NumeroUnidades; i++)
                    {
                        var detalle = new CalificacionDetalle
                        {
                            IdCalificacion = calificacion.IdCalificacion,
                            NumeroUnidad = i,
                            FechaModificacion = DateTime.Now
                        };

                        db.CalificacionesDetalle.Add(detalle);
                    }
                }

                db.SaveChanges();

                return Json(new
                {
                    success = true,
                    message = $"Se cargaron {estudiantesReales.Count} estudiantes exitosamente",
                    totalEstudiantes = estudiantesReales.Count,
                    estudiantes = estudiantesReales
                });
            }
            catch (Exception ex)
            {
                return Json(new
                {
                    success = false,
                    message = "Error al cargar estudiantes: " + ex.Message
                });
            }
        }

        // ====================================
        // API: Eliminar estudiante individual
        // ====================================

        [HttpPost]
        public JsonResult EliminarEstudiante(int idCalificacion)
        {
            try
            {
                var calificacion = db.Calificaciones.Find(idCalificacion);

                if (calificacion == null)
                {
                    return Json(new
                    {
                        success = false,
                        message = "Calificación no encontrada"
                    });
                }

                // Primero eliminar detalles
                var detalles = db.CalificacionesDetalle
                    .Where(d => d.IdCalificacion == idCalificacion)
                    .ToList();

                db.CalificacionesDetalle.RemoveRange(detalles);

                // Luego eliminar calificación
                db.Calificaciones.Remove(calificacion);

                db.SaveChanges();

                return Json(new
                {
                    success = true,
                    message = "Estudiante eliminado exitosamente"
                });
            }
            catch (Exception ex)
            {
                return Json(new
                {
                    success = false,
                    message = "Error al eliminar: " + ex.Message
                });
            }
        }

        // ====================================
        // API: Eliminar TODOS los estudiantes
        // ====================================

        [HttpPost]
        public JsonResult EliminarTodosEstudiantes(int idFormatoCalificacion)
        {
            try
            {
                var calificaciones = db.Calificaciones
                    .Where(c => c.IdFormatoCalificacion == idFormatoCalificacion)
                    .ToList();

                if (!calificaciones.Any())
                {
                    return Json(new
                    {
                        success = false,
                        message = "No hay estudiantes para eliminar"
                    });
                }

                int totalEliminados = calificaciones.Count;

                // Eliminar detalles de todas las calificaciones
                foreach (var cal in calificaciones)
                {
                    var detalles = db.CalificacionesDetalle
                        .Where(d => d.IdCalificacion == cal.IdCalificacion)
                        .ToList();

                    db.CalificacionesDetalle.RemoveRange(detalles);
                }

                // Eliminar todas las calificaciones
                db.Calificaciones.RemoveRange(calificaciones);

                db.SaveChanges();

                return Json(new
                {
                    success = true,
                    message = $"Se eliminaron {totalEliminados} estudiantes exitosamente",
                    totalEliminados = totalEliminados
                });
            }
            catch (Exception ex)
            {
                return Json(new
                {
                    success = false,
                    message = "Error al eliminar estudiantes: " + ex.Message
                });
            }
        }

        // ====================================
        // API: Crear registros de calificaciones
        // ====================================

        [HttpPost]
        public JsonResult CrearCalificaciones(int idFormatoCalificacion)
        {
            try
            {
                var formato = db.FormatoCalificaciones.Find(idFormatoCalificacion);

                if (formato == null)
                {
                    return Json(new
                    {
                        success = false,
                        message = "Formato no encontrado"
                    });
                }

                // Obtener estudiantes del grupo
                var estudiantes = CargarEstudiantesDelGrupo(formato.IdGrupoCuatrimestre);
                int nuevosRegistros = 0;

                // Crear registros de calificaciones para cada estudiante
                foreach (var estudiante in estudiantes)
                {
                    var existe = db.Calificaciones.Any(c =>
                        c.IdFormatoCalificacion == idFormatoCalificacion &&
                        c.IdAlumno == estudiante.IdAlumno);

                    if (!existe)
                    {
                        var calificacion = new Calificacion
                        {
                            IdFormatoCalificacion = idFormatoCalificacion,
                            IdAlumno = estudiante.IdAlumno,
                            FechaCreacion = DateTime.Now,
                            FechaModificacion = DateTime.Now
                        };

                        db.Calificaciones.Add(calificacion);
                        nuevosRegistros++;
                    }
                }

                // Guardar las calificaciones
                db.SaveChanges();

                // Crear los detalles por unidad
                var calificacionesCreadas = db.Calificaciones
                    .Where(c => c.IdFormatoCalificacion == idFormatoCalificacion)
                    .ToList();

                foreach (var calificacion in calificacionesCreadas)
                {
                    var tieneDetalles = db.CalificacionesDetalle.Any(d =>
                        d.IdCalificacion == calificacion.IdCalificacion);

                    if (!tieneDetalles)
                    {
                        for (int i = 1; i <= formato.NumeroUnidades; i++)
                        {
                            var detalle = new CalificacionDetalle
                            {
                                IdCalificacion = calificacion.IdCalificacion,
                                NumeroUnidad = i,
                                FechaModificacion = DateTime.Now
                            };

                            db.CalificacionesDetalle.Add(detalle);
                        }
                    }
                }

                // Guardar los detalles
                db.SaveChanges();

                return Json(new
                {
                    success = true,
                    message = "Calificaciones creadas exitosamente",
                    nuevosRegistros = nuevosRegistros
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
        // MÉTODO AUXILIAR PRIVADO - CARGAR ESTUDIANTES
        // ====================================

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
                        a.CorreoElectronico,
                        c.IdCalificacion
                    FROM dbo.Alumnos a
                    LEFT JOIN Dica06.Calificaciones c ON a.IdAlumno = c.IdAlumno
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

    // ====================================
    // DTOs (Data Transfer Objects)
    // ====================================

    public class CarreraDTO
    {
        public int IdCarrera { get; set; }
        public string NombreCarrera { get; set; }
    }

    public class CuatrimestreDTO
    {
        public int IdCuatrimestre { get; set; }
        public string NombreCuatrimestre { get; set; }
    }

    public class GrupoDisponibleDTO
    {
        public int IdGrupoCuatrimestre { get; set; }
        public string NombreGrupo { get; set; }
        public string NombreCuatrimestre { get; set; }
        public string NombreCarrera { get; set; }
        public string NombrePeriodo { get; set; }
        public bool Habilitado { get; set; }
        public int TotalAlumnos { get; set; }
    }
}