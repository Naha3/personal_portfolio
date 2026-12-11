# Noman Hussain portfolio

A static site: HTML, CSS and JavaScript with no build step and no dependencies to install.

## Run it locally

Open `index.html` with VS Code Live Server, or from this folder run:

```
python -m http.server 8000
```

Then visit http://localhost:8000.

## Files

| File | What it holds |
|---|---|
| `index.html` | All page content, including the project case studies |
| `assets/css/portfolio.css` | Colours, type, components and responsive rules |
| `assets/js/config.js` | CV path, contact endpoint and contact email |
| `assets/js/portfolio.js` | Navigation, animation, hero map, case studies, CV buttons |
| `assets/js/contact-journey.js` | The three-step contact flow |
| `assets/img/` | Icon, social preview image and stack logos |

## Setup

### Contact requests

Requests are emailed through [FormSubmit](https://formsubmit.co). There are no environment variables; the settings are in `assets/js/config.js`, which is public.

1. Deploy the site (FormSubmit does not accept pages opened straight from disk).
2. Send one test request. FormSubmit emails an activation link to `contactEmail`.
3. Click the link, then send a second test and check that it arrives.

To use another service, point `contactEndpoint` at a URL that accepts a form `POST` and answers with JSON `{"success": "true"}`.

### CV

1. Save the PDF as `assets/cv/Noman-Hussain-CV.pdf`.
2. In `assets/js/config.js`, set `cvFile: 'assets/cv/Noman-Hussain-CV.pdf'`.

The buttons then change from "Request CV" to "Download CV".

## Deploy

Upload the folder to any static host. For GitHub Pages: repository **Settings > Pages > Deploy from a branch > main, / (root)**.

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
