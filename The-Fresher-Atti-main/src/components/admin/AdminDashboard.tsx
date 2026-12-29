import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  Check,
  LogOut,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import {
  defaultContent,
  reelEmbedUrl,
  siteContentQuery,
  type SiteContent,
} from "@/lib/site-content";

const newId = () => crypto.randomUUID().slice(0, 8);

function move<T>(arr: T[], i: number, d: number): T[] {
  const j = i + d;
  const a = arr[i];
  const b = arr[j];
  if (a === undefined || b === undefined) return arr;
  const c = [...arr];
  c[i] = b;
  c[j] = a;
  return c;
}

/** Shrinks big photos in the browser before upload so the site stays fast. */
async function shrink(file: File): Promise<Blob> {
  if (file.type === "image/gif") return file;
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")?.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b ?? file), "image/jpeg", 0.85));
}

async function uploadImage(file: File): Promise<string> {
  const blob = await shrink(file);
  const name = `${crypto.randomUUID()}.${blob.type === "image/gif" ? "gif" : "jpg"}`;
  const { error } = await supabase.storage
    .from("site-media")
    .upload(name, blob, { contentType: blob.type });
  if (error) throw error;
  return `/api/public/media/${name}`;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

function Text({
  label,
  value,
  onChange,
  long,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  long?: boolean;
}) {
  return (
    <label className="grid gap-1.5 text-sm font-medium">
      {label}
      {long ? (
        <Textarea value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <Input value={value} onChange={(e) => onChange(e.target.value)} />
      )}
    </label>
  );
}

function ImageField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3">
      <div className="size-20 overflow-hidden rounded-md border border-border bg-muted">
        {value && <img src={value} alt="" className="size-full object-cover" />}
      </div>
      <div className="grid gap-2">
        <Text label={`${label} (image link)`} value={value} onChange={onChange} />
        <label className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-md border border-input px-3 py-1.5 text-xs font-medium hover:bg-accent">
          <Upload className="size-3.5" /> {busy ? "Uploading…" : "Upload a file"}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={busy}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              setBusy(true);
              try {
                onChange(await uploadImage(file));
                toast.success("Image uploaded — remember to save");
              } catch {
                toast.error("Upload failed");
              } finally {
                setBusy(false);
              }
            }}
          />
        </label>
      </div>
    </div>
  );
}

