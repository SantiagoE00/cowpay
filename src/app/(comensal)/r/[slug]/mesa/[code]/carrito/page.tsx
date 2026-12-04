// Ruta del carrito. Pasa el restaurante y la mesa de la URL a la pantalla provisional del pedido.
import { CarritoMesaPage } from "../../../../../../../features/comensal/pages/CarritoMesaPage";

type PageProps = {
  params: Promise<{ slug: string; code: string }>;
};

export default async function Page({ params }: PageProps) {
  // El carrito recibiría su contexto de restaurante y mesa de estos segmentos; por ahora CarritoMesaPage solo los muestra.
  const { slug, code } = await params;
  // El componente recibe solo la ubicación de la mesa. La ruta todavía no guarda artículos del carrito.
  return <CarritoMesaPage slug={slug} code={code} />;
}
