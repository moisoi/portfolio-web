"use client";
import React, { useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useMotionTemplate,
} from "motion/react";
import { cn } from "@/lib/utils";

export const CometCard = ({
  rotateDepth = 17.5,
  translateDepth = 20,
  className,
  children,
  disabled = false,
}: {
  rotateDepth?: number;
  translateDepth?: number;
  className?: string;
  children: React.ReactNode;
  disabled?: boolean;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const touchActive = useRef(false);
  const [touchPreview, setTouchPreview] = useState(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const mouseXSpring = useSpring(x);
  const mouseYSpring = useSpring(y);
  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], [`-${rotateDepth}deg`, `${rotateDepth}deg`]);
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], [`${rotateDepth}deg`, `-${rotateDepth}deg`]);
  const translateX = useTransform(mouseXSpring, [-0.5, 0.5], [`-${translateDepth}px`, `${translateDepth}px`]);
  const translateY = useTransform(mouseYSpring, [-0.5, 0.5], [`${translateDepth}px`, `-${translateDepth}px`]);
  const glareX = useTransform(mouseXSpring, [-0.5, 0.5], [0, 100]);
  const glareY = useTransform(mouseYSpring, [-0.5, 0.5], [0, 100]);
  const glareBackground = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255, 255, 255, 0.9) 10%, rgba(255, 255, 255, 0.75) 20%, rgba(255, 255, 255, 0) 80%)`;
  // Detect the actual pointer rather than the primary-pointer media query:
  // hybrid devices can report touch as primary while a mouse is in use.
  const enabled = !disabled;

  useEffect(() => {
    const reset = () => { x.set(0); y.set(0); };
    if (!enabled) {
      x.jump(0); y.jump(0); mouseXSpring.jump(0); mouseYSpring.jump(0);
      touchActive.current = false; setTouchPreview(false);
    }
    const visibility = () => { if (document.hidden) reset(); };
    document.addEventListener("visibilitychange", visibility);
    return () => document.removeEventListener("visibilitychange", visibility);
  }, [enabled, x, y, mouseXSpring, mouseYSpring]);

  const setPosition = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!enabled || !ref.current) return;
    // Measure the stationary perspective surface, not the moving card itself.
    const rect = ref.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    x.set(Math.max(-0.5, Math.min(0.5, (e.clientX - rect.left) / rect.width - 0.5)));
    y.set(Math.max(-0.5, Math.min(0.5, (e.clientY - rect.top) / rect.height - 0.5)));
  };
  const reset = () => { x.set(0); y.set(0); touchActive.current = false; setTouchPreview(false); };
  const pointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!enabled || e.pointerType !== "touch" || (e.target as Element).closest("a, button, input, select, textarea, [role=button]")) return;
    touchActive.current = true; setTouchPreview(true); setPosition(e);
  };
  const pointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "touch" || touchActive.current) setPosition(e);
  };
  const pointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" || e.type === "pointerleave" || e.type === "pointercancel") reset();
  };

  return (
    <div ref={ref} className={cn("perspective-distant transform-3d", className)}
      onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerLeave={pointerEnd} onPointerUp={pointerEnd} onPointerCancel={pointerEnd}>
      <motion.div
        style={{
          rotateX,
          rotateY,
          translateX,
          translateY,
          boxShadow: "rgba(0, 0, 0, 0.01) 0px 520px 146px 0px, rgba(0, 0, 0, 0.04) 0px 333px 133px 0px, rgba(0, 0, 0, 0.26) 0px 83px 83px 0px, rgba(0, 0, 0, 0.29) 0px 21px 46px 0px",
        }}
        initial={{ scale: 1, z: 0 }}
        animate={enabled && touchPreview ? { scale: 1.05, z: 50 } : { scale: 1, z: 0 }}
        whileHover={enabled ? { scale: 1.05, z: 50 } : undefined}
        transition={{ duration: 0.2 }}
        className="relative rounded-2xl"
      >
        {children}
        <motion.div
          className="pointer-events-none absolute inset-0 z-50 h-full w-full rounded-[16px] mix-blend-overlay"
          aria-hidden="true"
          style={{ background: glareBackground, opacity: enabled ? 0.6 : 0 }}
          transition={{ duration: 0.2 }}
        />
      </motion.div>
    </div>
  );
};
