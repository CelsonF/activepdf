import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Analytics } from "@vercel/analytics/react";

import { StatusScreen } from "../components/status-screen";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { BASE_URL, HTML_LANG, localeFromPath } from "../lib/i18n";
import { ogImageMeta, ogImageUrl } from "../lib/route-heads";

// Fallback OG image for any route that doesn't set its own (child heads override).
const DEFAULT_OG_IMAGE = ogImageUrl({
  eyebrow: "Grifo · Editor de PDF",
  title: "Qualquer PDF vira prática que engaja",
  desc: "Adicione campos sobre a página, responda e exporte preenchido — direto no navegador.",
});

function usePageLocale() {
  return useRouterState({ select: (state) => localeFromPath(state.location.pathname) });
}

function NotFoundComponent() {
  return <StatusScreen locale={usePageLocale()} kind="notFound" code="404" />;
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  const locale = usePageLocale();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <StatusScreen
      locale={locale}
      kind="failed"
      code="?"
      onRetry={() => {
        router.invalidate();
        reset();
      }}
    />
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Grifo — Prática e Edição de PDF" },
      { name: "description", content: "Transforme qualquer PDF em prática interativa: adicione campos sobre a página, responda e exporte preenchido — direto no navegador, sem cadastro." },
      { name: "author", content: "Grifo" },
      { property: "og:title", content: "Grifo — Prática e Edição de PDF" },
      { property: "og:description", content: "Transforme qualquer PDF em prática interativa: adicione campos, responda e exporte preenchido — direto no navegador." },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Grifo" },
      { name: "twitter:title", content: "Grifo — Prática e Edição de PDF" },
      { name: "twitter:description", content: "Transforme qualquer PDF em prática interativa: adicione campos, responda e exporte preenchido — direto no navegador." },
      ...ogImageMeta(DEFAULT_OG_IMAGE, "Grifo — qualquer PDF vira prática interativa"),
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Archivo+Black&family=JetBrains+Mono:wght@400;500&display=swap",
      },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Organization",
              name: "Grifo",
              url: BASE_URL,
            },
            {
              "@type": "WebSite",
              name: "Grifo",
              url: BASE_URL,
            },
          ],
        }),
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang={HTML_LANG[usePageLocale()]}>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Analytics />
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
    </QueryClientProvider>
  );
}
