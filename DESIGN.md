# Design direction

## Direction

- Product: Messay Mohammed's full-stack and mobile development portfolio, presenting projects, experience and ways to get in touch.
- Character: technical, composed, human.
- World: dark work surfaces, product interfaces and architectural diagrams.
- Moments: the HerCycle product and system views, and the portfolio's simulated local terminal.
- Signature: restrained architectural lines and the existing amber and cyan accents.

The existing color tokens live in `index.html` (`--amber: #f2a65a` and `--cyan: #67d6ea`). Preserve the established palette and typography rather than introducing a replacement token system.

## Removed patterns

No design patterns were removed as part of the WebGL fallback refinement.

## Approved exceptions

The user approved preserving the site's existing gradients, labels, surfaces, colors and capable-device motion despite conflicts with the attached design-taste guidance. The site does not change the device's operating-system motion preference. Its local low-motion fallback applies only when WebGL 2 or the renderer is unavailable, or a rendering context is lost.

## Comet and Focus card reference exceptions

The requested Comet glare/large shadow and the standalone Focus Cards reference's grayscale, gradient, opacity, and dark-variant utilities intentionally match the supplied effects. The live project cards retain the approved palette and content. Scoped generated CSS and the minified React/Motion bundle also appear in an all-files scan; they are build outputs, not global site restyling. `SCAN_ALL=1 SRC=. node scripts/design-scan.mjs` still reports these and pre-existing approved design patterns; it is not a passing scan.
