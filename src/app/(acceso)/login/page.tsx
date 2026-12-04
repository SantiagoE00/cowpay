// Entrada pública a la cuenta del comensal. El servidor indica si Google está configurado y pasa a la pantalla el error devuelto por ese flujo.
// EntrarPage dibuja y maneja el formulario en el navegador. Esta ruta prepara sus datos en el servidor.
import { EntrarPage } from "../../../features/comensal/pages/EntrarPage";
// Esta variable existe solo si el servidor tiene configurados el ID y el secreto de Google.
import { proveedorGoogleComensal } from "../../../server/auth/google-comensal";

// Al abrir /login, Next.js llama a Page. searchParams trae valores que siguen al signo ? de la dirección.
export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string | string[] }> }) {
  // Next.js entrega los parámetros de consulta como promesa. Solo pasamos un error si la URL trae un valor único.
  const { error } = await searchParams;
  // Boolean convierte la configuración en true o false. La pantalla recibe ese valor y el código de error si la dirección trae uno solo.
  return <EntrarPage googleHabilitado={Boolean(proveedorGoogleComensal)} errorGoogle={typeof error === "string" ? error : undefined} />;
}
