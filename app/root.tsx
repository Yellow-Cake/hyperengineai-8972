import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLocation,
} from "@remix-run/react";
import type { MetaFunction } from "@remix-run/node";
import OrderlyProvider from "@/components/orderlyProvider";
import "./styles/index.css";
import { withBasePath } from "./utils/base-path";
import { getSEOConfig, getPageMeta, getUserLanguage } from "./utils/seo";
import { useEffect, useState } from "react";

export const meta: MetaFunction = () => {
  return getPageMeta();
};

export function Layout({ children }: { children: React.ReactNode }) {
  const seoConfig = getSEOConfig();
  const defaultLanguage = getUserLanguage();

  return (
    <html lang={seoConfig.language || defaultLanguage}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" type="image/webp" href={withBasePath("/favicon.webp")} />
        <Meta />
        <Links />
      </head>
      <body>
        <OrderlyProvider>{children}</OrderlyProvider>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

/* ---------- Inline block screen (no redirects, no extra files) ---------- */
function BlockedPage() {
  return (
    <main
      style={{
        maxWidth: 720,
        margin: "72px auto",
        padding: "0 24px",
        color: "#eaeaea",
        background: "#0b0b0f",
        minHeight: "100vh",
        fontFamily:
          'system-ui,-apple-system,Segoe UI,Roboto,Ubuntu,Cantarell,"Noto Sans"',
      }}
    >
      <h1 style={{ fontSize: 28, margin: "0 0 12px" }}>Access restricted</h1>
      <p style={{ opacity: 0.9 }}>
        Manyu Perps isn’t available in your region. If you’re in the United
        States or Canada, perpetual trading features can’t be used from here.
      </p>
    </main>
  );
}

export default function App() {
  // Keep your GitHub Pages deep-link restore (safe to leave)
  useEffect(() => {
    const saved = sessionStorage.getItem("__gh_pages_redirect");
    if (saved) {
      sessionStorage.removeItem("__gh_pages_redirect");
      if (location.pathname === "/" && saved && saved !== "/") {
        history.replaceState(null, "", saved);
      }
    }
  }, []);

  const location = useLocation();
  const [blocked, setBlocked] = useState<null | boolean>(null); // null = checking

  useEffect(() => {
    // 1) Manual test flag in URL: ?forceCountry=US or ?forceCountry=CA
    const params = new URLSearchParams(window.location.search);
    const forced = params.get("forceCountry");
    if (forced && /^(US|CA)$/i.test(forced)) {
      setBlocked(true);
      return;
    }

    // 2) Live geo check (client-side)
    fetch("https://api.country.is")
      .then((r) => r.json())
      .then((d) => {
        const c = String(d?.country || "").toUpperCase();
        setBlocked(c === "US" || c === "CA");
      })
      .catch(() => {
        // If geo service fails, allow
        setBlocked(false);
      });
  }, [location.pathname]);

  // While checking, render nothing (prevents a flash)
  if (blocked === null) return null;

  // Blocked → show the inline message
  if (blocked) return <BlockedPage />;

  // Allowed → show the app
  return <Outlet />;
}
