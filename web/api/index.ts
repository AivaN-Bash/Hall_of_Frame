import { randomUUID } from "node:crypto";
import {
  getJwtExpirySeconds,
  signAdminToken,
  verifyAdminCredentials,
  verifyBearerToken,
  type AuthUser,
} from "./_lib/auth.js";
import {
  blankToNull,
  detectImageFormat,
  errorResponse,
  HttpError,
  jsonResponse,
  normalizeRating,
  tierFromRating,
  toSlug,
  uniqueSlug,
} from "./_lib/helpers.js";
import { getStorageBucket, getSupabase } from "./_lib/supabase.js";

const VALID_TIERS = new Set(["S", "A", "B", "C"]);
const MAX_UPLOAD_BYTES = 4_500_000; // Vercel Functions request body ceiling (4.5 MB)

interface TagRow {
  id: number;
  name: string;
  slug: string;
}

interface EntryRow {
  id: number;
  category_id: number;
  title: string;
  slug: string;
  release_year: number | null;
  poster_url: string | null;
  accent_color: string | null;
  tagline: string | null;
  rating: number | string | null;
  tier: "S" | "A" | "B" | "C";
  why_hooked: string;
  favorite_moment: string | null;
  favorite_quote_or_char: string | null;
  featured: boolean;
  rank_order: number;
  created_at: string;
  updated_at: string;
  categories?: { id: number; name: string; slug: string } | null;
  entry_tags?: Array<{ tags: TagRow | null }>;
}

function mapEntrySummary(row: EntryRow) {
  const tags: TagRow[] = (row.entry_tags ?? [])
    .map((et) => et.tags)
    .filter((t): t is TagRow => Boolean(t));

  return {
    id: Number(row.id),
    categoryId: Number(row.category_id),
    categoryName: row.categories?.name ?? "",
    categorySlug: row.categories?.slug ?? "",
    title: row.title,
    slug: row.slug,
    releaseYear: row.release_year,
    posterUrl: row.poster_url,
    accentColor: row.accent_color,
    tagline: row.tagline,
    rating: row.rating !== null && row.rating !== undefined ? Number(row.rating) : null,
    tier: row.tier,
    featured: Boolean(row.featured),
    rankOrder: Number(row.rank_order),
    tags,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function requireAdmin(req: Request): Promise<AuthUser> {
  const user = await verifyBearerToken(req);
  if (!user) throw new HttpError(401, "Authentication required");
  if (user.role !== "ADMIN") throw new HttpError(403, "Admin access required");
  return user;
}

async function parseJson<T = Record<string, unknown>>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new HttpError(400, "Invalid JSON request body.");
  }
}

/* ─── Site Settings ─────────────────────────────────────────────────────── */

async function getSite() {
  const sb = getSupabase();
  const [{ data: site, error: siteErr }, { count, error: countErr }] = await Promise.all([
    sb.from("site_settings").select("*").eq("id", 1).maybeSingle(),
    sb.from("entries").select("id", { count: "exact", head: true }),
  ]);
  if (siteErr) throw new Error(siteErr.message);
  if (countErr) throw new Error(countErr.message);
  if (!site) throw new HttpError(404, "Site settings not initialized");

  return {
    siteName: site.site_name,
    greeting: site.greeting,
    heroName: site.hero_name,
    heroBio: site.hero_bio,
    portraitUrl: site.portrait_url ?? "",
    aboutBio: site.about_bio,
    aboutPurpose: site.about_purpose,
    currentlyWatchingPlaying: site.currently_watching_playing,
    entryCount: count ?? 0,
  };
}

async function updateSite(req: Request) {
  await requireAdmin(req);
  const body = await parseJson<Record<string, unknown>>(req);
  const sb = getSupabase(true);

  const payload = {
    site_name: String(body.siteName ?? "").trim(),
    greeting: String(body.greeting ?? "").trim(),
    hero_name: String(body.heroName ?? "").trim(),
    hero_bio: String(body.heroBio ?? "").trim(),
    portrait_url: typeof body.portraitUrl === "string" ? body.portraitUrl.trim() : "",
    about_bio: String(body.aboutBio ?? "").trim(),
    about_purpose: String(body.aboutPurpose ?? "").trim(),
    currently_watching_playing: String(body.currentlyWatchingPlaying ?? "").trim(),
    updated_at: new Date().toISOString(),
  };

  if (!payload.site_name || !payload.hero_name) {
    throw new HttpError(400, "Site name and hero name are required.");
  }

  const { error } = await sb.from("site_settings").update(payload).eq("id", 1);
  if (error) throw new Error(error.message);
  return getSite();
}

