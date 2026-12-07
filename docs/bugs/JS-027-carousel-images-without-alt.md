# JS-027 About-page carousel images have no text alternative

| Field       | Value                                                                                                    |
| ----------- | -------------------------------------------------------------------------------------------------------- |
| Severity    | S3 Minor                                                                                                 |
| Priority    | P3                                                                                                       |
| Status      | Triaged: a genuine defect, not a planted training flaw; tracked as a known defect until fixed upstream   |
| Story       | US-34                                                                                                    |
| Standard    | WCAG 2.2 SC 1.1.1 Non-text Content (level A); axe rule `image-alt`                                       |
| Environment | Juice Shop 20.2.0 release package (the version `sut.json` pins); Chromium from `@playwright/test` 1.65.2 |
| Tracked by  | `suites/generic/a11y/` via the `a11y:image-alt` match key (`DEFECTS.carouselImageAlt`)                   |

## Preconditions

None: the About page is public. The carousel images must load (a damaged install without
`assets/public/images/carousel/` shows no violation, which is how the first accessibility baseline missed it).

## Steps to reproduce

1. Open `http://localhost:3000/#/about` and wait until the photo carousel shows its first picture.
2. Run axe (browser extension, or `npm run test:a11y`) with the `wcag2a` tag, or inspect the carousel pictures: each
   is an `<img class="g-image-item">` with a `src` and no `alt` attribute.

A screen reader announces each picture by its file name, or skips it without saying what it shows.

## Expected

Each carousel image has a short `alt` describing it, or `alt=""` if it is purely decorative.

## Actual

axe reports `image-alt` (impact: critical) on the three carousel images.

## Evidence

axe-core run on the release package, 2026-12-08, twice in a row with the same result:

```text
== about
image-alt critical Images must have alternative text
   .g-active-item > gallery-image[imagestate="success"] > .g-image-item[loading="lazy"]   (carousel/1.jpg)
   gallery-item[galleryindex="1"] > gallery-image[imagestate="success"] > .g-image-item   (carousel/2.jpg)
   gallery-item[galleryindex="2"] > gallery-image[imagestate="success"] > .g-image-item   (carousel/3.jpg)
```

## Impact

Blind and low-vision visitors get no description of the pictures on the page that introduces the shop.
