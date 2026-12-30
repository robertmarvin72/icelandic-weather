import { randomUUID } from "crypto";
import { verifyAdminRequest, isAllowedAdminOrigin } from "./_lib/adminAuth.js";
import { deriveEffectiveAccess } from "./_lib/accessStatus.js";
import { buildBlogPrompt, BLOG_POST_TYPES } from "./_lib/buildBlogPrompt.js";
import { head } from "@vercel/blob";
import postgres from "postgres";
import {
  CliError,
  validateExpiry,
  validateReason,
  resolveUser,
  applyGrant,
  applyRevoke,
  isSchemaNotAppliedError,
} from "../scripts/proGrantLib.mjs";

const ALLOWED_MEDIA_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
const BLOG_MEDIA_PATHNAME_PREFIX = "blog-media/";

const sql = postgres(process.env.POSTGRES_URL, { ssl: "require" });

/* =========================
   SHARED HELPERS
========================= */

function slugify(str = "") {
  return str
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function deduplicateSlug(base) {
  let slug = base || "post";
  let counter = 2;
  while (true) {
    const dup = await sql`SELECT id FROM blog_post WHERE slug = ${slug} LIMIT 1`;
    if (!dup[0]) return slug;
    slug = `${base}-${counter}`;
    counter += 1;
  }
}

function normalizeBlogPost(row) {
  if (!row) return null;

  return {
    id: row.id,
    slug: row.slug,
    title: row.title || "",
    excerpt: row.excerpt || "",
    content: row.content || "",
    metaTitle: row.meta_title || "",
    metaDescription: row.meta_description || "",
    coverImage: row.cover_image || "",
    ctaHint: row.cta_hint || "",
    sourceType: row.source_type || null,
    topic: row.topic || null,
    ctaTitle: row.cta_title || null,
    ctaText: row.cta_text || null,
    ctaButton: row.cta_button || null,
    ctaTarget: row.cta_target || null,
    nearbyHighlights: row.nearby_highlights || null,
    nearbyAttractions: row.nearby_attractions || null,
    status: row.status || "draft",
    publishedAt: row.published_at || null,
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
    language: row.language || "is",
    translationGroupId: row.translation_group_id || null,
  };
}

function normalizeBlogMedia(row) {
  if (!row) return null;

  return {
    id: row.id,
    blogPostId: row.blog_post_id || null,
    storageKey: row.storage_key,
    publicUrl: row.public_url,
    originalFilename: row.original_filename || null,
    mimeType: row.mime_type || null,
    fileSizeBytes: row.file_size_bytes ?? null,
    width: row.width ?? null,
    height: row.height ?? null,
    altText: row.alt_text || "",
    caption: row.caption || null,
    status: row.status || "active",
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

async function requireAdmin(req, res) {
  const { verified, me } = await verifyAdminRequest(req);

  if (!verified) {
    res.setHeader("Cache-Control", "private, no-store");
    res.status(403).json({ ok: false, error: "admin_verification_required" });
    return null;
  }

  return me;
}

export function normalizeForecastRawInput(raw = "") {
  let text = String(raw || "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .trim();

  if (!text) {
    return {
      normalizedText: "",
      summaryText: "",
      metrics: null,
    };
  }

  const DAY_BOUNDARY = /^(mán|þri|mið|fim|fös|lau|sun)\./i;
  const STATUS_BADGE = /^(slæmt|gott|ok|sæm|best)\.?$/i;
  // Not a character class: ⚠️ is a 2-codepoint sequence (U+26A0 + variation
  // selector U+FE0F) that a character class can only match as two separate,
  // independently-strippable codepoints, not as the visual glyph it represents.
  // An alternation lets each symbol match as its real, whole unit.
  const STRIP_CHARS = /›|⚠️|🌬/gu;

  text = text.replace(/\t/g, " ");

  // Ensure every day abbreviation+date starts on its own line before grouping
  const rawText = text
    .replace(/ (mán|þri|mið|fim|fös|lau|sun)\. /gi, "\n$1. ")
    .replace(/\n{2,}/g, "\n")
    .trim();

  const allLines = rawText
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  if (!allLines.length) {
    return {
      normalizedText: "",
      summaryText: "",
      metrics: null,
    };
  }

  // Group multi-line day blocks into single joined lines for parseForecastLine
  const dayGroups = [];
  let currentGroup = null;
  for (const line of allLines) {
    if (DAY_BOUNDARY.test(line)) {
      if (currentGroup) dayGroups.push(currentGroup);
      currentGroup = [line];
    } else if (currentGroup !== null) {
      currentGroup.push(line);
    }
    // Lines before the first day boundary (e.g. leading status badge) are dropped
  }
  if (currentGroup) dayGroups.push(currentGroup);

  const lines = dayGroups.length
    ? dayGroups
        .map((group) => {
          const clean = group
            .filter((l) => !STATUS_BADGE.test(l))
            .map((l) => l.replace(STRIP_CHARS, "").trim())
            .filter(Boolean);
          if (!clean.length) return null;
          // Strip weather description prefix before day abbreviation so parseForecastLine matches the day name
          const dayStart = clean[0].match(/\b(mán|þri|mið|fim|fös|lau|sun)\b/i);
          if (dayStart) clean[0] = clean[0].slice(dayStart.index);
          return clean.join(" ").replace(/\s+/g, " ").trim();
        })
        .filter(Boolean)
    : allLines; // fallback: treat each line individually (original behaviour)

  if (!lines.length) {
    return {
      normalizedText: "",
      summaryText: "",
      metrics: null,
    };
  }

  const parsed = lines.map(parseForecastLine).filter(Boolean);

  if (!parsed.length) {
    return {
      normalizedText: lines.join("\n"),
      summaryText: "",
      metrics: null,
    };
  }

  let maxWind = null;
  let maxWindDay = "";
  let maxGust = null;
  let maxGustDay = "";
  let maxRain = null;
  let maxRainDay = "";
  let minTemp = null;
  let minTempDay = "";

  const elevatedWindDays = [];
  const rainDays = [];
  const coldDays = [];

  for (const row of parsed) {
    if (typeof row.wind === "number" && (maxWind == null || row.wind > maxWind)) {
      maxWind = row.wind;
      maxWindDay = row.day;
    }

    if (typeof row.gust === "number" && (maxGust == null || row.gust > maxGust)) {
      maxGust = row.gust;
      maxGustDay = row.day;
    }

    if (typeof row.rain === "number" && (maxRain == null || row.rain > maxRain)) {
      maxRain = row.rain;
      maxRainDay = row.day;
    }

    if (typeof row.minTemp === "number" && (minTemp == null || row.minTemp < minTemp)) {
      minTemp = row.minTemp;
      minTempDay = row.day;
    }

    const isElevatedWind =
      (typeof row.wind === "number" && row.wind >= 10) ||
      (typeof row.gust === "number" && row.gust >= 20);

    const isRainy = typeof row.rain === "number" && row.rain >= 10;

    const isCold = typeof row.minTemp === "number" && row.minTemp <= 0;

    if (isElevatedWind) elevatedWindDays.push(row.day);
    if (isRainy) rainDays.push(row.day);
    if (isCold) coldDays.push(row.day);
  }

  const totalDays = parsed.length;
  const thresholdDaysUnion = new Set([...elevatedWindDays, ...rainDays]);
  const thresholdCount = thresholdDaysUnion.size;

  let weekClassification;
  if (thresholdCount <= 1) {
    weekClassification = "Mostly calm";
  } else if (thresholdCount <= 3) {
    weekClassification = "Mixed";
  } else {
    weekClassification = "Predominantly poor";
  }

  const summaryLines = [
    `Week classification: ${weekClassification} (${thresholdCount} of ${totalDays} days above wind/rain threshold)`,
  ];

  if (maxWind != null) {
    summaryLines.push(`Highest sustained wind: ${maxWind} m/s on ${maxWindDay}`);
  }

  if (maxGust != null) {
    summaryLines.push(`Highest gust: ${maxGust} m/s on ${maxGustDay}`);
  }

  if (maxRain != null) {
    summaryLines.push(`Highest rain: ${maxRain} mm on ${maxRainDay}`);
  }

  if (minTemp != null) {
    summaryLines.push(`Coldest minimum temperature: ${minTemp}°C on ${minTempDay}`);
  }

  if (elevatedWindDays.length) {
    summaryLines.push(`Elevated wind days: ${elevatedWindDays.join(", ")}`);
  }

  if (rainDays.length) {
    summaryLines.push(`Rain days: ${rainDays.join(", ")}`);
  }

  if (coldDays.length) {
    summaryLines.push(`Cold nights/days: ${coldDays.join(", ")}`);
  }

  return {
    normalizedText: lines.join("\n"),
    summaryText: summaryLines.join("\n"),
    metrics: {
      maxWind,
      maxWindDay,
      maxGust,
      maxGustDay,
      maxRain,
      maxRainDay,
      minTemp,
      minTempDay,
      elevatedWindDays,
      rainDays,
      coldDays,
      weekClassification,
      thresholdCount,
      totalDays,
    },
  };
}

export function parseForecastLine(line = "") {
  const text = String(line || "").trim();
  if (!text) return null;

  const dayMatch = text.match(
    /^((mið|fim|fös|lau|sun|mán|þri|þrið|miðv|þri\.|mið\.)[^0-9]*\d{1,2}\.\s*[a-záðéíóúýþæö]{3,}\.?)/i
  );

  const day =
    dayMatch?.[1]?.trim() || text.split(/\s{2,}|\s(?=[A-ZÁÐÉÍÓÚÝÞÆÖ])/)[0] || "Unknown day";

  const temps = [...text.matchAll(/-?\d+(?:[.,]\d+)?\s*°C/gi)].map((m) =>
    Number(m[0].replace(",", ".").replace(/[^0-9.-]/g, ""))
  );

  const msValues = [...text.matchAll(/-?\d+(?:[.,]\d+)?\s*m\/s/gi)].map((m) =>
    Number(m[0].replace(",", ".").replace(/[^0-9.-]/g, ""))
  );

  const mmValues = [...text.matchAll(/-?\d+(?:[.,]\d+)?\s*mm/gi)].map((m) =>
    Number(m[0].replace(",", ".").replace(/[^0-9.-]/g, ""))
  );

  let wind = null;
  let gust = null;

  if (msValues.length === 1) {
    wind = msValues[0];
  } else if (msValues.length >= 2) {
    wind = msValues[0];
    gust = Math.max(...msValues.slice(1));
  }

  const minTemp = temps.length >= 1 ? Math.min(...temps) : null;
  const maxTemp = temps.length >= 1 ? Math.max(...temps) : null;
  const rain = mmValues.length ? Math.max(...mmValues) : null;

  return {
    day,
    raw: text,
    minTemp,
    maxTemp,
    wind,
    gust,
    rain,
  };
}

/* =========================
   SUMMARY LOGIC
========================= */

async function getUsersSummary() {
  const rows = await sql`
    select
      count(*)::int as total,
      count(*) filter (where created_at >= now() - interval '7 days')::int as new7d,
      count(*) filter (where created_at >= now() - interval '30 days')::int as new30d
    from app_user
  `;

  const row = rows[0] || {};

  return {
    total: Number(row.total || 0),
    new7d: Number(row.new7d || 0),
    new30d: Number(row.new30d || 0),
  };
}

// Exported for testing. Accepts an optional testSql to allow injection in unit tests.
export async function getProSummary(testSql) {
  const db = testSql ?? sql;
  const rows = await db`
    with all_pro_flags as (
      -- subscription-based Pro
      select
        user_id,
        case
          when current_period_end > now()
           and lower(coalesce(status, '')) in ('active', 'trialing', 'past_due', 'canceled', 'cancelled')
          then true
          else false
        end as is_active
      from user_subscription

      union all

      -- pass-based Pro (each purchase is a separate row)
      select
        user_id,
        true as is_active
      from user_pass
      where status = 'active'
        and access_end > now()
    ),
    sub_flags as (
      -- de-duplicate: one row per user, true if any source grants Pro
      select user_id, bool_or(is_active) as is_active
      from all_pro_flags
      group by user_id
    ),
    totals as (
      select count(*)::int as total_users
      from app_user
    )
    select
      coalesce(count(*) filter (where is_active), 0)::int as active,
      coalesce(count(*) filter (where not is_active), 0)::int as expired,
      coalesce(
        round(
          (
            (count(*) filter (where is_active))::numeric
            / nullif((select total_users from totals), 0)::numeric
          ) * 100,
          1
        ),
        0
      ) as conversion_rate
    from sub_flags
  `;

  const row = rows[0] || {};

  return {
    active: Number(row.active || 0),
    expired: Number(row.expired || 0),
    conversionRate: Number(row.conversion_rate || 0),
  };
}

async function getRevenueSummary() {
  const rows = await sql`
    select
      coalesce(
        sum(amount) filter (
          where lower(coalesce(status, '')) in ('completed', 'paid')
            and occurred_at >= date_trunc('month', now())
            and upper(coalesce(currency, '')) = 'EUR'
        ),
        0
      )::numeric as month,

      coalesce(
        sum(amount) filter (
          where lower(coalesce(status, '')) in ('completed', 'paid')
            and occurred_at >= now() - interval '30 days'
            and upper(coalesce(currency, '')) = 'EUR'
        ),
        0
      )::numeric as last30d,

      coalesce(
        sum(amount) filter (
          where lower(coalesce(status, '')) in ('completed', 'paid')
            and upper(coalesce(currency, '')) = 'EUR'
        ),
        0
      )::numeric as lifetime
    from paddle_transaction
  `;

  const row = rows[0] || {};

  return {
    month: Number(row.month || 0),
    last30d: Number(row.last30d || 0),
    lifetime: Number(row.lifetime || 0),
  };
}

async function handleSummary(req, res) {
  try {
    const me = await requireAdmin(req, res);
    if (!me) return;

    const [users, pro, revenue] = await Promise.all([
      getUsersSummary(),
      getProSummary(),
      getRevenueSummary(),
    ]);

    return res.status(200).json({
      ok: true,
      users,
      pro,
      revenue,
    });
  } catch (err) {
    console.error("[admin/summary] failed", err);
    return res.status(500).json({ ok: false, error: "Internal server error" });
  }
}

/* =========================
   BLOG LIST / EDIT / PUBLISH
========================= */

async function handleListBlogPosts(req, res) {
  try {
    const me = await requireAdmin(req, res);
    if (!me) return;

    const rows = await sql`
      select
        id,
        slug,
        title,
        excerpt,
        content,
        meta_title,
        meta_description,
        cover_image,
        cta_hint,
        source_type,
        topic,
        cta_title,
        cta_text,
        cta_button,
        cta_target,
        nearby_highlights,
        nearby_attractions,
        status,
        published_at,
        created_at,
        updated_at,
        language,
        translation_group_id
      from blog_post
      order by
        case when lower(coalesce(status, 'draft')) = 'published' then 0 else 1 end,
        coalesce(published_at, created_at) desc,
        created_at desc
    `;

    return res.status(200).json({
      ok: true,
      posts: rows.map(normalizeBlogPost),
    });
  } catch (err) {
    console.error("[admin/listBlogPosts] failed", err);
    return res.status(500).json({ ok: false, error: "Failed to load blog posts" });
  }
}

const VALID_BLOG_LANGUAGES = ["is", "en"];

// Manual blog creation — a single-language row, independent of the
// generate-flow's IS+EN pairing (that pairing is generate-specific, not an
// enforced contract: translation_group_id has no reader outside the admin
// UI's own display grouping, and slug/routing/listing all already tolerate
// single-language rows). Gets its own fresh, unpaired translation_group_id.
async function handleCreateBlogPost(req, res) {
  try {
    const me = await requireAdmin(req, res);
    if (!me) return;

    const {
      title,
      content,
      language,
      excerpt = "",
      coverImage = "",
      metaTitle = "",
      metaDescription = "",
    } = req.body || {};

    if (!title || !String(title).trim()) {
      return res.status(400).json({ ok: false, error: "Missing title" });
    }

    if (!content || !String(content).trim()) {
      return res.status(400).json({ ok: false, error: "Missing content" });
    }

    if (!VALID_BLOG_LANGUAGES.includes(language)) {
      return res.status(400).json({
        ok: false,
        error: "Invalid language",
        allowedLanguages: VALID_BLOG_LANGUAGES,
      });
    }

    const slug = await deduplicateSlug(slugify(title) || "post");

    const rows = await sql`
      insert into blog_post (
        slug, title, excerpt, content,
        meta_title, meta_description, cover_image,
        source_type, topic,
        cta_title, cta_text, cta_button, cta_target,
        nearby_highlights, nearby_attractions,
        status, language, translation_group_id
      ) values (
        ${slug},
        ${title},
        ${excerpt},
        ${content},
        ${metaTitle || title},
        ${metaDescription},
        ${coverImage || null},
        'manual',
        ${null},
        ${null}, ${null}, ${null}, ${null},
        ${null},
        ${null},
        'draft', ${language}, ${randomUUID()}
      )
      returning
        id, slug, title, excerpt, content,
        meta_title, meta_description, cover_image, cta_hint,
        source_type, topic,
        cta_title, cta_text, cta_button, cta_target,
        nearby_highlights, nearby_attractions,
        status, published_at, created_at, updated_at,
        language, translation_group_id
    `;

    return res.status(200).json({
      ok: true,
      post: normalizeBlogPost(rows[0]),
    });
  } catch (err) {
    console.error("[admin/createBlogPost] failed", err);
    return res.status(500).json({ ok: false, error: "Failed to create blog post" });
  }
}

// Browser → metadata persistence trust boundary. The browser is authenticated
// (requireAdmin), but a client-supplied url/pathname is not inherently
// trusted just because the caller is an admin — head() is the SDK's own
// canonical existence/metadata check against our Blob store: it fails for
// any URL that isn't a real asset in our store (an admin can't forge an
// external URL into blog_media this way), and its returned size/contentType
// are used as the authoritative values instead of the client's claims.
async function handleCreateBlogMedia(req, res) {
  try {
    const me = await requireAdmin(req, res);
    if (!me) return;

    const { url, originalFilename = null, altText = "", blogPostId = null } = req.body || {};

    if (!url || typeof url !== "string") {
      return res.status(400).json({ ok: false, error: "Missing blob url" });
    }

    let headResult;
    try {
      headResult = await head(url);
    } catch {
      return res.status(400).json({ ok: false, error: "Blob asset not found or inaccessible" });
    }

    if (!headResult.pathname || !headResult.pathname.startsWith(BLOG_MEDIA_PATHNAME_PREFIX)) {
      return res.status(400).json({
        ok: false,
        error: "Blob asset is outside the expected blog-media namespace",
      });
    }

    if (!ALLOWED_MEDIA_MIME_TYPES.includes(headResult.contentType)) {
      return res.status(400).json({ ok: false, error: "Unsupported content type" });
    }

    const rows = await sql`
      insert into blog_media (
        blog_post_id, storage_key, public_url, original_filename,
        mime_type, file_size_bytes, alt_text, status
      ) values (
        ${blogPostId || null},
        ${headResult.pathname},
        ${headResult.url},
        ${originalFilename},
        ${headResult.contentType},
        ${headResult.size},
        ${altText || ""},
        'active'
      )
      returning
        id, blog_post_id, storage_key, public_url, original_filename,
        mime_type, file_size_bytes, width, height, alt_text, caption,
        status, created_at, updated_at
    `;

    return res.status(200).json({
      ok: true,
      media: normalizeBlogMedia(rows[0]),
    });
  } catch (err) {
    console.error("[admin/createBlogMedia] failed", err);
    return res.status(500).json({ ok: false, error: "Failed to save image metadata" });
  }
}

async function handleUpdateBlogPost(req, res) {
  try {
    const me = await requireAdmin(req, res);
    if (!me) return;

    const {
      id,
      title,
      excerpt,
      content,
      metaTitle,
      metaDescription,
      coverImage,
      ctaHint,
      slug,
      sourceType,
      topic,
      ctaTitle,
      ctaText,
      ctaButton,
      ctaTarget,
      nearbyHighlights,
      nearbyAttractions,
    } = req.body || {};

    if (!id) {
      return res.status(400).json({ ok: false, error: "Missing post id" });
    }

    const existingRows = await sql`
      select
        id,
        slug,
        title,
        excerpt,
        content,
        meta_title,
        meta_description,
        cover_image,
        cta_hint,
        source_type,
        topic,
        cta_title,
        cta_text,
        cta_button,
        cta_target,
        nearby_highlights,
        nearby_attractions,
        status,
        published_at,
        created_at,
        updated_at,
        language,
        translation_group_id
      from blog_post
      where id = ${id}
      limit 1
    `;

    const existing = existingRows[0];

    if (!existing) {
      return res.status(404).json({ ok: false, error: "Blog post not found" });
    }

    const nextTitle = title ?? existing.title ?? "";
    const nextExcerpt = excerpt ?? existing.excerpt ?? "";
    const nextContent = content ?? existing.content ?? "";
    const nextMetaTitle = metaTitle ?? existing.meta_title ?? "";
    const nextMetaDescription = metaDescription ?? existing.meta_description ?? "";
    const nextCoverImage = coverImage ?? existing.cover_image ?? "";
    const nextCtaHint = ctaHint ?? existing.cta_hint ?? "";
    const nextSourceType = sourceType ?? existing.source_type ?? null;
    const nextTopic = topic ?? existing.topic ?? null;
    const nextCtaTitle = ctaTitle ?? existing.cta_title ?? null;
    const nextCtaText = ctaText ?? existing.cta_text ?? null;
    const nextCtaButton = ctaButton ?? existing.cta_button ?? null;
    const nextCtaTarget = ctaTarget ?? existing.cta_target ?? null;
    const nextNearbyHighlights =
      nearbyHighlights !== undefined
        ? nearbyHighlights || null
        : (existing.nearby_highlights ?? null);
    const nextNearbyAttractions = nearbyAttractions ?? existing.nearby_attractions ?? null;
    const nextSlug = slugify(slug ?? nextTitle ?? existing.slug ?? existing.title ?? "post");

    const duplicateRows = await sql`
      select id
      from blog_post
      where slug = ${nextSlug}
        and id <> ${id}
      limit 1
    `;

    if (duplicateRows[0]) {
      return res.status(409).json({
        ok: false,
        error: "Slug already exists",
      });
    }

    const rows = await sql`
      update blog_post
      set
        slug = ${nextSlug},
        title = ${nextTitle},
        excerpt = ${nextExcerpt},
        content = ${nextContent},
        meta_title = ${nextMetaTitle},
        meta_description = ${nextMetaDescription},
        cover_image = ${nextCoverImage},
        cta_hint = ${nextCtaHint},
        source_type = ${nextSourceType},
        topic = ${nextTopic},
        cta_title = ${nextCtaTitle},
        cta_text = ${nextCtaText},
        cta_button = ${nextCtaButton},
        cta_target = ${nextCtaTarget},
        nearby_highlights = ${nextNearbyHighlights},
        nearby_attractions = ${nextNearbyAttractions},
        updated_at = now()
      where id = ${id}
      returning
        id,
        slug,
        title,
        excerpt,
        content,
        meta_title,
        meta_description,
        cover_image,
        cta_hint,
        source_type,
        topic,
        cta_title,
        cta_text,
        cta_button,
        cta_target,
        nearby_highlights,
        nearby_attractions,
        status,
        published_at,
        created_at,
        updated_at,
        language,
        translation_group_id
    `;

    return res.status(200).json({
      ok: true,
      post: normalizeBlogPost(rows[0]),
    });
  } catch (err) {
    console.error("[admin/updateBlogPost] failed", err);
    return res.status(500).json({ ok: false, error: "Failed to update blog post" });
  }
}

async function handlePublishBlogPost(req, res) {
  try {
    const me = await requireAdmin(req, res);
    if (!me) return;

    const { id } = req.body || {};

    if (!id) {
      return res.status(400).json({ ok: false, error: "Missing post id" });
    }

    const existingRows = await sql`
      select id, published_at
      from blog_post
      where id = ${id}
      limit 1
    `;

    const existing = existingRows[0];

    if (!existing) {
      return res.status(404).json({ ok: false, error: "Blog post not found" });
    }

    const rows = await sql`
      update blog_post
      set
        status = 'published',
        published_at = coalesce(published_at, now()),
        updated_at = now()
      where id = ${id}
      returning
        id,
        slug,
        title,
        excerpt,
        content,
        meta_title,
        meta_description,
        cover_image,
        cta_hint,
        source_type,
        topic,
        cta_title,
        cta_text,
        cta_button,
        cta_target,
        nearby_highlights,
        nearby_attractions,
        status,
        published_at,
        created_at,
        updated_at,
        language,
        translation_group_id
    `;

    return res.status(200).json({
      ok: true,
      post: normalizeBlogPost(rows[0]),
    });
  } catch (err) {
    console.error("[admin/publishBlogPost] failed", err);
    return res.status(500).json({ ok: false, error: "Failed to publish blog post" });
  }
}

/* =========================
   BLOG GENERATION
========================= */

async function handleGenerateDraft(req, res) {
  try {
    const me = await requireAdmin(req, res);
    if (!me) return;

    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({
        ok: false,
        error: "AI service not configured",
      });
    }

    const { type, context = {}, coverImage = "" } = req.body || {};

    const forecastData = normalizeForecastRawInput(context?.forecastRawInput);

    if (!type) {
      return res.status(400).json({ ok: false, error: "Missing blog type" });
    }

    const isComparison = type === "weather_comparison";

    if (!context?.baseCampsite || !context?.region || (isComparison && !context?.compareCampsite)) {
      return res.status(400).json({
        ok: false,
        error: "Missing required campsite context",
        details: {
          baseCampsite: !context?.baseCampsite,
          compareCampsite: isComparison && !context?.compareCampsite,
          region: !context?.region,
        },
      });
    }

    const allowedTypes = BLOG_POST_TYPES;

    if (!allowedTypes.includes(type)) {
      return res.status(400).json({
        ok: false,
        error: "Invalid blog type",
        allowedTypes,
      });
    }

    const enrichedContext = {
      ...context,
      forecastRawInput: forecastData.normalizedText,
      forecastSummary: forecastData.summaryText,
    };

    console.log("=== FORECAST SUMMARY ===");
    console.log(enrichedContext.forecastSummary);
    console.log("=== END ===");

    // Generate IS version
    const isPrompt = buildBlogPrompt(type, { lang: "is", context: enrichedContext });
    const isAiResponse = await callAI(isPrompt);
    const isDraft = normalizeDraft(isAiResponse);

    // Generate EN version — failure does not abort the request
    let enDraft = null;
    try {
      const enPrompt = buildBlogPrompt(type, { lang: "en", context: enrichedContext });
      const enAiResponse = await callAI(enPrompt);
      enDraft = normalizeDraft(enAiResponse);
    } catch (enErr) {
      console.error("[generate-draft] EN generation failed:", enErr?.message);
    }

    const groupId = randomUUID();

    const RETURNING_COLS = sql`
      id, slug, title, excerpt, content,
      meta_title, meta_description, cover_image, cta_hint,
      source_type, topic,
      cta_title, cta_text, cta_button, cta_target,
      nearby_highlights, nearby_attractions,
      status, published_at, created_at, updated_at,
      language, translation_group_id
    `;

    // Insert IS row
    const isSlug = await deduplicateSlug(
      slugify(isDraft.slug || isDraft.title || "post") || "post"
    );
    const isRows = await sql`
      insert into blog_post (
        slug, title, excerpt, content,
        meta_title, meta_description, cover_image,
        source_type, topic,
        cta_title, cta_text, cta_button, cta_target,
        nearby_highlights, nearby_attractions,
        status, language, translation_group_id
      ) values (
        ${isSlug},
        ${isDraft.title || "Untitled"},
        ${isDraft.excerpt || ""},
        ${isDraft.content || ""},
        ${isDraft.metaTitle || isDraft.title || ""},
        ${isDraft.metaDescription || ""},
        ${coverImage || null},
        'automated',
        ${null},
        ${null}, ${null}, ${null}, ${null},
        ${null},
        ${isDraft.nearbyAttractions || null},
        'draft', 'is', ${groupId}
      )
      returning ${RETURNING_COLS}
    `;

    // Insert EN row — failure logged, not thrown
    let enRows = null;
    if (enDraft) {
      try {
        const enSlug = await deduplicateSlug(
          slugify(enDraft.slug || enDraft.title || "post") || "post"
        );
        enRows = await sql`
          insert into blog_post (
            slug, title, excerpt, content,
            meta_title, meta_description, cover_image,
            source_type, topic,
            cta_title, cta_text, cta_button, cta_target,
            nearby_highlights, nearby_attractions,
            status, language, translation_group_id
          ) values (
            ${enSlug},
            ${enDraft.title || "Untitled"},
            ${enDraft.excerpt || ""},
            ${enDraft.content || ""},
            ${enDraft.metaTitle || enDraft.title || ""},
            ${enDraft.metaDescription || ""},
            ${coverImage || null},
            'automated',
            ${null},
            ${null}, ${null}, ${null}, ${null},
            ${null},
            ${enDraft.nearbyAttractions || null},
            'draft', 'en', ${groupId}
          )
          returning ${RETURNING_COLS}
        `;
      } catch (enInsertErr) {
        console.error("[generate-draft] EN insert failed:", enInsertErr?.message);
      }
    }

    return res.status(200).json({
      ok: true,
      draft: {
        ...normalizeBlogPost(isRows[0]),
        weatherNarrative: isDraft.weatherNarrative,
        movementNarrative: isDraft.movementNarrative,
        nearbyHighlights: isDraft.nearbyHighlights,
        nearbyAttractions: isDraft.nearbyAttractions,
        whyThisArea: isDraft.whyThisArea,
      },
      ...(enRows?.[0]
        ? {
            draftEn: {
              ...normalizeBlogPost(enRows[0]),
              weatherNarrative: enDraft?.weatherNarrative,
              movementNarrative: enDraft?.movementNarrative,
              nearbyHighlights: enDraft?.nearbyHighlights,
              nearbyAttractions: enDraft?.nearbyAttractions,
              whyThisArea: enDraft?.whyThisArea,
            },
          }
        : {}),
    });
  } catch (err) {
    console.error("generate-blog-draft error:", err);
    return res.status(500).json({
      ok: false,
      error: "Failed to generate draft",
      details: err?.message || String(err),
    });
  }
}

async function callAI(prompt) {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      response_format: { type: "json_object" },
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data?.error?.message || "AI request failed");
  }

  const text = data?.choices?.[0]?.message?.content;

  if (!text) {
    throw new Error("AI returned empty response");
  }

  return text;
}

function normalizeDraft(text) {
  try {
    const parsed = JSON.parse(text);

    return {
      title: parsed.title || "Untitled",
      excerpt: parsed.excerpt || "",
      slug: slugify(parsed.slug || parsed.title || "post"),
      content: parsed.content || "",
      metaTitle: parsed.metaTitle || parsed.title || "",
      metaDescription: parsed.metaDescription || "",
      weatherNarrative:
        typeof parsed.weatherNarrative === "string" ? parsed.weatherNarrative : null,
      movementNarrative:
        typeof parsed.movementNarrative === "string" ? parsed.movementNarrative : null,
      nearbyHighlights: Array.isArray(parsed.nearbyHighlights) ? parsed.nearbyHighlights : null,
      nearbyAttractions:
        typeof parsed.nearbyAttractions === "string" ? parsed.nearbyAttractions : null,
      whyThisArea: typeof parsed.whyThisArea === "string" ? parsed.whyThisArea : null,
    };
  } catch {
    return {
      title: "Draft generation failed",
      excerpt: "",
      slug: "draft-error",
      content: text || "",
      metaTitle: "",
      metaDescription: "",
      weatherNarrative: null,
      movementNarrative: null,
      nearbyHighlights: null,
      nearbyAttractions: null,
      whyThisArea: null,
    };
  }
}

/* =========================
   PUBLIC BLOG READS
========================= */

async function handleGetPublishedBlogPosts(req, res) {
  try {
    const language = req.query?.language || "is";

    const rows = await sql`
      select
        id,
        slug,
        title,
        excerpt,
        content,
        meta_title,
        meta_description,
        cover_image,
        cta_hint,
        source_type,
        topic,
        cta_title,
        cta_text,
        cta_button,
        cta_target,
        nearby_highlights,
        nearby_attractions,
        status,
        published_at,
        created_at,
        updated_at,
        language,
        translation_group_id
      from blog_post
      where lower(coalesce(status, 'draft')) = 'published'
        and coalesce(language, 'is') = ${language}
      order by published_at desc nulls last, created_at desc
    `;

    return res.status(200).json({
      ok: true,
      posts: rows.map(normalizeBlogPost),
    });
  } catch (err) {
    console.error("[admin/getPublishedBlogPosts] failed", err);
    return res.status(500).json({
      ok: false,
      error: "Failed to load blog posts",
    });
  }
}

async function handleGetPublishedBlogPostBySlug(req, res) {
  try {
    const { slug, language = "is" } = req.query || {};

    if (!slug || typeof slug !== "string") {
      return res.status(400).json({
        ok: false,
        error: "Missing slug",
      });
    }

    if (req.query?.preview === "draft") {
      const me = await requireAdmin(req, res);
      if (!me) return;

      const rows = await sql`
        select
          id,
          slug,
          title,
          excerpt,
          content,
          meta_title,
          meta_description,
          cover_image,
          cta_hint,
          source_type,
          topic,
          cta_title,
          cta_text,
          cta_button,
          cta_target,
          nearby_highlights,
          nearby_attractions,
          status,
          published_at,
          created_at,
          updated_at,
          language,
          translation_group_id
        from blog_post
        where slug = ${slug}
        order by
          case when coalesce(language, 'is') = ${language} then 0 else 1 end,
          case when coalesce(language, 'is') = 'is' then 0 else 1 end
        limit 1
      `;

      const post = rows[0];

      if (!post) {
        return res.status(404).json({
          ok: false,
          error: "Blog post not found",
        });
      }

      return res.status(200).json({
        ok: true,
        post: normalizeBlogPost(post),
      });
    }

    const rows = await sql`
      select
        id,
        slug,
        title,
        excerpt,
        content,
        meta_title,
        meta_description,
        cover_image,
        cta_hint,
        source_type,
        topic,
        cta_title,
        cta_text,
        cta_button,
        cta_target,
        nearby_highlights,
        nearby_attractions,
        status,
        published_at,
        created_at,
        updated_at,
        language,
        translation_group_id
      from blog_post
      where slug = ${slug}
        and lower(coalesce(status, 'draft')) = 'published'
      order by
        case when coalesce(language, 'is') = ${language} then 0 else 1 end,
        case when coalesce(language, 'is') = 'is' then 0 else 1 end
      limit 1
    `;

    const post = rows[0];

    if (!post) {
      return res.status(404).json({
        ok: false,
        error: "Blog post not found",
        slug,
        language,
      });
    }

    return res.status(200).json({
      ok: true,
      post: normalizeBlogPost(post),
    });
  } catch (err) {
    console.error("[admin/getPublishedBlogPostBySlug] failed", err);
    return res.status(500).json({
      ok: false,
      error: "Failed to load blog post",
    });
  }
}

async function handleDeleteBlogPost(req, res) {
  try {
    const me = await requireAdmin(req, res);
    if (!me) return;

    const { id } = req.body || {};

    if (!id) {
      return res.status(400).json({ ok: false, error: "Missing post id" });
    }

    const existingRows = await sql`
      select id, status
      from blog_post
      where id = ${id}
      limit 1
    `;

    const existing = existingRows[0];

    if (!existing) {
      return res.status(404).json({ ok: false, error: "Blog post not found" });
    }

    if (existing.status === "published") {
      return res.status(400).json({
        ok: false,
        error: "Only drafts can be deleted",
      });
    }

    await sql`
      delete from blog_post
      where id = ${id}
    `;

    return res.status(200).json({
      ok: true,
      deletedId: id,
    });
  } catch (err) {
    console.error("[admin/deleteBlogPost] failed", err);
    return res.status(500).json({ ok: false, error: "Failed to delete blog post" });
  }
}

/* =========================
   USERS (Ticket #433, Step B) — bounded list + temporary Pro grant/revoke.
   Reuses the CLI's own pure validators/db-ops (scripts/proGrantLib.mjs) —
   never a second, independently-diverging implementation. The CLI itself
   is unchanged by this. user_pro_grant is reported by the owner as already
   applied — no CREATE TABLE here.
========================= */

const USER_ID_SHAPE_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Bumped from the original 50 (owner feedback, live testing): the admin UI
// now does client-side live filtering over one fetched page rather than
// exact-match server search, so the bound needs to comfortably cover the
// current real user count (114 at the time of this change) — still a
// bounded page, not an unbounded dump.
const USERS_LIST_LIMIT = 200;

async function handleListUsers(req, res) {
  try {
    const me = await requireAdmin(req, res);
    if (!me) return;

    res.setHeader("Cache-Control", "private, no-store");

    const { search, offset } = req.body || {};
    const safeOffset = Number.isInteger(offset) && offset >= 0 ? offset : 0;
    const trimmedSearch = typeof search === "string" ? search.trim() : "";

    let userRows;
    if (trimmedSearch && USER_ID_SHAPE_RE.test(trimmedSearch)) {
      userRows = await sql`
        select id, email, created_at from app_user
        where id = ${trimmedSearch}
        order by created_at desc, id
        limit ${USERS_LIST_LIMIT} offset ${safeOffset}
      `;
    } else if (trimmedSearch) {
      const normalized = trimmedSearch.toLowerCase();
      userRows = await sql`
        select id, email, created_at from app_user
        where lower(trim(email)) = ${normalized}
        order by created_at desc, id
        limit ${USERS_LIST_LIMIT} offset ${safeOffset}
      `;
    } else {
      userRows = await sql`
        select id, email, created_at from app_user
        order by created_at desc, id
        limit ${USERS_LIST_LIMIT} offset ${safeOffset}
      `;
    }

    if (userRows.length === 0) {
      return res.status(200).json({ ok: true, users: [] });
    }

    const ids = userRows.map((u) => u.id);

    const subRows = await sql`
      select user_id, status, current_period_end
      from user_subscription
      where user_id = any(${ids})
    `;
    const passRows = await sql`
      select user_id, status, access_end
      from user_pass
      where user_id = any(${ids})
        and status = 'active'
        and access_end > now()
      order by access_end desc
    `;

    // Fails closed for the manual portion ONLY — same established pattern
    // as getMe.js's own manual-grant lookup (api/_lib/getMe.js).
    let manualRows = [];
    try {
      manualRows = await sql`
        select user_id, expires_at, revoked_at
        from user_pro_grant
        where user_id = any(${ids})
      `;
    } catch (err) {
      console.error(
        `[admin/listUsers] manual grant lookup failed; treating all as no manual grant. code=${err?.code || "unknown"}`
      );
      manualRows = [];
    }

    const subByUser = new Map(subRows.map((r) => [r.user_id, r]));
    const passByUser = new Map();
    for (const r of passRows) {
      if (!passByUser.has(r.user_id)) passByUser.set(r.user_id, r); // most recent (order by access_end desc)
    }
    const manualByUser = new Map(manualRows.map((r) => [r.user_id, r]));

    const users = userRows.map((u) => {
      const sub = subByUser.get(u.id) || null;
      const passRow = passByUser.get(u.id) || null;
      const manualGrant = manualByUser.get(u.id) || null;
      const access = deriveEffectiveAccess({ sub, passRow, manualGrant });

      return {
        id: u.id,
        email: u.email,
        createdAt: u.created_at,
        pro: access.pro,
        paid: access.paid,
        manual: access.manual,
        accessSource: access.accessSource,
        manualGrant: manualGrant
          ? { expiresAt: manualGrant.expires_at, revokedAt: manualGrant.revoked_at }
          : null,
      };
    });

    return res.status(200).json({ ok: true, users });
  } catch (err) {
    console.error("[admin/listUsers] failed", err);
    return res.status(500).json({ ok: false, error: "Failed to load users" });
  }
}

async function handleGrantUserPro(req, res) {
  try {
    const me = await requireAdmin(req, res);
    if (!me) return;

    res.setHeader("Cache-Control", "private, no-store");

    const { userId, expiresAt, reason } = req.body || {};

    if (typeof userId !== "string" || !USER_ID_SHAPE_RE.test(userId)) {
      return res.status(400).json({ ok: false, error: "userId must be an exact user id, not an email" });
    }

    let parsedExpiry;
    let validatedReason;
    try {
      parsedExpiry = validateExpiry(expiresAt);
      validatedReason = validateReason(reason);
    } catch (err) {
      if (err instanceof CliError) {
        return res.status(400).json({ ok: false, error: err.message });
      }
      throw err;
    }

    try {
      await resolveUser(sql, userId);
    } catch (err) {
      if (err instanceof CliError) {
        return res.status(404).json({ ok: false, error: err.message });
      }
      throw err;
    }

    let row;
    try {
      row = await applyGrant(sql, {
        userId,
        expiresAt: parsedExpiry,
        reason: validatedReason,
        operator: me.user.email,
      });
    } catch (err) {
      if (isSchemaNotAppliedError(err)) {
        return res.status(500).json({ ok: false, error: "Pro grant schema is not applied" });
      }
      throw err;
    }

    return res.status(200).json({
      ok: true,
      grant: { userId: row.user_id, expiresAt: row.expires_at, revokedAt: row.revoked_at },
    });
  } catch (err) {
    console.error("[admin/grantUserPro] failed", err);
    return res.status(500).json({ ok: false, error: "Failed to grant temporary Pro access" });
  }
}

async function handleRevokeUserPro(req, res) {
  try {
    const me = await requireAdmin(req, res);
    if (!me) return;

    res.setHeader("Cache-Control", "private, no-store");

    const { userId } = req.body || {};

    if (typeof userId !== "string" || !USER_ID_SHAPE_RE.test(userId)) {
      return res.status(400).json({ ok: false, error: "userId must be an exact user id, not an email" });
    }

    let row;
    try {
      row = await applyRevoke(sql, userId);
    } catch (err) {
      if (isSchemaNotAppliedError(err)) {
        return res.status(500).json({ ok: false, error: "Pro grant schema is not applied" });
      }
      throw err;
    }

    // Idempotent: null means already revoked (or never granted) — still ok.
    return res.status(200).json({
      ok: true,
      revokedAt: row?.revoked_at || null,
    });
  } catch (err) {
    console.error("[admin/revokeUserPro] failed", err);
    return res.status(500).json({ ok: false, error: "Failed to revoke temporary Pro access" });
  }
}

/* =========================
   MAIN HANDLER
========================= */

export default async function handler(req, res) {
  if (req.method === "GET") {
    const { action } = req.query || {};

    if (action === "listBlogPosts") {
      return handleListBlogPosts(req, res);
    }

    if (action === "getPublishedBlogPosts") {
      return handleGetPublishedBlogPosts(req, res);
    }

    if (action === "getPublishedBlogPostBySlug") {
      return handleGetPublishedBlogPostBySlug(req, res);
    }

    return handleSummary(req, res);
  }

  if (req.method === "POST") {
    if (!isAllowedAdminOrigin(req)) {
      res.setHeader("Cache-Control", "private, no-store");
      return res.status(403).json({ ok: false, error: "admin_verification_required" });
    }

    const { action } = req.body || {};

    if (action === "generateDraft") {
      return handleGenerateDraft(req, res);
    }

    if (action === "createBlogPost") {
      return handleCreateBlogPost(req, res);
    }

    if (action === "createBlogMedia") {
      return handleCreateBlogMedia(req, res);
    }

    if (action === "updateBlogPost") {
      return handleUpdateBlogPost(req, res);
    }

    if (action === "publishBlogPost") {
      return handlePublishBlogPost(req, res);
    }

    if (action === "deleteBlogPost") {
      return handleDeleteBlogPost(req, res);
    }

    if (action === "listUsers") {
      return handleListUsers(req, res);
    }

    if (action === "grantUserPro") {
      return handleGrantUserPro(req, res);
    }

    if (action === "revokeUserPro") {
      return handleRevokeUserPro(req, res);
    }

    return res.status(400).json({ ok: false, error: "Unknown action" });
  }

  res.setHeader("Allow", "GET, POST");
  return res.status(405).json({ ok: false, error: "Method not allowed" });
}
