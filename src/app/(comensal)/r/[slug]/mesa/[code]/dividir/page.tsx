// Ruta del reparto de una cuenta. Pasa los identificadores de restaurante y mesa a su pantalla.
import { DividirCuentaMesaPage } from "../../../../../../../features/comensal/pages/DividirCuentaMesaPage";

type PageProps = {
  params: Promise<{ slug: string; code: string }>;
};

export default async function Page({ params }: PageProps) {
  // DividirCuentaMesaPage conserva el slug y el código para ubicar la mesa; la división aún no se calcula aquí.
  const { slug, code } = await params;
  // Entrega a la pantalla los datos con los que se reconoce la mesa. La vista aún no recibe el consumo a dividir.
  return <DividirCuentaMesaPage slug={slug} code={code} />;
}
