import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@frontend/components/ui/button";
import { Input } from "@frontend/components/ui/input";
import { Label } from "@frontend/components/ui/label";
import { Checkbox } from "@frontend/components/ui/checkbox";
import { useAuth } from "@frontend/hooks/use-auth";
import { toast } from "sonner";
import { Search, Sparkles, Rocket, Edit3 } from "lucide-react";

const KAMPUS: { id: string; nama: string; ranking: number }[] = [
  { id: "universitas-indonesia", nama: "Universitas Indonesia", ranking: 801 },
  { id: "institut-teknologi-bandung", nama: "Institut Teknologi Bandung", ranking: 823 },
  { id: "universitas-gadjah-mada", nama: "Universitas Gadjah Mada", ranking: 867 },
  { id: "ipb-university", nama: "IPB University", ranking: 912 },
  { id: "institut-teknologi-sepuluh-nopember", nama: "Institut Teknologi Sepuluh Nopember", ranking: 956 },
  { id: "universitas-airlangga", nama: "Universitas Airlangga", ranking: 978 },
  { id: "universitas-diponegoro", nama: "Universitas Diponegoro", ranking: 1021 },
  { id: "universitas-brawijaya", nama: "Universitas Brawijaya", ranking: 1043 },
  { id: "universitas-hasanuddin", nama: "Universitas Hasanuddin", ranking: 1087 },
  { id: "universitas-sebelas-ma-ret", nama: "Universitas Sebelas Maret", ranking: 1109 },
  { id: "universitas-padjadjaran", nama: "Universitas Padjadjaran", ranking: 1154 },
  { id: "universitas-pendidikan-indonesia", nama: "Universitas Pendidikan Indonesia", ranking: 1198 },
  { id: "universitas-syiah-kuala", nama: "Universitas Syiah Kuala", ranking: 1243 },
  { id: "universitas-andalas", nama: "Universitas Andalas", ranking: 1287 },
  { id: "universitas-negeri-yogyakarta", nama: "Universitas Negeri Yogyakarta", ranking: 1332 },
  { id: "telkom-university", nama: "Telkom University", ranking: 1376 },
  { id: "universitas-negeri-malang", nama: "Universitas Negeri Malang", ranking: 1421 },
  { id: "universitas-negeri-semarang", nama: "Universitas Negeri Semarang", ranking: 1465 },
  { id: "universitas-sriwijaya", nama: "Universitas Sriwijaya", ranking: 1509 },
  { id: "universitas-negeri-surabaya", nama: "Universitas Negeri Surabaya", ranking: 1554 },
  { id: "universitas-islam-indonesia", nama: "Universitas Islam Indonesia", ranking: 1598 },
  { id: "universitas-muhammadiyah-yogyakarta", nama: "Universitas Muhammadiyah Yogyakarta", ranking: 1643 },
  { id: "universitas-sam-ratulangi", nama: "Universitas Sam Ratulangi", ranking: 1687 },
  { id: "universitas-sumatera-utara", nama: "Universitas Sumatera Utara", ranking: 1732 },
  { id: "universitas-lampung", nama: "Universitas Lampung", ranking: 1776 },
  { id: "universitas-riau", nama: "Universitas Riau", ranking: 1821 },
  { id: "universitas-udayana", nama: "Universitas Udayana", ranking: 1865 },
  { id: "universitas-tanjungpura", nama: "Universitas Tanjungpura", ranking: 1909 },
  { id: "universitas-negeri-padang", nama: "Universitas Negeri Padang", ranking: 1954 },
  { id: "universitas-negeri-makassar", nama: "Universitas Negeri Makassar", ranking: 1998 },
];

export const Route = createFileRoute("/admin/posts/ai")({
  component: AiDraftPage,
});

function AiDraftPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [selected, setSelected] = useState<string[]>([]);
  const [generating, setGenerating] = useState(false);
  const [draft, setDraft] = useState<{
    title: string;
    description: string;
    content: string;
    category: string;
    universities: string;
  } | null>(null);

  const toggleSelection = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const isSelected = (id: string) => selected.includes(id);

  const generateDraft = async () => {
    if (selected.length === 0) {
      toast.error("Pilih minimal satu kampus");
      return;
    }

    setGenerating(true);
    try {
      const res = await fetch("/api/ai-draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ universityIds: selected }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "Gagal membuat draft");
        return;
      }

      setDraft(data);
      toast.success("Draft AI berhasil dibuat");
    } catch {
      toast.error("Gagal terhubung ke server");
    } finally {
      setGenerating(false);
    }
  };

  const continueToEditor = () => {
    if (!draft) return;
    sessionStorage.setItem("ai_post_draft", JSON.stringify(draft));
    navigate({ to: "/admin/posts/new" });
  };

  if (!user) return null;

  return (
    <div className="space-y-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Buat Draft dengan AI</h1>
          <p className="text-muted-foreground">
            Pilih kampus, AI akan mencari beasiswa terbaru dari Webometrics 2026 dan menyusun draft post. Kamu meninjau dan menyunting sebelum dipublikasikan.
          </p>
        </div>
        <Link to="/admin">
          <Button variant="outline">
            <Edit3 className="mr-1 h-4 w-4" /> Kembali ke Kelola Posts
          </Button>
        </Link>
      </div>

      <div className="rounded-xl border bg-card p-6 shadow-sm">
        <div className="space-y-4">
          <Label>Pilih Kampus (Webometrics 2026)</Label>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {KAMPUS.map((k) => (
              <label
                key={k.id}
                className="flex cursor-pointer items-center gap-2 rounded border px-3 py-2 text-sm hover:bg-secondary transition-colors"
              >
                <Checkbox
                  checked={isSelected(k.id)}
                  onCheckedChange={() => toggleSelection(k.id)}
                  className="accent-primary"
                />
                <span className="font-medium">{k.nama}</span>
                <span className="ml-auto text-xs text-muted-foreground">#{k.ranking}</span>
              </label>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            {selected.length} kampus dipilih
          </p>
        </div>

        <div className="flex gap-3">
          <Button
            onClick={generateDraft}
            disabled={generating || selected.length === 0}
            className="flex-1"
          >
            {generating ? (
              <>
                <Search className="mr-2 h-4 w-4 animate-spin" />
                Mencari beasiswa...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Cari & Buat Draft AI
              </>
            )}
          </Button>
        </div>
      </div>

      {draft && (
        <div className="rounded-xl border bg-card p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold">Draft yang Dihasilkan AI</h2>
            <span className="text-xs bg-primary/10 text-primary rounded-full px-2.5 py-0.5">
              Perlu verifikasi admin
            </span>
          </div>

          <div className="space-y-4">
            <div className="space-y-1">
              <Label>Judul</Label>
              <Input
                defaultValue={draft.title}
                className="font-semibold"
                readOnly
              />
            </div>
            <div className="space-y-1">
              <Label>Deskripsi</Label>
              <p className="text-muted-foreground">{draft.description}</p>
            </div>
            <div className="space-y-1">
              <Label>Sumber Universitas</Label>
              <p className="text-muted-foreground text-sm">
                {draft.universities}
              </p>
            </div>
            <div className="space-y-1">
              <Label>Konten (HTML)</Label>
              <div
                className="prose prose-sm max-w-none border rounded-lg p-4 text-sm text-foreground overflow-y-auto max-h-96"
                dangerouslySetInnerHTML={{ __html: draft.content }}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Konten di atas adalah hasil AI. Periksa kembali judul, deskripsi, isi, dan tautan sumber sebelum publikasi. Beasiswa dapat berubah kapan saja.
            </p>
          </div>

          <div className="mt-6 flex gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setDraft(null);
                toast.info("Draft dibuang");
              }}
            >
              Buang Draft
            </Button>
            <Button onClick={continueToEditor} className="flex-1">
              <Rocket className="mr-2 h-4 w-4" />
              Edit & Publikasikan
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
