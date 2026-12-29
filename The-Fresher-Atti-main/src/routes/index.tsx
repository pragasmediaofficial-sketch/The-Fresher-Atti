import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { Hero } from "@/components/site/Hero";
import {
  Footer,
  Gallery,
  Nav,
  Organisers,
  Registration,
  Reels,
  Reviews,
  SEOIntro,
} from "@/components/site/Sections";
import { siteContentQuery, type SiteContent } from "@/lib/site-content";

const title = "The Fresher Atti | Chennai Creators & Strangers Meetup";
const description =
  "The Fresher Atti is a Chennai community for student content creators and people who want to meet new people, make friends, network and collaborate.";
const canonicalUrl = "https://thefresheratti.in/";
const socialImage = "https://thefresheratti.in/og-image.jpg";

function getStructuredData(content: SiteContent) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": "https://thefresheratti.in/#organization",
        name: "The Fresher Atti",
        url: canonicalUrl,
        logo: "https://thefresheratti.in/brand-logo.png",
        sameAs: ["https://www.instagram.com/thefresheratti/"],
        description:
          "A Chennai-based community bringing together student content creators, emerging creators and people who want to make new connections.",
      },
      {
        "@type": "WebSite",
        "@id": "https://thefresheratti.in/#website",
        url: canonicalUrl,
        name: "The Fresher Atti",
        inLanguage: "en-IN",
        publisher: { "@id": "https://thefresheratti.in/#organization" },
      },
      {
        "@type": "Event",
        "@id": "https://thefresheratti.in/#current-meetup",
        name: `${content.hero.brand} — ${content.hero.brandScript}: ${content.hero.headline}`,
        description: content.hero.description,
        startDate: content.countdown.target,
        eventStatus: "https://schema.org/EventScheduled",
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        image: [socialImage],
        url: canonicalUrl,
        location: {
          "@type": "Place",
          name: content.hero.venue,
        },
        organizer: { "@id": "https://thefresheratti.in/#organization" },
      },
    ],
  };
}

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(siteContentQuery),
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: canonicalUrl },
      { property: "og:site_name", content: "The Fresher Atti" },
      { property: "og:image", content: socialImage },
      { property: "og:image:type", content: "image/jpeg" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      {
        property: "og:image:alt",
        content: "The Fresher Atti — Chennai student creators and strangers meetup",
      },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: socialImage },
      {
        name: "twitter:image:alt",
        content: "The Fresher Atti — Chennai student creators and strangers meetup",
      },
    ],
    links: [{ rel: "canonical", href: canonicalUrl }],
  }),
  component: Index,
  errorComponent: () => <p className="p-10 text-center">This page didn't load. Please refresh.</p>,
  notFoundComponent: () => <p className="p-10 text-center">Page not found.</p>,
});

function Index() {
  const { data: content } = useSuspenseQuery(siteContentQuery);
  return (
    <div className="min-h-screen">
      <Nav />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(getStructuredData(content)).replace(/</g, "\\u003c"),
        }}
      />
      <main>
        <Hero content={content} />
        <SEOIntro about={content.about} />
        <Gallery photos={content.gallery} />
        <Registration registration={content.registration} />
        <Reels content={content} />
        <Reviews content={content} />
        <Organisers organisers={content.organisers} />
      </main>
      <Footer content={content} />
    </div>
  );
}
