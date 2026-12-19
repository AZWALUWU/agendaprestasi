import { createFileRoute } from "@tanstack/react-router";

const PROJECT_REF = import.meta.env.VITE_SUPABASE_PROJECT_ID;

export const Route = createFileRoute("/api/ai-draft")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        try {
          // --- AUTH: cek keberadaan sesi dari cookie ---
          // Halaman ini sudah dilindungi oleh admin layout di sisi klien.
          // Di sisi server, cukup memastikan cookie sesi ada.
          const cookie = request.headers.get("cookie") || "";
          const authCookieName = `sb-${PROJECT_REF}-auth-token`;
          const match = cookie.match(
            new RegExp(`${encodeURIComponent(authCookieName)}=([^;]+)`)
          );

          if (!match) {
            return new Response(
              JSON.stringify({ error: "Not authenticated" }),
              { status: 401, headers: { "Content-Type": "application/json" } }
            );
          }

          // --- AMBIL DATA DARI BODY ---
          const body = await request.json();
          const { universityIds } = body;

          if (
            !universityIds ||
            !Array.isArray(universityIds) ||
            universityIds.length === 0
          ) {
            return new Response(
              JSON.stringify({ error: "Pilih minimal satu kampus" }),
              { status: 400, headers: { "Content-Type": "application/json" } }
            );
          }

          // --- PANGGIL WORKERS AI (GLM-4.7-Flash + web search) ---
          const universities = universityIds.join(", ");
          const prompt = `Cari informasi beasiswa terbaru untuk mahasiswa di kampus-kampus berikut: ${universities}. Gunakan web search untuk mencari informasi aktual dari situs resmi kampus dan penyelenggara beasiswa. Buat draft post dalam bahasa Indonesia dengan struktur: (1) judul yang menarik, (2) deskripsi singkat satu kalimat, (3) konten HTML lengkap yang mencakup daftar beasiswa, syarat kelayakan, deadline (jika tersedia), dan tautan sumber resmi. Akhiri dengan disclaimer bahwa admin perlu memverifikasi informasi sebelum publikasi karena data beasiswa dapat berubah.`;

          // TanStack Start melewatkan Worker `env` sebagai `context` di handler
          interface AIInput {
            messages: Array<{ role: string; content: string }>;
            web_search_options: Record<string, unknown>;
          }
          interface AIResponse {
            response?: string;
            choices?: Array<{ message: { content?: string } }>;
            [key: string]: unknown;
          }
          const env = context as unknown as { AI: { run: (model: string, input: AIInput) => Promise<AIResponse> } };
          const aiResponse = await env.AI.run(
            "@cf/zai-org/glm-4.7-flash",
            {
              messages: [
                {
                  role: "system",
                  content:
                    "Kamu adalah asisten riset beasiswa untuk mahasiswa Indonesia. Selalu cantumkan sumber dan tautan asli. Buat konten dalam bahasa Indonesia yang informatif dan akurat.",
                },
                { role: "user", content: prompt },
              ],
              web_search_options: {},
            }
          );

          const generatedText =
            aiResponse.response ??
            aiResponse.choices?.[0]?.message?.content ??
            JSON.stringify(aiResponse);

          // Ekstrak judul (baris pertama non-kosong)
          const firstLine = generatedText.split("\n").find(
            (l: string) => l.trim()
          );
          const title =
            firstLine?.replace(/^[#*\-\s]+/, "").trim() ??
            `Beasiswa Terbaru ${universities.split(", ").slice(0, 3).join(", ")}`;

          return new Response(
            JSON.stringify({
              title:
                title.length > 100 ? title.slice(0, 100) : title,
              description: `Daftar beasiswa terbaru dari ${universities}`,
              content: generatedText,
              category: "scholarship",
              universities,
            }),
            {
              status: 200,
              headers: { "Content-Type": "application/json" },
            }
          );
        } catch (err) {
          return new Response(
            JSON.stringify({
              error:
                err instanceof Error ? err.message : "Gagal membuat draft AI",
            }),
            { status: 500, headers: { "Content-Type": "application/json" } }
          );
        }
      },
    },
  },
});
