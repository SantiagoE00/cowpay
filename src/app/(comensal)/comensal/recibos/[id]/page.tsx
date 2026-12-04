// Ruta privada de detalle de recibo. La pantalla provisional muestra el identificador de la URL.
import { ReciboDetallePage } from "../../../../../features/comensal/pages/ReciboDetallePage";
import { requerirSesionComensal } from "../../../../../server/auth/comensal";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function Page({ params }: PageProps) {
  // Se comprueba la sesión antes de enseñar la página. Esta comprobación confirma quién entró; por ahora la pantalla solo muestra un ID.
  await requerirSesionComensal();
  // Next.js resuelve [id] a partir de la URL después de comprobar la sesión. ReciboDetallePage recibe ese texto tal como llega.
  const { id } = await params;
  // id es lo que sigue a /comensal/recibos/ en la dirección. La vista lo presenta sin buscar un recibo en la base.
  return <ReciboDetallePage id={id} />;
}
