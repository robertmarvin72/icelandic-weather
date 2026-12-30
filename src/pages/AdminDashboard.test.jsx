import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import AdminDashboard from "./AdminDashboard";

function jsonResponse(body) {
  return { ok: true, json: async () => body };
}

function jsonResponseWithStatus(status, body) {
  return { ok: status >= 200 && status < 300, status, json: async () => body };
}

function mockFetchSequence(handlers) {
  global.fetch = vi.fn((url, opts) => {
    for (const h of handlers) {
      const result = h(url, opts);
      if (result) return Promise.resolve(result);
    }
    return Promise.resolve(jsonResponse({ ok: true }));
  });
}

const SUMMARY = {
  ok: true,
  users: { total: 1, new7d: 0, new30d: 0 },
  pro: { active: 0, expired: 0, conversionRate: 0 },
  revenue: { month: 0, last30d: 0, lifetime: 0 },
};

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
  window.localStorage.setItem("lang", JSON.stringify("en"));
});

describe("AdminDashboard — manual blog creation", () => {
  it("defaults to Generate with AI mode; switching to Write manually swaps the card", async () => {
    mockFetchSequence([
      (url) => (typeof url === "string" && url.includes("listBlogPosts") ? jsonResponse({ ok: true, posts: [] }) : null),
      (url, opts) => (url === "/api/admin" && opts?.method !== "POST" ? jsonResponse(SUMMARY) : null),
    ]);

    render(<AdminDashboard />);
    await waitFor(() => expect(screen.queryByText("Hleð admin yfirliti...")).toBeNull());

    expect(screen.getByText("Generate blog draft")).toBeDefined();

    fireEvent.click(screen.getByText("Write manually"));

    expect(screen.queryByText("Generate blog draft")).toBeNull();
    expect(screen.getByText("Write blog post manually")).toBeDefined();
  });

  it("Create draft button is disabled until title and content are both filled", async () => {
    mockFetchSequence([
      (url) => (typeof url === "string" && url.includes("listBlogPosts") ? jsonResponse({ ok: true, posts: [] }) : null),
      (url, opts) => (url === "/api/admin" && opts?.method !== "POST" ? jsonResponse(SUMMARY) : null),
    ]);

    render(<AdminDashboard />);
    await waitFor(() => expect(screen.queryByText("Hleð admin yfirliti...")).toBeNull());
    fireEvent.click(screen.getByText("Write manually"));

    const createBtn = screen.getByText("Create draft");
    expect(createBtn.closest("button")).toBeDisabled();

    const titleField = screen.getByText("Title").parentElement.querySelector("input");
    fireEvent.change(titleField, { target: { value: "My post" } });
    expect(createBtn.closest("button")).toBeDisabled();

    const contentField = screen
      .getByText("Content (Markdown)")
      .closest("div").parentElement.querySelector("textarea");
    fireEvent.change(contentField, { target: { value: "Hello" } });
    expect(createBtn.closest("button")).not.toBeDisabled();
  });

  it("successful create posts to /api/admin with action=createBlogPost and the entered fields", async () => {
    let createCall = null;
    mockFetchSequence([
      (url) => (typeof url === "string" && url.includes("listBlogPosts") ? jsonResponse({ ok: true, posts: [] }) : null),
      (url, opts) => (url === "/api/admin" && opts?.method !== "POST" ? jsonResponse(SUMMARY) : null),
      (url, opts) => {
        if (typeof url === "string" && url === "/api/admin" && opts?.method === "POST") {
          const body = JSON.parse(opts.body);
          if (body.action === "createBlogPost") {
            createCall = body;
            return jsonResponse({
              ok: true,
              post: { id: "p1", title: body.title, status: "draft", language: body.language, slug: "my-post" },
            });
          }
        }
        return null;
      },
    ]);

    render(<AdminDashboard />);
    await waitFor(() => expect(screen.queryByText("Hleð admin yfirliti...")).toBeNull());
    fireEvent.click(screen.getByText("Write manually"));

    const titleField = screen.getByText("Title").parentElement.querySelector("input");
    fireEvent.change(titleField, { target: { value: "My post" } });
    const contentField = screen
      .getByText("Content (Markdown)")
      .closest("div").parentElement.querySelector("textarea");
    fireEvent.change(contentField, { target: { value: "Hello world" } });

    fireEvent.click(screen.getByText("Create draft"));

    await waitFor(() => expect(createCall).not.toBeNull());
    expect(createCall.action).toBe("createBlogPost");
    expect(createCall.title).toBe("My post");
    expect(createCall.content).toBe("Hello world");
    expect(createCall.language).toBe("is");

    await waitFor(() => expect(screen.getByText(/Draft created/)).toBeDefined());
  });

  it("preview toggle renders the content through the shared Markdown renderer", async () => {
    mockFetchSequence([
      (url) => (typeof url === "string" && url.includes("listBlogPosts") ? jsonResponse({ ok: true, posts: [] }) : null),
      (url, opts) => (url === "/api/admin" && opts?.method !== "POST" ? jsonResponse(SUMMARY) : null),
    ]);

    render(<AdminDashboard />);
    await waitFor(() => expect(screen.queryByText("Hleð admin yfirliti...")).toBeNull());
    fireEvent.click(screen.getByText("Write manually"));

    const contentField = screen
      .getByText("Content (Markdown)")
      .closest("div").parentElement.querySelector("textarea");
    fireEvent.change(contentField, { target: { value: "# Hello preview" } });

    fireEvent.click(screen.getByText("Preview"));

    expect(screen.getByRole("heading", { level: 1, name: "Hello preview" })).toBeDefined();
  });
});

