const __memoryStores = new Map();

function getStore({ name }) {
  if (!__memoryStores.has(name)) {
    __memoryStores.set(name, new Map());
  }
  const map = __memoryStores.get(name);
  return {
    async list() {
      return { blobs: Array.from(map.keys(), (key) => ({ key })) };
    },
    async get(key) {
      return map.has(key) ? structuredClone(map.get(key)) : null;
    },
    async setJSON(key, value) {
      map.set(key, structuredClone(value));
    },
    async delete(key) {
      map.delete(key);
    },
  };
}

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;

function validateDeck(deck) {
  if (!deck || typeof deck.title !== 'string' || !deck.title.trim()) return null;
  if (!Array.isArray(deck.items) || deck.items.length === 0 || deck.items.length > 2000) return null;
  const items = deck.items
    .filter((it) => it && typeof it.vi === 'string' && it.vi && typeof it.en === 'string' && it.en)
    .map((it, index) => ({
      id: typeof it.id === 'string' && it.id ? it.id : `row-${index + 1}`,
      vi: String(it.vi),
      en: String(it.en),
      pos: typeof it.pos === 'string' ? it.pos : undefined,
      ipa: typeof it.ipa === 'string' ? it.ipa : undefined,
      example: typeof it.example === 'string' ? it.example : undefined,
      exampleVi: typeof it.exampleVi === 'string' ? it.exampleVi : undefined,
    }));
  if (items.length === 0) return null;
  return {
    id: deck.id,
    title: deck.title,
    subtitle:
      typeof deck.subtitle === 'string' && deck.subtitle
        ? deck.subtitle
        : `Bộ từ vựng · ${items.length} từ`,
    isCustom: true,
    grade: typeof deck.grade === 'string' && deck.grade ? deck.grade : undefined,
    items,
  };
}

export default async (req, context) => {
  const slug = context.params.slug;
  const store = getStore({ name: 'decks', consistency: 'strong' });

  if (!slug) {
    // GET /api/decks — danh sách toàn bộ bộ từ
    if (req.method !== 'GET') return json({ error: 'method not allowed' }, 405);
    const keys = await store.list();
    const decks = await Promise.all(keys.blobs.map((b) => store.get(b.key, { type: 'json' })));
    return json(decks.filter(Boolean));
  }

  if (!SLUG_RE.test(slug)) return json({ error: 'invalid slug' }, 400);

  if (req.method === 'GET') {
    const deck = await store.get(slug, { type: 'json' });
    return deck ? json(deck) : json({ error: 'not found' }, 404);
  }

  if (req.method === 'PUT' || req.method === 'POST') {
    const body = await req.text();
    if (body.length > 400_000) return json({ error: 'too large' }, 413);
    let parsed;
    try {
      parsed = JSON.parse(body);
    } catch {
      return json({ error: 'bad json' }, 400);
    }
    const deck = validateDeck(parsed);
    if (!deck) return json({ error: 'invalid deck' }, 400);
    deck.id = slug;
    const existing = await store.get(slug, { type: 'json' });
    deck.createdAt =
      existing && typeof existing.createdAt === 'string' ? existing.createdAt : new Date().toISOString();
    if (!(typeof deck.grade === 'string' && deck.grade) && existing && typeof existing.grade === 'string') {
      deck.grade = existing.grade;
    }
    deck.updatedAt = new Date().toISOString();
    await store.setJSON(slug, deck);
    return json(deck);
  }

  if (req.method === 'DELETE') {
    await store.delete(slug);
    return json({ ok: true });
  }

  return json({ error: 'method not allowed' }, 405);
};

export const config = { path: ['/api/decks/:slug', '/api/decks'] };
