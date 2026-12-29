import { db, campaignId, rateLimited, cleanName, validPhone, fail, onlyPost, body } from './_lib.js';

export default async function handler(req, res) {
  if (!onlyPost(req, res)) return;
  if (rateLimited(req, 10)) return res.status(429).json({ error: 'RATE_LIMITED' });
  const b = body(req);
  const phone = String(b.phone || '');
  if (!validPhone(phone)) return res.status(400).json({ error: 'INVALID_PHONE' });
  try {
    const id = await campaignId();
    const { rows } = await db().query('select public.rename_participant($1,$2,$3,$4) as r',
      [id, phone, cleanName(b.current_name), cleanName(b.new_name)]);
    res.status(200).json(rows[0].r);
  } catch (e) { fail(res, e); }
}
