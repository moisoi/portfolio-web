"use client";
import React from "react";
import { CardBody, CardContainer, CardItem } from "@/components/ui/3d-card";

// The portfolio's own interactive card replaces the reference's example content.
export default function ThreeDCardDemo({ children }: { children: React.ReactNode }) {
  return <CardContainer containerClassName="p-0 w-full" className="w-full">
    <CardBody className="w-full h-auto">
      <CardItem className="w-full" translateZ={0}>{children}</CardItem>
    </CardBody>
  </CardContainer>;
}
