using System;
using System.Web.Mvc;

namespace dica06m.Controllers
{
    public class HomeController : Controller
    {
        public ActionResult Index()
        {
            return RedirectToRoute("~/configuracion.html");
        }

        public ActionResult Error()
        {
            return View();
        }
    }
}