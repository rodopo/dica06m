using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Dica06.Models
{
    [Table("Calificaciones", Schema = "Dica06")]
    public class Calificacion
    {
        [Key]
        public int IdCalificacion { get; set; }

        // Relaciones
        public int IdFormatoCalificacion { get; set; }
        public int IdAlumno { get; set; }

        // Promedios finales de cada unidad
        public decimal? U1 { get; set; }
        public decimal? U2 { get; set; }
        public decimal? U3 { get; set; }
        public decimal? U4 { get; set; }
        public decimal? U5 { get; set; }
        public decimal? U6 { get; set; }
        public decimal? U7 { get; set; }
        public decimal? U8 { get; set; }

        // Promedio general
        public decimal? PromedioFinal { get; set; }

        // Observaciones generales
        public string ObservacionesGenerales { get; set; }

        // Metadatos
        public DateTime FechaCreacion { get; set; } = DateTime.Now;
        public DateTime FechaModificacion { get; set; } = DateTime.Now;

        // Navegación
        [ForeignKey("IdFormatoCalificacion")]
        public virtual FormatoCalificacion FormatoCalificacion { get; set; }

        public virtual ICollection<CalificacionDetalle> CalificacionesDetalle { get; set; }
    }
}