describe("AdminDashboard — admin verification gate (#433 Step A)", () => {
  it("shows a password challenge instead of the dashboard when /api/admin returns 403 admin_verification_required", async () => {
    mockFetchSequence([
      (url) =>
        typeof url === "string" && url.includes("listBlogPosts") ? jsonResponse({ ok: true, posts: [] }) : null,
      (url, opts) =>
        url === "/api/admin" && opts?.method !== "POST"
          ? jsonResponseWithStatus(403, { ok: false, error: "admin_verification_required" })
          : null,
    ]);

    render(<AdminDashboard />);

    await waitFor(() => expect(screen.getByText("Admin verification required")).toBeDefined());
    expect(screen.queryByText("CampCast Admin")).toBeNull();
  });

  it("an incorrect password shows a generic error and keeps the dashboard hidden", async () => {
    mockFetchSequence([
      (url) =>
        typeof url === "string" && url.includes("listBlogPosts") ? jsonResponse({ ok: true, posts: [] }) : null,
      (url, opts) =>
        url === "/api/admin" && opts?.method !== "POST"
          ? jsonResponseWithStatus(403, { ok: false, error: "admin_verification_required" })
          : null,
      (url, opts) =>
        url === "/api/admin-verify" && opts?.method === "POST"
          ? jsonResponseWithStatus(403, { ok: false, error: "verification_failed" })
          : null,
    ]);

    render(<AdminDashboard />);
    await waitFor(() => expect(screen.getByText("Admin verification required")).toBeDefined());

    const input = document.querySelector('input[type="password"]');
    fireEvent.change(input, { target: { value: "wrong" } });
    fireEvent.click(screen.getByText("Verify"));

    await waitFor(() => expect(screen.getByText("Incorrect password.")).toBeDefined());
    expect(screen.queryByText("CampCast Admin")).toBeNull();
  });

  it("a throttled response shows a distinct rate-limit message", async () => {
    mockFetchSequence([
      (url) =>
        typeof url === "string" && url.includes("listBlogPosts") ? jsonResponse({ ok: true, posts: [] }) : null,
      (url, opts) =>
        url === "/api/admin" && opts?.method !== "POST"
          ? jsonResponseWithStatus(403, { ok: false, error: "admin_verification_required" })
          : null,
      (url, opts) =>
        url === "/api/admin-verify" && opts?.method === "POST"
          ? jsonResponseWithStatus(429, { ok: false, error: "throttled" })
          : null,
    ]);

    render(<AdminDashboard />);
    await waitFor(() => expect(screen.getByText("Admin verification required")).toBeDefined());

    const input = document.querySelector('input[type="password"]');
    fireEvent.change(input, { target: { value: "whatever" } });
    fireEvent.click(screen.getByText("Verify"));

    await waitFor(() => expect(screen.getByText(/Too many attempts/)).toBeDefined());
  });

  it("a correct password reloads and renders the real dashboard", async () => {
    let verified = false;
    mockFetchSequence([
      (url) =>
        typeof url === "string" && url.includes("listBlogPosts") ? jsonResponse({ ok: true, posts: [] }) : null,
      (url, opts) =>
        url === "/api/admin-verify" && opts?.method === "POST"
          ? (() => {
              verified = true;
              return jsonResponse({ ok: true });
            })()
          : null,
      (url, opts) =>
        url === "/api/admin" && opts?.method !== "POST"
          ? verified
            ? jsonResponse(SUMMARY)
            : jsonResponseWithStatus(403, { ok: false, error: "admin_verification_required" })
          : null,
    ]);

    render(<AdminDashboard />);
    await waitFor(() => expect(screen.getByText("Admin verification required")).toBeDefined());

    const input = document.querySelector('input[type="password"]');
    fireEvent.change(input, { target: { value: "correct-password" } });
    fireEvent.click(screen.getByText("Verify"));

    await waitFor(() => expect(screen.getByText("CampCast Admin")).toBeDefined());
  });

  it("Lock admin calls admin-verify with action=lock and returns to the password challenge", async () => {
    let locked = false;
    mockFetchSequence([
      (url) =>
        typeof url === "string" && url.includes("listBlogPosts") ? jsonResponse({ ok: true, posts: [] }) : null,
      (url, opts) =>
        url === "/api/admin-verify" && opts?.method === "POST"
          ? (() => {
              const body = JSON.parse(opts.body);
              if (body.action === "lock") locked = true;
              return jsonResponse({ ok: true });
            })()
          : null,
      (url, opts) =>
        url === "/api/admin" && opts?.method !== "POST"
          ? locked
            ? jsonResponseWithStatus(403, { ok: false, error: "admin_verification_required" })
            : jsonResponse(SUMMARY)
          : null,
    ]);

    render(<AdminDashboard />);
    await waitFor(() => expect(screen.getByText("CampCast Admin")).toBeDefined());

    fireEvent.click(screen.getByText("Lock admin"));

    await waitFor(() => expect(screen.getByText("Admin verification required")).toBeDefined());
  });
});

