import { renderFeed } from "@/utils/rss";

export const dynamic = "force-static";

export function GET() {
  return new Response(renderFeed("cn", "/rss-cn.xml"), {
    headers: {
      "Content-Type": "application/xml",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
