# Page: volunteer desk

Write `index.html` and `page.css` (no JavaScript, no build step, no other files). A static page
where a campaign manages its volunteers. It must work in dark and light, and in the small and
large size modes. Load `design-system/generated/styles.css`, then `page.css`.

Mark each part with `data-part="…"` exactly as named. Every part is visible on load.

| `data-part`                   | What it is                                                                          |
| ----------------------------- | ----------------------------------------------------------------------------------- |
| `skip`                        | skip link, above everything else (keep it visible for this mock)                    |
| `header`                      | site header with nav links; stays fixed while the page scrolls                      |
| `title`                       | the page's main heading                                                             |
| `intro`                       | one paragraph under it                                                              |
| `signup`                      | the row holding the next three, side by side                                        |
| `field` / `select` / `submit` | text input, select, and the page's main action button, with a hover transition      |
| `field-label`                 | label of the text input                                                             |
| `error`                       | message: the email address isn't valid                                              |
| `success`                     | message: a volunteer was added                                                      |
| `section-head`                | heading bar of the volunteer list; sticks while its list scrolls under it           |
| `card`                        | one volunteer (make three): a raised panel in the list                              |
| `name` / `meta`               | in a card: the name, and less prominent details (suburb, date joined)               |
| `tag`                         | in a card: a small tinted status label, "New"                                       |
| `delete`                      | in a card: removes the volunteer                                                    |
| `menu`                        | a dropdown menu hanging open from the first card, over everything but the skip link |
| `sheet`                       | a bar risen from the bottom edge of the window: "2 selected"                        |
