import { queryOptions } from "@tanstack/react-query";

import poster from "@/assets/edition2-poster.jpg";
import chai from "@/assets/highlight-chai.jpg";
import circle from "@/assets/highlight-circle.jpg";
import filming from "@/assets/highlight-filming.jpg";
import group from "@/assets/highlight-group.jpg";
import selfie from "@/assets/highlight-selfie.jpg";
import { supabase } from "@/integrations/supabase/client";

export interface Photo {
  id: string;
  url: string;
  caption: string;
}
export interface Reel {
  id: string;
  url: string;
  title: string;
}
export interface Review {
  id: string;
  name: string;
  handle: string;
  quote: string;
}
export interface Organiser {
  id: string;
  name: string;
  role: string;
  handle: string;
  url: string;
  photoUrl: string;
}
export interface SiteContent {
  hero: {
    brand: string;
    brandScript: string;
    headline: string;
    description: string;
    highlights: string[];
    venue: string;
    date: string;
    time: string;
    posterUrl: string;
  };
  countdown: {
    target: string;
    label: string;
    enabled: boolean;
    stoppedMessage: string;
  };
  registration: {
    heading: string;
    copy: string;
    formUrl: string;
    embedUrl: string;
  };
  instagram: { url: string; handle: string };
  about: {
    eyebrow: string;
    title: string;
    paragraphs: string[];
    cards: { title: string; description: string }[];
  };
  gallery: Photo[];
  reels: Reel[];
  reviews: Review[];
  organisers: Organiser[];
}

const FORM =
  "https://docs.google.com/forms/d/e/1FAIpQLSe4IDafxgDNGslLWGOB55X7AXU7x84jHtFQFmFnhsHLkylS2g/viewform";

