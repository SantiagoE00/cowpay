import { InicioAdminPage } from "../../../features/admin/pages/InicioAdminPage";
import { obtenerIdentidadAdmin, requerirSesionAdmin } from "../../../server/auth/admin";
// `prisma` es la herramienta que usa este archivo para consultar la base de datos.
import { prisma } from "../../../server/db/prisma";

export default async function Page() {
  // El `restauranteId` se toma de la sesión autenticada. Así la consulta queda limitada al negocio del administrador.
  const { user } = await requerirSesionAdmin();
  // Solo se cuentan las solicitudes del restaurante sin enlace vigente, que todavía requieren atención.
  // `Promise.all` espera ambas tareas juntas y entrega sus respuestas en el mismo orden.
  const [identidad, solicitudesPendientes] = await Promise.all([
    // La primera tarea recupera el nombre de la cuenta y el del restaurante.
    obtenerIdentidadAdmin(),
    // La segunda devuelve un número. `count` cuenta filas sin traer su contenido.
    prisma.solicitudClavePersonal.count({
      // `where` limita las filas al restaurante actual. `OR` acepta una fecha vacía o una fecha menor o igual (`lte`) al momento actual.
      where: { restauranteId: user.restauranteId, OR: [{ venceEn: null }, { venceEn: { lte: new Date() } }] },
    }),
  ]);
  // `...identidad` entrega los dos nombres como props. El contador se usa para enlazar a la bandeja de recuperación.
  return <InicioAdminPage {...identidad} solicitudesPendientes={solicitudesPendientes} />;
}
