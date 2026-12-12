import heeboHebrew400 from "@fontsource/heebo/files/heebo-hebrew-400-normal.woff2?url";
import { createRootRouteWithContext, HeadContent, Scripts, useParams } from "@tanstack/react-router";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { lazy, Suspense } from "react";

import ConvexProvider from "../integrations/convex/provider";
import appCss from "../styles.css?url";
import { isPodcastName } from "~/features/podcast/podcasts";
import { MainLayout } from "~/layouts/main";
import { PlayerProvider } from "~/layouts/player/provider";
import { pageHead, SITE_TITLE, SITE_URL } from "~/lib/seo";

import type { QueryClient } from "@tanstack/react-query";

interface RouterContext {
  queryClient: QueryClient;
}

const Devtools = import.meta.env.DEV
  ? lazy(async () => {
      const [{ TanStackDevtools }, { TanStackRouterDevtoolsPanel }, { default: TanStackQueryDevtools }] =
        await Promise.all([
          import("@tanstack/react-devtools"),
          import("@tanstack/react-router-devtools"),
          import("../integrations/tanstack-query/devtools"),
        ]);

      return {
        default: () => (
          <TanStackDevtools
            config={{
              position: "bottom-right",
            }}
            plugins={[
              {
                name: "Tanstack Router",
                render: <TanStackRouterDevtoolsPanel />,
              },
              TanStackQueryDevtools,
            ]}
          />
        ),
      };
    })
  : null;
function getThemeColor(podcast: string | undefined) {
  switch (podcast) {
    case "nitk":
      return "#360c3e";
    case "balcony-albums":
      return "#352337";
    default:
      return "#270f12";
  }
}
export const Route = createRootRouteWithContext<RouterContext>()({
  head: ({ params }) => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1.0" },
      { name: "theme-color", content: getThemeColor((params as { podcast?: string }).podcast) },
      { name: "color-scheme", content: "light dark" },
      ...pageHead({
        title: SITE_TITLE,
        description: "אתר הבית של משפחת הכפית",
        image: `${SITE_URL}/logo.webp`,
        path: "",
        author: "משפחת הכפית",
      }).meta,
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      {
        rel: "preload",
        href: heeboHebrew400,
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },

      {
        rel: "icon",
        href: "/favicon.ico",
      },
      {
        rel: "icon",
        href: "/icon.svg",
        type: "image/svg+xml",
      },
      {
        rel: "icon",
        href: "/icon.png",
        type: "image/png",
        sizes: "any",
      },
      {
        rel: "apple-touch-icon",
        href: "/apple-icon.png",
        sizes: "180x180",
      },
      {
        rel: "manifest",
        href: "/manifest.webmanifest",
      },
      {
        rel: "mask-icon",
        href: "/icon.svg",
        color: "#000000",
      },
    ],
  }),

  shellComponent: RootDocument,
});

function RootDocument({ children }: { children: React.ReactNode }) {
  const { podcast } = useParams({ strict: false });
  const activePodcast = podcast && isPodcastName(podcast) ? podcast : undefined;

  return (
    <html lang="he" dir="rtl">
      <head>
        <HeadContent />
      </head>
      <body className={activePodcast ?? "hakapit"} data-podcast={activePodcast ?? "hakapit"}>
        <ConvexProvider>
          <PlayerProvider>
            <MainLayout podcast={activePodcast}>{children}</MainLayout>
          </PlayerProvider>
          {Devtools ? (
            <Suspense fallback={null}>
              <Devtools />
            </Suspense>
          ) : null}
        </ConvexProvider>
        {import.meta.env.PROD && (
          <>
            <Analytics />
            <SpeedInsights />
          </>
        )}
        <Scripts />
      </body>
    </html>
  );
}
