// Ruta de seguimiento del pedido. El restaurante y el código de mesa vienen de los segmentos de la URL.
import { EstadoPedidoMesaPage } from "../../../../../../../features/comensal/pages/EstadoPedidoMesaPage";

type PageProps = {
  params: Promise<{ slug: string; code: string }>;
};

export default async function Page({ params }: PageProps) {
  // EstadoPedidoMesaPage recibe la mesa desde la URL. Todavía no se pasa un identificador de pedido.
  const { slug, code } = await params;
  // La vista recibe el restaurante y la mesa. La ruta todavía no consulta si un pedido está en cocina.
  return <EstadoPedidoMesaPage slug={slug} code={code} />;
}
