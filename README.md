# portfolio-web
personal portfolio website

The optional static-site 3D enhancement, electric navigation overlay, development commands, testing checklist, and rollback instructions are documented in [THREE_FEATURE.md](THREE_FEATURE.md).

The every-visit CoreSpin-inspired splash and its accessibility, testing and rollback behavior are documented in [SPLASH_FEATURE.md](SPLASH_FEATURE.md).

The 3D and Focus card integrations, hero entrance, differences from their demos, and build/test commands are documented in [HERCYCLE_CARD_3D.md](HERCYCLE_CARD_3D.md).

About statistics use `src/about-stats.js` to run a one-time damped spring count when each card enters view. The original final values remain available without JavaScript or IntersectionObserver, and assistive technology receives stable values instead of every animation frame. Run `npm run serve` and scroll through the About cards to test; the counters pause while hidden or offscreen.
