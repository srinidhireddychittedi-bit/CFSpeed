import { NextRequest } from "next/server";

/**
 * Build the list of allowed CSRF origins at runtime.
 * Using NEXTAUTH_URL means this automatically works for any production domain
 * set in Vercel without requiring a code change or redeployment.
 */
function getAllowedOrigins(): string[] {
  const origins = new Set([
    "http://localhost:3001",
    "http://localhost:3000",
  ]);

  // Pull the production origin from the same env var NextAuth uses
  if (process.env.NEXTAUTH_URL) {
    try {
      const url = new URL(process.env.NEXTAUTH_URL);
      origins.add(url.origin); // e.g. "https://cfspeed.vercel.app"
    } catch {
      // Invalid URL — skip
    }
  }

  // Also allow the Vercel deployment URL if provided
  if (process.env.VERCEL_URL) {
    origins.add(`https://${process.env.VERCEL_URL}`);
  }

  return [...origins];
}

/**
 * Validate that an API request originates from an allowed domain.
 * Browser extensions send null origins, which are permitted for the extension sync endpoint.
 */
export function validateOrigin(
  req: NextRequest,
  allowExtension = false
): boolean {
  const origin = req.headers.get("origin");

  // Null origin — server-to-server call or same-origin form submission
  if (!origin) return true;

  // Allowed web origins (computed at request time so env vars are always fresh)
  if (getAllowedOrigins().includes(origin)) return true;

  // Browser extension origins (e.g. chrome-extension://*) — allow only for extension endpoint
  if (allowExtension && origin.startsWith("chrome-extension://")) return true;

  return false;
}
