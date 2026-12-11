# HerCycle 3D card and portfolio highlights

The portfolio remains a static HTML/CSS/JavaScript site with no shadcn `components.json`. The existing interactive HerCycle scene is enhanced by a small React/TypeScript island using `components/ui/3d-card.tsx`. The component exports `CardContainer`, `CardBody`, `CardItem`, and `useMouseEnter`, uses the existing `cn` helper, and retains Tailwind utilities. Tailwind v4 utilities are built without preflight, unlayered to work with the site's reset, and scoped to the island. The pre-existing `cometCardRoot` id remains solely as a stable build scope; the old Comet component is not mounted.

## Adaptation and differences from the supplied 3D-card source

- The sample demo's image, copy, links, dimensions, and demo buttons are replaced by the existing HerCycle card. This preserves its responsive sizing, scene switch, case study, live-app link and other existing event listeners rather than replacing them with static sample content or an external image.
- As the page is static HTML rather than a React application, the demo wrapper mounts the original DOM inside a lazy React island instead of recreating its content in JSX. Mounting waits for focus to leave the original card. An error boundary restores the original card; before loading, if the bundle fails, or with JavaScript disabled, the native card remains visible. The native CSS-only fine-pointer tilt is the fallback; interactive scene toggles and the dialog require the page script.
- Since the original content is existing DOM rather than individual React `CardItem`s, its header, stage and footer get CSS `translateZ` depths while the adapted wrapper uses `CardItem` with zero depth. The `CardItem` export retains configurable translation and rotation for React content. The card's overflow, isolation and backdrop-filter are adjusted only when the island is ready, preventing 3D flattening; the existing card's color treatment remains.
- Pointer events replace mouse-only handling, so an actual mouse or pen works even on hybrid devices. Touching a non-control area previews the tilt without pointer capture or scroll prevention; links and controls keep their native touch behavior. Keyboard focus also lifts the planes. Tilt is measured on a stationary outer surface and clamped to 12 degrees to avoid feedback and excessive rotation. It resets on exit, touch release/cancel, blur and hidden page.
- The site deliberately follows the user's instruction not to disable motion based on OS preference or reported device capability. True WebGL failures do not disable this CSS/React effect. The site has one dark visual design and does not add a light-theme switch; both system color preferences were tested.
- No shadcn CLI, Next.js image component, new remote assets, or new dependencies were needed. The reference's exported component names, context/hook, `cn`, perspective and Tailwind approach are retained; local integration and accessibility/lifecycle behavior differ for the reasons above.

## Hero entrance

The original hero copy and buttons slide upward into position with a staggered perspective entrance inspired by the reference. `src/hero-entrance.js` starts it after the splash and only when the hero is visible; it does not cycle project content or add controls, thumbnails, or imagery. The content remains visible without JavaScript or Web Animations support. Keyboard focus cancels any in-progress entrance so controls are immediately usable. The HerCycle card remains independent and interactive.

## Differences from the supplied Focus Cards demo

`components/ui/focus-cards.tsx` exports the supplied-style `Card` and `FocusCards`, with a demo using local project imagery. The live Recent builds section **does not mount that image-only React grid**: its existing semantic, content-rich project articles contain buttons, links, artwork, and case-study behavior that must not be replaced. Instead, equivalent scoped CSS applies the reference's 8px blur, 0.98 scale, and 300ms ease-out to non-hovered cards. A 50% black overlay fades over the focused card's artwork, rather than hiding its existing titles or controls beneath an image-only overlay. Existing responsive grid dimensions, content, and palette remain.

The effect works without JavaScript on fine hover devices, and also follows keyboard `:focus-visible`; a focused card is never blurred by a different hovered card. Touch-only devices keep all cards readable. The effect is independent of WebGL availability. The static site's dark design is unchanged by system light/dark preference; the standalone React reference retains its dark variant. Modern CSS `:has()` is required for the visual focus effect; unsupported browsers retain readable, functional cards.

## Build and test

Run `npm install`, `npm run check:cards`, `npm run build:cards`, and `npm run serve`. Deploy the generated `assets/cards/` files and `src/hero-entrance.js` alongside the static site. Test the hero entrance on desktop and touch layouts, tab through controls, switch Experience/Architecture, and open the case studies. Disable JavaScript, block `assets/cards/cards.js`, and disable WebGL to check fallbacks. The site does not alter animation based on the OS reduced-motion setting; background/offscreen lifecycle pauses remain.

The terminal remains a local interactive shell: it types its boot commands on entry and accepts visitor commands. The requested prominent simulation labels have been removed; its accessible name and `help` output still describe its local, non-system behavior.
