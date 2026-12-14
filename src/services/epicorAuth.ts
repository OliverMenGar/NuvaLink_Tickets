/**
 * @file src/services/epicorAuth.ts
 *
 * Valida credenciales contra el endpoint de sesión de Epicor,
 * siguiendo el mismo patrón que simulador-nomina/server/epicor/auth.js
 *
 * Usa Basic Auth: base64(username:password) + x-api-key header.
 * Si la respuesta es ok → credenciales válidas.
 * Si es 401/403 → credenciales incorrectas o sin permiso.
 */

const EPICOR_SESSION_URL = import.meta.env.VITE_EPICOR_SESSION_URL as string;
const EPICOR_API_KEY = import.meta.env.VITE_EPICOR_API_KEY as string;

export interface EpicorAuthResult {
  ok: boolean;
  /** Token Basic base64 para reutilizar en llamadas posteriores */
  basic?: string;
  /** Mensaje de error legible para el usuario */
  error?: string;
}

/**
 * Intenta iniciar sesión contra Epicor con las credenciales dadas.
 * Replica la lógica de validateEpicorLogin del simulador de nómina.
 */
export async function validateEpicorLogin(
  username: string,
  password: string
): Promise<EpicorAuthResult> {
  const basic = btoa(`${username}:${password}`);

  try {
    const res = await fetch(EPICOR_SESSION_URL, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basic}`,
        'x-api-key': EPICOR_API_KEY,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
      cache: 'no-store',
    });

    if (!res.ok) {
      const msg =
        res.status === 401
          ? 'Usuario o contraseña incorrectos'
          : res.status === 403
          ? 'No tienes permiso para acceder'
          : `Error del servidor (${res.status})`;

      return { ok: false, error: msg };
    }

    return { ok: true, basic };
  } catch {
    return {
      ok: false,
      error: 'No se pudo conectar con el servidor. Verifica tu red.',
    };
  }
}
