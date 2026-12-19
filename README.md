# Horizon Root Odyssey — company site

The public site at <https://horizonrootodyssey.github.io/>. Plain HTML, one CSS
file, one small JS file. No framework, no build step, no external requests, no
cookies, no analytics. It works from disk.

## Pages

| File | URL | What it holds |
|---|---|---|
| `index.html` | `/` | Home: hero, the tagline, three things we work on, the Oasis product block with the terminal demo, and the waitlist form |
| `oasis.html` | `/oasis.html` | The product page: problem, how it works, what it can do, what it cannot do, what comes next |
| `install.html` | `/install.html` | Get started: the two install commands with copy buttons, prerequisites, what the installer does, and the alpha warning |
| `changelog.html` | `/changelog.html` | What changed in Oasis 1.0.0-alpha.1, and what the alpha does not promise |
| `research.html` | `/research.html` | How we work: four rules, the build loop, what is public |
| `writing.html` | `/writing.html` | Cards for each dev.to post, with title, date and summary |
| `contact.html` | `/contact.html` | Email and the four official accounts |
| `waitlist.html` | `/waitlist.html` | The waitlist form on its own page |
| `404.html` | `/404.html` | Shown by GitHub Pages for an address that does not exist: one sentence and a button home |
| `notes/oasis-1-0-0-alpha-1-work-notes.html` | `/notes/oasis-1-0-0-alpha-1-work-notes.html` | Internal work notes on the alpha release. Not in the menu, not in the sitemap, `noindex` in the meta tag and `Disallow: /notes/` in `robots.txt`. Share it as a direct link only |

Old links keep working: the front page is still `/`, and `styles.css` and
`main.js` keep their names. `sitemap.xml`, `robots.txt` and `assets/` are new.

## Navigation

Under 40rem the header shows the wordmark and one menu button. The button is a
`<details>` element, so it opens with no script and works with a keyboard. The
full row of links appears at 40rem and wider. The menu button and every link are
at least 44 px tall.

Every page links to the others in the body, not only in the header: Oasis points
to the research page and the writing page, writing and research point back to
Oasis.

Install and Changelog are in the footer list of every page, not in the top menu.
That keeps the top row at one line on a tablet. Oasis and the home page link to
both pages in the body.

## Preview locally

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Serve the folder; do not open the files
directly if you want to check the form, because a `file://` page cannot post to
FormSubmit.

## Deploy

The site is the repository root, served by GitHub Pages from `main`.

1. Commit and push to `main`.
2. GitHub Pages rebuilds on its own, usually in under a minute.
3. Check <https://horizonrootodyssey.github.io/>.

`.nojekyll` stops Jekyll from processing the files, so they are served exactly
as they are. The `server/` folder is published as plain files too; it holds no
secrets. If you would rather not publish it, move it to another repository.

No other service is needed. There is no paid plan in use.

## The waitlist form

The form posts to FormSubmit, which relays each address to the HRO inbox. Keep
`name="email"` on the input and keep the hidden `_subject`, `_template`,
`_captcha` and `_url` fields.

`main.js` catches the submit and posts to the FormSubmit AJAX address, so the
visitor stays on the page and reads the result in `.form-status`. With
JavaScript off, the plain POST works and FormSubmit shows its own page.

Two pages hold a form: `index.html` and `waitlist.html`. The handler finds every
`.waitlist-form`, so more than one form per page is fine. Each form needs its own
`id` on the email input and its own `for` on the label.

## Change the writing page

Posts are written by hand as cards in `writing.html`. When a new post is
published, copy the newest card, change the date, the title, the address and the
summary, and move it above the older one. `sitemap.xml` does not list posts, so
nothing else changes.

Four cards are on the page. The newest one comes first, so add a new card at the
top of the list. Keep the date, the read time and two summary sentences in the
same shape as the other cards. The dev.to list of posts does not always show a
post that lives in the HRO organisation, so check the address itself before you
rely on the list.

The `404.html` page is not in `sitemap.xml`. GitHub Pages serves it for a wrong
address, and search engines should not index it.

## Assets

`assets/` holds the logo and the social image, all made from the HRO logo:

- `favicon-32.png`, `favicon-192.png` — browser tab and Android
- `apple-touch-icon.png` (180 px) — iOS home screen
- `logo-64.png` — the mark in the header
- `logo.png` (512 px) — the mark at full size
- `og.png` (1200×630) — the image shown when a page is shared

Every page points at `og.png` with `og:image` and a summary card. Keep the file
size low; the whole site is well under 1 MB.

## The install page and the copy buttons

`install.html` shows two commands: one for Linux, macOS and Termux, one for
Windows PowerShell. Each sits in a `.cmd` block with a button that carries
`data-copy="ID"`, where `ID` is the `id` of the `<code>` element that holds the
text. `main.js` fills the button and the `.copy-status` line.

The buttons start with `hidden`. Without JavaScript they never show, and the
command is still there to select by hand.

The two install scripts are hosted outside this repository
(`u.pone.rs`). If the owner moves them, change the two lines in
`install.html` and the names in this section.

## Internal notes

`notes/oasis-1-0-0-alpha-1-work-notes.html` is an internal article. It has
`<meta name="robots" content="noindex, nofollow">`, it is listed nowhere, and
`robots.txt` disallows `/notes/`. Do not add it to the menu or the sitemap.
Relative links in that folder need `../`.

## The API folder

`server/` holds a small Node API for the waitlist and for contact messages. It
is ready but **not deployed**, and the site does not use it. Read
`server/README.md` for the routes, the settings, and the steps for Railway and
Cloudflare Workers. No paid service is needed for the site as it stands.

## Check before you push

```bash
python3 -m http.server 8000 &
curl -sSI http://localhost:8000/ | head -1
curl -sS http://localhost:8000/sitemap.xml | head -3
```

Open each page and look for: the header stays on one line at 360 px, no
horizontal scrollbar, the form accepts an address, and every link opens.

## Known gaps

- The demo GIF slot on the home page is empty until a recording exists. The
  empty slot is hidden with `:empty`.
- The contact page gives an email address only. There is no contact form on the
  site, because the API is not deployed.
- The terminal demo on the home page now starts with the alpha install command
  and shows version 1.0.0-alpha.1. The output lines are static text.
- The changelog starts with 1.0.0-alpha.1 and names 0.12.0 as the version before
  it. Older entries are not listed.
- The install page depends on files on `u.pone.rs`: the two install scripts,
  the tarball and `release.json`. When those files move, the page must change
  with them.
