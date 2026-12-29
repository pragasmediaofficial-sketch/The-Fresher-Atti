import { useMutation } from "@tanstack/react-query";
import { Check, Copy, ExternalLink, Instagram, Play, Send } from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { toast } from "sonner";

import logo from "@/assets/logo.png";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { reelEmbedUrl, type Photo, type SiteContent } from "@/lib/site-content";

import { Crown, DashedArrow, Squiggle, Star } from "./Doodles";
import { Reveal } from "./Reveal";

const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

function Heading({
  main,
  script,
  id,
  scriptLeftOnMobile = false,
}: {
  main: string;
  script: string;
  id: string;
  scriptLeftOnMobile?: boolean;
}) {
  return (
    <h2 id={id} className="relative inline-block font-display text-5xl text-foreground sm:text-6xl">
      {main}
      <span
        className={`absolute -bottom-7 -rotate-6 whitespace-nowrap font-script text-5xl text-primary sm:text-6xl ${
          scriptLeftOnMobile ? "left-0 lg:left-auto lg:-right-10" : "right-0 sm:-right-10"
        }`}
      >
        {script}
      </span>
    </h2>
  );
}

export function Nav() {
  const links = [
    ["#edition-2", "Edition 2"],
    ["#first-edition", "First Edition"],
    ["#reels", "Watch Reels"],
    ["#organisers", "Organisers"],
  ] as const;
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 py-3 sm:px-8 md:grid-cols-[auto_minmax(0,1fr)_auto]">
        <a href="#edition-2" className="flex min-w-0 items-center gap-2">
          <img
            src={logo}
            alt="The Fresher Atti logo"
            width={1007}
            height={791}
            className="h-8 w-auto shrink-0 object-contain"
          />
          <span className="truncate font-display text-xl text-foreground">The Fresher Atti</span>
        </a>
        <nav
          aria-label="Sections"
          className="hidden justify-center gap-7 text-sm font-medium md:flex"
        >
          {links.map(([href, label]) => (
            <a key={href} href={href} className="text-muted-foreground hover:text-primary">
              {label}
            </a>
          ))}
        </nav>
        <a
          href="#register"
          className="shrink-0 rounded-md bg-primary px-4 py-2 font-display text-sm text-primary-foreground"
        >
          Register Now
        </a>
      </div>
    </header>
  );
}

const TILTS = [-5, 3, -2, 4, -3, 2];

