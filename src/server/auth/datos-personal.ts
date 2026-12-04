import { LIMITE_FOTO_PERSONAL_KB } from "../../features/admin/foto-personal";

// undefined conserva la foto existente y false indica un archivo inválido.
export async function leerFotoPersonal(archivo: FormDataEntryValue | null) {
  // Salir sin valor significa que el formulario se envió sin elegir una imagen nueva.
  if (archivo === null || (typeof archivo !== "string" && archivo.size === 0)) return undefined;
  // El límite viene en kilobytes. La multiplicación lo convierte a bytes, que es lo que mide archivo.size.
  if (typeof archivo === "string" || archivo.size > LIMITE_FOTO_PERSONAL_KB * 1024) return false;
  // Lee los bytes de la foto para reconocer su formato y convertirla en texto que podamos guardar.
  // arrayBuffer lee el archivo completo. Buffer permite mirar grupos de bytes y compararlos.
  const bytes = Buffer.from(await archivo.arrayBuffer());
  // Reconoce el formato por los primeros bytes del archivo, que no dependen del nombre ni del MIME enviado.
  // Un PNG válido comienza con esta secuencia fija de ocho números.
  const png = bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  // Los tres primeros bytes señalan un archivo JPEG. El prefijo 0x expresa el número en hexadecimal.
  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  // Un WebP tiene las marcas RIFF al comienzo y WEBP después del tamaño del archivo.
  const webp = bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
  // Se elige la etiqueta de formato que acompañará a la imagen. null indica un formato desconocido.
  const mime = png ? "image/png" : jpeg ? "image/jpeg" : webp ? "image/webp" : null;
  // La URL data: contiene la imagen codificada para guardarla y mostrarla sin un archivo aparte.
  // Base64 convierte los bytes a texto para que la aplicación pueda guardar la foto como una URL.
  return mime ? `data:${mime};base64,${bytes.toString("base64")}` : false;
}

export function leerDatosPersonal(datos: FormData) {
  // Los nombres coinciden con los controles del formulario de personal.
  // FormData.get busca por el atributo name de cada control HTML.
  const nombre = datos.get("nombre");
  const correo = datos.get("correo");
  // Un campo ausente o un archivo en lugar de texto hace que se rechace el formulario.
  if (typeof nombre !== "string" || typeof correo !== "string") return null;
  // Quita espacios al principio y al final, como los que se pegan al copiar un nombre.
  const name = nombre.trim();
  // Normaliza el correo antes de buscarlo o guardarlo.
  const email = correo.trim().toLowerCase();
  // Comprueba los tamaños máximos y que el correo tenga texto, @ y un dominio con punto.
  if (!name || name.length > 120 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  // Devuelve los nombres que usan los modelos y las funciones que guardan las cuentas.
  return { name, email };
}