/* ─── Categories ────────────────────────────────────────────────────────── */

async function getCategories() {
  const sb = getSupabase();
  const [{ data: cats, error: catErr }, { data: entries, error: entErr }] = await Promise.all([
    sb.from("categories").select("*").order("sort_order", { ascending: true }).order("id", { ascending: true }),
    sb
      .from("entries")
      .select("id, category_id, title, slug, release_year, poster_url, tier, rank_order")
      .order("rank_order", { ascending: true })
      .order("id", { ascending: true }),
  ]);

  if (catErr) throw new Error(catErr.message);
  if (entErr) throw new Error(entErr.message);

  const byCat = new Map<number, typeof entries>();
  for (const e of entries ?? []) {
    const cid = Number(e.category_id);
    const list = byCat.get(cid) ?? [];
    list.push(e);
    byCat.set(cid, list);
  }

  return (cats ?? []).map((cat) => {
    const list = byCat.get(Number(cat.id)) ?? [];
    return {
      id: Number(cat.id),
      name: cat.name,
      slug: cat.slug,
      sortOrder: Number(cat.sort_order),
      artSeed: Number(cat.art_seed),
      entryCount: list.length,
      entries: list.map((e) => ({
        id: Number(e.id),
        title: e.title,
        slug: e.slug,
        releaseYear: e.release_year,
        posterUrl: e.poster_url,
        tier: e.tier,
      })),
    };
  });
}

async function createCategory(req: Request) {
  await requireAdmin(req);
  const body = await parseJson<Record<string, unknown>>(req);
  const name = String(body.name ?? "").trim();
  if (!name) throw new HttpError(400, "Category name is required.");

  const sb = getSupabase(true);
  const { data: existing } = await sb
    .from("categories")
    .select("sort_order")
    .order("sort_order", { ascending: true });

  const count = existing?.length ?? 0;
  const nextOrder = count === 0 ? 1 : Number(existing![count - 1].sort_order) + 1;

  const slug = await uniqueSlug(name, async (candidate) => {
    const { data } = await sb.from("categories").select("id").eq("slug", candidate).maybeSingle();
    return Boolean(data);
  });

  const sortOrder = body.sortOrder != null ? Number(body.sortOrder) : nextOrder;
  const artSeed = body.artSeed != null ? Number(body.artSeed) : count * 7 + 3;

  const { data: saved, error } = await sb
    .from("categories")
    .insert({ name, slug, sort_order: sortOrder, art_seed: artSeed })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return {
    id: Number(saved.id),
    name: saved.name,
    slug: saved.slug,
    sortOrder: Number(saved.sort_order),
    artSeed: Number(saved.art_seed),
    entryCount: 0,
    entries: [],
  };
}

async function updateCategory(req: Request, id: number) {
  await requireAdmin(req);
  const body = await parseJson<Record<string, unknown>>(req);
  const name = String(body.name ?? "").trim();
  if (!name) throw new HttpError(400, "Category name is required.");

  const sb = getSupabase(true);
  const { data: current } = await sb.from("categories").select("*").eq("id", id).maybeSingle();
  if (!current) throw new HttpError(404, "Category not found");

  let slug = current.slug as string;
  if (current.name.toLowerCase() !== name.toLowerCase()) {
    slug = await uniqueSlug(name, async (candidate) => {
      const { data } = await sb
        .from("categories")
        .select("id")
        .eq("slug", candidate)
        .neq("id", id)
        .maybeSingle();
      return Boolean(data);
    });
  }

  const updates: Record<string, unknown> = {
    name,
    slug,
    updated_at: new Date().toISOString(),
  };
  if (body.sortOrder != null) updates.sort_order = Number(body.sortOrder);
  if (body.artSeed != null) updates.art_seed = Number(body.artSeed);

  const { error } = await sb.from("categories").update(updates).eq("id", id);
  if (error) throw new Error(error.message);

  const all = await getCategories();
  const updated = all.find((c) => c.id === id);
  if (!updated) throw new HttpError(404, "Category not found");
  return updated;
}

