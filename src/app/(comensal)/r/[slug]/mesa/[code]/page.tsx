// Destino del QR de mesa. Next.js entrega en params el slug del restaurante y el código de la mesa.
import { EntradaMesaPage } from "../../../../../../features/comensal/pages/EntradaMesaPage";

type PageProps = {
  params: Promise<{ slug: string; code: string }>;
};

export default async function Page({ params }: PageProps) {
  // El servidor lee los dos segmentos dinámicos y se los pasa a EntradaMesaPage, donde hoy se muestran como texto.
  const { slug, code } = await params;
  // Entrega los valores del QR a la vista. Por ahora se muestran tal como aparecen en la dirección.
  return <EntradaMesaPage slug={slug} code={code} />;
}
