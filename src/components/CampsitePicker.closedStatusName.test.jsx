// Ticket #470 (verification lot, C4) — the picker's "closed" status was
// conveyed only via an aria-hidden lock emoji + hover title, so the
// trigger's and each row's accessible name was just the site name with no
// indication it's closed (a confirmed 1.3.1 gap, tree-verified in real
// Chromium via ariaSnapshot). sr-only text restores it without touching
// availability logic, handlers, data, or visible layout.
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { translations } from "../i18n/translations";

function makeT(lang) {
  const dict = translations[lang];
  return (key) => dict[key] ?? key;
}

const siteList = [
  { id: "open-site", name: "Þórsmörk" },
  { id: "closed-site", name: "Skaftafell" },
];

function mockAvailability(statusById) {
  return { getSiteAvailability: (id) => ({ status: statusById[id] ?? "open" }) };
}

function nameIncludes(...parts) {
  return (accessibleName) => parts.every((p) => accessibleName.includes(p));
}

describe.each(["en", "is"])("CampsitePicker — closed status in the accessible name (lang=%s)", (lang) => {
  const dict = translations[lang];

  it("a closed selected site's trigger accessible name includes the closed status, not just the name", async () => {
    vi.resetModules();
    vi.doMock("../config/availability", () => mockAvailability({ "closed-site": "closed" }));
    const { default: Picker } = await import("./CampsitePicker");
    render(<Picker siteList={siteList} siteId="closed-site" onSelectSite={vi.fn()} t={makeT(lang)} />);

    expect(
      screen.getByRole("button", { name: nameIncludes(dict.availabilityClosedBadge, "Skaftafell") })
    ).toBeInTheDocument();
    vi.doUnmock("../config/availability");
  });

  it("an open selected site's trigger accessible name does NOT include closed-status text", async () => {
    vi.resetModules();
    vi.doMock("../config/availability", () => mockAvailability({ "closed-site": "closed" }));
    const { default: Picker } = await import("./CampsitePicker");
    render(<Picker siteList={siteList} siteId="open-site" onSelectSite={vi.fn()} t={makeT(lang)} />);

    expect(screen.getByRole("button", { name: nameIncludes("Þórsmörk") })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: nameIncludes(dict.availabilityClosedBadge) })).toBeNull();
    vi.doUnmock("../config/availability");
  });

  it("a closed row's accessible name includes the closed status, not just the site name", async () => {
    vi.resetModules();
    vi.doMock("../config/availability", () => mockAvailability({ "closed-site": "closed" }));
    const { default: Picker } = await import("./CampsitePicker");
    render(<Picker siteList={siteList} siteId={null} onSelectSite={vi.fn()} t={makeT(lang)} />);
    fireEvent.click(screen.getByRole("button", { name: nameIncludes(dict.selectCampsite) }));

    expect(
      screen.getByRole("button", { name: nameIncludes(dict.availabilityClosedBadge, "Skaftafell") })
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Þórsmörk" })).toBeInTheDocument();
    vi.doUnmock("../config/availability");
  });
});
