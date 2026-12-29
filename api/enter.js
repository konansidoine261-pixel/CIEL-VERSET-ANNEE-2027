import { db, campaignId, rateLimited, cleanName, validPhone, fail, onlyPost, body } from './_lib.js';

export default async function handler(req, res) {
  if (!onlyPost(req, res)) return;
  if (rateLimited(req)) return res.status(429).json({ error: 'RATE_LIMITED' });
  const b = body(req);
  const name = cleanName(b.full_name), phone = String(b.phone || '');
  if (name.length < 3) return res.status(400).json({ error: 'NAME_REQUIRED' });
  if (!validPhone(phone)) return res.status(400).json({ error: 'INVALID_PHONE' });
  try {
    const id = await campaignId();
    const { rows } = await db().query('select public.enter_participant($1,$2,$3,$4) as r', [id, name, phone, !!b.consent]);
    res.status(200).json(rows[0].r);
  } catch (e) { fail(res, e); }
}
