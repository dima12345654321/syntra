// Vercel serverless function: receives the contact form and forwards it to Telegram.
// Required env vars (Vercel → Project → Settings → Environment Variables):
//   TELEGRAM_BOT_TOKEN — token from @BotFather
//   TELEGRAM_CHAT_ID   — chat that receives leads (your user id or a group id)

const MAX = { name: 80, contact: 80, message: 1000, task: 40, tasks: 6 };
const ALLOWED_TASKS = new Set(['Заявки и CRM', 'Telegram-бот', 'Документы', 'Отчёты', 'Склад', 'Пока не знаю']);

// best-effort per-instance rate limit (serverless instances are short-lived, so this only stops bursts)
const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 5;
}

function str(v, max) {
  return typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').trim().slice(0, max) : '';
}

async function readJson(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body);
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > 16 * 1024) throw new Error('too large');
    chunks.push(c);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false });
  }

  // only accept requests sent by our own page
  const origin = req.headers.origin;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  if (origin) {
    let originHost = '';
    try { originHost = new URL(origin).host; } catch (_) { /* invalid */ }
    if (originHost !== host) return res.status(403).json({ ok: false });
  }
  if (!String(req.headers['content-type'] || '').includes('application/json')) {
    return res.status(415).json({ ok: false });
  }

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (limited(ip)) return res.status(429).json({ ok: false });

  let body;
  try { body = await readJson(req); } catch (_) { return res.status(400).json({ ok: false }); }
  if (!body || typeof body !== 'object') return res.status(400).json({ ok: false });

  if (str(body.website, 200)) return res.status(200).json({ ok: true }); // honeypot: pretend success

  const name = str(body.name, MAX.name);
  const contact = str(body.contact, MAX.contact);
  const message = str(body.message, MAX.message);
  const tasks = (Array.isArray(body.tasks) ? body.tasks : [])
    .slice(0, MAX.tasks)
    .map((t) => str(t, MAX.task))
    .filter((t) => ALLOWED_TASKS.has(t));

  if (name.length < 2 || contact.length < 5) return res.status(422).json({ ok: false });

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return res.status(503).json({ ok: false });

  // plain text (no parse_mode), so user input can't inject formatting or links
  const text = [
    'Новая заявка с сайта SYNTRA',
    '',
    `Имя: ${name}`,
    `Контакт: ${contact}`,
    tasks.length ? `Задачи: ${tasks.join(', ')}` : null,
    message ? `\nСообщение:\n${message}` : null,
  ].filter((l) => l !== null).join('\n');

  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) return res.status(502).json({ ok: false });
    return res.status(200).json({ ok: true });
  } catch (_) {
    return res.status(502).json({ ok: false });
  }
};
