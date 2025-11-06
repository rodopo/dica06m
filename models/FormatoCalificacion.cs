using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Dica06.Models
{
    [Table("FormatoCalificaciones", Schema = "Dica06")]
    public class FormatoCalificacion
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int IdFormatoCalificacion { get; set; }

        // Relaciones con GestionUsuarios
        public int IdDocente { get; set; }
        public int IdCarrera { get; set; }
        public int IdGrupoCuatrimestre { get; set; }
        public int IdPlan { get; set; }

        // Información de la evaluación
        [Required]
        [StringLength(255)]
        public string NombreMaestro { get; set; }

        [Required]
        [StringLength(255)]
        public string Materia { get; set; }

        [Required]
        [StringLength(50)]
        public string Cuatrimestre { get; set; }

        [Required]
        [StringLength(10)]
        public string Grupo { get; set; }

        [Required]
        [StringLength(100)]
        public string PeriodoEscolar { get; set; }

        // Configuración del formato
        public int NumeroUnidades { get; set; }
        public int NumeroActividades { get; set; } = 8;
        public int NumeroResultados { get; set; } = 8;

        // Metadatos
        public DateTime FechaCreacion { get; set; } = DateTime.Now;
        public DateTime FechaModificacion { get; set; } = DateTime.Now;
        public bool Habilitado { get; set; } = true;

        // Navegación
        public virtual ICollection<Calificacion> Calificaciones { get; set; }
    }
}