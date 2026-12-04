// Ruta de reseña simulada tras el consumo. Conserva el restaurante y la mesa en la URL.
import { ResenaMesaPage } from "../../../../../../../features/comensal/pages/ResenaMesaPage";

type PageProps = {
  params: Promise<{ slug: string; code: string }>;
};

export default async function Page({ params }: PageProps) {
  // ResenaMesaPage recibe el restaurante y la mesa de la URL; todavía no se consulta una visita ni se guarda una reseña.
  const { slug, code } = await params;
  // Entrega los datos de mesa a la pantalla provisional. Esta ruta no recibe el texto de una reseña.
  return <ResenaMesaPage slug={slug} code={code} />;
}
