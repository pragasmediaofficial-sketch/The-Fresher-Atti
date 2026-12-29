import { fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { Gallery } from "@/components/site/Sections";

beforeAll(() => {
  class MockIntersectionObserver {
    observe() {}
    disconnect() {}
    unobserve() {}
  }
  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
});

const samplePhotos = [
  { id: "1", url: "/p1.jpg", caption: "Photo one" },
  { id: "2", url: "/p2.jpg", caption: "Photo two" },
  { id: "3", url: "/p3.jpg", caption: "Photo three" },
  { id: "4", url: "/p4.jpg", caption: "Photo four" },
];

describe("First Edition Gallery", () => {
  it("wraps manual scrolling continuously in both directions without visible controls and opens a photo on click", () => {
    render(<Gallery photos={samplePhotos} />);

    expect(screen.queryByRole("group", { name: "Gallery controls" })).not.toBeInTheDocument();

    const scroller = document.querySelector(".gallery-marquee-scroll") as HTMLDivElement;
    expect(scroller).toBeTruthy();

    Object.defineProperty(scroller, "scrollWidth", { value: 3000, configurable: true });
    Object.defineProperty(scroller, "scrollLeft", {
      value: 1000,
      writable: true,
      configurable: true,
    });

    // Scrolling past either edge wraps seamlessly into the middle band [500, 1500)
    scroller.scrollLeft = 200;
    fireEvent.scroll(scroller);
    expect(scroller.scrollLeft).toBe(1200);

    scroller.scrollLeft = 1700;
    fireEvent.scroll(scroller);
    expect(scroller.scrollLeft).toBe(700);

    fireEvent.click(screen.getByRole("button", { name: "Enlarge photo: Photo one" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