export const defaultContent: SiteContent = {
  hero: {
    brand: "The Fresher Atti",
    brandScript: "Edition 2",
    headline: "Fresh Content & Strangers Meetup",
    description:
      "Chennai's meetup for strangers and content creators is back. Come alone, leave with a crew — games, collabs, reels and a whole lot of atti.",
    highlights: ["Fresh Content", "Strangers Meetup", "Chennai Creators", "Edition 2"],
    venue: "Anna Nagar Tower Park, Chennai",
    date: "January 31, Sunday",
    time: "2:00 PM – 6:00 PM",
    posterUrl: poster,
  },
  countdown: {
    target: "2027-01-31T14:00:00+05:30",
    label: "Next Meetup Starts In",
    enabled: true,
    stoppedMessage: "",
  },
  registration: {
    heading: "Secure Your Spot",
    copy: "Fill in the form below to register for Edition 2. Spots are limited, so lock yours in early.",
    formUrl: FORM,
    embedUrl: `${FORM}?embedded=true`,
  },
  instagram: {
    url: "https://www.instagram.com/thefresheratti?hvrq=MXNmaGdoMDE0YjZ2MA%3D%3D&utm_source=qr",
    handle: "@thefresheratti",
  },
  about: {
    eyebrow: "Meet people. Make things. Find your crew.",
    title: "A community for student content creators and new connections in Chennai",
    paragraphs: [
      "The Fresher Atti brings together college students, aspiring content creators and people who are ready to meet beyond their usual circles. Come solo or with friends to meet new people, exchange ideas, make friends, discover creative collaborators and build confidence through fun, welcoming meetups.",
      "Our meetups mix creator networking, casual conversations, ice-breaker games, short-form video making and collaboration. We are building a student content creators community across Tamil Nadu, starting with in-person meetups in Chennai. Whether you are starting your creator journey or simply looking to make genuine connections, The Fresher Atti is a place to show up, participate and grow together.",
    ],
    cards: [
      {
        title: "Meet your people",
        description: "Connect with students, new faces and creators from around Chennai.",
      },
      {
        title: "Create together",
        description: "Share ideas, shoot reels, find collaborators and learn from one another.",
      },
      {
        title: "Grow your network",
        description: "Build friendships and creative connections through games and conversations.",
      },
    ],
  },
  gallery: [
    { id: "g1", url: group, caption: "The whole gang" },
    { id: "g2", url: circle, caption: "Ice-breakers on the grass" },
    { id: "g3", url: filming, caption: "Reels in the making" },
    { id: "g4", url: chai, caption: "Chai & conversations" },
    { id: "g5", url: selfie, caption: "One for the feed" },
  ],
  reels: [
    { id: "r1", url: "", title: "Edition 1 recap" },
    { id: "r2", url: "", title: "Strangers to friends" },
    { id: "r3", url: "", title: "Behind the scenes" },
    { id: "r4", url: "", title: "Edition 2 promo" },
  ],
  reviews: [],
  organisers: [
    {
      id: "o1",
      name: "K Pragathishan",
      role: "Organiser",
      handle: "@pragas.vlog",
      url: "https://www.instagram.com/pragas.vlog",
      photoUrl: "",
    },
    {
      id: "o2",
      name: "Naran",
      role: "Organiser",
      handle: "@vibe.with.naren",
      url: "https://www.instagram.com/vibe.with.naren",
      photoUrl: "",
    },
    {
      id: "o3",
      name: "Jaswanth",
      role: "Organiser",
      handle: "@jaxx.vlogs",
      url: "https://www.instagram.com/jaxx.vlogs",
      photoUrl: "",
    },
  ],
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Saved edits win over defaults; anything not saved falls back to the default. */
export function mergeContent(stored: unknown): SiteContent {
  if (!isRecord(stored)) return defaultContent;
  const obj = <K extends "hero" | "countdown" | "registration" | "instagram" | "about">(
    key: K,
  ): SiteContent[K] => {
    const v = stored[key];
    return isRecord(v) ? ({ ...defaultContent[key], ...v } as SiteContent[K]) : defaultContent[key];
  };
  const list = <K extends "gallery" | "reels" | "reviews" | "organisers">(
    key: K,
  ): SiteContent[K] => {
    const v = stored[key];
    return Array.isArray(v) ? (v as SiteContent[K]) : defaultContent[key];
  };
  return {
    hero: obj("hero"),
    countdown: obj("countdown"),
    registration: obj("registration"),
    instagram: obj("instagram"),
    about: obj("about"),
    gallery: list("gallery"),
    reels: list("reels"),
    reviews: list("reviews").filter(
      (review) => review.name !== "Sample attendee" && review.handle !== "@yourhandle",
    ),
    organisers: list("organisers"),
  };
}

export const siteContentQuery = queryOptions({
  queryKey: ["site-content"],
  queryFn: async (): Promise<SiteContent> => {
    try {
      const { data, error } = await supabase
        .from("site_content")
        .select("data")
        .eq("id", "main")
        .maybeSingle();
      if (error) throw error;
      return mergeContent(data?.data);
    } catch (e) {
      console.error("Could not load saved content, showing defaults", e);
      return defaultContent;
    }
  },
  staleTime: 30_000,
});

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  done: boolean;
}

export function getCountdown(targetIso: string, nowMs: number): CountdownParts {
  const target = Date.parse(targetIso);
  const diff = Number.isNaN(target) ? 0 : target - nowMs;
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, done: true };
  const s = Math.floor(diff / 1000);
  return {
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
    done: false,
  };
}

/** Turns an Instagram reel/post link into its embeddable address, or null if it isn't one. */
export function reelEmbedUrl(url: string): string | null {
  const m = /instagram\.com\/(?:[^/]+\/)?(reel|reels|p|tv)\/([A-Za-z0-9_-]+)/.exec(url.trim());
  if (!m) return null;
  const kind = m[1] === "reels" ? "reel" : m[1];
  return `https://www.instagram.com/${kind}/${m[2]}/embed`;
}