async function deleteCategory(req: Request, id: number) {
  await requireAdmin(req);
  const sb = getSupabase(true);
  const { data: current } = await sb.from("categories").select("id, name").eq("id", id).maybeSingle();
  if (!current) throw new HttpError(404, "Category not found");

  const { count } = await sb
    .from("entries")
    .select("id", { count: "exact", head: true })
    .eq("category_id", id);

  if ((count ?? 0) > 0) {
    throw new HttpError(
      409,
      `Cannot delete category '${current.name}' while it still has ${count} entries.`,
    );
  }

  const { error } = await sb.from("categories").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

async function reorderCategories(req: Request) {
  await requireAdmin(req);
  const body = await parseJson<{ items?: Array<{ id: number; sortOrder: number }> }>(req);
  const items = body.items ?? [];
  const sb = getSupabase(true);

  await Promise.all(
    items.map(async (item) => {
      const { error } = await sb
        .from("categories")
        .update({ sort_order: Number(item.sortOrder), updated_at: new Date().toISOString() })
        .eq("id", Number(item.id));
      if (error) throw new Error(error.message);
    }),
  );

  return getCategories();
}

/* ─── Entries ───────────────────────────────────────────────────────────── */

const ENTRY_SELECT = `
  id, category_id, title, slug, release_year, poster_url, accent_color,
  tagline, rating, tier, why_hooked, favorite_moment, favorite_quote_or_char,
  featured, rank_order, created_at, updated_at,
  categories ( id, name, slug ),
  entry_tags ( tags ( id, name, slug ) )
`;

async function listEntries(url: URL) {
  const category = url.searchParams.get("category")?.trim() || "";
  const tag = url.searchParams.get("tag")?.trim() || "";
  const tier = url.searchParams.get("tier")?.trim().toUpperCase() || "";
  const q = url.searchParams.get("q")?.trim().toLowerCase() || "";
  const sort = (url.searchParams.get("sort")?.trim() || "rank").toLowerCase();
  const featuredParam = url.searchParams.get("featured");

  if (tier && !VALID_TIERS.has(tier)) {
    throw new HttpError(400, "Invalid value for parameter 'tier'");
  }

  const sb = getSupabase();
  let query = sb.from("entries").select(ENTRY_SELECT);

  if (tier) query = query.eq("tier", tier);
  if (featuredParam === "true") query = query.eq("featured", true);
  if (featuredParam === "false") query = query.eq("featured", false);

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  let rows = (data ?? []) as unknown as EntryRow[];

  if (category) {
    rows = rows.filter((r) => r.categories?.slug === category);
  }
  if (tag) {
    rows = rows.filter((r) => (r.entry_tags ?? []).some((et) => et.tags?.slug === tag));
  }
  if (q) {
    rows = rows.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        (r.tagline ?? "").toLowerCase().includes(q) ||
        r.why_hooked.toLowerCase().includes(q),
    );
  }

  if (sort === "rating") {
    rows.sort(
      (a, b) =>
        (b.rating != null ? Number(b.rating) : -1) - (a.rating != null ? Number(a.rating) : -1) ||
        (b.release_year ?? 0) - (a.release_year ?? 0) ||
        a.id - b.id,
    );
  } else if (sort === "release") {
    rows.sort(
      (a, b) =>
        (b.release_year ?? 0) - (a.release_year ?? 0) ||
        (b.rating != null ? Number(b.rating) : -1) - (a.rating != null ? Number(a.rating) : -1) ||
        a.id - b.id,
    );
  } else if (sort === "newest") {
    rows.sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime() || b.id - a.id,
    );
  } else {
    rows.sort(
      (a, b) =>
        (b.rating != null ? Number(b.rating) : -1) - (a.rating != null ? Number(a.rating) : -1) ||
        a.rank_order - b.rank_order ||
        a.id - b.id,
    );
  }

  return rows.map(mapEntrySummary);
}

