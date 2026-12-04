// Ruta pública para crear una cuenta de comensal. La configuración del servidor determina si se ofrece el registro con Google.
import { RegistroPage } from "../../../features/comensal/pages/RegistroPage";
import { proveedorGoogleComensal } from "../../../server/auth/google-comensal";

// Cuando se abre /registro, Next.js llama a esta función en el servidor. searchParams contiene los datos que vienen después de ? en la dirección.
export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string | string[] }> }) {
  // RegistroPage recibe un booleano de disponibilidad y, si existe, un solo código de error de Google.
  const { error } = await searchParams;
  // Pasa un sí o no para Google y el código que llegó en la dirección. Las credenciales de Google se quedan en el servidor.
  return <RegistroPage googleHabilitado={Boolean(proveedorGoogleComensal)} errorGoogle={typeof error === "string" ? error : undefined} />;
}
