using System;
using System.Collections.Generic;
using System.Linq;
using System.Web;

namespace Dica06.Models
{
    public class StudentDTO
    {
        public int IdAlumno { get; set; }
        public string Matricula { get; set; }
        public string NombreCompleto { get; set; }
        public string CorreoElectronico { get; set; }

        public int? IdCalificacion { get; set; }

    }
}