import React from "react";
import { CometCard } from "@/components/ui/comet-card";

// The live demo wraps the existing, interactive HerCycle card, not a stock image.
export default function CometCardDemo({ children, disabled = false }: { children: React.ReactNode; disabled?: boolean }) {
  return <CometCard disabled={disabled}>{children}</CometCard>;
}
