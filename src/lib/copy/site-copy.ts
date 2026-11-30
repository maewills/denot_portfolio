/**
 * Every word on denot.app, by its Site Copy slot, as the site said it before
 * its words moved to Notion. This is both the fallback (an unticked row, or no
 * row, shows these words; ./slots.ts) and what `npm run notion:seed-copy`
 * writes into the database. The words were taken from the components as they
 * were converted, so they are exactly what rendered.
 *
 * Generated words for the Selected Work book's projects (./projects.ts) and
 * the merge game's cards and map (src/components/merge-game/copy.ts) come
 * from their data files and are added below. docs/site-copy.md explains the
 * keys to an editor.
 */
import { mergeCopyDefaults } from "@/components/merge-game/copy"
import { projectCopyDefaults } from "./projects"

const WRITTEN = {
  // The whole site: title, description, keywords, share text and picture (layout.tsx)
  "meta.site.name": "Denot",
  "meta.site.title": "Denot; AppCraft for the Strange",
  "meta.site.description": "Designing and building carefully considered apps, websites, and digital worlds. Where craft, atmosphere, and engineering meet.",
  "meta.site.keywords": "digital design, app development, web development, product design, brand creation, digital experiences, craft, atmosphere, engineering, Megan Williams, Mae Wills, Megan Williams designer London, Starboard Manifest, Denot",
  "meta.site.author": "Megan Williams",
  "meta.site.share.title": "Denot — Making. Marking. Meaning.",
  "meta.site.share.description": "We design and build carefully considered apps, websites, and digital worlds.",
  "meta.site.twitter": "@denot",
  "meta.site.image": "Denot — Making. Marking. Meaning.",

  // The home page's share picture
  "meta.home.image": "Denot; AppCraft for the Strange",

  // What search engines are told about Denot, Megan and Starboard (layout.tsx)
  "jsonld.website.description": "AppCraft for the Strange — carefully considered apps, websites, and digital worlds.",
  "jsonld.person.alternateNames": "Mae Wills, Megan Aileen Williams",
  "jsonld.person.jobTitle": "Strategic Learning and Experience Designer",
  "jsonld.person.locality": "London",
  "jsonld.app.name": "Starboard Manifest",
  "jsonld.app.os": "iOS, Android, Web",

  // The top nav (Nav.tsx, nav-links.ts)
  "nav.links.intro": "Intro",
  "nav.links.work": "Selected Work",
  "nav.links.about": "About",
  "nav.links.experienceDesign": "Experience Design",
  "nav.links.fieldNotes": "Field Notes",
  "nav.logo": "Denot",
  "nav.badge": "Available",
  "nav.menu.close": "Close menu",
  "nav.menu.open": "Open menu",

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

  // Home: the Selected Work book (src/components/folio); each project's words are book.project.* (projects.ts)
  "book.label": "Selected work",
  "book.role.carousel": "carousel",
  "book.role.slide": "slide",
  "book.position": "{name}, {n} of {count}",
  "book.plate": "Plate {n} of {count}",
  "book.figure": "Fig. {n}: {name}, {caption}",
  "book.running": "Selected Work",
  "book.problem.label": "The Problem",
  "book.read": "Read the case study",
  "book.read.label": "Read the {name} case study",
  "book.catch.next": "Next",
  "book.catch.end": "End",
  "book.catch.finis": "Finis",
  "book.catch.label": "Next work: {name}",
  "book.nav.prev": "Previous page",
  "book.nav.next": "Next page",
  "book.hint.spread": "Click or drag a page to turn it",
  "book.hint.leaf": "Tap or swipe to turn the page",

  // A case study, as a panel over the book or at /work/<id> (src/components/case-study)
  "meta.work.title": "{name}: case study - Denot",
  "meta.work.description": "{hook}",
  "study.kicker": "Case study {n} of {count}",
  "study.kind": "Kind",
  "study.year": "Year",
  "study.role": "Role",
  "study.stack": "Built with",
  "study.problem": "The problem",
  "study.did": "What I did",
  "study.outcomes": "What came of it",
  "study.notes": "Field notes",
  "study.next": "What I'd do next",
  "study.nextStudy": "Next study: {name}",
  "study.back": "Back to all work",
  "study.all": "All work",

  // Home: About (HowWeWork.tsx)
  "about.label": "ABOUT",
  "about.title": "A London based one-person studio",
  "about.body.1": "Led by Megan Williams, working across concept, product design, and development, Denot is hands-on from first framing through to shipped product.",
  "about.body.2": "Megan designs digital experiences; choreographing systems people can gracefully move through.",
  "about.body.3": "With a steady pull toward the vintage and the uncanny.",
  "about.body.4": "A taste for the surreal.",
  "about.body.5": "A fondness for mystery.",
  "about.pullquote": "That sensibility shows up in the builds as tone, pacing, and detail.",
  "about.body.6": "A maker at heart, she embraces AI as part of the process.",
  "about.body.7": "She can vibe code a prototype in hours, but cares most about what happens after the demo, like adoption, quality, and maintenance.",
  "about.body.8": "After a decade in product work, crafting content, platforms, processes, and learning experiences for organisations like Google, PwC, Coca-Cola, Unilever, and Mastercard she knows what works. Where people lean in or when people tune out.",

  // Home: Experience Design (BeforeAfterSlider.tsx)
  "xd.handle.alt": "Slider handle",
  "xd.cat.alt": "Cat illustration",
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

  // The footer (UnderLeafSection.tsx)
  "footer.links.email": "hello@denot.app",
  "footer.links.github": "GitHub",
  "footer.links.linkedin": "LinkedIn",
  "footer.links.portfolio": "Portfolio",
  "footer.links.fieldNotes": "Field Notes",
  "footer.sigil": "MW",
  "footer.stack": "Built with Next.js · React · GSAP · Tailwind · TypeScript",
  "footer.copyright": "© 2026 Megan Williams. Made with intention.",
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
  "cookie.learnMore": "Learn more",
  "cookie.accept": "Accept All",
  "cookie.essential": "Essential Only",
  "cookie.settings": "Cookie settings",
  "cookie.pocket.label": "Denot · London branch",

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
  "privacy.collect.analytics": "With your consent, we use PostHog and Google Analytics to understand how our website is used — for example which pages are visited, how far people scroll, and which links are clicked.",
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
  "privacy.cookies.analytics.label": "Analytics Cookies:",
  "privacy.cookies.analytics": "Help us understand how visitors interact with our website. These are optional, are only set if you click “Accept All”, and are never used for advertising.",
  "privacy.cookies.posthog.label": "PostHog",
  "privacy.cookies.posthog": "(PostHog Inc., data hosted in the EU) — cookie {cookie}, kept for up to 1 year. Records page views, clicks, scrolling and approximate location, plus session replays (a reconstruction of how the page was used, with anything typed into forms masked).",
  "privacy.cookies.ga.label": "Google Analytics 4",
  "privacy.cookies.ga": "(Google Ireland Ltd.) — cookies {cookie} and {cookie2}, kept for up to 2 years. Records page views, clicks, scrolling and approximate location. Advertising and ad personalisation are always switched off.",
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
  "meta.privacy.description": "Privacy policy for Denot website and services.",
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
  "meta.terms.description": "Terms of service for Denot website and services.",
  "meta.terms.image": "Terms of Service - Denot",

  // /merge: the game's own words; its cards and map are merge.chain.*, merge.region.*, merge.profile.* (merge-game/copy.ts)
  "merge.notice.released": "Released — the nest takes it back.",
  "merge.notice.full": "The healed land is full — merge something to make room.",
  "merge.notice.stirs": "The familiar egg stirs — make your first merge to hatch it.",
  "merge.notice.resting": "Your familiar is resting after its last flight.",
  "merge.notice.fetched": "Your familiar fetched an egg. ✦",
  "merge.back": "denot.app",
  "merge.intro": "Merge your way through Megan Williams' career story. Three matching pieces make a merge; five make two — and every discovery heals more of the map.",
  "merge.progress.discoveries": "discoveries",
  "merge.familiar.ready": "Your familiar can fetch an egg",
  "merge.familiar.egg": "A familiar egg — make your first merge to hatch it",
  "merge.region.waiting": "{region} waits in the dead land — heals at {threshold} discoveries",
  "merge.nest.done": "The nest rests",
  "merge.nest.summon": "Summon Eggs",
  "merge.nest.hint": "The nest offers new eggs — merge the dragon lines to heal the map. Drag a piece onto the nest to release it.",
  "merge.chronicle.title": "The Chronicle",
  "merge.chronicle.locked": "An unmerged memory…",
  "merge.complete.view": "Career Map Complete — view",
  "merge.footnote": "Every card is real — drawn from the actual career. No dragons were harmed in the hatching of this CV.",
  "merge.finale.title": "Career Map Complete",
  "merge.finale.healed": "Healed in {merges} merges · ✦ {clarity} clarity",
  "merge.finale.linkedin": "LinkedIn",
  "merge.finale.starboard": "Starboard Manifest",
  "merge.finale.portfolio": "Portfolio",
  "merge.finale.keepMerging": "Keep merging",
  "merge.card.regionHealed": "Region healed",
  "merge.card.continue": "Continue",
  "merge.card.newDiscovery": "New discovery",
  "merge.card.add": "Add to the Chronicle",
  "merge.card.close": "Close",

  // /merge's title, description, keywords and share text
  "meta.merge.title": "Merge Me:gan — A Playable CV",
  "meta.merge.description": "A Merge Dragons–style portfolio game: hatch dragon lines, heal a fogged career map, and uncover Megan Williams' story one merge at a time.",
  "meta.merge.keywords": "Megan Williams, Mae Wills, playable CV, interactive resume, merge game, Starboard Manifest, Denot",
  "meta.merge.share.title": "Merge Me:gan — A Playable CV",
  "meta.merge.share.description": "Merge your way through Megan Williams' career story — eggs, dragons, and a map that heals as you play.",
  "meta.merge.image": "Merge Me:gan — A Playable CV",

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
  "meta.field-notes.title": "Field Notes — Denot",
  "meta.field-notes.image": "Field Notes — Denot",
  "meta.field-notes.note.title": "{title} — Field Notes — Denot",
  "meta.field-notes.tag.title": "{tag} — Field Notes — Denot",
  "meta.field-notes.tag.description": "Field notes tagged {tag}.",
} as const

/** A slot's key: one written above, or one made from a project's or the merge game's data. */
export type SlotKey = keyof typeof WRITTEN | `book.project.${string}` | `merge.${string}`

export const DEFAULT_COPY: Record<SlotKey, string> = {
  ...WRITTEN,
  ...projectCopyDefaults(),
  ...mergeCopyDefaults(),
}

/**
 * The slots a ticked row left blank may hide: list items and lines that can
 * go without leaving a gap or a nameless control. Any other slot left blank
 * shows its words above.
 */
export const HIDEABLE: readonly string[] = ["intro.builds.1", "intro.builds.2", "intro.builds.3", "intro.builds.4", "intro.builds.5", "intro.card.2", "intro.card.3", "intro.card.4", "privacy.use.1", "privacy.use.2", "privacy.use.3", "privacy.use.4", "privacy.rights.1", "privacy.rights.2", "privacy.rights.3", "privacy.rights.4", "privacy.rights.5", "terms.responsibilities.1", "terms.responsibilities.2", "terms.responsibilities.3", "terms.responsibilities.4", "terms.responsibilities.5"]
