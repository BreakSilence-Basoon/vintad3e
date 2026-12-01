import { readFile } from "node:fs/promises";
import path from "node:path";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ name: string }> }) {
  const { name } = await context.params;
  if (!/^[a-zA-Z0-9_-]+\.(png|jpg|jpeg|webp)$/.test(name)) return new Response(null, { status: 404 });
  try {
    const data = await readFile(path.join(process.cwd(), "reference-private", name));
    const type = name.endsWith(".png") ? "image/png" : name.endsWith(".webp") ? "image/webp" : "image/jpeg";
    return new Response(data, { headers: { "Content-Type": type, "Cache-Control": "no-store" } });
  } catch {
    if (new URL(request.url).searchParams.get("mask") === "1") {
      return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
    }
    const label = name.replace(/[&<>"']/g, "");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320"><rect width="100%" height="100%" fill="#ddd"/><text x="50%" y="50%" text-anchor="middle" font-family="sans-serif" font-size="14">${label}</text></svg>`;
    return new Response(svg, { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
  }
}