async function getEntryBySlug(slug: string) {
  const sb = getSupabase();
  const { data, error } = await sb
    .from("entries")
    .select(ENTRY_SELECT)
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) throw new HttpError(404, "Entry not found");

  const entry = data as unknown as EntryRow;
  const summary = mapEntrySummary(entry);

  const [{ data: siblings }, { data: allOthers }] = await Promise.all([
    sb
      .from("entries")
      .select("id, title, slug, rank_order")
      .eq("category_id", entry.category_id)
      .order("rank_order", { ascending: true })
      .order("id", { ascending: true }),
    summary.tags.length > 0
      ? sb.from("entries").select(ENTRY_SELECT).neq("id", entry.id)
      : Promise.resolve({ data: [] }),
  ]);

  let previousEntry: { title: string; slug: string } | null = null;
  let nextEntry: { title: string; slug: string } | null = null;
  const sibList = siblings ?? [];
  const idx = sibList.findIndex((s) => Number(s.id) === Number(entry.id));
  if (idx > 0) previousEntry = { title: sibList[idx - 1].title, slug: sibList[idx - 1].slug };
  if (idx >= 0 && idx + 1 < sibList.length) {
    nextEntry = { title: sibList[idx + 1].title, slug: sibList[idx + 1].slug };
  }

  const tagIds = new Set(summary.tags.map((t) => t.id));
  const relatedEntries = ((allOthers ?? []) as unknown as EntryRow[])
    .map((other) => {
      const mapped = mapEntrySummary(other);
      const overlap = mapped.tags.filter((t) => tagIds.has(t.id)).length;
      return { mapped, overlap };
    })
    .filter((item) => item.overlap > 0)
    .sort((a, b) => b.overlap - a.overlap || a.mapped.rankOrder - b.mapped.rankOrder)
    .slice(0, 4)
    .map((item) => item.mapped);

  return {
    ...summary,
    whyHooked: entry.why_hooked,
    favoriteMoment: entry.favorite_moment,
    favoriteQuoteOrChar: entry.favorite_quote_or_char,
    previousEntry,
    nextEntry,
    relatedEntries,
  };
}

async function syncEntryTags(entryId: number, rawTags: unknown) {
  const sb = getSupabase(true);
  const names = Array.isArray(rawTags)
    ? rawTags.map((t) => String(t ?? "").trim()).filter(Boolean)
    : [];

  await sb.from("entry_tags").delete().eq("entry_id", entryId);
  if (names.length === 0) return;

  const tagIds: number[] = [];
  const seen = new Set<string>();

  for (const name of names) {
    const slug = toSlug(name);
    if (seen.has(slug)) continue;
    seen.add(slug);

    const { data: existing } = await sb.from("tags").select("id").eq("slug", slug).maybeSingle();
    if (existing) {
      tagIds.push(Number(existing.id));
    } else {
      const { data: created, error } = await sb
        .from("tags")
        .insert({ name, slug })
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      tagIds.push(Number(created.id));
    }
  }

  if (tagIds.length > 0) {
    const { error } = await sb
      .from("entry_tags")
      .insert(tagIds.map((tag_id) => ({ entry_id: entryId, tag_id })));
    if (error) throw new Error(error.message);
  }
}

