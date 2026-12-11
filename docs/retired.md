# Retired components

Sections no page drew any more were taken out of `src/components/`. Git
keeps every line; to bring one back, check it out from the commit before it
went:

| Component | Bring it back with |
|---|---|
| Philosophy, WhoWeWorkWith, MagicalModal, CurvedFlow, GrandFinale, MeanderingTimeline, WebGLShowcase, ConceptSection, HorizontalScroll, Skills, Closing | `git checkout d7cb801 -- src/components/<Name>.tsx` |
| WhatWeDo, and its skeleton hand | `git checkout b0fb035 -- src/components/WhatWeDo.tsx public/pointer.png` |
| LiveBook, Projects | `git checkout d0fb7aa -- src/components/<Name>.tsx` |
| Contact | `git checkout c8a0965 -- src/components/Contact.tsx` |
| The inline-SVG Bat, Cat, Ghost, Moon and Pumpkin | `git checkout 552eec6 -- src/components/illustrations` |

Most of the eleven drew a `.vintage-card` border, and WhatWeDo animated its
letters with `.char`; both rules went with them, and are still in
`src/app/globals.css` at those commits. A component comes back on the site
only once a page imports it, and its words must then move into Site Copy
slots: `src/lib/copy/every-word.test.ts` checks every file a page loads.
