import React, { useEffect, useLayoutEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import ThreeDCardDemo from "@/components/3d-card-demo";
import { useMouseEnter } from "@/components/ui/3d-card";

const container = document.querySelector<HTMLElement>(".hero-tilt-container");
const scene = container?.querySelector<HTMLElement>(".hero-scene");
if (container && scene) {
  const parent = container;
  const card = scene;
  const host = document.createElement("div");
  host.id = "cometCardRoot";
  parent.appendChild(host);

  function ExistingCard() {
    const ref = useRef<HTMLDivElement>(null);
    const [active] = useMouseEnter();
    useLayoutEffect(() => {
      ref.current?.appendChild(card);
      card.classList.add("card-depth-ready");
      return () => {
        card.classList.remove("card-depth-ready", "card-depth-active");
        if (host.parentNode === parent) parent.insertBefore(card, host);
      };
    }, []);
    useEffect(() => { card.classList.toggle("card-depth-active", active); }, [active]);
    return <div ref={ref} style={{ transformStyle: "preserve-3d" }} />;
  }
  class Boundary extends React.Component<{children: React.ReactNode}, {failed: boolean}> {
    state = {failed: false};
    static getDerivedStateFromError() { return {failed: true}; }
    componentDidCatch() { card.classList.remove("card-depth-ready", "card-depth-active"); if (host.parentNode === parent) parent.insertBefore(card, host); }
    render() { return this.state.failed ? null : this.props.children; }
  }
  const mount = () => createRoot(host).render(<Boundary><ThreeDCardDemo><ExistingCard /></ThreeDCardDemo></Boundary>);
  if (card.contains(document.activeElement)) {
    const onFocusOut = () => queueMicrotask(() => {
      if (!card.contains(document.activeElement)) { card.removeEventListener("focusout", onFocusOut); mount(); }
    });
    card.addEventListener("focusout", onFocusOut);
  } else mount();
}
