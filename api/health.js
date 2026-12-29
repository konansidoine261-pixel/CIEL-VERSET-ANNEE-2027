import { db, campaignId, fail } from './_lib.js';

export default async function handler(req, res) {
  try {
    const id = await campaignId();
    const { rows } = await db().query(
      `select c.status,
              (select count(*) from public.bible_verses where is_enabled)::int as total,
              (select count(*) from public.verse_assignments where campaign_id = c.id)::int as used
         from public.campaigns c where c.id = $1`, [id]);
    res.status(200).json({ ok: true, ...rows[0] });
  } catch (e) { fail(res, e); }
}
