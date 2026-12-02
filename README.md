# Aether Stays

A Nigeria-ready shortlet booking website for Lagos and Abuja. It is a **portfolio project** by [Aether Timi](https://aether-timi-portfolio.vercel.app): the homes, hosts, reviews and prices are sample content, and nothing on the site can be booked for real.

Built with plain HTML, CSS and JavaScript. There is no build step and no framework, so it opens in any browser and deploys to any static host (Vercel, Netlify, GitHub Pages).

## What it shows

- **Booking on WhatsApp.** "Request to book" opens WhatsApp with the home, dates, guests, total and guest details already written out. Phone numbers are checked against Nigerian formats (`0803 123 4567`, `+234 803 123 4567`).
- **Formspree as well as WhatsApp.** When a Formspree form is connected, every booking request and host enquiry is also sent to your email, with a spam trap, a sending/sent/failed message and a retry button. WhatsApp still opens either way.
- **Naira pricing with the fees up front.** Nightly rate, cleaning and a refundable caution are added up before the guest reserves.
- **Power and wifi on every card.** "Must have" filters for 24-hour light or inverter, fibre wifi, pool, estate security and parking, because these are the first questions Nigerian guests ask.
- **Search and filters.** Area search, dates, guests, kind of place, price slider and sorting, with a friendly empty state that links to WhatsApp.
- **Light and dark mode.** A header toggle that follows the device by default, remembers the choice and avoids a flash on load.
- **Saved homes** kept in the browser, a share-on-WhatsApp link on each home, a photo lightbox, and an FAQ.
- **Built for phones and slow data.** Responsive layout, right-sized images, lazy loading, plain-tile fallbacks for photos that fail, and a site that keeps working when browser storage is blocked.
- **Accessible.** Keyboard-friendly booking dialog with a focus trap, labelled controls, visible focus, reduced-motion support and checked colour contrast in both themes.

## Brand

The monogram and logo system were designed for Aether Stays (gold on charcoal, a double ring with an A, a star and a flowing S). The SVG files are in [`assets/`](assets): full gold, dark and light versions, plus a simplified small-size version used for the header, footer and favicon.

## Run it

Open `index.html` in a browser, or serve the folder:

```bash
npx serve .
# or
python3 -m http.server 8000
```

## Make it your own

Everything you are likely to change sits in two places.

**`js/app.js`, the `SITE` block at the top**

| Setting | What it does |
| --- | --- |
| `whatsapp` | WhatsApp number in international format, digits only (`234` plus the number without the leading `0`). |
| `bank`, `payLink` | Optional bank account or Paystack/Flutterwave link shown after a booking request. |
| `formspree` | Your Formspree form ID (the part after `/f/`) or the full endpoint URL. Blank means WhatsApp only. |
| `demo` | `true` shows the demo bar and demo wording. Set it to `false` for a real business. |
| `builder` | The credit links in the demo bar and footer. |

### Connect Formspree

1. Create a free account at [formspree.io](https://formspree.io) and choose **New form**.
2. Copy the form endpoint, for example `https://formspree.io/f/xyzabcde`.
3. Paste the ID (`xyzabcde`) into `formspree` in the `SITE` block and redeploy.
4. Send a test booking. The first submission may ask you to confirm your email in Formspree.

Booking requests and host enquiries arrive with a clear subject (for example `New booking request AE-K4821: Banana Crest`). If the guest gives an email, it is sent as the `email` field so you can reply from Formspree. Only the form ID is in the page, which is how Formspree is designed to be used from static sites; limit allowed domains in the form's settings if you want.

**`js/data.js`** holds the homes: price, cleaning fee, caution, amenities, host, reviews and photos. Add or edit entries and the site updates.

## Project structure

```
index.html        page shell and meta tags
css/styles.css    design tokens, light and dark themes, layout
js/data.js        the sample homes
js/app.js         routing, filters, booking flow, theme, WhatsApp links
assets/           monogram SVGs and the touch icon
favicon.svg       browser-tab icon
```

## Credits

- Photos are free-to-use stock images from [Unsplash](https://unsplash.com).
- Fonts are Fraunces and Outfit from Google Fonts.
- The WhatsApp glyph is the WhatsApp brand mark and belongs to WhatsApp LLC.

## Notes

This is a demo, so there is no server: availability is not checked, saved homes live in the browser's local storage, and a booking request is a WhatsApp message plus, if you connect Formspree, an email to you. Turning it into a real service would need a backend for availability and payments.
