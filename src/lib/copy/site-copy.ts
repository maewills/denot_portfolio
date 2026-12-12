/**
 * Package `copy`, step 2 of the words' path (docs/architecture.md): every word by its slot, Notion's over the code's.
 *
 * Every word on denot.app, by its Site Copy slot, as the site said it before
 * its words moved to Notion. This is both the fallback (an unticked row, or no
 * row, shows these words; ./slots.ts) and what `npm run notion:seed-copy`
 * writes into the database. The words were taken from the components as they
 * were converted, so they are exactly what rendered.
 *
 * Generated words for the Selected Work book's projects (./projects.ts) come
 * from their data file and are added below. docs/site-copy.md explains the
 * keys to an editor.
 */
import { type PageKey } from "./entry-words";
import { pagesCopyDefaults } from "./pages-copy";
import { projectCopyDefaults } from "./projects";

const WRITTEN = {
  // The whole site: title, description, keywords, share text and picture (layout.tsx)
  "meta.site.name": "Denot",
  "meta.site.title": "Denot · AppCraft for the Strange, by Megan Aileen Williams",
  "meta.site.description": "Denot is the London studio of Megan Aileen Williams, product, UX and web designer: carefully considered apps, websites, and digital worlds.",
  "meta.site.keywords": "Megan Aileen Williams, Megan Williams, product designer London, UX designer, web designer, founder, Denot, Starboard Manifest, The Dead Good Club, digital experience design, learning experience design",
  "meta.site.author": "Megan Aileen Williams",
  "meta.site.share.title": "Denot · Making. Marking. Meaning.",
  "meta.site.share.description": "We design and build carefully considered apps, websites, and digital worlds.",
  "meta.site.image": "Denot · Making. Marking. Meaning.",

  // The home page's share picture
  "meta.home.image": "Denot; AppCraft for the Strange",

  // What search engines are told about Denot, Megan and Starboard (layout.tsx)
  "jsonld.website.description": "AppCraft for the Strange: carefully considered apps, websites, and digital worlds.",
  "jsonld.person.alternateNames": "Megan Williams",
  "jsonld.organization.legalName": "Denot LTD",
  "jsonld.organization.description": "Denot is the London studio of Megan Aileen Williams: carefully considered apps, websites and digital worlds.",
  "jsonld.person.locality": "London",
  "jsonld.app.name": "Starboard Manifest",
  "jsonld.app.os": "iOS, Android, Web",

  // The top nav (Nav.tsx, nav-links.ts)
  "nav.links.intro": "Intro",
  "nav.links.work": "Work",
  "nav.links.about": "About",
  "nav.links.fieldNotes": "Field Notes",
  "nav.logo": "Denot",
  "nav.badge": "Available for new work",
  "nav.menu.close": "Close menu",
  "nav.menu.open": "Open menu",
  "nav.menu.contents": "Contents",
  // the bar's name to a screen reader, among the page's other ways round
  // (the footer's is footer.nav)
  "nav.label": "Main",

  // The skip link, first on every page (src/components/chrome/SkipLink.tsx):
  // the keyboard's way past the nav to the page
  "nav.skip": "Skip to content",

  // The season picker, the Festive button and the opening bookmark (src/components/season)
  "nav.season.label": "Season",
  "nav.season.autumn": "Autumn",
  "nav.season.winter": "Winter",
  "nav.season.spring": "Spring",
  "nav.season.summer": "Summer",
  // On a phone the picker is one glyph, tapped through the seasons: its name
  // to a screen reader, {season} the one it shows and {next} the next tap's
  "nav.season.turn": "Season: {season}. Tap for {next}",
  "nav.season.festive": "Festive",
  "nav.season.festive.autumn": "Eyes, jack-o'-lanterns and a bat",
  "nav.season.festive.winter": "Christmas lights in the trees",
  "nav.season.festive.spring": "Blossom, paper lanterns and glittering dew",
  "nav.season.festive.summer": "Fireflies",
  "nav.season.prompt.motto.1": "Autumn",
  "nav.season.prompt.motto.2": "is where",
  "nav.season.prompt.motto.3": ". Denot .",
  "nav.season.prompt.motto.4": "lives",
  "nav.season.prompt.update": "Update season?",
  "nav.season.prompt.update.label": "Update season",
  "nav.season.prompt.update.switch": "Switch from autumn to {season}",

  // Home: the hero (Hero.tsx)
  "hero.prehead": "MAKE A MARK",
  "hero.title": "Denot",
  "hero.subtitle": "AppCraft for the strange.",
  "hero.body": "A maker-minded studio for custom apps, story-led sites, and digital worlds.",
  "hero.cta.portfolio": "Portfolio",
  "hero.cta.hello": "Say hello!",
  "hero.scroll": "Scroll…",
  "hero.moon.alt": "Moon",

  // Home: Intro (Intro.tsx)
  "intro.label": "Intro",
  "intro.title": "Digital spaces today can often feel templated or temporary.",
  "intro.body": "Denot exists for the opposite instinct: to make things that feel noteworthy and timeless.",
  "intro.builds.heading": "Denot builds:",
  "intro.builds.1": "Custom web applications and websites",
  "intro.builds.2": "Learning experiences that move the needle",
  "intro.builds.3": "Brands with instant heritage",
  "intro.builds.4": "Digital products with character",
  "intro.builds.5": "Experimental tools and playful prototypes",
  "intro.card.1": "At Denot the job isn't simply to \"build the thing.\"",
  "intro.card.2": "It's finding the shape of it.",
  "intro.card.3": "The tone that sits in the soul.",
  "intro.card.4": "The story that's both familiar and new.",

  // Home: Selected Work (HomePage.tsx)
  "work.label": "Selected Work",
  "work.title": "Where story meets structure.",
  "work.all": "All work, as pages",

  // Home: the Selected Work book (src/components/folio); each project's words are book.project.* (projects.ts)
  "book.label": "Selected work",
  "book.role.carousel": "carousel",
  "book.role.slide": "slide",
  "book.position": "{name}, {n} of {count}",
  "book.plate": "Page {n} of {count}",
  "book.figure": "Fig. {n}: {name}, {caption}",
  "book.figure.soon": "Fig. {n}: {name}",
  "book.shot.soon": "Coming soon",
  "book.running": "Selected Work",
  "book.problem.label": "The Problem",
  "book.read": "Read the case study",
  "book.visit": "Visit {site}",
  "book.visit.label": "Visit {site} (opens in a new tab)",
  "book.catch.next": "Next",
  "book.catch.end": "End",
  "book.catch.finis": "Finis",
  "book.nav.prev": "Previous page",
  "book.nav.next": "Next page",
  "book.hint.spread": "Click or drag a page to turn it",
  "book.hint.leaf": "Tap or swipe to turn the page",

  // A case study, as a panel over the book or at /work/<id> (src/components/case-study)
  "meta.work.title": "{name}: case study - Denot",
  "meta.work.description": "{sentence} A case study by Megan Aileen Williams.",
  // client work's case study: a title that names no client (src/lib/site/portfolio.ts)
  "meta.work.client.title": "{kind}: case study - Denot",
  "study.kicker": "Case study {n} of {count}",
  "study.entry.kicker": "Case study · {chapter}",
  "study.kind": "Kind",
  "study.year": "Year",
  "study.role": "Role",
  "study.client": "Client",
  "study.stack": "Built with",
  "study.problem": "The problem",
  "study.did": "What I did",
  "study.outcomes": "What came of it",
  "study.notes": "Field notes",
  "study.next": "What I'd do next",
  "study.shot.soon": "Coming soon",
  "study.visit": "Visit {site}",
  "study.visit.label": "Visit {site} (opens in a new tab)",
  "study.nextStudy": "Next study: {name}",
  "study.back": "Back to all work",
  "study.sponsor": "Sponsor this project",
  "study.sponsor.label": "Sponsor this project on GitHub Sponsors (opens in a new tab)",
  "study.all": "All work",

  // Home: About (HowWeWork.tsx)
  "about.label": "ABOUT",
  "about.title": "A London based one-person studio",
  "about.body.1": "Led by Megan Aileen Williams, working across concept, product design, and development, Denot is hands-on from first framing through to shipped product.",
  "about.body.2": "Megan designs digital experiences; choreographing systems people can gracefully move through.",
  "about.body.3": "With a steady pull toward the vintage and the uncanny.",
  "about.body.4": "A taste for the surreal.",
  "about.body.5": "A fondness for mystery.",
  "about.pullquote": "That sensibility shows up in the builds as tone, pacing, and detail.",
  "about.body.6": "A maker at heart, she embraces AI as part of the process.",
  "about.body.7": "She can vibe code a prototype in hours, but cares most about what happens after the demo, like adoption, quality, and maintenance.",
  "about.more": "More about Megan",
  "about.body.8": "After a decade in product work, crafting content, platforms, processes, and learning experiences for organisations like Google, PwC, Coca-Cola, Unilever, and Mastercard she knows what works. Where people lean in or when people tune out.",

  // Home: Experience Design (BeforeAfterSlider.tsx)
  "xd.handle.alt": "Slide the page to see the world beneath",
  "xd.handle.sign": "Slide",
  // what a screen reader says of where the edge is: {page} and {world} are percents
  "xd.handle.value": "{page}% page, {world}% world beneath",
  "xd.cat.alt": "A black cat with amber eyes, lying down and looking up",
  "xd.before.1": "BUILDING",
  "xd.before.2": "WORLDS",
  "xd.before.3": "TO LOSE",
  "xd.before.4": "YOUR",
  "xd.before.5": "SELF",
  "xd.before.6": "IN",
  "xd.label": "EXPERIENCE DESIGN",
  "xd.kicker": "DENOT",
  "xd.title": "Builds",
  "xd.lead": "Digital spaces you can enter, explore, and remember.",
  "xd.if.1": "If you're building something with a point of view.",
  "xd.if.2": "If you want it to feel hand crafted.",
  "xd.if.3": "If you want the story and the system to agree.",
  "xd.closing": "Denot is where that kind of work gets built.",

  // The footer (UnderLeafSection.tsx): its pages as words, then her profiles as
  // their marks, each named by profile.social.<id>.label
  "footer.nav": "The site",
  "footer.links.email": "hello@denot.app",
  "footer.links.about": "About",
  "footer.links.work": "Work",
  "footer.links.cv": "CV",
  "footer.links.art": "Art",
  "footer.links.fieldNotes": "Field Notes",
  "footer.links.links": "Links",
  "footer.links.support": "Sponsor",
  "footer.sigil": "MW",
  "footer.stack": "Built with Next.js · React · Three.js · GSAP · Tailwind · TypeScript · Notion",
  "footer.copyright": "© 2026 Megan Aileen Williams. Made with intention.",
  "footer.legal.privacy": "Privacy",
  "footer.legal.terms": "Terms",

  // The library card that closes the About section (LibraryCard.tsx): its links are footer.links.*
  "about.card.title": "Write to",
  "about.card.label": "Denot · London branch",

  // The old-library-book marks (components/ornaments, globals.css "Ex Libris ornaments"):
  // the bookplate seal, the ownership stamp, and the name pencilled inside the cover
  "ex.bookplate.top": "From the library of",
  "ex.bookplate.bottom": "Denot · London",
  "ex.stamp.1": "Denot Studio",
  "ex.stamp.2": "Lending Section",
  "ex.stamp.3": "London",
  "ex.flyleaf.name": "M. Williams",
  "ex.flyleaf.note": "London · £1.50",

  // The cookie banner (CookieConsent.tsx) and the Cookie settings button
  "cookie.region.label": "Cookie preferences",
  "cookie.title": "Privacy & Cookies",
  "cookie.body": "We use cookies to enhance your experience and analyze site traffic.",
  "cookie.status": "Analytics are currently",
  "cookie.status.on": "on",
  "cookie.status.off": "off",
  "cookie.learnMore": "Read the privacy policy",
  "cookie.accept": "Accept All",
  "cookie.essential": "Essential Only",
  "cookie.settings": "Cookie settings",
  "cookie.pocket.label": "Denot · London branch",

  // A page that is not there (src/app/not-found.tsx), and one that could not
  // be drawn (src/app/error.tsx); both sit in the legal pages' frame (legal.back)
  "notfound.title": "Page not found",
  "notfound.body": "There is no page at this address. It may have moved, or the link may be mistyped.",
  "notfound.notes": "Read Field Notes",
  "notfound.footnote": "If a link on this site brought you here, write to hello@denot.app and it will be mended.",
  "meta.notfound.title": "Page not found - Denot",
  "error.title": "This page could not be drawn",
  "error.body": "Something went wrong on our side while fetching this page. Nothing you did caused it.",
  "error.retry": "Try again",
  "error.footnote": "If it keeps happening, write to hello@denot.app.",

  // Shared by /privacy and /terms
  "legal.back": "Back to Home",
  "legal.updated.label": "Last updated:",
  "legal.email.label": "Email:",
  "legal.website.label": "Website:",
  "legal.website": "denot.app",

  // /privacy
  "privacy.title": "Privacy Policy",
  "privacy.updated": "28 November 2026",
  "privacy.collect.title": "Information We Collect",
  "privacy.collect.intro": "We collect information to provide better services to all our users. The types of information we collect include:",
  "privacy.collect.logData.label": "Log Data:",
  "privacy.collect.logData": "When you visit our website, our servers may record information that your browser sends, such as your IP address, browser type, and language preferences.",
  "privacy.collect.cookies.label": "Cookies:",
  "privacy.collect.cookies": "We use cookies and similar technologies to enhance your experience, analyze site traffic, and personalize content.",
  "privacy.collect.analytics.label": "Analytics:",
  "privacy.collect.analytics": "With your consent, we use PostHog and Google Analytics to understand how our website is used, for example which pages are visited, how far people scroll, and which links are clicked.",
  "privacy.use.title": "How We Use Information",
  "privacy.use.intro": "We use the information we collect to:",
  "privacy.use.1": "Provide, maintain, and improve our services",
  "privacy.use.2": "Analyze and understand how our website is used",
  "privacy.use.3": "Develop new features and services",
  "privacy.use.4": "Communicate with you about our services",
  "privacy.cookies.title": "Cookies",
  "privacy.cookies.intro": "We use cookies to enhance your experience on our website. You can choose to accept all cookies, essential cookies only, or manage your preferences through our cookie consent banner.",
  "privacy.cookies.essential.label": "Essential Cookies:",
  "privacy.cookies.essential": "Required for the website to function properly.",
  "privacy.cookies.season.label": "Season:",
  "privacy.cookies.season": "If you change the season, your browser remembers that you would like the site to follow the seasons, and every visit after that opens in the season where you are, by your own clock and time zone. A season you pick to look at lasts until you close the tab or have been away from it for half an hour. If you switch on Festive decorations, that is remembered too. None of this is a cookie, it is never sent to us or anyone else, and clearing your browser's site data removes it.",
  "privacy.cookies.analytics.label": "Analytics Cookies:",
  "privacy.cookies.analytics": "Help us understand how visitors interact with our website. These are optional, are only set if you click “Accept All”, and are never used for advertising.",
  "privacy.cookies.posthog.label": "PostHog",
  "privacy.cookies.posthog": "(PostHog Inc., data hosted in the EU): cookie {cookie}, kept for up to 1 year. Records page views, clicks, scrolling and approximate location, plus session replays (a reconstruction of how the page was used, with anything typed into forms masked).",
  "privacy.cookies.ga.label": "Google Analytics 4",
  "privacy.cookies.ga": "(Google Ireland Ltd.): cookies {cookie} and {cookie2}, kept for up to 2 years. Records page views, clicks, scrolling and approximate location. Advertising and ad personalisation are always switched off.",
  "privacy.cookies.choice": "You can change your choice at any time: {button}. Choosing “Essential Only” stops both services immediately and removes their cookies from your browser.",
  "privacy.security.title": "Data Security",
  "privacy.security.body": "We take reasonable measures to protect your information from unauthorized access, use, or disclosure. However, no internet transmission is completely secure, so we cannot guarantee absolute security.",
  "privacy.thirdParty.title": "Third-Party Services",
  "privacy.thirdParty.body": "Our website may contain links to third-party websites or integrate with third-party services. We are not responsible for the privacy practices of these third-party services.",
  "privacy.rights.title": "Your Rights",
  "privacy.rights.intro": "You have the right to:",
  "privacy.rights.1": "Access your personal information",
  "privacy.rights.2": "Correct inaccurate information",
  "privacy.rights.3": "Request deletion of your information",
  "privacy.rights.4": "Object to processing of your information",
  "privacy.rights.5": "Withdraw consent at any time",
  "privacy.contact.title": "Contact Us",
  "privacy.contact.intro": "If you have any questions about this Privacy Policy, please contact us at:",
  "privacy.contact.email": "privacy@denot.app",
  "privacy.footnote": "This privacy policy is subject to change without notice. Please check back periodically for updates.",

  // /privacy's title, description and share picture
  "meta.privacy.title": "Privacy Policy - Denot",
  "meta.privacy.description": "What the Denot website collects, the cookies it sets, the analytics that run only with your consent, and your rights over your information.",
  "meta.privacy.image": "Privacy Policy - Denot",

  // /terms
  "terms.title": "Terms of Service",
  "terms.updated": "11/30/2026",
  "terms.welcome": "Welcome to Denot. These Terms of Service govern your use of our website and services. By accessing or using our services, you agree to be bound by these terms.",
  "terms.services.title": "Services",
  "terms.services.body": "Denot provides digital design, development, and consulting services. We reserve the right to modify, suspend, or discontinue any service at any time without notice.",
  "terms.responsibilities.title": "User Responsibilities",
  "terms.responsibilities.intro": "As a user of our services, you agree to:",
  "terms.responsibilities.1": "Use our services for lawful purposes only",
  "terms.responsibilities.2": "Not attempt to gain unauthorized access to our systems",
  "terms.responsibilities.3": "Not interfere with or disrupt our services",
  "terms.responsibilities.4": "Respect intellectual property rights",
  "terms.responsibilities.5": "Provide accurate information when required",
  "terms.ip.title": "Intellectual Property",
  "terms.ip.body": "All content, designs, and materials on our website are owned by Denot or our licensors and are protected by intellectual property laws. You may not use, reproduce, or distribute our content without prior written permission.",
  "terms.clientWork.title": "Client Work",
  "terms.clientWork.body": "For client projects, we maintain ownership of all intellectual property rights until full payment is received. Upon completion and payment, rights are transferred as specified in individual project agreements.",
  "terms.liability.title": "Limitation of Liability",
  "terms.liability.body": "To the fullest extent permitted by law, Denot shall not be liable for any indirect, incidental, special, or consequential damages arising from your use of our services.",
  "terms.privacy.title": "Privacy",
  "terms.privacy.body": "Your privacy is important to us. Please review our Privacy Policy to understand how we collect, use, and protect your information.",
  "terms.termination.title": "Termination",
  "terms.termination.body": "We may terminate or suspend your access to our services at any time, with or without cause, without prior notice.",
  "terms.changes.title": "Changes to Terms",
  "terms.changes.body": "We reserve the right to modify these terms at any time. Changes will be effective immediately upon posting. Your continued use of our services constitutes acceptance of any modified terms.",
  "terms.contact.title": "Contact Information",
  "terms.contact.intro": "If you have any questions about these Terms of Service, please contact us at:",
  "terms.contact.email": "legal@denot.app",
  "terms.footnote": "These terms of service are subject to change without notice. Please check back periodically for updates.",

  // /terms's title, description and share picture
  "meta.terms.title": "Terms of Service - Denot",
  "meta.terms.description": "The terms for using the Denot website and its services: what Denot provides, what it asks of you, who owns the work, and how client work is handled.",
  "meta.terms.image": "Terms of Service - Denot",

  // Field Notes' own words
  "field-notes.name": "Field Notes",
  "field-notes.intro": "Notes from the workbench: process, experiments and the odd strange thing found along the way.",
  "field-notes.empty": "The first notes are still being written. Check back soon.",
  "field-notes.rss": "RSS",
  "field-notes.shelf.label": "Notes",
  "field-notes.tags.label": "Tags",
  "field-notes.tags.count.one": "{count} note",
  "field-notes.tags.count.other": "{count} notes",
  "field-notes.card.more": "Read the note",
  "field-notes.back": "Field Notes",
  "field-notes.note.category": "Field Note",
  "field-notes.note.minutes": "{minutes} min read",
  "field-notes.note.author": "Megan Williams",
  "field-notes.note.authorBox": "About the author",
  "field-notes.note.more": "More field notes",
  "field-notes.note.newer": "Newer note",
  "field-notes.note.older": "Older note",
  "field-notes.note.all": "All field notes",
  "field-notes.note.support": "Found this useful? {link}.",
  "field-notes.note.supportLink": "Sponsor the work",
  "field-notes.note.sigil": "MW",
  "field-notes.tag.label": "Tagged",
  "field-notes.tag.count.one": "{count} note filed under {tag}.",
  "field-notes.tag.count.other": "{count} notes filed under {tag}.",
  "field-notes.tag.shelf": "Notes tagged {tag}",
  "field-notes.blocks.contents": "Contents",
  "field-notes.blocks.table": "Table (scrolls sideways on a small screen)",
  "field-notes.blocks.copy": "Copy",
  "field-notes.blocks.copied": "Copied",
  "field-notes.blocks.copyFailed": "Select and copy",
  "field-notes.blocks.openPdf": "Open PDF",
  "field-notes.blocks.download": "Download",
  "field-notes.blocks.pdf": "PDF",
  "field-notes.blocks.file": "File",
  "field-notes.blocks.downloadVideo": "Download the video",
  "field-notes.blocks.downloadAudio": "Download the audio",
  "field-notes.blocks.video": "{provider} video",
  "field-notes.blocks.play": "Play video",
  "field-notes.blocks.playNote": "Plays from {provider}. Nothing loads from {provider} until you press play.",
  "field-notes.blocks.watchOn": "Watch on {provider}",
  "field-notes.blocks.done": "Done",
  "field-notes.blocks.notDone": "Not done",

  // Field Notes' titles and share picture
  "meta.field-notes.title": "Field Notes · Denot",
  "meta.field-notes.image": "Field Notes · Denot",
  "meta.field-notes.note.title": "{title} · Field Notes · Denot",
  "meta.field-notes.tag.title": "{tag} · Field Notes · Denot",
  "meta.field-notes.tag.description": "Field notes tagged {tag}, from the workbench of Megan Aileen Williams: process, experiments and the odd strange thing found along the way.",
  // The pages about Megan: titles and descriptions for search and share cards
  "meta.about.title": "Megan Aileen Williams · Founder, Builder, Designer & Artist",
  "meta.about.image": "Megan Aileen Williams · Founder, Builder, Designer & Artist",
  "meta.cv.title": "CV · Megan Aileen Williams, Product, UX and Web Designer",
  "meta.cv.description": "The CV of Megan Aileen Williams, a London-based product, UX and web designer: selected work, experience, skills and education.",
  "meta.cv.image": "CV · Megan Aileen Williams, Product, UX and Web Designer",
  "meta.portfolio.title": "Work · Megan Aileen Williams, Product, UX and Web Designer",
  "meta.portfolio.description": "Selected work by Megan Aileen Williams: zero-to-one products, learning journeys at scale, small worlds to play in, and design for public events.",
  "meta.portfolio.image": "Work · Megan Aileen Williams, Product, UX and Web Designer",
  "meta.art.title": "Art · Megan Aileen Williams",
  "meta.art.description": "The art of Megan Aileen Williams: image-making, dance, World Zombie Day: London, nautical fiction, films as Midori Note, music as Birdie Jung and her Etsy shop.",
  "meta.art.image": "Art · Megan Aileen Williams",
  "meta.links.title": "Megan Aileen Williams · Links",
  "meta.links.description": "Product, UX and web designer in London. Work, CV, writing and where to find @maewills.",
  "meta.links.image": "Megan Aileen Williams · Links",
  "meta.share.alt": "{name}: {roles}",

  // The trail search engines show above a result (breadcrumbs)
  "jsonld.crumb.about": "Megan Aileen Williams",
  "jsonld.crumb.cv": "CV",
  "jsonld.crumb.work": "Work",
  "jsonld.crumb.art": "Art",
  "jsonld.crumb.links": "Links",
  "jsonld.crumb.support": "Sponsor",
  "jsonld.cv.name": "CV · {name}",
  "jsonld.work.name": "Selected work by {name}",
  "jsonld.art.name": "Art by {name}",
  "jsonld.art.medium": "AI-assisted image-making",
  "jsonld.art.form": "Digital illustration",

  // "Follow @maewills" (FollowBlock.tsx), under a field note: each profile's words are profile.social.* (profile.ts)
  "follow.heading": "Follow {handle}",

  // The About page (src/app/about); her bio, facets and questions are profile.* (profile.ts)
  "profile.ui.label": "About",
  "profile.ui.short": "In short",
  "profile.ui.cta.work": "See the work",
  "profile.ui.cta.hello": "Say hello",
  "profile.ui.facts.basedValue": "London, United Kingdom",
  // The box of ways to reach her: this label over her address, then each
  // primary profile under its own profile.social.*.label
  "profile.ui.facts.contact": "Contact",
  "profile.ui.facets": "Founder, builder, designer, artist",
  "profile.ui.work.heading": "Selected work",
  "profile.ui.work.all": "All work",
  "profile.ui.work.allNote": "Case studies and more, by theme",
  "profile.ui.questions": "Questions",
  // The postscript that ends the page, the one way on: her hand's mark, a
  // line, and the link to Field Notes. The note under the line is Field
  // Notes' own intro (field-notes.intro), so the two never disagree.
  "profile.ui.ps.mark": "P.S.",
  "profile.ui.ps.line": "The workings behind all of this live in the Field Notes.",
  "profile.ui.ps.link": "Read the Field Notes",
  "profile.ui.updated": "Last updated {date}",
  "profile.ui.portrait": "{name}, product designer and founder of Denot",

  // The CV (src/app/cv); its entries are cv.* (profile.ts)
  "cv.ui.label": "Curriculum Vitae",
  "cv.ui.location": "London",
  "cv.ui.work": "See the work",
  "cv.ui.heading.profile": "Profile",
  "cv.ui.heading.what": "What I do",
  "cv.ui.heading.work": "Selected work",
  "cv.ui.heading.experience": "Experience",
  "cv.ui.heading.skills": "Skills and tools",
  "cv.ui.heading.education": "Education",
  "cv.ui.client": "Client: {client}",
  "cv.ui.dates": "{from} to {to}",
  "cv.ui.email": "Email {email}",

  // The Work page (src/app/work); its themes and entries are portfolio.* (profile.ts)
  "portfolio.ui.label": "Selected Work",
  "portfolio.ui.title": "Work",
  "portfolio.ui.intro": "Digital experiences people can move through, by {name}.",
  "portfolio.ui.themes": "Themes",
  "portfolio.ui.contents": "Contents",
  "portfolio.ui.chapter": "Chapter {n}",
  "portfolio.ui.plate": "Page {n}",
  "portfolio.ui.study": "Read the case study",
  "portfolio.ui.client": "Client",
  // The postscript that ends the page, as the About page's does: her hand's
  // mark, a line, and the way to About. The note under the line is her own
  // tagline (profile.tagline), so the two pages never disagree.
  "portfolio.ui.ps.mark": "P.S.",
  "portfolio.ui.ps.line": "The hand behind these pages has a page of her own.",
  "portfolio.ui.ps.link": "About the author",

  // The Art page (src/app/art); its drawings and sections are art.* (profile.ts)
  "art.ui.label": "Art",
  "art.ui.title": "Art",
  "art.ui.intro": "{name} was a dancer before she was a designer. Symbolism, voice and atmosphere are still her working materials.",
  "art.ui.drawings.heading": "Image-making",
  "art.ui.drawings.intro": "The creatures and autumn scenes that live on this site: a steady pull toward the vintage and the uncanny.",
  // Her art elsewhere, a button under its chapter's words (ELSEWHERE in src/lib/site/art.ts):
  // art.link.<id> is its words, and the row's Link can move it, on that site only
  "art.ui.newTab": "{label} (opens in a new tab)",
  "art.link.youtube": "Watch on YouTube",
  "art.link.bandcamp": "Listen on Bandcamp",
  "art.link.etsy": "Shop on Etsy",
  // a chapter added in Notion whose Link is anywhere else: {site} is the address's host
  "art.link.other": "Visit {site}",
  // A film in a chapter's frame (src/components/art/ArtVideo.tsx): what its play button is called
  "art.video.play": "Play {title} (plays from {provider})",
  // A track in a frame of its own (src/components/art/ArtTrack.tsx): what its play
  // button does, the line under its cover until it plays, and, when Bandcamp
  // could not be asked for its player, what the frame's link to it does. A screen
  // reader hears the first or the last, then whose it is and the line under it.
  "art.track.play": "Listen to {title}",
  "art.track.from": "Plays from Bandcamp",
  "art.track.open": "Listen to {title} on Bandcamp",
  // Under a track's frame when its page on Bandcamp gives its words: what opens
  // them (a screen reader hears the track's name after it). An instrumental has none.
  "art.track.lyrics": "Lyrics",

  // Sponsor (src/app/sponsor, src/lib/site/sponsor.ts): a coffee, or a sponsor
  // for one project. A way to give (support.way.<id>: its words on the button)
  // is offered once its row's Link holds its address, an https link to that
  // site; with no Link it is not.
  "meta.support.title": "Sponsor · Megan Aileen Williams",
  "meta.support.description": "Buy Megan Aileen Williams a coffee, sponsor REPO THEM, or join in with The Dead Good Club and Mobile Free Mondays.",
  "meta.support.image": "Sponsor · Megan Aileen Williams",
  "support.ui.label": "Sponsor",
  "support.ui.title": "Sponsor the work",
  "support.ui.intro": "Denot is one person in London. Much of what I make is free to use: The Dead Good Club and its tools, Mobile Free Mondays, REPO THEM and these field notes. If any of it has been useful to you, you can help it carry on.",
  "support.ui.coffee.heading": "Buy me a coffee",
  "support.ui.coffee.intro": "A one-off thank you, of any size, or a small sum each month.",
  "support.way.kofi": "Ko-fi",
  "support.way.githubsponsors": "GitHub Sponsors",
  "support.ui.ways": "Ways to give",
  // Ko-fi's own panel, in a popup opened by the Ko-fi button: its name for
  // screen readers, and the button that closes it
  "support.ui.kofi.title": "Ko-fi: give to Megan Aileen Williams",
  "support.ui.kofi.close": "Close",
  "support.ui.newTab": "{label} (opens in a new tab)",
  "support.ui.sponsor.heading": "Sponsor a project",
  "support.ui.sponsor.intro": "Back REPO THEM through GitHub Sponsors: its hosting and upkeep, and the features it is still missing.",
  "support.ui.sponsor.button": "Sponsor {name}",
  "support.ui.sponsor.more": "About {name}",
  // Get involved: the projects that run on people joining in. Each button's
  // words are support.involved.<id>; its row's Link can move where it goes,
  // on the project's own site (src/lib/site/sponsor.ts)
  "support.ui.involved.heading": "Get involved",
  "support.ui.involved.intro": "Two of the free projects grow by people joining in, not only by money.",
  "support.involved.deadgoodclub": "Become a member, or donate",
  "support.involved.mobilefreemondays": "Take the pledge",
  "support.ui.thanks": "Thank you. Every coffee and every sponsor goes back into the work.",

  // The link-in-bio page (src/app/links); its buttons are links.item.* (profile.ts)
  "links.ui.sigil": "MW",
  "links.ui.latest": "Latest Field Note",
  "links.ui.nav": "Links",
  "links.ui.social": "Social profiles",
  "links.ui.profile": "{label}: {handle}",
  "links.ui.home": "denot.app",
} as const;

