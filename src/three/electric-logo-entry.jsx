import React from 'react';
import { createRoot } from 'react-dom/client';
import ElectricLogo from '../../components/electric-logo/ElectricLogo.jsx';

// The React Bits canvas is a decorative layer, not the live 3D logo itself.
class ElectricBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}
export function createElectricLogo(host) {
  const layer = document.createElement('span');
  layer.className = 'electric-layer';
  layer.setAttribute('aria-hidden', 'true');
  host.appendChild(layer);
  const root = createRoot(layer);
  const debug = new URLSearchParams(location.search).has('three-debug');
  let frames = 0;
  root.render(<ElectricBoundary><ElectricLogo
    src="assets/three/nav-m-outline.svg" color="#b5f4ff" glowColor="#36aabd"
    scale={0.77} intensity={0.58} glow={0.24} thickness={0.36}
    strands={2} bend={0.4} crackle={1.2} arcs={0.65} flicker={0.4}
    fill={0} speed={1.8} cursorIntensity={0.8} cursorRadius={20} interactive
    onRender={debug ? () => { host.dataset.electricFrames = String(++frames); } : undefined}
  /></ElectricBoundary>);
  return { dispose() { root.unmount(); layer.remove(); } };
}
