import { buildReport } from "@/lib/report";

export const dynamic = "force-dynamic";

export async function GET() {
  const { title, lines } = await buildReport();
  const body = `# ${title}\n\n${lines.join("\n")}\n`;
  return new Response(body, {
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      "content-disposition": `attachment; filename="solscope-report-${new Date().toISOString().slice(0, 10)}.md"`,
    },
  });
}
