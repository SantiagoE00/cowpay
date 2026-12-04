// Ruta de la cuenta de mesa. Pasa el restaurante y el código de mesa a la pantalla de consumo y total.
import { CuentaMesaPage } from "../../../../../../../features/comensal/pages/CuentaMesaPage";

type PageProps = {
  params: Promise<{ slug: string; code: string }>;
};

export default async function Page({ params }: PageProps) {
  // CuentaMesaPage recibe el slug del restaurante y el código de mesa, sin datos de consumo.
  const { slug, code } = await params;
  // Muestra la cuenta provisional de la mesa indicada. El servidor todavía no calcula su total.
  return <CuentaMesaPage slug={slug} code={code} />;
}
