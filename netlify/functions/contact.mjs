/**
 * POST /api/contact (rewritten by netlify.toml to /.netlify/functions/contact):
 * emails a contact request through SMTP.
 *
 * This is a Netlify Function (Node runtime), not a Netlify Edge Function,
 * because nodemailer needs a real TCP/SMTP socket, which only the Node
 * runtime provides. It runs on the server, so the SMTP password never
 * reaches the browser. It answers {"success":"true"} only after the mail
 * server has accepted the message.
 *
 * Same validation, rate-limiting and SMTP logic as api/contact.js (the
 * Vercel version of this function) - just adapted to Netlify's function
 * export shape. Keep the two in step if you change one.
 */
import nodemailer from 'nodemailer';

// keep these in step with the choices in assets/js/contact-journey.js and index.html
const CHOICES = {
  'Recruitment / Job Opportunity': ['Full-time Opportunity', 'Contract Position', 'Internship', 'Initial Discussion'],
  'Freelance Project': ['New Project', 'Existing Project', 'Technical Consultation'],
  'Technical Collaboration': ['Product Development', 'Technical Partnership', 'Knowledge Sharing'],
  'Something Else': ['A Question', 'Feedback', 'Another Topic']
};

const MAX_BYTES = 20000;
const WINDOW = 10 * 60 * 1000;
const LIMIT = 5;
// best effort only: each function instance counts separately
const recent = new Map();

function tooMany(ip) {
  const now = Date.now();
  const times = (recent.get(ip) || []).filter((t) => now - t < WINDOW);
  times.push(now);
  if (recent.size > 1000) recent.clear();
  recent.set(ip, times);
  return times.length > LIMIT;
}

const reply = (status, ok) => Response.json({ success: ok ? 'true' : 'false' }, { status });

const isEmail = (v) => /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]{2,}$/.test(v);
const isPhone = (v) => /^\+?\d{7,15}$/.test(v.replace(/[\s\-().]/g, ''));

export default async (request) => {
  if (request.method !== 'POST') return reply(405, false);

  // only accept requests made by pages on this same site
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== request.headers.get('host')) return reply(403, false);

  if (Number(request.headers.get('content-length')) > MAX_BYTES) return reply(413, false);

  let form;
  try {
    form = await request.formData();
  } catch {
    return reply(400, false);
  }

  const field = (name, max) => {
    const value = form.get(name);
    return typeof value === 'string' ? value.trim().slice(0, max) : '';
  };

  if (field('_honey', 100)) return reply(400, false);

  const topic = field('Topic', 60);
  const details = field('Details', 60);
  const email = field('email', 120);
  const phone = field('Phone', 40);

  if (!Object.hasOwn(CHOICES, topic) || !CHOICES[topic].includes(details)) return reply(400, false);
  if (!isEmail(email) && !isPhone(phone)) return reply(400, false);

  const ip = (
    request.headers.get('x-nf-client-connection-ip') ||
    request.headers.get('x-forwarded-for') ||
    'local'
  ).split(',')[0].trim();
  if (tooMany(ip)) return reply(429, false);

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, CONTACT_TO } = process.env;
  const missing = ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS'].filter((name) => !process.env[name]);
  if (missing.length) {
    console.error('Contact form is not configured. Missing: ' + missing.join(', '));
    return reply(500, false);
  }

  const port = Number(SMTP_PORT) || 465;
  const transport = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    requireTLS: port === 587,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000
  });

  const rows = [
    ['Topic', topic],
    ['Details', details],
    ['Email', isEmail(email) ? email : ''],
    ['Phone', isPhone(phone) ? phone : ''],
    ['Name', field('name', 80)],
    ['Company', field('Company', 80)],
    ['Note', field('Note', 1000)]
  ].filter((row) => row[1]);

  try {
    const info = await transport.sendMail({
      from: { name: 'Portfolio contact', address: SMTP_USER },
      to: CONTACT_TO || SMTP_USER,
      replyTo: isEmail(email) ? email : undefined,
      subject: 'Portfolio request: ' + topic,
      text: rows.map(([label, value]) => label + ': ' + value).join('\n')
    });
    if (!info.accepted.length) throw new Error('No recipient was accepted');
    return reply(200, true);
  } catch (error) {
    // the log helps you debug (check Netlify's function logs); the visitor only learns it failed
    console.error('Mail not sent:', error.code || '', error.responseCode || '', error.message);
    return reply(502, false);
  }
};
