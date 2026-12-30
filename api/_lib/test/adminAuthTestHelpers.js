// api/_lib/test/adminAuthTestHelpers.js
// Ticket #433, Step A — the ONE shared fixture every existing admin-gated
// test file (api/admin.*.test.js, api/blog-upload*.test.js) uses to model
// a genuinely verified admin proof, instead of each file inventing its own
// shape for api/_lib/adminAuth.js's verifyAdminRequest() result. Each test
// file still needs its own `vi.mock("./_lib/adminAuth.js", ...)` call
// (vitest hoists vi.mock factories, so the mock registration itself can't
// be imported from here) — only the RESULT VALUES are shared from this file.
export const ADMIN_TEST_EMAIL = "admin@example.com";
export const ADMIN_TEST_USER_ID = "11111111-1111-1111-1111-111111111111";

export function verifiedAdminResult(email = ADMIN_TEST_EMAIL, userId = ADMIN_TEST_USER_ID) {
  return { verified: true, me: { user: { id: userId, email } } };
}

export const UNVERIFIED_ADMIN_RESULT = { verified: false };