function parseEntryPayload(body: Record<string, unknown>) {
  const categoryId = Number(body.categoryId);
  const title = String(body.title ?? "").trim();
  const whyHooked = String(body.whyHooked ?? "").trim();
  const rating = normalizeRating(body.rating);
  const requestedTier = String(body.tier ?? "A").toUpperCase();
  const fallbackTier = (VALID_TIERS.has(requestedTier) ? requestedTier : "A") as "S" | "A" | "B" | "C";
  // Auto-derive tier from rating whenever a rating is provided (90+ S, 80-89 A, 70-79 B, <70 C)
  const tier = tierFromRating(rating, fallbackTier);

  if (!categoryId || !Number.isFinite(categoryId)) {
    throw new HttpError(400, "Valid categoryId is required.");
  }
  if (!title) throw new HttpError(400, "Title is required.");
  if (!whyHooked) throw new HttpError(400, "Why it hooked me is required.");

  return {
    category_id: categoryId,
    title,
    release_year: body.releaseYear != null && body.releaseYear !== "" ? Number(body.releaseYear) : null,
    poster_url: blankToNull(body.posterUrl),
    accent_color: blankToNull(body.accentColor),
    tagline: blankToNull(body.tagline),
    rating,
    tier,
    why_hooked: whyHooked,
    favorite_moment: blankToNull(body.favoriteMoment),
    favorite_quote_or_char: blankToNull(body.favoriteQuoteOrChar),
    featured: Boolean(body.featured),
    rank_order: body.rankOrder != null && body.rankOrder !== "" ? Number(body.rankOrder) : null,
  };
}

/**
 * Re-numbers all entries 1..N strictly by rating descending (highest rating = #1)
 * and keeps tiers synchronized with ratings.
 */
async function recalculateRanksByRating() {
  const sb = getSupabase(true);
  const { data: all, error } = await sb
    .from("entries")
    .select("id, rating, tier, release_year, rank_order");
  if (error || !all) return;

  const sorted = [...all].sort(
    (a, b) =>
      (b.rating != null ? Number(b.rating) : -1) - (a.rating != null ? Number(a.rating) : -1) ||
      (b.release_year ?? 0) - (a.release_year ?? 0) ||
      Number(a.id) - Number(b.id),
  );

  const updates = sorted
    .map((row, idx) => {
      const nextRank = idx + 1;
      const ratingNum = row.rating != null ? Number(row.rating) : null;
      const nextTier = tierFromRating(ratingNum, row.tier as "S" | "A" | "B" | "C");
      if (Number(row.rank_order) === nextRank && row.tier === nextTier) return null;
      return sb
        .from("entries")
        .update({ rank_order: nextRank, tier: nextTier, updated_at: new Date().toISOString() })
        .eq("id", Number(row.id));
    })
    .filter(Boolean);

  if (updates.length > 0) {
    await Promise.all(updates);
  }
}

async function createEntry(req: Request) {
  await requireAdmin(req);
  const body = await parseJson<Record<string, unknown>>(req);
  const fields = parseEntryPayload(body);
  const sb = getSupabase(true);

  const { data: cat } = await sb
    .from("categories")
    .select("id")
    .eq("id", fields.category_id)
    .maybeSingle();
  if (!cat) throw new HttpError(404, "Category not found");

  const slug = await uniqueSlug(fields.title, async (candidate) => {
    const { data } = await sb.from("entries").select("id").eq("slug", candidate).maybeSingle();
    return Boolean(data);
  });

  const { data: saved, error } = await sb
    .from("entries")
    .insert({ ...fields, slug, rank_order: fields.rank_order ?? 999 })
    .select("id, slug")
    .single();

  if (error) throw new Error(error.message);
  await syncEntryTags(Number(saved.id), body.tags);
  await recalculateRanksByRating();
  return getEntryBySlug(saved.slug);
}

