# Valerio Di Zio, personal portfolio

## Product intent

This is an existing public portfolio, updated from the approved October 2026 CV. Readers are recruiters, technical colleagues and prospective collaborators arriving from a CV, LinkedIn or GitHub. Their first decision is whether Valerio's experience fits their needs; their next actions are reading the work, checking public repositories, downloading a CV or contacting him.

## Direction

User-selected source: Cojeev UI, installed through `pnpm dlx shadcn@latest registry add @000h-cojeev`. Use its real components and self-hosted typography, not an imitation. Reading this as a personal developer portfolio with Cojeev's warm editorial language. ENERGY 2 / RHYTHM 2 / MOTION 2.

- Typography: Bricolage Grotesque provides a recognizable, personable name and heading voice; DM Sans keeps longer technical descriptions easy to read.
- Color: Cojeev Paper canvas and ink, with olive as the single editorial accent; both light and dark modes must meet AA contrast.
- Hierarchy: name and role first, current work second, then repositories as evidence, qualifications and contact.
- Layout: a wide introduction, an experience list, a highlighted thesis followed by project rows, and a compact qualifications area. Content does not need a uniform wall of cards.
- Spacing: generous section gaps separate topics; tighter title/metadata gaps keep each record together.
- Paper CV: its own look, a blend the user asked for on 22 December of two drafts kept in `.work/cv-styles`. From "Livrea", the petrol band behind the name with slanted orange and sky stripes, which copy no team livery. From "Evidenziatore", section titles and technologies marked as with a highlighter, in the same sky blue; no stripes next to the titles. Three pages with generous spacing are preferred to two dense ones.
- Project archive: its header and content share 20–32px side insets, keeping separators clear of the rounded panel. The introduction gets a readable column of at least 220px on desktop; below 761px it sits above the list. A neutral paper surface and theme-aware text replace the painted accent panel in both themes.
- Illustration: one authored Cojeev cloud shape links the chosen visual system to Cloud Developer, without pretending to be a portrait, diagram or company logo.
- Icons: only controls with a clear meaning, such as theme, menu, download and external destinations.
- Motion: short disclosure and theme transitions explain state changes; content is never hidden behind scroll animation. Respect reduced motion.
- Header controls and outlined downloads use Cojeev's quiet mode for stable contrast and complete borders; filled-button motion is clipped within its hit area under zoom. The primary action stays ink/canvas in both modes, preserving olive as the single accent.

## Scope and content

English and Italian, with downloadable ATS CVs in both languages. Preserve FairLib, PositionPal, NesGen and Scooby. Older projects remain in a small archive, not as the page's main professional evidence. Show only the MSc in the main education record. Avoid private clients, metrics without evidence, student status, inflated skill claims, Terraform and named container engines. FairLib includes pre-processing and in-processing, not implemented post-processing. The professional certification is in preparation, not obtained or booked. Certifications have exact dates and proof links where supplied.

The 3 October alignment uses the approved CV summary and separates the toolkit into language, frameworks/libraries/SDKs, cloud services, tools, development practices and architectures. These labels distinguish specific technologies from ways of working without changing the editorial layout. Angular remains previous experience; other project languages are not presented as current professional skills. The English grade keeps the original Italian scale with an explanation of the distinction, not an unsupported GPA conversion.

## Side projects stories

A compact band between the hero and the experience shows each side project (Paddly, Telemetria) as a story ring: the product's round icon inside a turning ring in Instagram's story colours while unseen, a quiet neutral once seen (localStorage, read after mount so the prerendered HTML is identical). It exists to let a reader see, in under a minute, what Valerio builds outside work. The ring is a real link to the project page, so it works without JavaScript and for cmd/ctrl/middle click; a plain click opens an Instagram-style viewer instead. The viewer is deliberately the one dark, product-tinted surface on the page: each slide is HTML (the product's real screenshot, a short title, one line), on a ground tinted from the product's identity (Paddly dark with red, Telemetria black with green), in the site's own Bricolage Grotesque and DM Sans. Motion serves the gestures: tap zones, hold to pause, swipe to move between projects as a 3D cube that tracks the finger one to one and settles with the release velocity, swipe down to close with the card and backdrop linked to the same value. Everything except those gestures is quiet: slide changes are a 200ms fade, open and close are 300ms and 180ms ease-out from the ring, keyboard actions are never animated. Reduced motion: no auto-advance, no pause control, no cube (cross-fade), vertical tracking kept only so the swipe-down close stays direct. Content is never hidden behind the stories: the section is plain content and every slide is reachable by keyboard.

## Interaction and state plan

### October 16 refinement

- Visual thesis: keep the existing warm paper, ink and olive palette, with quiet surfaces and readable technical copy in both themes.
- Content plan: introduce the current work without naming the employer in the profile, include the 2025 graduation year, and distinguish everyday work tools from other technologies used in university projects and earlier roles. The user confirmed Kotlin, Scala, Angular, gRPC, RabbitMQ, PostgreSQL, Akka, TensorFlow and PyTorch for that second group; no proficiency scores are implied.
- Interaction thesis: the project archive keeps a neutral surface when expanded, uses a simple rotating chevron, and retains an inset keyboard focus indicator. Existing disclosure and theme motion remain; reduced motion is respected.
- The header keeps the panel's background on pointer hover, avoiding a separate coloured strip in both themes.

Navigation anchors, project disclosures, language switch, light/dark switch, native email link and PDF downloads all have real destinations or state changes. Content is local and prerendered, so no synthetic loading/empty states for nonexistent fetching. A recoverable error boundary and useful no-JavaScript content protect the main reader journey. On narrow screens the menu opens in normal flow, closes on destination/Escape, and retains visible focus. Mobile actions are at least 44px tall.

## Verification and deployment

Typecheck, production build, static HTML check and browser click-through at 320, 375, 768 and 1440px; both languages, both themes, keyboard, reduced motion, contrast, console, local PDFs and link targets. Test the production preview, not just development mode. Keep an element-by-element record in `QA.md`. The build outputs a static `dist` for GitHub Pages. The user authorized commit and publication on the existing `master` branch on 16 October. Current verification uses headless browsers without opening foreground windows; distinguish current results from historical checks.