export function SEOIntro({ about }: { about: SiteContent["about"] }) {
  return (
    <section aria-labelledby="about-fresher-atti" className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
      <div className="max-w-3xl">
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.22em] text-primary">
          {about.eyebrow}
        </p>
        <h2
          id="about-fresher-atti"
          className="font-display text-3xl leading-tight text-foreground sm:text-4xl"
        >
          {about.title}
        </h2>
        {about.paragraphs.map((paragraph, index) => (
          <p
            key={index}
            className={`${index === 0 ? "mt-5" : "mt-4"} text-base leading-7 text-muted-foreground`}
          >
            {paragraph}
          </p>
        ))}
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {about.cards.map((card, index) => (
          <div
            key={`${card.title}-${index}`}
            className="rounded-xl border border-border bg-card p-5"
          >
            <h3 className="font-display text-xl text-foreground">{card.title}</h3>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{card.description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
function wrapGalleryPos(value: number, unit: number): number {
  if (unit <= 0) return value;
  let next = value;
  while (next < unit * 0.5) next += unit;
  while (next >= unit * 1.5) next -= unit;
  return next;
}

export function Gallery({ photos }: { photos: Photo[] }) {
  const [open, setOpen] = useState<Photo | null>(null);
  const [playing, setPlaying] = useState(false);
  const [focusPaused, setFocusPaused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const posRef = useRef(0);
  const lastWrittenRef = useRef(0);
  const pendingTurnRef = useRef(0);
  const velocityRef = useRef(0);
  const suppressClickRef = useRef(false);

  const base =
    photos.length === 0
      ? []
      : photos.length >= 4
        ? photos
        : Array.from({ length: Math.ceil(4 / photos.length) }, () => photos).flat();

  useEffect(() => {
    setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || base.length === 0) return;

    const initPosition = () => {
      const unit = el.scrollWidth / 3;
      if (unit > 0 && el.scrollLeft === 0 && posRef.current === 0) {
        posRef.current = unit;
        lastWrittenRef.current = unit;
        el.scrollLeft = unit;
      }
    };

    initPosition();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(initPosition) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [base.length]);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || base.length === 0 || isDragging || open !== null) {
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const unit = el.scrollWidth / 3;
      if (unit > 0) {
        let moved = false;

        if (Math.abs(pendingTurnRef.current) > 0.5) {
          const step = pendingTurnRef.current * Math.min(1, dt * 12);
          pendingTurnRef.current -= step;
          posRef.current += step;
          moved = true;
        } else {
          pendingTurnRef.current = 0;
        }

        if (Math.abs(velocityRef.current) > 5) {
          posRef.current += velocityRef.current * dt;
          velocityRef.current *= Math.pow(0.06, dt);
          moved = true;
        } else {
          velocityRef.current = 0;
        }

        if (playing && !focusPaused) {
          const driftSpeed = unit / 32;
          posRef.current -= driftSpeed * dt;
          moved = true;
        }

        if (moved) {
          const wrapped = wrapGalleryPos(posRef.current, unit);
          posRef.current = wrapped;
          lastWrittenRef.current = wrapped;
          el.scrollLeft = wrapped;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    posRef.current = el.scrollLeft;
    lastWrittenRef.current = el.scrollLeft;
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [base.length, playing, focusPaused, isDragging, open]);

  const turn = useCallback((direction: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const firstCard = el.querySelector<HTMLElement>("[data-gallery-card]");
    const step = firstCard?.offsetWidth || 288;
    pendingTurnRef.current += direction * step;
  }, []);

  const onMouseDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const el = scrollerRef.current;
    if (!el) return;

    const startX = e.clientX;
    let anchorScroll = el.scrollLeft;
    let anchorX = startX;
    let lastX = startX;
    let lastAt = performance.now();
    let vx = 0;
    let dragged = false;
    suppressClickRef.current = false;
    pendingTurnRef.current = 0;
    velocityRef.current = 0;

    const onMove = (ev: PointerEvent) => {
      const dxTotal = ev.clientX - startX;
      if (!dragged && Math.abs(dxTotal) > 6) {
        dragged = true;
        suppressClickRef.current = true;
        setIsDragging(true);
      }
      if (!dragged) return;

      const now = performance.now();
      const dt = Math.max((now - lastAt) / 1000, 0.004);
      const instantVx = -(ev.clientX - lastX) / dt;
      vx = vx * 0.4 + instantVx * 0.6;
      lastX = ev.clientX;
      lastAt = now;

      const unit = el.scrollWidth / 3;
      const raw = anchorScroll - (ev.clientX - anchorX);
      const wrapped = wrapGalleryPos(raw, unit);
      if (wrapped !== raw) {
        anchorScroll += wrapped - raw;
        anchorX = ev.clientX;
      }
      posRef.current = wrapped;
      lastWrittenRef.current = wrapped;
      el.scrollLeft = wrapped;
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      if (dragged) {
        if (performance.now() - lastAt < 80 && Math.abs(vx) > 40) {
          velocityRef.current = Math.max(-2400, Math.min(2400, vx));
        }
        setIsDragging(false);
        setTimeout(() => {
          suppressClickRef.current = false;
        }, 0);
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const renderCard = (p: Photo, i: number, keyPrefix: string, decorative = false) => {
    const tilt = TILTS[i % TILTS.length] ?? 0;
    return (
      <div
        key={`${keyPrefix}-${p.id}-${i}`}
        data-gallery-card=""
        aria-hidden={decorative || undefined}
        className="w-56 shrink-0 px-3 sm:w-72 sm:px-4"
      >
        <button
          type="button"
          tabIndex={decorative ? -1 : undefined}
          onClick={() => {
            if (suppressClickRef.current) return;
            setOpen(p);
          }}
          aria-label={`Enlarge photo: ${p.caption || "First Edition"}`}
          style={{ rotate: `${tilt}deg` }}
          className="paper-shadow block w-full transition-[rotate,scale] duration-300 hover:scale-[1.03] hover:!rotate-0 focus-visible:!rotate-0"
        >
          <figure className="paper rounded-xs p-2 pb-3 sm:p-3 sm:pb-4 select-none">
            <img
              src={p.url}
              alt={p.caption || "First Edition meetup photo"}
              width={800}
              height={600}
              loading="lazy"
              draggable={false}
              className="aspect-[4/3] w-full object-cover"
            />
            {p.caption && (
              <figcaption className="mt-2 truncate text-center font-script text-lg sm:text-xl">
                {p.caption}
              </figcaption>
            )}
          </figure>
        </button>
      </div>
    );
  };

  return (
    <section aria-labelledby="first-edition" className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
      <div className="relative flex items-start gap-6">
        <Heading id="first-edition" main="First Edition" script="Highlights" />
        <DashedArrow className="mt-6 hidden w-20 text-foreground sm:block" />
      </div>
      {photos.length === 0 ? (
        <p className="mt-16 text-muted-foreground">Photos are on their way.</p>
      ) : (
        <Reveal className="mt-12">
          <div
            ref={scrollerRef}
            onPointerDown={onMouseDown}
            onFocus={() => setFocusPaused(true)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setFocusPaused(false);
            }}
            onScroll={(e) => {
              const current = e.currentTarget.scrollLeft;
              if (Math.abs(current - lastWrittenRef.current) <= 2) return;
              const unit = e.currentTarget.scrollWidth / 3;
              const wrapped = wrapGalleryPos(current, unit);
              posRef.current = wrapped;
              lastWrittenRef.current = wrapped;
              if (wrapped !== current) {
                e.currentTarget.scrollLeft = wrapped;
              }
            }}
            onKeyDown={(e) => {
              if (open !== null) return;
              if (e.key === "ArrowLeft") {
                e.preventDefault();
                turn(-1);
              } else if (e.key === "ArrowRight") {
                e.preventDefault();
                turn(1);
              }
            }}
            className={`gallery-marquee-scroll overflow-x-auto py-8 select-none ${
              isDragging ? "cursor-grabbing" : "cursor-grab"
            }`}
          >
            <div className="flex w-max items-center">
              {base.map((p, i) => renderCard(p, i, "a", true))}
              {base.map((p, i) => renderCard(p, i, "b", false))}
              {base.map((p, i) => renderCard(p, i, "c", true))}
            </div>
          </div>
        </Reveal>
      )}
      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-w-4xl border-0 bg-transparent p-0 shadow-none">
          <DialogTitle className="sr-only">{open?.caption || "First Edition photo"}</DialogTitle>
          <DialogDescription className="sr-only">
            Enlarged photo from the First Edition
          </DialogDescription>
          {open && (
            <figure className="paper p-3 pb-4">
              <img
                src={open.url}
                alt={open.caption}
                className="max-h-[75vh] w-full object-contain"
              />
              {open.caption && (
                <figcaption className="mt-2 text-center font-script text-2xl">
                  {open.caption}
                </figcaption>
              )}
            </figure>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

export function Registration({ registration }: { registration: SiteContent["registration"] }) {
  return (
    <section id="register" className="relative mx-auto max-w-3xl scroll-mt-20 px-4 py-16 sm:px-8">
      <Star className="absolute right-6 top-6 w-10 text-primary" />
      <Squiggle className="absolute -left-2 top-24 hidden w-16 text-brand-orange lg:block" />
      <Reveal>
        <div className="paper-shadow">
          <div className="paper torn px-4 pb-10 pt-10 sm:px-8">
            <h2 className="font-display text-4xl sm:text-5xl">{registration.heading}</h2>
            <p className="mt-3 text-ink-soft">{registration.copy}</p>
            <iframe
              src={registration.embedUrl}
              title="Edition 2 registration form"
              loading="lazy"
              className="mt-6 h-[1100px] w-full rounded-md border-0 sm:h-[1000px]"
            >
              Loading…
            </iframe>
            <div className="mt-6 flex justify-center">
              <a
                href={registration.formUrl}
                {...ext}
                className="inline-flex min-h-12 items-center gap-2 rounded-md bg-primary px-6 py-2 text-center font-display text-lg text-primary-foreground"
              >
                Open Google Form in New Tab <ExternalLink className="size-4 shrink-0" />
              </a>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export function Reels({ content }: { content: SiteContent }) {
  const { reels, instagram } = content;
  return (
    <section aria-labelledby="reels" className="mx-auto max-w-6xl py-16 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-10 px-5 sm:px-0">
        <Heading id="reels" main="Watch" script="Reels" />
        <a
          href={instagram.url}
          {...ext}
          className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold hover:border-primary"
        >
          <Instagram className="size-4 text-primary" /> {instagram.handle}
        </a>
      </div>
      <div className="mt-12 flex snap-x gap-4 overflow-x-auto px-5 pb-4 sm:px-0 md:grid md:grid-cols-4 md:overflow-visible">
        {reels.map((r, i) => {
          const embed = reelEmbedUrl(r.url);
          return (
            <Reveal
              key={r.id}
              delay={i * 90}
              className="w-[62vw] max-w-64 shrink-0 snap-start md:w-auto md:max-w-none"
            >
              <div className="aspect-[9/16] overflow-hidden rounded-xl border border-border bg-card">
                {embed ? (
                  <iframe
                    src={embed}
                    title={r.title || "Instagram reel"}
                    loading="lazy"
                    allow="encrypted-media; picture-in-picture"
                    className="size-full border-0"
                  />
                ) : (
                  <a
                    href={instagram.url}
                    {...ext}
                    className="flex size-full flex-col items-center justify-center gap-3 p-4 text-center"
                  >
                    <span className="grid size-14 place-items-center rounded-full bg-primary text-primary-foreground">
                      <Play className="size-6" />
                    </span>
                    <span className="font-display text-xl">{r.title || "Reel"}</span>
                    <span className="text-xs text-muted-foreground">
                      Coming soon — watch on Instagram
                    </span>
                  </a>
                )}
              </div>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}

function ReviewForm() {
  const [done, setDone] = useState(false);
  const send = useMutation({
    mutationFn: async (v: { name: string; handle: string; quote: string }) => {
      const { error } = await supabase.from("review_submissions").insert(v);
      if (error) throw error;
    },
    onSuccess: () => {
      setDone(true);
      toast.success("Thanks! Your review will show up once the team approves it.");
    },
    onError: () => toast.error("Couldn't send your review. Please try again."),
  });
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name") ?? "").trim();
    const quote = String(f.get("quote") ?? "").trim();
    if (!name || !quote) return;
    send.mutate({ name, handle: String(f.get("handle") ?? "").trim(), quote });
  };
  if (done) {
    return (
      <p className="flex items-center gap-2 rounded-xl border border-primary/40 bg-card p-5 text-sm">
        <Check className="size-4 shrink-0 text-primary" /> Thanks! Your review will show up once the
        team approves it.
      </p>
    );
  }
  return (
    <form onSubmit={onSubmit} className="grid gap-3 rounded-xl border border-border bg-card p-5">
      <h3 className="font-display text-2xl">Leave a Review</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input name="name" aria-label="Your name" placeholder="Your name" maxLength={80} required />
        <Input
          name="handle"
          aria-label="Instagram handle"
          placeholder="@instagram (optional)"
          maxLength={60}
        />
      </div>
      <Textarea
        name="quote"
        aria-label="Your review"
        placeholder="How was the meetup?"
        maxLength={500}
        required
      />
      <Button type="submit" disabled={send.isPending} className="justify-self-start font-semibold">
        <Send /> {send.isPending ? "Sending…" : "Send review"}
      </Button>
    </form>
  );
}

export function Reviews({ content }: { content: SiteContent }) {
  const { reviews, instagram } = content;
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(instagram.url);
      setCopied(true);
      toast.success("Instagram link copied");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Couldn't copy the link");
    }
  };
  return (
    <section aria-labelledby="reviews" className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
      <Heading id="reviews" main="What They" script="Said" />
      {reviews.length > 0 ? (
        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {reviews.map((r, i) => (
            <Reveal key={r.id} delay={i * 120}>
              <figure className="h-full rounded-xl border border-border bg-card p-6">
                <span className="font-script text-5xl leading-none text-primary" aria-hidden="true">
                  “
                </span>
                <blockquote className="-mt-3 text-base text-foreground">{r.quote}</blockquote>
                <figcaption className="mt-4 text-sm">
                  <span className="font-semibold">{r.name}</span>
                  {r.handle && <span className="ml-2 text-primary">{r.handle}</span>}
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      ) : (
        <p className="mt-14 max-w-2xl text-muted-foreground">
          Have you joined a Fresher Atti meetup? Share your experience and help new members know
          what to expect.
        </p>
      )}
      <div className="mt-8 max-w-2xl">
        <ReviewForm />
      </div>

      <Reveal className="mt-14">
        <div className="relative overflow-hidden rounded-2xl bg-primary px-6 py-8 text-primary-foreground sm:px-10">
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <p className="font-display text-3xl sm:text-4xl">Follow the Atti</p>
              <p className="mt-1 font-semibold">{instagram.handle} on Instagram</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href={instagram.url}
                {...ext}
                className="inline-flex h-12 items-center gap-2 rounded-md bg-ink px-5 font-semibold text-paper"
              >
                <Instagram className="size-4" /> Open Instagram
              </a>
              <button
                type="button"
                onClick={copy}
                className="inline-flex h-12 items-center gap-2 rounded-md border-2 border-ink px-5 font-semibold"
              >
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />} Copy link
              </button>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export function Organisers({ organisers }: { organisers: SiteContent["organisers"] }) {
  return (
    <section aria-labelledby="organisers" className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
      <Heading id="organisers" main="The" script="Organisers" scriptLeftOnMobile />
      <div className="mt-16 grid gap-5 sm:grid-cols-3">
        {organisers.map((o, i) => (
          <Reveal key={o.id} delay={i * 120}>
            <div className="flex h-full flex-col items-center rounded-xl border border-border bg-card px-4 pb-6 pt-10 text-center">
              <div className="relative">
                <Crown className="absolute -right-2 -top-6 z-10 w-9 rotate-12 text-primary" />
                {o.photoUrl ? (
                  <img
                    src={o.photoUrl}
                    alt={`${o.name}, The Fresher Atti organiser`}
                    width={112}
                    height={112}
                    loading="lazy"
                    className="size-28 rounded-full border-4 border-primary object-cover"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="grid size-28 place-items-center rounded-full border-4 border-primary bg-secondary font-display text-4xl text-primary"
                  >
                    {o.name
                      .split(" ")
                      .map((w) => w[0] ?? "")
                      .join("")
                      .slice(0, 2)}
                  </div>
                )}
              </div>
              <p className="mt-4 font-display text-2xl">{o.name}</p>
              {o.role && <p className="text-sm text-muted-foreground">{o.role}</p>}
              {o.handle && (
                <a
                  href={o.url}
                  {...ext}
                  className="mt-3 inline-flex max-w-full items-center gap-1.5 rounded-full border border-primary/50 px-3 py-1 text-sm font-semibold text-primary hover:bg-primary hover:text-primary-foreground"
                >
                  <Instagram className="size-3.5 shrink-0" />{" "}
                  <span className="truncate">{o.handle}</span>
                </a>
              )}
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export function Footer({ content }: { content: SiteContent }) {
  return (
    <footer className="border-t border-border px-5 py-8 text-center text-sm text-muted-foreground">
      <p className="font-display text-lg text-foreground">{content.hero.brand}</p>
      <p className="mt-1">
        {content.hero.venue} ·{" "}
        <a href={content.instagram.url} {...ext} className="text-primary">
          {content.instagram.handle}
        </a>
      </p>
    </footer>
  );
}
