import { SolicitudDetallePage } from "../../../../../features/superadmin/pages/SolicitudDetallePage";

// El nombre `[id]` de la carpeta define la propiedad que Next.js entrega en `params`.
type PageProps = {
  // `Promise` representa el dato que Next.js debe preparar a partir de la dirección antes de que esta página pueda leerlo.
  params: Promise<{ id: string }>;
};

export default async function Page({ params }: PageProps) {
  // La maqueta muestra el identificador de la URL. La consulta de la solicitud está pendiente.
  // `await` espera esos datos y `{ id }` toma el identificador sin consultar todavía una solicitud en la base.
  const { id } = await params;
  // `SolicitudDetallePage` recibe el identificador como prop para mostrarlo en la maqueta.
  return <SolicitudDetallePage id={id} />;
}
