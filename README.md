# Noman Hussain portfolio

HTML, CSS and JavaScript with no build step. One server function (`api/contact.js`) sends the contact requests by SMTP.

## Run it locally

Needs Node.js 22 or newer.

```
npm install
npm start
```

Then visit http://localhost:3000. This also runs the contact function, using the values in `.env`. VS Code Live Server shows the pages but cannot send mail.

## Files

| File | What it holds |
|---|---|
| `index.html` | All page content, including the project case studies |
| `assets/css/portfolio.css` | Colours, type, components and responsive rules |
| `assets/js/config.js` | CV path, contact endpoint and contact email (public) |
| `api/contact.js` | Validates a contact request and emails it |
| `.env` | Your mail settings (not in Git; `.env.example` is the blank copy) |
| `scripts/dev.mjs` | Local test server |
| `assets/js/portfolio.js` | Navigation, animation, hero map, case studies, CV buttons |
| `assets/js/contact-journey.js` | The three-step contact flow |
| `assets/img/` | Icon, social preview image and stack logos |

## Setup

### Email (SMTP)

Fill in `.env`:

| Name | Value |
|---|---|
| `SMTP_HOST` | `smtp.gmail.com` |
| `SMTP_PORT` | `465` |
| `SMTP_USER` | Your Gmail address |
| `SMTP_PASS` | A Google App Password, without spaces |
| `CONTACT_TO` | Where requests arrive; empty means `SMTP_USER` |

To create an App Password, turn on 2-Step Verification in your Google Account, then search the account settings for "App passwords". Never commit `.env` or paste the password into a file that is in Git.

Run `npm start`, send a request from the page and check your inbox. If it fails, the terminal shows why; code `EAUTH` means the address or App Password is wrong.

### CV

1. Save the PDF as `assets/cv/Noman-Hussain-CV.pdf`.
2. In `assets/js/config.js`, set `cvFile: 'assets/cv/Noman-Hussain-CV.pdf'`.

The buttons then change from "Request CV" to "Download CV".

## Deploy

The email function needs a host that runs server code.

### Vercel

1. Import the GitHub repository at https://vercel.com/new and keep the framework preset as **Other**.
2. Under **Settings > Environment Variables**, add the five names from `.env` with your values.
3. Deploy (redeploy if you add the variables afterwards), then send a test request.

This uses `api/contact.js`, Vercel's own function format.

### Netlify

Netlify doesn't run `api/contact.js` as-is (it isn't Netlify's function format, and
nothing tells Netlify to treat it as a function - it 404s as a plain path).
Instead, `netlify/functions/contact.mjs` is the same logic adapted to Netlify's
function shape, and `netlify.toml` rewrites `/api/contact` to it so the front end
doesn't need to change.

1. Import the GitHub repository as a new Netlify site (no special build command needed).
2. Under **Site configuration > Environment variables**, add the same five names from `.env` with your values.
3. Deploy (redeploy if you add the variables afterwards), then send a test request.
4. If it still fails, check **Functions** in the Netlify dashboard for the `contact` function's logs - the `console.error` lines there say why (missing env var, `EAUTH` for a bad address/App Password, etc.).

GitHub Pages can show the site but cannot send the contact requests.

Once you know the address, edit the `<head>` of `index.html`:

```html
<link rel="canonical" href="https://your-address/">
<meta property="og:url" content="https://your-address/">
<meta property="og:image" content="https://your-address/assets/img/og-image.png">
```

Social previews need the full image address.

## Still to add

- CV (PDF)
- Company name and employment type for the Salesforce Developer and Web Developer roles
- Project screenshots, GitHub or live links, and measured results
- Certifications, if any
