# Artwork

## Annual wordmark and favicon

The shared logo in `components/Frame.tsx` pairs the turning page with a hand-lettered Hello. Change the visible year for each edition and keep the page, star and handwriting unchanged. The hand-drawn vector in `public/favicon.svg` is the master. Run `npm run icons` to regenerate its PNG, ICO and Apple touch variants. Commit the generated files with the master. The shared metadata in `app/layout.tsx` applies to every route.

## Photography

The built-in imagegen tool created the original artwork. The hero uses an optimised WebP photograph and a separate inline SVG paper fold. The six square photographs are cropped from a generated contact sheet. All artwork ships locally. No stock image service or user upload is required.

## public/prize-wheel.webp

Generated with the built-in image tool and compressed to a 900 px transparent WebP. The Play component repeats the right half of the dial so that each activity has two matching sectors. The icons, pointer and lettering are separate from the photograph.

A square, isolated photorealistic product photograph cutout of a beautiful vintage hand-built physical spinning prize wheel disc, viewed perfectly straight on, orthographic dead centre from directly above the circular face, no tilted perspective. Full perfectly round disc almost filling square with a thin transparent margin, no stand, no pointer, no base, no scene. Eight equal 45-degree radial sectors of smooth polished pastel enamel, each separated by slender raised champagne gold brass spokes. Sector centers at the four compass points and four diagonals. Wedges clockwise starting at twelve o'clock: soft lilac, pale honey gold, blush pink, mint turquoise, soft lilac, pale honey gold, blush pink, mint turquoise. The middle of the top lilac wedge points straight up to twelve o'clock. Keep the interiors of the enamel wedges completely blank for later overlay of game symbols. Substantial concentric antique polished brass outer rim with realistic glints, delicate milled knurling, tiny inset warm ivory pearl lights evenly spaced all along its circumference. Dark midnight plum enamel centre hub about 25 percent of wheel diameter bordered by raised polished golden brass rings, empty centre. Absolutely no labels, letters, numbers, icons, symbols, markings, text or logos anywhere. Believable materials, fine brushed metal detail, soft studio light and authentic highlights. Elegant heirloom object for a midnight party, refined and playful. No background shadow. Transparent background.

## public/tree.webp

Vertical 2:3 high-end editorial photograph to fill the LEFT margin of a warm ivory website. Extreme close crop of the RIGHT SIDE of a real, lush, luxurious indoor Christmas fir tree, branches entering from beyond the left edge, from top to bottom. Tree fills the left 45% at top and 75% at bottom, right side fades seamlessly into a plain, luminous warm white ivory background (#fcf9f2) with subtle golden bokeh. Beautifully lit soft dark olive evergreen needles with many glowing warm tiny fairy lights, a few exquisite large pale champagne gold ribbed glass ball ornaments, a glitter gold bauble, delicate ivory pearl ornaments staggered down the tree. A very photogenic gold ornament centrally placed among the branches. Photographic, tactile, dreamy shallow depth of field, soft bokeh circles, mixture of soft focus and crisp detail on the main ornament and nearby needles. Expensive understated holiday decor catalog, soft morning sunlight, bright highlights. No red, no presents, no text or frame, no room or floor, no top of tree visible.

## public/sky.webp

A luminous dreamy cinematic panoramic landscape painting of a dark luxurious midnight indigo purple night sky, thousands of tiny sparkling stars and a fine cloudy diagonal milky way of lilac stardust. Dramatic ethereal dimensional fluffy soft billowing lavender violet clouds along the bottom 20% of the frame lit by faint golden light along the edges. A slender bright pale gold crescent moon in the top right quadrant. Center mostly plain very dark midnight purple for text. Atmospheric, intricate, fine art, beautiful, sophisticated. No buildings, no people, no text. Wide 16:9.

## public/muse0.webp through public/muse5.webp

A contact sheet of exactly SIX beautiful editorial photographs full bleed joined edge to edge in an exact grid, THREE equal columns and TWO equal rows. Overall landscape 3:2 image, each photo square. Zero gutters, zero margins, no text anywhere. Cohesive dreamy analog film aesthetic with creamy whites, dusty rose, lilac, golden hour. Top left: quiet morning white bed with a cup of coffee and book crumpled linen sunlight. Top middle: closeup lush pastel pink peonies in a market. Top right: chic light filled minimalist studio oak desk, laptop open, notebook, glass vase and olive sprig. Bottom left: idyllic Amalfi coast seen from a terrace with blue sea and steep colorful Italian village. Bottom middle: two hands romantically clasping against a pink gold sunset over ocean. Bottom right: dreamy pastel purple clouds and very small crescent moon in dusk sky. Beautiful natural photography in each image, no words.

## Journey
The six Make a Wish photographs in `public/wishes/` are square WebP crops. All are used under the [Unsplash License](https://unsplash.com/license).

- More adventure by [Danka & Peter](https://unsplash.com/photos/person-at-peak-of-mountain-carrying-red-backpack-SoC1ex6sI4w)
- More connection by [Stacie Ong](https://unsplash.com/photos/a-group-of-young-men-sitting-around-a-picnic-table-zFlOVfhQkrk)
- More balance by [Daniel Miksha](https://unsplash.com/photos/a-lone-sailboat-glides-across-a-calm-blue-lake-XTB95uvm8is)
- Personal growth by [Vickee Poon](https://unsplash.com/photos/colorful-poppies-bloom-against-a-clear-blue-sky-6dsGUrJIkE0)
- More creativity by [Sebastian Monroy](https://unsplash.com/photos/hands-shaping-clay-bowl-on-wheel-KyECjOpLEZ4)
- More fun by [Arlind Photography](https://unsplash.com/photos/swing-ride-at-carnival-in-evening-JQ9GOoSI90g)

The image generation tool produced a square nine-photo sheet for the original journey. The locally optimised cells are muse6 through muse14 (mountains, friends, painting, shoreline, instant camera, disco ball, fern, reading nook and letter).

## New Year traditions

The interactive globe uses [Natural Earth land polygons at 1:110m](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/).

The generated transparent cutouts in `public/traditions.webp` form a four-by-four sprite sheet. The posters use live, selectable text over pastel backgrounds. The supplied grape poster informed the numbered fruit, scattered arrangement and red typography. The collection follows [Brut’s ten traditions](https://www.brut.media/in/articles/india/society/from-12-grapes-to-empty-suitcases-10-new-year-traditions-around-the-world), with local sources for each story in `lib/traditions.ts`.

The original 1254 × 1254 sheet remains the artwork source. Run `node scripts/tradition-images.mjs` after changing it. Commit the generated assets in `public/traditions/` with the sheet. Posters and story exports share lossless WebP crops, with fractional source coordinates retained in the canvas renderer. Small stamps use 512 px and 1024 px previews in AVIF with WebP fallback. The homepage loads the previews lazily. The first Explore poster requests its own artwork immediately.

## Rewind cover photograph

[Holi in Nandgaon](https://unsplash.com/photos/a-group-of-people-celebrating-holi-with-colored-powder-pPO_8eVqFWs) by Bharti Shukla, photographed in India in 2024 and available under the [Unsplash License](https://unsplash.com/license). The local WebP illustrates Rewind on the homepage and the album cover. Once a visitor adds a photo, the Holi print moves behind it. It is never added to someone’s saved memories or their exported recap.
