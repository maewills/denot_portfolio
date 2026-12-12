# Denot · denot.app

[![The home page of denot.app in autumn: "Denot" and "AppCraft for the strange." in a tall serif over a coloured-pencil autumn wood, maple leaves falling and a purple bookplate stamp to the right](docs/images/home.webp)](https://denot.app)

Next.js 16 (App Router) site for Denot, deployed on Vercel. Live at
[denot.app](https://denot.app).

### AppCraft for the strange.

Denot is my maker-minded indie studio for custom apps, story-led sites, and digital worlds.

This repository is home to denot.app: my studio website and portfolio. It brings together my work in product design, development, writing, and art, with a taste for the vintage, the uncanny, and a little mystery.

[Visit Denot](https://denot.app) · [Explore the work](https://denot.app/work) · [Read Field Notes](https://denot.app/field-notes)

## Powered by REPO THEM

Denot started as a small Next.js site in August 2026. On 30 November, I upgraded it to use [REPO THEM](https://github.com/maewills/repo-them-cms), my open-source template for websites written in Notion, and updated the seasons and site copy. I can now edit the words in Notion and see the changes on the site without a new deployment.

REPO THEM is a separate project that others can use for their own sites. Its [repository](https://github.com/maewills/repo-them-cms) includes the template, documentation, and setup instructions.

## How it was made

I’m Megan Aileen Williams. I designed and directed Denot, from its structure and seasonal details to its visual world. I created the storybook artwork and landscapes in Recraft, drawing on my imagination and references from vintage Halloween and storybooks.

I used Claude Code to write the code and reviewed the work against the standards I set. I make the creative and development decisions and am responsible for the finished site.

Denot is built with Next.js and TypeScript, uses Notion for content, and is deployed on Vercel.

## A closer look

- **A portfolio in the form of a book.** Selected projects sit across illustrated spreads, with pages you can turn and case studies you can open and share.
- **Made to be explored.** From carved frames on the Art page to a layered landscape on the links page, the details are part of the experience.
- **Built with care.** The site includes reduced-motion support, accessibility checks, Playwright end-to-end tests, and opt-in analytics.

## Four seasons

Denot opens in autumn, the season it was first drawn in. Visitors can use the picker in the navigation to explore winter, spring, and summer, each with its own colours, landscapes, and details.

Outside autumn, a paper bookmark offers to change the site to the season outside. Once a visitor changes season, future visits follow the seasons where they are. They can still preview another season whenever they like.

There’s a little more to find: the lightbulb in the corner of the home page switches on festive details, from glowing jack-o’-lanterns and a bat in autumn to winter lights, spring lanterns, and summer fireflies.

The visitor’s season preference is kept in their browser. For the details of how it all works, see [Seasons](https://github.com/maewills/denot_portfolio/blob/main/docs/seasons.md).

<table>
  <tr>
    <td><img src="docs/images/season-autumn.webp" width="440" alt="The home page in autumn, as it was drawn: an amber wood with maple leaves falling"></td>
    <td><img src="docs/images/season-winter.webp" width="440" alt="The home page in winter: the same wood in frosted blue and grey, with snow falling"></td>
  </tr>
  <tr>
    <td><img src="docs/images/season-spring.webp" width="440" alt="The home page in spring: the wood in fresh green, with blossom petals drifting"></td>
    <td><img src="docs/images/season-summer.webp" width="440" alt="The home page in summer: the wood in warm yellow-green, with dandelion seeds floating"></td>
  </tr>
</table>

## More to explore

- [About](https://denot.app/about): Who I am, what I do, and the ideas behind my work.
- [CV](https://denot.app/cv): My experience, skills, and selected work.
- [Work](https://denot.app/work): Projects and case studies across design and development.
- [Art](https://denot.app/art): My creative work, from drawing and fiction to music and film.
- [Links](https://denot.app/links): A little landscape of places to find me.
- [Sponsor](https://denot.app/sponsor): Ways to support my work and get involved with The Dead Good Club and Mobile Free Mondays.

[![A chapter of the Art page: two of Birdie Jung's tracks, each hung in a carved wooden frame of its own, one near black and one carved with leaves, beside the chapter's name and a link to Bandcamp](docs/images/art-frames.webp)](https://denot.app/art)

## Documentation

For a deeper look at how the site works:

- [CLAUDE.md](CLAUDE.md): The standing rules and the reasons behind them
- [Architecture](docs/architecture.md): How the site is structured
- [Site copy and Notion](docs/site-copy.md): How site content is managed in Notion
- [Field Notes](docs/field-notes.md): How the Field Notes section works
- [Seasons](docs/seasons.md): How the seasonal experience works
- [Development](docs/development.md): How to run the site, its settings, its checks, and every doc

## Accessibility

WCAG 2.2 AA on every page, in every season, on a phone and a laptop: a
skip link first on every page, one main landmark each, controls named by
the words on them, and inks deep enough for whatever is behind them.
`e2e/accessibility.spec.ts` runs axe-core's rules over all of it.
**[docs/accessibility.md](docs/accessibility.md)** covers what is checked,
what is let through on purpose, and what a person still has to check.

## Say hello

I’m always interested in thoughtful projects with a point of view.

hello@denot.app

## Copyright

© 2026 Megan Aileen Williams. All rights reserved.

The code, the words and the artwork here are public to read, not to reuse:
no licence is given to copy, change or share them, in whole or in part.
GitHub's terms let anyone view this repository and fork it on GitHub;
anything beyond that, ask first at hello@denot.app. The open-source
packages and typefaces the site uses keep their own licences.
