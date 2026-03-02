"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createBlogPostAction, uploadBlogImageAction } from "@/app/actions/blog";
import { BLOG_SUBJECTS } from "@/lib/blog/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

type Country = {
  id: number;
  name: string;
};

type City = {
  id: number;
  country_id: number;
  name: string;
};

type BlogCreateFormProps = {
  countries: Country[];
  cities: City[];
};

function command(cmd: string, value?: string) {
  document.execCommand(cmd, false, value);
}

export function BlogCreateForm({ countries, cities }: BlogCreateFormProps) {
  const router = useRouter();
  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isPending, startTransition] = useTransition();
  const [isUploading, setIsUploading] = useState(false);
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState<string>(BLOG_SUBJECTS[0]);
  const [countryId, setCountryId] = useState<number>(countries[0]?.id ?? 0);
  const [cityId, setCityId] = useState<number>(0);
  const [status, setStatus] = useState<"draft" | "published">("published");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [bodyHtml, setBodyHtml] = useState("<p>Scrie aici blogul tău...</p>");

  const filteredCities = useMemo(
    () => cities.filter((city) => city.country_id === countryId),
    [cities, countryId]
  );

  const syncEditorHtml = () => {
    setBodyHtml(editorRef.current?.innerHTML ?? "");
  };

  const insertImage = (url: string) => {
    const imgHtml = `<p><img src="${url}" alt="Imagine blog" /></p>`;
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) {
      editorRef.current?.insertAdjacentHTML("beforeend", imgHtml);
      syncEditorHtml();
      return;
    }

    const range = selection.getRangeAt(0);
    range.deleteContents();
    const fragment = range.createContextualFragment(imgHtml);
    range.insertNode(fragment);
    syncEditorHtml();
  };

  const uploadFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setIsUploading(true);
    try {
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.set("file", file);
        const result = await uploadBlogImageAction(fd);
        if (!result.ok || !result.url) {
          toast.error(result.message ?? "Upload eșuat.");
          continue;
        }
        if (!coverImageUrl) {
          setCoverImageUrl(result.url);
        }
        insertImage(result.url);
      }
      toast.success("Imagine adăugată în conținut.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <form
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4"
      action={() =>
        startTransition(async () => {
          if (!title.trim()) {
            toast.error("Titlul este obligatoriu.");
            return;
          }
          const fd = new FormData();
          fd.set("title", title);
          fd.set("subject", subject);
          fd.set("body_html", bodyHtml);
          fd.set("country_id", countryId ? String(countryId) : "");
          fd.set("city_id", cityId ? String(cityId) : "");
          fd.set("status", status);
          fd.set("cover_image_url", coverImageUrl);
          const result = await createBlogPostAction(fd);
          if (!result.ok) {
            toast.error(result.message);
            return;
          }
          toast.success(result.message);
          if (result.postId) {
            router.push(`/blog/${result.postId}`);
          } else {
            router.push("/blog");
          }
        })
      }
    >
      <div>
        <label className="mb-1 block text-sm font-medium">Titlu blog</label>
        <Input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={180} required />
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <div>
          <label className="mb-1 block text-sm font-medium">Subiect</label>
          <Select value={subject} onChange={(event) => setSubject(event.target.value)}>
            {BLOG_SUBJECTS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Țară</label>
          <Select
            value={String(countryId)}
            onChange={(event) => {
              const nextCountryId = Number(event.target.value);
              setCountryId(nextCountryId);
              setCityId(0);
            }}
          >
            <option value="">Toate</option>
            {countries.map((country) => (
              <option key={country.id} value={country.id}>
                {country.name}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Oraș</label>
          <Select value={String(cityId)} onChange={(event) => setCityId(Number(event.target.value) || 0)}>
            <option value="">Toate</option>
            {filteredCities.map((city) => (
              <option key={city.id} value={city.id}>
                {city.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Cover image (opțional)</label>
        <Input
          value={coverImageUrl}
          onChange={(event) => setCoverImageUrl(event.target.value)}
          placeholder="https://..."
        />
      </div>

      <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" className="h-8 px-3" onClick={() => command("bold")}>
            Bold
          </Button>
          <Button type="button" variant="outline" className="h-8 px-3" onClick={() => command("italic")}>
            Italic
          </Button>
          <Button type="button" variant="outline" className="h-8 px-3" onClick={() => command("underline")}>
            Underline
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-8 px-3"
            onClick={() => command("formatBlock", "<blockquote>")}
          >
            Quote
          </Button>
          <Button type="button" variant="outline" className="h-8 px-3" onClick={() => command("insertUnorderedList")}>
            Listă
          </Button>
          <Button type="button" variant="outline" className="h-8 px-3" onClick={() => fileInputRef.current?.click()}>
            + Imagine
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            onChange={(event) => {
              void uploadFiles(event.target.files);
              event.currentTarget.value = "";
            }}
          />
        </div>

        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          className="dh-blog-editor min-h-[280px] rounded-xl border border-slate-200 bg-white p-4 text-sm leading-7 outline-none focus:border-primary"
          dangerouslySetInnerHTML={{ __html: bodyHtml }}
          onInput={syncEditorHtml}
          onPaste={() => setTimeout(syncEditorHtml, 0)}
          onDrop={(event) => {
            event.preventDefault();
            void uploadFiles(event.dataTransfer.files);
          }}
          onDragOver={(event) => event.preventDefault()}
        />
        <p className="text-xs text-slate-500">
          Poți lipi text direct din alte documente. Structura paragrafelor se păstrează. Trage imagini în editor sau
          folosește butonul „+ Imagine”.
        </p>
      </div>

      <input type="hidden" name="body_html" value={bodyHtml} />

      <div className="grid gap-3 md:grid-cols-[220px_1fr]">
        <div>
          <label className="mb-1 block text-sm font-medium">Status</label>
          <Select value={status} onChange={(event) => setStatus(event.target.value as "draft" | "published")}>
            <option value="published">Publică acum</option>
            <option value="draft">Salvează draft</option>
          </Select>
        </div>
        <div className="flex items-end justify-end gap-2">
          <Button type="submit" disabled={isPending || isUploading}>
            {isPending ? "Se salvează..." : status === "draft" ? "Salvează draft" : "Publică blog"}
          </Button>
        </div>
      </div>
    </form>
  );
}
