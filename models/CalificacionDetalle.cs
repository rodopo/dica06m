using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Dica06.Models
{
    [Table("CalificacionesDetalle", Schema = "Dica06")]
    public class CalificacionDetalle
    {
        [Key]
        public int IdCalificacionDetalle { get; set; }

        public int IdCalificacion { get; set; }
        public int NumeroUnidad { get; set; }

        // Actividades de Aprendizaje (A1-A8) - 20%
        public decimal? A1 { get; set; }
        public decimal? A2 { get; set; }
        public decimal? A3 { get; set; }
        public decimal? A4 { get; set; }
        public decimal? A5 { get; set; }
        public decimal? A6 { get; set; }
        public decimal? A7 { get; set; }
        public decimal? A8 { get; set; }

        // Resultados de Aprendizaje (R1-R8) - 40%
        public decimal? R1 { get; set; }
        public decimal? R2 { get; set; }
        public decimal? R3 { get; set; }
        public decimal? R4 { get; set; }
        public decimal? R5 { get; set; }
        public decimal? R6 { get; set; }
        public decimal? R7 { get; set; }
        public decimal? R8 { get; set; }

        // Saber y Saber Ser
        public decimal? Saber { get; set; }
        public decimal? SaberSer { get; set; }

        // Promedios calculados - AGREGAR ESTAS
        public decimal? PromedioActividades { get; set; }
        public decimal? PromedioResultados { get; set; }
        public decimal? PromedioUnidad { get; set; }

        public string Observaciones { get; set; }
        public DateTime FechaModificacion { get; set; }

        // Navegación
        [ForeignKey("IdCalificacion")]
        public virtual Calificacion Calificacion { get; set; }
    }
}