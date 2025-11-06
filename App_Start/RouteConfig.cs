using System.Web.Mvc;
using System.Web.Routing;

namespace dica06m
{
    public class RouteConfig
    {
        public static void RegisterRoutes(RouteCollection routes)
        {
            routes.IgnoreRoute("{resource}.axd/{*pathInfo}");

            // RUTA AÑADIDA: resuelve llamadas que usan el nombre "~/configuracion.html"
            routes.MapRoute(
                name: "~/configuracion.html",
                url: "configuracion.html",
                defaults: new { controller = "Configuracion", action = "Index" }
            );

            // Ruta por defecto
            routes.MapRoute(
                name: "Default",
                url: "{controller}/{action}/{id}",
                defaults: new { controller = "Home", action = "Index", id = UrlParameter.Optional }
            );
        }
    }
}   