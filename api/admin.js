import { db, campaignId, rateLimited, isAdmin, fail, body } from './_lib.js';

const THEMES = ['élargissement','multiplication','fécondité','portes ouvertes','croissance','renouveau','audace','victoire','faveur','bénédiction','provision'];

export default async function handler(req, res) {
  if (rateLimited(req, 60)) return res.status(429).json({ error: 'RATE_LIMITED' });
  if (!process.env.ADMIN_PASSWORD) return res.status(503).json({ error: 'NOT_CONFIGURED' });
  if (!isAdmin(req)) return res.status(401).json({ error: 'UNAUTHORIZED' });
  try {
    const id = await campaignId();
    const q = (sql, p) => db().query(sql, p).then(r => r.rows);

    if (req.method === 'GET') {
      const [camp, catalog, participants, assignments, log] = await Promise.all([
        q('select status from public.campaigns where id = $1', [id]),
        q(`select id, book_code, book_name, chapter, verse_number, verse_text, theme, bible_translation, is_enabled
             from public.bible_verses order by ord`),
        q(`select id, full_name, phone_number, communication_consent, created_at
             from public.participants where campaign_id = $1 order by created_at`, [id]),
        q(`select id, participant_id, verse_id, assigned_at
             from public.verse_assignments where campaign_id = $1 order by assigned_at`, [id]),
        q('select at, action, coalesce(detail, \'\') as detail from public.audit_log order by id desc limit 100'),
      ]);
      return res.status(200).json({ status: camp[0].status, catalog, participants, assignments, log });
    }

    if (req.method !== 'POST') return res.status(405).json({ error: 'METHOD' });
    const b = body(req);

    if (b.action === 'status') {
      const rows = await q(`update public.campaigns set status = case when status = 'active' then 'paused' else 'active' end
                             where id = $1 returning status`, [id]);
      await q('insert into public.audit_log(action, detail) values ($1,$2)',
        ['CAMPAGNE', rows[0].status === 'active' ? 'tirages rouverts' : 'tirages suspendus']);
      return res.status(200).json({ status: rows[0].status });
    }

    if (b.action === 'toggle') {
      const rows = await q('update public.bible_verses set is_enabled = not is_enabled where id = $1 returning book_name, chapter, verse_number, is_enabled', [b.id]);
      if (!rows[0]) return res.status(404).json({ error: 'NOT_FOUND' });
      const v = rows[0];
      await q('insert into public.audit_log(action, detail) values ($1,$2)',
        ['CATALOGUE', `${v.book_name} ${v.chapter}:${v.verse_number} ${v.is_enabled ? 'activé' : 'désactivé'}`]);
      return res.status(200).json({ ok: true });
    }

    if (b.action === 'import') {
      const items = Array.isArray(b.items) ? b.items.slice(0, 2000) : [];
      let added = 0, duplicates = 0, invalid = 0;
      for (const it of items) {
        const v = {
          code: String(it.book_code || '').trim().toUpperCase().slice(0, 8),
          name: String(it.book_name || '').trim().slice(0, 40),
          ch: parseInt(it.chapter, 10), vn: parseInt(it.verse_number, 10),
          text: String(it.verse_text || '').trim().slice(0, 1200),
          theme: THEMES.includes(String(it.theme || '').trim().toLowerCase()) ? String(it.theme).trim().toLowerCase() : 'élargissement',
        };
        if (!v.code || !v.name || !(v.ch > 0) || !(v.vn > 0) || v.text.length < 5) { invalid++; continue; }
        const r = await q(`insert into public.bible_verses (book_code, book_name, chapter, verse_number, verse_text, theme)
                           values ($1,$2,$3,$4,$5,$6) on conflict (book_code, chapter, verse_number) do nothing returning id`,
          [v.code, v.name, v.ch, v.vn, v.text, v.theme]);
        r.length ? added++ : duplicates++;
      }
      if (added) await q('insert into public.audit_log(action, detail) values ($1,$2)', ['IMPORT', `${added} verset(s) ajouté(s)`]);
      return res.status(200).json({ added, duplicates, invalid });
    }

    return res.status(400).json({ error: 'UNKNOWN_ACTION' });
  } catch (e) { fail(res, e); }
}