async function updateEntry(req: Request, id: number) {
  await requireAdmin(req);
  const body = await parseJson<Record<string, unknown>>(req);
  const fields = parseEntryPayload(body);
  const sb = getSupabase(true);

  const { data: current, error: fetchErr } = await sb
    .from("entries")
    .select("id, title, slug, rank_order")
    .eq("id", id)
    .maybeSingle();
  if (fetchErr) {
    console.error("Supabase error in updateEntry:", fetchErr);
    throw new HttpError(502, `Supabase auth/query failed: ${fetchErr.message} (check SUPABASE_SERVICE_ROLE_KEY in Vercel)`);
  }
  if (!current) throw new HttpError(404, "Entry not found");

  let slug = current.slug as string;
  if (current.title.toLowerCase() !== fields.title.toLowerCase()) {
    slug = await uniqueSlug(fields.title, async (candidate) => {
      const { data } = await sb
        .from("entries")
        .select("id")
        .eq("slug", candidate)
        .neq("id", id)
        .maybeSingle();
      return Boolean(data);
    });
  }

  const { error } = await sb
    .from("entries")
    .update({
      ...fields,
      slug,
      rank_order: fields.rank_order ?? current.rank_order,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) throw new Error(error.message);
  await syncEntryTags(id, body.tags);
  await recalculateRanksByRating();
  return getEntryBySlug(slug);
}

async function patchEntryRating(req: Request, id: number) {
  await requireAdmin(req);
  const body = await parseJson<{ rating?: number | string | null }>(req);
  const rating = normalizeRating(body.rating);
  if (rating === null) {
    throw new HttpError(400, "Please provide a valid rating between 0 and 10 (or 0 and 100).");
  }

  const sb = getSupabase(true);
  const { data: current, error: fetchErr } = await sb
    .from("entries")
    .select("id, slug")
    .eq("id", id)
    .maybeSingle();
  if (fetchErr) {
    console.error("Supabase error in patchEntryRating:", fetchErr);
    throw new HttpError(502, `Supabase auth/query failed: ${fetchErr.message} (check SUPABASE_SERVICE_ROLE_KEY in Vercel)`);
  }
  if (!current) throw new HttpError(404, "Entry not found");

  const tier = tierFromRating(rating);
  const { error } = await sb
    .from("entries")
    .update({ rating, tier, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw new Error(error.message);

  await recalculateRanksByRating();
  return getEntryBySlug(current.slug);
}

async function deleteEntry(req: Request, id: number) {
  await requireAdmin(req);
  const sb = getSupabase(true);
  const { data: existing, error: fetchErr } = await sb.from("entries").select("id").eq("id", id).maybeSingle();
  if (fetchErr) {
    console.error("Supabase error in deleteEntry:", fetchErr);
    throw new HttpError(502, `Supabase auth/query failed: ${fetchErr.message} (check SUPABASE_SERVICE_ROLE_KEY in Vercel)`);
  }
  if (!existing) throw new HttpError(404, "Entry not found");

  const { error } = await sb.from("entries").delete().eq("id", id);
  if (error) throw new Error(error.message);
  await recalculateRanksByRating();
}

async function reorderEntries(req: Request) {
  await requireAdmin(req);
  const body = await parseJson<{ items?: Array<{ id: number; rankOrder: number }> }>(req);
  const items = body.items ?? [];
  const sb = getSupabase();

  await Promise.all(
    items.map(async (item) => {
      const { error } = await sb
        .from("entries")
        .update({ rank_order: Number(item.rankOrder), updated_at: new Date().toISOString() })
        .eq("id", Number(item.id));
      if (error) throw new Error(error.message);
    }),
  );
}

/* ─── Uploads (Supabase Storage) ────────────────────────────────────────── */

async function uploadImage(req: Request) {
  await requireAdmin(req);
  const formData = await req.formData();
  const file = formData.get("file");

  if (!(file instanceof File) || file.size === 0) {
    throw new HttpError(400, "Please select an image file to upload.");
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new HttpError(413, "Image exceeds maximum allowed size of 4.5 MB.");
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const format = detectImageFormat(bytes);
  if (!format) {
    throw new HttpError(400, "Only PNG, JPEG, WebP, and GIF images are allowed.");
  }

  const filename = `${randomUUID()}.${format.ext}`;
  const bucket = getStorageBucket();
  const sb = getSupabase(true);

  const { error } = await sb.storage.from(bucket).upload(filename, bytes, {
    contentType: format.mime,
    upsert: true,
  });
  if (error) {
    console.error("Supabase Storage upload failed:", error);
    throw new HttpError(500, "Failed to upload image to Supabase Storage.");
  }

  const { data: pub } = sb.storage.from(bucket).getPublicUrl(filename);
  return {
    filename,
    url: pub.publicUrl,
    contentType: format.mime,
    size: bytes.byteLength,
  };
}

/* ─── Auth ──────────────────────────────────────────────────────────────── */

async function handleLogin(req: Request) {
  const body = await parseJson<{ username?: string; password?: string }>(req);
  const user = verifyAdminCredentials(String(body.username ?? ""), String(body.password ?? ""));
  if (!user) throw new HttpError(401, "Invalid username or password");

  const token = await signAdminToken(user);
  return {
    token,
    expiresIn: getJwtExpirySeconds(),
    user,
  };
}

/* ─── Router ────────────────────────────────────────────────────────────── */

function normalizeApiPath(pathname: string): string {
  // Strip leading /api or /api/index
  const stripped = pathname.replace(/^\/api(?:\/index)?/, "");
  return stripped.replace(/\/+$/, "") || "/";
}

async function handleRequest(req: Request): Promise<Response> {
  try {
    const url = new URL(req.url);
    const route = normalizeApiPath(url.pathname);
    const method = req.method.toUpperCase();

    if (method === "OPTIONS") {
      return new Response(null, { status: 204 });
    }

    // Health
    if (method === "GET" && route === "/health") {
      return jsonResponse({
        status: "ok",
        runtime: "vercel-sin1",
        database: "supabase",
        storage: "supabase",
        timestamp: new Date().toISOString(),
      });
    }

    // Auth
    if (method === "POST" && route === "/auth/login") {
      return jsonResponse(await handleLogin(req));
    }
    if (method === "GET" && route === "/auth/me") {
      const user = await verifyBearerToken(req);
      if (!user) throw new HttpError(401, "Authentication required");
      return jsonResponse(user);
    }

    // Site
    if (route === "/site") {
      if (method === "GET") return jsonResponse(await getSite());
      if (method === "PUT") return jsonResponse(await updateSite(req));
    }

    // Categories
    if (route === "/categories") {
      if (method === "GET") return jsonResponse(await getCategories());
      if (method === "POST") return jsonResponse(await createCategory(req), 201);
    }
    if (method === "PATCH" && route === "/categories/reorder") {
      return jsonResponse(await reorderCategories(req));
    }
    const catIdMatch = route.match(/^\/categories\/(\d+)$/);
    if (catIdMatch) {
      const id = Number(catIdMatch[1]);
      if (method === "PUT") return jsonResponse(await updateCategory(req, id));
      if (method === "DELETE") {
        await deleteCategory(req, id);
        return new Response(null, { status: 204 });
      }
    }

    // Entries
    if (route === "/entries") {
      if (method === "GET") return jsonResponse(await listEntries(url));
      if (method === "POST") return jsonResponse(await createEntry(req), 201);
    }
    if (method === "PATCH" && route === "/entries/reorder") {
      await reorderEntries(req);
      return new Response(null, { status: 204 });
    }
    const entryRatingMatch = route.match(/^\/entries\/(\d+)\/rating$/);
    if (entryRatingMatch && method === "PATCH") {
      return jsonResponse(await patchEntryRating(req, Number(entryRatingMatch[1])));
    }
    const entryIdMatch = route.match(/^\/entries\/(\d+)$/);
    if (entryIdMatch && (method === "PUT" || method === "DELETE")) {
      const id = Number(entryIdMatch[1]);
      if (method === "PUT") return jsonResponse(await updateEntry(req, id));
      await deleteEntry(req, id);
      return new Response(null, { status: 204 });
    }
    const entrySlugMatch = route.match(/^\/entries\/([^/]+)$/);
    if (entrySlugMatch && method === "GET") {
      const slug = decodeURIComponent(entrySlugMatch[1]);
      return jsonResponse(await getEntryBySlug(slug));
    }

    // Uploads
    if (method === "POST" && route === "/uploads") {
      return jsonResponse(await uploadImage(req));
    }

    return errorResponse(404, "Endpoint not found");
  } catch (err) {
    if (err instanceof HttpError) {
      return errorResponse(err.status, err.message, err.fieldErrors);
    }
    console.error("Unhandled Vercel API error:", err);
    return errorResponse(500, "An unexpected error occurred");
  }
}

export async function GET(req: Request) {
  return handleRequest(req);
}
export async function POST(req: Request) {
  return handleRequest(req);
}
export async function PUT(req: Request) {
  return handleRequest(req);
}
export async function PATCH(req: Request) {
  return handleRequest(req);
}
export async function DELETE(req: Request) {
  return handleRequest(req);
}
export async function OPTIONS(req: Request) {
  return handleRequest(req);
}
