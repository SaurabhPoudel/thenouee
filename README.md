# Nouée website

The website for thenouee.com: one page in React, Tailwind CSS and Three.js.

    npm install
    npm run dev      # work on it locally
    npm run build    # writes the website to dist/
    npm run preview  # serves dist/ on localhost:4173
    npm test -- desktop|tablet|phone   # walks through the preview in a browser; needs CHROME_PATH

## Hosting

Any static host works. Build command `npm run build`, output folder `dist`, Node 22 or later. On Netlify, `netlify.toml` sets all of this and Netlify Forms receives the forms. Turn on form detection under Forms, then add an email notification.

## Settings, in `src/config/site.ts`

- `brandName` and `brandLine`: the name and tagline. The logo is drawn in `src/components/Logo.tsx`.
- `email`: where enquiries go.
- `offices`: address, phone and email of each office. An office shows once it has one of them.
- `formEndpoint`: only for hosts other than Netlify, the URL of a form service that accepts a multipart POST. Without a form service, visitors send the finished request from their own email.
- `swatchKits.showDispatch`: shows or hides the dispatch note in the swatch kit form.

## Prices

The page shows one price: the estimated retail guide, to the nearest 50. `src/config/guide-prices.ts` holds the rounded guide rates and exchange rates. Anyone can read these in the built page, so keep anything private out of this repository. The exchange rates are fixed on the date in the file, so update them regularly.

## Where things are

- `src/config/catalogue.ts`: designs, colourways, sizes and the gallery pieces
- `src/lib/art.ts`: lays a drawing out knot by knot for any size and colourway
- `src/scene`: the 3D rug, lighting, and the camera matched to the room picture
- `src/sections`, `src/components`: the page

The room pictures are digital visualisations. The footer says so.
