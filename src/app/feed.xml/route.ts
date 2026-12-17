import { getAllPosts } from "@/lib/api"
import markdownToHtml from "@/lib/markdownToHtml"

export const dynamic = "force-static"

const SITE_URL = "https://shamvoke.com"

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;")
}

export async function GET() {
  const posts = getAllPosts()

  const items = await Promise.all(
    posts.map(async (post) => {
      const url = `${SITE_URL}/blog/${post.slug}`
      const html = await markdownToHtml(post.content)
      return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${url}</link>
      <guid>${url}</guid>
      <pubDate>${new Date(post.date).toUTCString()}</pubDate>
      <description>${escapeXml(post.excerpt)}</description>
      <content:encoded xmlns:content="http://purl.org/rss/1.0/modules/content/"><![CDATA[${html.replace(/]]>/g, "]]&gt;")}]]></content:encoded>
    </item>`
    })
  )

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>sham voke blog</title>
    <link>${SITE_URL}</link>
    <description>Practical guides and honest reviews of software, Android, Windows and Linux tools — by Sham Voke.</description>
    <language>en</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items.join("\n")}
  </channel>
</rss>`

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  })
}