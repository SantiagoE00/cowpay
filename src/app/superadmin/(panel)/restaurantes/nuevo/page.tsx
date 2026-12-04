import { NuevoRestaurantePage } from "../../../../../features/superadmin/pages/NuevoRestaurantePage";
import { crearRestaurante } from "../acciones-restaurante";

// El formulario de alta recibe la acción del servidor. La URL indica si faltaron campos en el envío anterior.
export default async function Page({ searchParams }: {
  // `?` indica que el valor `error` es opcional. `Promise` representa los datos que Next.js entregará al resolver la dirección.
  searchParams: Promise<{ error?: string }>;
}) {
  // `await` espera esos datos. `{ error }` extrae únicamente el aviso que pudo dejar la acción de alta.
  const { error } = await searchParams;
  // `NuevoRestaurantePage` pasa `crearRestaurante` a `FormularioRestaurante`, que lo invoca al enviar los datos del negocio.
  // `===` produce `true` si el aviso es exactamente `campos`. El formulario usa ese sí o no para mostrar el mensaje.
  return <NuevoRestaurantePage crearRestaurante={crearRestaurante} faltanCampos={error === "campos"} />;
}
