using System.Data.Entity;

namespace Dica06.Models
{
    public class Dica06Context : DbContext
    {
        public Dica06Context() : base("name=GestionUsuariosConnection")
        {
        }

        public DbSet<FormatoCalificacion> FormatoCalificaciones { get; set; }
        public DbSet<Calificacion> Calificaciones { get; set; }
        public DbSet<CalificacionDetalle> CalificacionesDetalle { get; set; }

        protected override void OnModelCreating(DbModelBuilder modelBuilder)
        {
            modelBuilder.HasDefaultSchema("Dica06");
            base.OnModelCreating(modelBuilder);
        }
    }
}