/** A key written above, which always has the code's words. */
export type WrittenKey = keyof typeof WRITTEN;

/** The list a written key is an item of (`privacy.use` for `privacy.use.3`),
 *  or never for a key that is not a list's item. */
type ListOf<K extends string, Before extends string = ""> = K extends `${infer Head}.${infer Rest}`
  ? ListOf<Rest, Before extends "" ? Head : `${Before}.${Head}`>
  : K extends `${number}`
    ? Before
    : never;

/** An item of one of the written lists, `privacy.use.3`. A list may run on
 *  past the code's last item (a Site Copy row: ./slots.ts, `extendsList`), so
 *  its items are keys the code never wrote; a list it never wrote is not one. */
export type ListItemKey = `${ListOf<keyof typeof WRITTEN>}.${number}`;

/** A list's key: one of the written lists, or one made from a page's data
 *  (`cv.intro`), whose items are `<list>.1`, `<list>.2`… */
export type ListName = ListOf<keyof typeof WRITTEN> | PageKey;

/** A slot's key: one written above, one made from a project's or a page's
 *  data, or an item of a list. */
export type SlotKey = keyof typeof WRITTEN | `book.project.${string}` | PageKey | ListItemKey;

/** The code's words for every slot it has. A key the type allows may have
 *  none (an item past a list's last, a misspelt key), so a lookup can miss. */
