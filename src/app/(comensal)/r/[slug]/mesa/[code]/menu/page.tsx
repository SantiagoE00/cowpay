// Ruta del menú de mesa. Entrega el restaurante y la mesa a la pantalla provisional.
import { MenuMesaPage } from "../../../../../../../features/comensal/pages/MenuMesaPage";

type PageProps = {
  params: Promise<{ slug: string; code: string }>;
};

export default async function Page({ params }: PageProps) {
  // MenuMesaPage recibe el contexto para ubicar el menú, aunque la vista actual solo imprime slug y código.
  const { slug, code } = await params;
  // El servidor entrega los datos del restaurante y la mesa, que por ahora solo se muestran como ejemplo.
  return <MenuMesaPage slug={slug} code={code} />;
}
