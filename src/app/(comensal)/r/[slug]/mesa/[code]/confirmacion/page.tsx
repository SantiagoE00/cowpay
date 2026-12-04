// Ruta del resultado de pago de demostración para el restaurante y la mesa de la URL.
import { ConfirmacionPagoMesaPage } from "../../../../../../../features/comensal/pages/ConfirmacionPagoMesaPage";

type PageProps = {
  params: Promise<{ slug: string; code: string }>;
};

export default async function Page({ params }: PageProps) {
  // ConfirmacionPagoMesaPage recibe los identificadores; el enlace no contiene un resultado de transacción.
  const { slug, code } = await params;
  // Los dos valores se mantienen al pasar a la vista de confirmación. Ninguno indica si hubo un pago.
  return <ConfirmacionPagoMesaPage slug={slug} code={code} />;
}
