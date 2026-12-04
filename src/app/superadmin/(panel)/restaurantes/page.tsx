import { RestaurantesPage } from "../../../../features/superadmin/pages/RestaurantesPage";
import { requerirSesionSuperadmin } from "../../../../server/auth/superadmin";
import { prisma } from "../../../../server/db/prisma";

export default async function Page({ searchParams }: {
  // `q` y `estado` son filtros opcionales. Un arreglo expresa que el mismo parámetro puede aparecer varias veces en la dirección.
  searchParams: Promise<{ q?: string | string[]; estado?: string | string[] }>;
}) {
  // Antes de buscar datos en la base se comprueba que existe una sesión de superadmin.
  await requerirSesionSuperadmin();

  // Se espera la URL. `{ estado: filtro }` renombra el valor recibido para distinguirlo del valor ya revisado.
  const { q, estado: filtro } = await searchParams;
  // Los filtros vienen del formulario GET. Se acepta una sola búsqueda de hasta 120 caracteres y los estados permitidos.
  // Si `q` es texto, se quitan los espacios de los extremos y se conservan hasta 120 caracteres. En otro caso se busca sin texto.
  const busqueda = typeof q === "string" ? q.trim().slice(0, 120) : "";
  // `||` permite cualquiera de los dos estados. Con `undefined` no se aplica ese filtro.
  const estado = filtro === "ACTIVO" || filtro === "INACTIVO" ? filtro : undefined;
  // Se escapan los comodines de LIKE para que la búsqueda por nombre o NIT trate esos caracteres como texto literal.
  // La `g` final aplica el reemplazo a todos los caracteres que coincidan. `$&` representa el carácter encontrado, que queda precedido por una barra.
  const texto = busqueda.replace(/[\\%_]/g, "\\$&");
  // `findMany` consulta a través de Prisma y devuelve todos los restaurantes que coinciden con los filtros.
  const restaurantes = await prisma.restaurante.findMany({
    where: {
      // `where` reúne las condiciones. Si el filtro de estado está definido, se exige junto a la búsqueda de texto.
      estado,
      // `OR` permite coincidencia en nombre o NIT. Cuando la búsqueda está vacía, el operador `? :` omite este grupo.
      OR: texto ? [
        // `contains` busca el texto dentro del campo y `insensitive` ignora las diferencias entre mayúsculas y minúsculas.
        { nombre: { contains: texto, mode: "insensitive" } },
        { nit: { contains: texto, mode: "insensitive" } },
      ] : undefined,
    },
    // `select` elige las columnas que necesita el listado. El componente recibe solo ID, nombre, NIT y estado.
    select: { id: true, nombre: true, nit: true, estado: true },
    // El primer orden es por nombre. Si hay empate, se usa el ID para que el orden sea estable.
    orderBy: [{ nombre: "asc" }, { id: "asc" }],
  });

  // La vista recibe resultados filtrados. `busqueda` y `estado` también mantienen visible la selección al recargar la página.
  return <RestaurantesPage restaurantes={restaurantes} busqueda={busqueda} estado={estado} />;
}