function ListEditor<T extends { id: string }>({
  items,
  onChange,
  make,
  addLabel,
  render,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  make: () => T;
  addLabel: string;
  render: (item: T, update: (patch: Partial<T>) => void) => ReactNode;
}) {
  return (
    <div className="grid gap-4">
      {items.map((item, i) => (
        <div key={item.id} className="grid gap-3 rounded-lg border border-border bg-card p-4">
          {render(item, (patch) =>
            onChange(items.map((x) => (x.id === item.id ? { ...x, ...patch } : x))),
          )}
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="Move up"
              disabled={i === 0}
              onClick={() => onChange(move(items, i, -1))}
            >
              <ArrowUp />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="Move down"
              disabled={i === items.length - 1}
              onClick={() => onChange(move(items, i, 1))}
            >
              <ArrowDown />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="Delete"
              onClick={() => onChange(items.filter((x) => x.id !== item.id))}
            >
              <Trash2 />
            </Button>
          </div>
        </div>
      ))}
      <Button
        type="button"
        variant="secondary"
        className="w-fit"
        onClick={() => onChange([...items, make()])}
      >
        <Plus /> {addLabel}
      </Button>
    </div>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");
function toLocalInput(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function AdminDashboard({ initial }: { initial: SiteContent }) {
  const qc = useQueryClient();
  const [draft, setDraft] = useState(initial);
  const set = <K extends keyof SiteContent>(key: K, value: SiteContent[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));
  const hero = (patch: Partial<SiteContent["hero"]>) => set("hero", { ...draft.hero, ...patch });
  const cd = (patch: Partial<SiteContent["countdown"]>) =>
    set("countdown", { ...draft.countdown, ...patch });
  const reg = (patch: Partial<SiteContent["registration"]>) =>
    set("registration", { ...draft.registration, ...patch });

  const save = useMutation({
    mutationFn: async (data: SiteContent | null) => {
      const { error } = await supabase.from("site_content").upsert({
        id: "main",
        data: (data ?? {}) as unknown as NonNullable<Json>,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
    },
    onSuccess: async (_r, data) => {
      await qc.invalidateQueries({ queryKey: siteContentQuery.queryKey });
      toast.success(data ? "Changes saved — the site is updated" : "Reset to defaults");
    },
    onError: () => toast.error("Couldn't save. Please try again."),
  });

  const pending = useQuery({
    queryKey: ["review-submissions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("review_submissions")
        .select("id,name,handle,quote")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    },
  });
  const removeSubmission = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("review_submissions").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["review-submissions"] }),
    onError: () => toast.error("Couldn't remove that review."),
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl">Site Editor</h1>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => save.mutate(draft)} disabled={save.isPending}>
            <Save /> Save Changes
          </Button>
          <Button
            variant="outline"
            disabled={save.isPending}
            onClick={() => {
              if (!window.confirm("Reset everything to the original content?")) return;
              setDraft(defaultContent);
              save.mutate(null);
            }}
          >
            <RotateCcw /> Reset to Defaults
          </Button>
          <Button variant="outline" onClick={() => void supabase.auth.signOut()}>
            <LogOut /> Log Out
          </Button>
        </div>
      </div>

      <Tabs defaultValue="text" className="mt-6">
        <TabsList className="h-auto flex-wrap justify-start">
          <TabsTrigger value="text">Text & Event</TabsTrigger>
          <TabsTrigger value="countdown">Countdown</TabsTrigger>
          <TabsTrigger value="photos">Photos & Posters</TabsTrigger>
          <TabsTrigger value="reels">Reels</TabsTrigger>
          <TabsTrigger value="reviews">Reviews</TabsTrigger>
        </TabsList>

        <TabsContent value="text" className="mt-6 grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Text
              label="Event name"
              value={draft.hero.brand}
              onChange={(v) => hero({ brand: v })}
            />
            <Text
              label="Script accent"
              value={draft.hero.brandScript}
              onChange={(v) => hero({ brandScript: v })}
            />
          </div>
          <Text
            label="Hero headline"
            value={draft.hero.headline}
            onChange={(v) => hero({ headline: v })}
          />
          <Text
            label="Short description"
            long
            value={draft.hero.description}
            onChange={(v) => hero({ description: v })}
          />
          <Text
            label="Rotating highlights (one per line)"
            long
            value={draft.hero.highlights.join("\n")}
            onChange={(v) =>
              hero({
                highlights: v
                  .split("\n")
                  .map((s) => s.trim())
                  .filter(Boolean),
              })
            }
          />
          <div className="grid gap-4 sm:grid-cols-3">
            <Text label="Venue" value={draft.hero.venue} onChange={(v) => hero({ venue: v })} />
            <Text label="Date" value={draft.hero.date} onChange={(v) => hero({ date: v })} />
            <Text label="Time" value={draft.hero.time} onChange={(v) => hero({ time: v })} />
          </div>
          <h2 className="mt-6 font-display text-2xl">Community introduction (SEO content)</h2>
          <Text
            label="Section eyebrow"
            value={draft.about.eyebrow}
            onChange={(v) => set("about", { ...draft.about, eyebrow: v })}
          />
          <Text
            label="Section heading"
            value={draft.about.title}
            onChange={(v) => set("about", { ...draft.about, title: v })}
          />
          {draft.about.paragraphs.map((paragraph, i) => (
            <Text
              key={`about-paragraph-${i}`}
              label={`Community paragraph ${i + 1}`}
              long
              value={paragraph}
              onChange={(v) =>
                set("about", {
                  ...draft.about,
                  paragraphs: draft.about.paragraphs.map((item, index) => (index === i ? v : item)),
                })
              }
            />
          ))}
          <div className="grid gap-4 sm:grid-cols-3">
            {draft.about.cards.map((card, i) => (
              <div
                key={`about-card-${i}`}
                className="grid gap-3 rounded-lg border border-border p-3"
              >
                <Text
                  label={`Feature ${i + 1} heading`}
                  value={card.title}
                  onChange={(v) =>
                    set("about", {
                      ...draft.about,
                      cards: draft.about.cards.map((item, index) =>
                        index === i ? { ...item, title: v } : item,
                      ),
                    })
                  }
                />
                <Text
                  label={`Feature ${i + 1} description`}
                  long
                  value={card.description}
                  onChange={(v) =>
                    set("about", {
                      ...draft.about,
                      cards: draft.about.cards.map((item, index) =>
                        index === i ? { ...item, description: v } : item,
                      ),
                    })
                  }
                />
              </div>
            ))}
          </div>
          <Text
            label="Registration heading"
            value={draft.registration.heading}
            onChange={(v) => reg({ heading: v })}
          />
          <Text
            label="Registration text"
            long
            value={draft.registration.copy}
            onChange={(v) => reg({ copy: v })}
          />
          <Text
            label="Google Form link"
            value={draft.registration.formUrl}
            onChange={(v) => {
              const formUrl = v.trim();
              const clean = formUrl.split("?")[0] ?? formUrl;
              reg({ formUrl, embedUrl: `${clean}?embedded=true` });
            }}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Text
              label="Instagram handle"
              value={draft.instagram.handle}
              onChange={(v) => set("instagram", { ...draft.instagram, handle: v })}
            />
            <Text
              label="Instagram link"
              value={draft.instagram.url}
              onChange={(v) => set("instagram", { ...draft.instagram, url: v })}
            />
          </div>
          <h2 className="mt-4 font-display text-2xl">Organisers</h2>
          <ListEditor
            items={draft.organisers}
            onChange={(v) => set("organisers", v)}
            addLabel="Add organiser"
            make={() => ({
              id: newId(),
              name: "",
              role: "Organiser",
              handle: "",
              url: "",
              photoUrl: "",
            })}
            render={(o, up) => (
              <div className="grid gap-3 sm:grid-cols-2">
                <Text label="Name" value={o.name} onChange={(v) => up({ name: v })} />
                <Text label="Role" value={o.role} onChange={(v) => up({ role: v })} />
                <Text
                  label="Instagram handle"
                  value={o.handle}
                  onChange={(v) => up({ handle: v })}
                />
                <Text label="Instagram link" value={o.url} onChange={(v) => up({ url: v })} />
              </div>
            )}
          />
        </TabsContent>

        <TabsContent value="countdown" className="mt-6 grid gap-5">
          <div className="flex items-center justify-between gap-4 rounded-lg border-2 border-primary bg-card p-5">
            <div>
              <p className="font-display text-2xl">
                Countdown is {draft.countdown.enabled ? "ON" : "OFF"}
              </p>
              <p className="text-sm text-muted-foreground">Turn off to stop and hide the timer.</p>
            </div>
            <Switch
              aria-label="Show countdown"
              checked={draft.countdown.enabled}
              onCheckedChange={(v) => cd({ enabled: v })}
              className="scale-150"
            />
          </div>
          <Field label="Countdown ends at (your local time)">
            <Input
              type="datetime-local"
              value={toLocalInput(draft.countdown.target)}
              onChange={(e) => {
                const d = new Date(e.target.value);
                if (!Number.isNaN(d.getTime())) cd({ target: d.toISOString() });
              }}
            />
          </Field>
          <Text
            label="Countdown label"
            value={draft.countdown.label}
            onChange={(v) => cd({ label: v })}
          />
          <Text
            label="Message shown when stopped or finished (optional)"
            value={draft.countdown.stoppedMessage}
            onChange={(v) => cd({ stoppedMessage: v })}
          />
        </TabsContent>

        <TabsContent value="photos" className="mt-6 grid gap-5">
          <h2 className="font-display text-2xl">Event poster</h2>
          <ImageField
            label="Poster"
            value={draft.hero.posterUrl}
            onChange={(v) => hero({ posterUrl: v })}
          />
          <h2 className="mt-4 font-display text-2xl">First Edition photos</h2>
          <ListEditor
            items={draft.gallery}
            onChange={(v) => set("gallery", v)}
            addLabel="Add photo"
            make={() => ({ id: newId(), url: "", caption: "" })}
            render={(p, up) => (
              <>
                <ImageField label="Photo" value={p.url} onChange={(v) => up({ url: v })} />
                <Text label="Caption" value={p.caption} onChange={(v) => up({ caption: v })} />
              </>
            )}
          />
          <h2 className="mt-4 font-display text-2xl">Organiser portraits</h2>
          {draft.organisers.map((o) => (
            <ImageField
              key={o.id}
              label={o.name || "Organiser"}
              value={o.photoUrl}
              onChange={(v) =>
                set(
                  "organisers",
                  draft.organisers.map((x) => (x.id === o.id ? { ...x, photoUrl: v } : x)),
                )
              }
            />
          ))}
        </TabsContent>

        <TabsContent value="reels" className="mt-6">
          <ListEditor
            items={draft.reels}
            onChange={(v) => set("reels", v)}
            addLabel="Add reel"
            make={() => ({ id: newId(), url: "", title: "" })}
            render={(r, up) => {
              const embed = reelEmbedUrl(r.url);
              return (
                <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_140px]">
                  <div className="grid content-start gap-3">
                    <Text label="Title" value={r.title} onChange={(v) => up({ title: v })} />
                    <Text
                      label="Instagram reel link"
                      value={r.url}
                      onChange={(v) => up({ url: v })}
                    />
                    {r.url && !embed && (
                      <p className="text-xs text-destructive">
                        That doesn't look like a reel link.
                      </p>
                    )}
                  </div>
                  <div className="aspect-[9/16] overflow-hidden rounded-md border border-border bg-muted">
                    {embed && <iframe src={embed} title="Preview" className="size-full border-0" />}
                  </div>
                </div>
              );
            }}
          />
        </TabsContent>

        <TabsContent value="reviews" className="mt-6 grid gap-5">
          {(pending.data?.length ?? 0) > 0 && (
            <div className="grid gap-3 rounded-lg border-2 border-primary p-4">
              <h2 className="font-display text-2xl">New from visitors</h2>
              {pending.data?.map((s) => (
                <div key={s.id} className="grid gap-2 rounded-md bg-card p-3 text-sm">
                  <p>“{s.quote}”</p>
                  <p className="text-muted-foreground">
                    {s.name} {s.handle}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => {
                        set("reviews", [
                          ...draft.reviews,
                          { id: newId(), name: s.name, handle: s.handle, quote: s.quote },
                        ]);
                        removeSubmission.mutate(s.id);
                        toast.success("Added — remember to save");
                      }}
                    >
                      <Check /> Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => removeSubmission.mutate(s.id)}
                    >
                      <Trash2 /> Delete
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
          <ListEditor
            items={draft.reviews}
            onChange={(v) => set("reviews", v)}
            addLabel="Add review"
            make={() => ({ id: newId(), name: "", handle: "", quote: "" })}
            render={(r, up) => (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Text label="Name" value={r.name} onChange={(v) => up({ name: v })} />
                  <Text
                    label="Instagram handle"
                    value={r.handle}
                    onChange={(v) => up({ handle: v })}
                  />
                </div>
                <Text label="Quote" long value={r.quote} onChange={(v) => up({ quote: v })} />
              </>
            )}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
