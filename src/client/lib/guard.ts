import { redirect, type ParsedLocation } from "@tanstack/react-router";
import { isSignedIn } from "./auth";

/** beforeLoad for pages that need a Reddit login: logged-out visitors see /login, which opens Reddit's login prompt. */
export function requireSignIn({ location }: { location: ParsedLocation }) {
  if (!isSignedIn()) throw redirect({ to: "/login", search: { redirect: location.href } });
}

/** Only in-app paths (never "//other-site.com"). */
export const safeRedirect = (p: unknown) => (typeof p === "string" && p.startsWith("/") && !p.startsWith("//") ? p : "/");
