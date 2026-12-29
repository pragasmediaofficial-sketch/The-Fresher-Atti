import { describe, expect, it } from "vitest";

import { defaultContent, getCountdown, mergeContent, reelEmbedUrl } from "@/lib/site-content";

describe("countdown", () => {
  it("counts days, hours, minutes and seconds to the event", () => {
    const now = Date.parse("2027-01-29T12:58:55+05:30");
    expect(getCountdown("2027-01-31T14:00:00+05:30", now)).toEqual({
      days: 2,
      hours: 1,
      minutes: 1,
      seconds: 5,
      done: false,
    });
  });

  it("is done once the event time has passed", () => {
    const now = Date.parse("2027-01-31T14:00:01+05:30");
    expect(getCountdown("2027-01-31T14:00:00+05:30", now).done).toBe(true);
  });

  it("defaults to Edition 2: January 31, 2:00 PM in Chennai", () => {
    expect(Date.parse(defaultContent.countdown.target)).toBe(Date.parse("2027-01-31T08:30:00Z"));
  });
});

describe("reel links", () => {
  it("makes an embed address from a reel link", () => {
    expect(reelEmbedUrl("https://www.instagram.com/reel/Cabc_123-x/?igsh=1")).toBe(
      "https://www.instagram.com/reel/Cabc_123-x/embed",
    );
  });
  it("rejects links that are not reels or posts", () => {
    expect(reelEmbedUrl("https://www.instagram.com/thefresheratti")).toBeNull();
    expect(reelEmbedUrl("")).toBeNull();
  });
});

describe("saved edits", () => {
  it("override defaults and keep everything else", () => {
    const merged = mergeContent({ countdown: { enabled: false }, reviews: [] });
    expect(merged.countdown.enabled).toBe(false);
    expect(merged.countdown.label).toBe("Next Meetup Starts In");
    expect(merged.reviews).toEqual([]);
    expect(merged.organisers).toHaveLength(3);
    expect(merged.about.title).toBe(defaultContent.about.title);
    const edited = mergeContent({ about: { title: "A custom community heading" } });
    expect(edited.about.title).toBe("A custom community heading");
    expect(edited.about.paragraphs).toEqual(defaultContent.about.paragraphs);
  });

  it("removes placeholder attendee reviews from older saved content", () => {
    const merged = mergeContent({
      reviews: [
        {
          id: "placeholder",
          name: "Sample attendee",
          handle: "@yourhandle",
          quote: "This is placeholder copy, not a real attendee review.",
        },
      ],
    });
    expect(merged.reviews).toEqual([]);
  });
});
