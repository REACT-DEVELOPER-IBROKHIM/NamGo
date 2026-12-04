"use client";

import type { SVGProps } from "react";
import { useGuideMood } from "@/lib/assistant/useGuideMood";
import { GuideFace } from "./GuideFace";

// The face wherever it should react to the chat: tab bar, Home card, latest chat avatar
export function LiveGuideFace(props: SVGProps<SVGSVGElement>) {
  return <GuideFace {...props} mood={useGuideMood()} live />;
}
