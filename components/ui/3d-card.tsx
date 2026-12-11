"use client";

import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const MouseEnterContext = createContext<[boolean, React.Dispatch<React.SetStateAction<boolean>>] | undefined>(undefined);

export const CardContainer = ({ children, className, containerClassName }: {
  children?: React.ReactNode; className?: string; containerClassName?: string;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const touching = useRef(false);
  const [isMouseEntered, setIsMouseEntered] = useState(false);
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!containerRef.current || !surfaceRef.current || (e.pointerType === "touch" && !touching.current)) return;
    const { left, top, width, height } = surfaceRef.current.getBoundingClientRect();
    const x = Math.max(-12, Math.min(12, (e.clientX - left - width / 2) / 25));
    const y = Math.max(-12, Math.min(12, (e.clientY - top - height / 2) / 25));
    containerRef.current.style.transform = `rotateY(${x}deg) rotateX(${y}deg)`;
  };
  const leave = () => {
    touching.current = false;
    setIsMouseEntered(false);
    if (containerRef.current) containerRef.current.style.transform = "rotateY(0deg) rotateX(0deg)";
  };
  useEffect(() => {
    const onVisibility = () => { if (document.hidden) leave(); };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);
  return (
    <MouseEnterContext.Provider value={[isMouseEntered, setIsMouseEntered]}>
      <div ref={surfaceRef} className={cn("py-20 flex items-center justify-center", containerClassName)} style={{ perspective: "1000px" }}>
        <div
          ref={containerRef}
          onPointerEnter={e => { if (e.pointerType !== "touch") setIsMouseEntered(true); }}
          onPointerMove={move}
          onPointerLeave={leave}
          onPointerDown={e => {
            if (e.pointerType !== "touch" || (e.target as Element).closest("a,button,input,select,textarea,[role=button]")) return;
            touching.current = true; setIsMouseEntered(true); move(e);
          }}
          onPointerUp={e => { if (e.pointerType === "touch") leave(); }}
          onPointerCancel={leave}
          onFocus={() => setIsMouseEntered(true)}
          onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) leave(); }}
          className={cn("flex items-center justify-center relative transition-all duration-200 ease-linear", className)}
          style={{ transformStyle: "preserve-3d" }}
        >{children}</div>
      </div>
    </MouseEnterContext.Provider>
  );
};

export const CardBody = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={cn("h-96 w-96 [transform-style:preserve-3d] [&>*]:[transform-style:preserve-3d]", className)}>{children}</div>
);

export const CardItem = ({ as: Tag = "div", children, className, translateX = 0, translateY = 0, translateZ = 0, rotateX = 0, rotateY = 0, rotateZ = 0, ...rest }: {
  as?: React.ElementType; children: React.ReactNode; className?: string;
  translateX?: number | string; translateY?: number | string; translateZ?: number | string;
  rotateX?: number | string; rotateY?: number | string; rotateZ?: number | string;
  [key: string]: unknown;
}) => {
  const ref = useRef<HTMLElement>(null);
  const [isMouseEntered] = useMouseEnter();
  useEffect(() => {
    if (!ref.current) return;
    ref.current.style.transform = isMouseEntered
      ? `translateX(${translateX}px) translateY(${translateY}px) translateZ(${translateZ}px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) rotateZ(${rotateZ}deg)`
      : "translateX(0px) translateY(0px) translateZ(0px) rotateX(0deg) rotateY(0deg) rotateZ(0deg)";
  }, [isMouseEntered, translateX, translateY, translateZ, rotateX, rotateY, rotateZ]);
  return <Tag ref={ref} className={cn("w-fit transition duration-200 ease-linear", className)} {...rest}>{children}</Tag>;
};

export const useMouseEnter = () => {
  const context = useContext(MouseEnterContext);
  if (context === undefined) throw new Error("useMouseEnter must be used within a MouseEnterProvider");
  return context;
};