export const DEFAULT_COPY: Readonly<Record<WrittenKey, string> & Partial<Record<SlotKey, string>>> = {
  ...WRITTEN,
  ...projectCopyDefaults(),
  ...pagesCopyDefaults(),
};

/** The code's words for a key read as text (a Notion row's, a heading's): none
 *  for a key it has no slot for. */
export function defaultWords(key: string): string | undefined {
  const words: Partial<Record<string, string>> = DEFAULT_COPY;
  return Object.hasOwn(words, key) ? words[key] : undefined;
}

/**
 * The slots a ticked row left blank may hide: list items and lines that can
 * go without leaving a gap or a nameless control. Any other slot left blank
 * shows its words above.
 */
export const HIDEABLE: readonly string[] = ["intro.builds.1", "intro.builds.2", "intro.builds.3", "intro.builds.4", "intro.builds.5", "intro.card.2", "intro.card.3", "intro.card.4", "privacy.use.1", "privacy.use.2", "privacy.use.3", "privacy.use.4", "privacy.rights.1", "privacy.rights.2", "privacy.rights.3", "privacy.rights.4", "privacy.rights.5", "terms.responsibilities.1", "terms.responsibilities.2", "terms.responsibilities.3", "terms.responsibilities.4", "terms.responsibilities.5",
  // the lists on the pages about Megan: what she does, and her four roles
  ...Object.keys(pagesCopyDefaults()).filter((key) => /^(cv\.do|profile\.role)\.\d+$/.test(key)),
  // the lists in a piece of work's story: a Work row's body that has fewer
  // items blanks the rest (src/lib/pages/work-words.ts, bodyCopy), and so does
  // a ticked Site Copy row left blank
  ...Object.keys(pagesCopyDefaults()).filter((key) => /^portfolio\.entry\.[^.]+\.(did|outcome)\.\d+$/.test(key)),
  // the CV's and the About page's lists a Page row's body gives whole: one
  // with fewer items blanks the rest (src/lib/pages/page-words.ts), and so does
  // a ticked Site Copy row left blank. A job, a skill, a qualification or a
  // question with no title, area, award or question is left out whole; a job
  // or a qualification may go without its client or its place
  ...Object.keys(pagesCopyDefaults()).filter((key) =>
    /^(cv\.intro\.\d+|cv\.job\.\d+\.(title|client|summary\.\d+)|cv\.skill\.\d+\.area|cv\.education\.\d+\.(award|place)|profile\.facet\.\d+\.body\.\d+|profile\.question\.\d+\.q)$/.test(key),
  ),
  ...Object.keys(projectCopyDefaults()).filter((key) => /^book\.project\.[^.]+\.((decision|outcome|note|stack)\.\d+|proof\.(figure|caption))$/.test(key)),
  // the lists a Page row's body gives whole on the other pages: an Art
  // chapter's paragraphs, and the Experience Design section's "If..." lines
  // (BeforeAfterSlider.tsx draws only those with words). One with fewer
  // items blanks the rest (src/lib/pages/page-words.ts), and so does a ticked
  // Site Copy row left blank
  ...Object.keys(pagesCopyDefaults()).filter((key) => /^art\.section\.[^.]+\.body\.\d+$/.test(key)),
  // a chapter's tracks, which an Art row's page gives whole in the same way
  // (src/lib/pages/art-words.ts, artTrackSlots). A track whose Link names
  // one on Bandcamp, its words blank, is named by Bandcamp; one with no Link
  // of its own, its words blank, is left out (src/lib/site/art.ts, chapterTracks)
  ...Object.keys(pagesCopyDefaults()).filter((key) => /^art\.section\.[^.]+\.track\.\d+$/.test(key)),
  "xd.if.1",
  "xd.if.2",
  "xd.if.3",
  // the home page's About paragraphs: HowWeWork.tsx draws only those with
  // words, so merging two lines into one and unticking the other leaves no gap
  ...Array.from({ length: 8 }, (_, i) => `about.body.${i + 1}`),
];
