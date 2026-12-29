import { ArrowRight, CalendarDays, Clock, MapPin, Pause, Play } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";

import logo from "@/assets/logo.png";
import { getCountdown, type SiteContent } from "@/lib/site-content";

import { Burst, DashedArrow, Squiggle, Star, Underline } from "./Doodles";

function HighlightPill({ items }: { items: string[] }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  useEffect(() => {
    if (!playing || items.length < 2) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % items.length), 2200);
    return () => clearInterval(id);
  }, [playing, items.length]);

  if (items.length === 0) return null;
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-primary/50 bg-card py-1 pl-4 pr-1 text-sm font-semibold text-primary">
      <span className="size-2 shrink-0 rounded-full bg-primary" />
      <span key={index} className="animate-in fade-in slide-in-from-bottom-1 duration-300">
        {items[index % items.length]}
      </span>
      <button
        type="button"
        onClick={() => setPlaying((p) => !p)}
        aria-label={playing ? "Pause highlights" : "Play highlights"}
        className="grid size-7 place-items-center rounded-full text-foreground/70 hover:bg-accent hover:text-foreground"
      >
        {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
      </button>
    </div>
  );
}

function Countdown({ countdown }: { countdown: SiteContent["countdown"] }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const message = (text: string) => (
    <div
      data-testid="countdown-message"
      className="inline-block rounded-md border border-primary/40 bg-card px-5 py-3 font-display text-2xl text-primary"
    >
      {text}
    </div>
  );

  if (!countdown.enabled)
    return countdown.stoppedMessage ? message(countdown.stoppedMessage) : null;
  const parts = now === null ? null : getCountdown(countdown.target, now);
  if (parts?.done) return message(countdown.stoppedMessage || "It's happening now!");

  const cells: [string, number | null][] = [
    ["Days", parts?.days ?? null],
    ["Hours", parts?.hours ?? null],
    ["Minutes", parts?.minutes ?? null],
    ["Seconds", parts?.seconds ?? null],
  ];
  return (
    <div data-testid="countdown">
      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
        {countdown.label}
      </p>
      <div className="flex items-start gap-1.5 sm:gap-2" role="timer">
        {cells.map(([label, value], i) => (
          <div key={label} className="flex items-start gap-1.5 sm:gap-2">
            {i > 0 && (
              <span className="pt-2 font-display text-3xl text-primary sm:text-4xl">:</span>
            )}
            <div className="min-w-14 rounded-md border border-border bg-card px-2 py-2 text-center sm:min-w-18 sm:px-3">
              <div className="font-display text-3xl tabular-nums text-foreground sm:text-4xl">
                {value === null ? "--" : String(value).padStart(2, "0")}
              </div>
              <div className="mt-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                {label}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Hero({ content }: { content: SiteContent }) {
  const { hero, countdown, registration } = content;
  return (
    <section
      id="edition-2"
      className="relative mx-auto max-w-6xl px-5 pb-16 pt-10 sm:px-8 lg:pt-16"
    >
      <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <div className="relative min-w-0">
          <Squiggle className="absolute -left-2 -top-8 hidden w-16 text-primary sm:block" />
          <HighlightPill items={hero.highlights} />

          <div className="mt-6">
            <p className="relative inline-block font-display text-4xl text-foreground sm:text-5xl">
              {hero.brand}
              <span className="absolute -bottom-6 right-0 -rotate-6 font-script text-4xl text-primary sm:-bottom-7 sm:-right-6 sm:text-5xl">
                {hero.brandScript}
              </span>
            </p>
          </div>

          <h1 className="mt-10 font-display text-5xl text-foreground sm:text-6xl lg:text-7xl">
            {hero.headline}
          </h1>
          <Underline className="mt-2 h-3 w-48 text-primary" />
          <p className="mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
            {hero.description}
          </p>

          <div className="paper-shadow mt-7 inline-block max-w-full -rotate-1">
            <ul className="paper torn flex flex-col gap-2 px-5 py-5 text-sm font-semibold sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-5">
              <li className="flex items-center gap-2">
                <MapPin className="size-4 shrink-0" /> {hero.venue}
              </li>
              <li className="flex items-center gap-2">
                <CalendarDays className="size-4 shrink-0" /> {hero.date}
              </li>
              <li className="flex items-center gap-2">
                <Clock className="size-4 shrink-0" /> {hero.time}
              </li>
            </ul>
          </div>

          <div className="mt-7">
            <Countdown countdown={countdown} />
          </div>

          <div className="relative mt-8 flex flex-wrap items-center gap-4">
            <a
              href="#register"
              className="inline-flex h-14 items-center gap-2 rounded-md bg-primary px-7 font-display text-xl text-primary-foreground transition-transform hover:-translate-y-0.5"
            >
              Register Now <ArrowRight className="size-5" />
            </a>
            <a
              href={registration.formUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Scan or tap to open the registration form"
              className="paper grid size-14 shrink-0 place-items-center rounded-md"
            >
              <QRCodeSVG
                value={registration.formUrl}
                size={44}
                bgColor="transparent"
                fgColor="#111111"
              />
            </a>
            <DashedArrow className="hidden w-16 -scale-x-100 rotate-[200deg] text-foreground sm:block" />
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-md min-w-0">
          <img
            src={logo}
            alt={`${hero.brand} logo`}
            width={1007}
            height={791}
            className="absolute -top-12 left-1/2 z-10 h-16 w-auto -translate-x-1/2 rotate-6 object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]"
          />
          <Star className="absolute -right-1 -top-6 z-10 w-9 text-primary sm:-right-6" />
          <Burst className="absolute -left-1 top-6 z-10 w-9 -rotate-90 text-foreground sm:-left-8" />
          <Squiggle className="absolute -bottom-8 -right-2 z-10 w-20 text-brand-orange sm:-right-8" />
          <div className="paper-shadow rotate-2">
            <div className="paper torn p-3 pb-5">
              <img
                src={hero.posterUrl}
                alt={`${hero.brand} ${hero.brandScript} poster`}
                width={960}
                height={1200}
                fetchPriority="high"
                className="aspect-[4/5] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