describe("AdminDashboard — Users section client-side filtering (#433 Step B, owner UX feedback)", () => {
  const USERS = [
    {
      id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
      email: "alice@example.com",
      createdAt: "2026-01-01T00:00:00.000Z",
      pro: false,
      paid: false,
      manual: false,
      accessSource: "free",
      manualGrant: null,
    },
    {
      id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
      email: "bob@other.com",
      createdAt: "2026-01-02T00:00:00.000Z",
      pro: false,
      paid: false,
      manual: false,
      accessSource: "free",
      manualGrant: null,
    },
  ];

  it("hides the full list by default (fetched, not shown), prompting the admin to type or reveal everything", async () => {
    mockFetchSequence([
      (url) =>
        typeof url === "string" && url.includes("listBlogPosts") ? jsonResponse({ ok: true, posts: [] }) : null,
      (url, opts) => (url === "/api/admin" && opts?.method !== "POST" ? jsonResponse(SUMMARY) : null),
      (url, opts) =>
        url === "/api/admin" && opts?.method === "POST" && JSON.parse(opts.body).action === "listUsers"
          ? jsonResponse({ ok: true, users: USERS })
          : null,
    ]);

    render(<AdminDashboard />);
    await waitFor(() => expect(screen.getByText("Start typing above to find a user, or:")).toBeDefined());

    expect(screen.queryByText("alice@example.com")).toBeNull();
    expect(screen.queryByText("bob@other.com")).toBeNull();

    fireEvent.click(screen.getByText(/Show all 2 users/));

    expect(screen.getByText("alice@example.com")).toBeDefined();
    expect(screen.getByText("bob@other.com")).toBeDefined();

    fireEvent.click(screen.getByText("Hide list"));
    expect(screen.getByText("Start typing above to find a user, or:")).toBeDefined();
    expect(screen.queryByText("alice@example.com")).toBeNull();
  });

  it("loads the full page once and filters live by email substring, with no per-keystroke network call", async () => {
    let listUsersCalls = 0;
    mockFetchSequence([
      (url) =>
        typeof url === "string" && url.includes("listBlogPosts") ? jsonResponse({ ok: true, posts: [] }) : null,
      (url, opts) => (url === "/api/admin" && opts?.method !== "POST" ? jsonResponse(SUMMARY) : null),
      (url, opts) => {
        if (url === "/api/admin" && opts?.method === "POST") {
          const body = JSON.parse(opts.body);
          if (body.action === "listUsers") {
            listUsersCalls += 1;
            return jsonResponse({ ok: true, users: USERS });
          }
        }
        return null;
      },
    ]);

    render(<AdminDashboard />);
    await waitFor(() => expect(screen.getByText("Start typing above to find a user, or:")).toBeDefined());

    const filterInput = screen.getByPlaceholderText("Filter by email or user id");
    fireEvent.change(filterInput, { target: { value: "alice" } });

    expect(screen.getByText("alice@example.com")).toBeDefined();
    expect(screen.queryByText("bob@other.com")).toBeNull();
    expect(screen.getByText("Showing 1 of 2 loaded users.")).toBeDefined();

    // No new /api/admin "listUsers" POST was triggered by typing — the
    // filter is purely client-side over the already-fetched page.
    expect(listUsersCalls).toBe(1);

    fireEvent.change(filterInput, { target: { value: "" } });
    expect(screen.getByText("Start typing above to find a user, or:")).toBeDefined();
  });

  it("shows a distinct message when the filter matches nothing, vs when there are no users at all", async () => {
    mockFetchSequence([
      (url) =>
        typeof url === "string" && url.includes("listBlogPosts") ? jsonResponse({ ok: true, posts: [] }) : null,
      (url, opts) => (url === "/api/admin" && opts?.method !== "POST" ? jsonResponse(SUMMARY) : null),
      (url, opts) =>
        url === "/api/admin" && opts?.method === "POST" && JSON.parse(opts.body).action === "listUsers"
          ? jsonResponse({ ok: true, users: USERS })
          : null,
    ]);

    render(<AdminDashboard />);
    await waitFor(() => expect(screen.getByText("Start typing above to find a user, or:")).toBeDefined());

    const filterInput = screen.getByPlaceholderText("Filter by email or user id");
    fireEvent.change(filterInput, { target: { value: "nobody-matches-this" } });

    expect(screen.getByText("No users match this filter.")).toBeDefined();
  });
});
