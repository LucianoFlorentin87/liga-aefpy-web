import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const SESSION_COOKIE_NAME = process.env.SESSION_COOKIE_NAME || "aefpy_session";

function getSecretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) return null;
  return new TextEncoder().encode(secret);
}

// Primera barrera (edge): bloquea el acceso directo a /admin/** sin una
// cookie de sesión válida. La verificación definitiva —usuario activo, rol
// habilitado para el recurso— se vuelve a hacer en cada página y cada server
// action contra la base de datos (ver src/lib/permissions.ts). Esta capa
// nunca es la única defensa.
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!pathname.startsWith("/admin")) {
    return NextResponse.next();
  }

  // "Olvidé mi contraseña": tienen que ser accesibles sin sesión (es
  // justamente el caso de alguien que no puede iniciar sesión).
  const PUBLIC_ADMIN_PATHS = ["/admin/login", "/admin/recuperar-contrasena", "/admin/restablecer-contrasena"];
  if (PUBLIC_ADMIN_PATHS.includes(pathname)) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const secretKey = getSecretKey();

  if (!token || !secretKey) {
    const loginUrl = new URL("/admin/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  try {
    const { payload } = await jwtVerify(token, secretKey);

    // El delegado de equipo sólo puede ver su propio panel (/admin/mi-equipo)
    // y su cuenta (/admin/cuenta): cualquier otra ruta admin lo redirige de
    // vuelta. Esta es la barrera de borde; la definitiva vive en
    // src/lib/permissions.ts (requireDelegate), que revalida contra la BD.
    const DELEGADO_ALLOWED_PREFIXES = [
      "/admin/mi-equipo",
      "/admin/cuenta",
      "/admin/comite",
      "/admin/notificaciones",
      "/admin/avisos",
      // La ruta de evidencia verifica el equipo del delegado y la temporada.
      "/admin/evidencia",
      "/admin/aceptar-reglamento",
      // No abre /admin/jugadores (esa pantalla sigue vedada al delegado):
      // sólo el endpoint de búsqueda de cartas, que el picker de
      // /admin/mi-equipo consulta por fetch. La autorización real la hace
      // requireEfhubSearchAccess en ese mismo route.ts.
      "/admin/jugadores/efhub-search",
    ];
    if (
      payload.role === "DELEGADO" &&
      !DELEGADO_ALLOWED_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"))
    ) {
      return NextResponse.redirect(new URL("/admin/mi-equipo", request.url));
    }

    return NextResponse.next();
  } catch {
    const loginUrl = new URL("/admin/login", request.url);
    const response = NextResponse.redirect(loginUrl);
    response.cookies.delete(SESSION_COOKIE_NAME);
    return response;
  }
}

export const config = {
  matcher: ["/admin/:path*"],
};
