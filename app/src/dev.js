// Development-only web trigger: runs one labelled eval case through the real extraction pipeline.
// Guarded by the ARRIVALS_DEV_TOKEN variable; not part of the production manifest.
import { readReply } from './llm.js';

const json = (statusCode, body) => ({ statusCode, headers: { 'Content-Type': ['application/json'] }, body: JSON.stringify(body) });

export const evalCase = async (req) => {
  const token = req?.headers?.['x-arrivals-dev-token']?.[0];
  if (!process.env.ARRIVALS_DEV_TOKEN || token !== process.env.ARRIVALS_DEV_TOKEN) return json(403, { error: 'forbidden' });
  let body;
  try { body = JSON.parse(req.body || '{}'); } catch { return json(400, { error: 'bad json' }); }
  const c = body.case;
  if (!c?.po?.lines) return json(400, { error: 'case missing' });
  const input = {
    today: c.today,
    locale: c.locale,
    asked: c.asked,
    supplierName: c.supplierName || 'the supplier',
    po: { number: c.po.number, orderDate: c.po.orderDate, lines: c.po.lines.map((l) => ({ ...l, received: 0 })) },
    text: c.text,
  };
  const r = await readReply(input, { model: body.model });
  return json(200, { id: c.id, result: r.result, raw: r.raw, usage: r.usage, ms: r.ms, attempts: r.attempts, error: r.error || null });
};
