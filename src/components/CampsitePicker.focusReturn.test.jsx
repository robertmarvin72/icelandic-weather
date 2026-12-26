// Ticket #470 (C3) — CampsitePicker's search input now has an explicit
// localized accessible name, and focus returns to the trigger button after
// Escape/pick/Close (real Chromium confirmed it previously landed on
// <body>). The select callback itself is unchanged (still fires once with
// the exact picked id).
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import CampsitePicker from "./CampsitePicker";

vi.mock("../config/availability", () => ({
  getSiteAvailability: () => ({ status: "open" }),
}));

const t = (k) => k;

const siteList = [
  { id: "site-1", name: "Þórsmörk" },
  { id: "site-2", name: "Skaftafell" },
];

function openPicker() {
  fireEvent.click(screen.getByRole("button", { name: /selectCampsite/ }));
}

describe("CampsitePicker — search input accessible name", () => {
  it("the search input has an explicit aria-label matching the localized placeholder, not just a placeholder fallback", () => {
    render(<CampsitePicker siteList={siteList} siteId={null} onSelectSite={vi.fn()} t={t} />);
    openPicker();
    const input = screen.getByRole("textbox", { name: "searchCampsites" });
    expect(input).toHaveAttribute("placeholder", "searchCampsites");
  });
});

describe("CampsitePicker — focus returns to the trigger after Escape/pick/Close (never left on <body>)", () => {
  it("Escape: focus returns to the trigger button", () => {
    render(<CampsitePicker siteList={siteList} siteId={null} onSelectSite={vi.fn()} t={t} />);
    const trigger = screen.getByRole("button", { name: /selectCampsite/ });
    openPicker();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(document.activeElement).toBe(trigger);
  });

  it("picking a site: focus returns to the trigger button, and the select callback fires once with the exact picked id", () => {
    const onSelectSite = vi.fn();
    render(<CampsitePicker siteList={siteList} siteId={null} onSelectSite={onSelectSite} t={t} />);
    const trigger = screen.getByRole("button", { name: /selectCampsite/ });
    openPicker();
    fireEvent.click(screen.getByText("Skaftafell"));

    expect(onSelectSite).toHaveBeenCalledTimes(1);
    expect(onSelectSite).toHaveBeenCalledWith("site-2");
    expect(document.activeElement).toBe(trigger);
  });

  it("Close button: focus returns to the trigger button", () => {
    render(<CampsitePicker siteList={siteList} siteId={null} onSelectSite={vi.fn()} t={t} />);
    const trigger = screen.getByRole("button", { name: /selectCampsite/ });
    openPicker();
    fireEvent.click(screen.getByText("close"));
    expect(document.activeElement).toBe(trigger);
  });
});
