import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "@remix-run/react";
import type { MetaFunction } from "@remix-run/node";
import OrderlyProvider from "@/components/orderlyProvider";
import "./styles/index.css";
import { withBasePath } from "./utils/base-path";
import { getSEOConfig, getPageMeta, getUserLanguage } from "./utils/seo";
import { useEffect } from "react";
import { useLocation, useNavigate } from "@remix-run/react";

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

export default function App() {
  // Restore deep links that land on GitHub Pages 404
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
  const navigate = useNavigate(); // fine to keep even if unused later

  useEffect(() => {
    // do nothing while already on the blocked page
    if (location.pathname.endsWith("/blocked.html")) return;

    // manual test flag, e.g., ?forceCountry=US or ?forceCountry=CA
    const params = new URLSearchParams(window.location.search);
    const forced = params.get("forceCountry");
    if (forced && /^(US|CA)$/i.test(forced)) {
      window.location.replace("/blocked.html");
      return;
    }

    // client side country check
    fetch("https://api.country.is")
      .then(r => r.json())
      .then(d => {
        const c = String(d?.country || "").toUpperCase();
        if (c === "US" || c === "CA") {
          window.location.replace("/blocked.html");
        }
      })
      .catch(() => {
        // ignore network errors
      });
  }, [location.pathname, navigate]);

  return <Outlet />;
}


