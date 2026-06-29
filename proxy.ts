import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy-session";

// Next.js 16: `middleware` is renamed to `proxy` and runs on the Node.js
// runtime. Used here to refresh the Supabase session and guard app routes.
export async function proxy(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static, _next/image (build assets)
     * - favicon.ico and common image asset extensions
     * Note: Server Actions POST to their own route, so guard auth inside
     * each action as well — never rely on the proxy alone.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
