import type { DetailedHTMLProps, HTMLAttributes } from "react";

// <model-viewer> from @google/model-viewer, with the attributes SightPreview uses.
// Its package types the element for lit, not for JSX
type ModelViewerProps = DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & {
  src?: string;
  alt?: string;
  "camera-controls"?: "";
  "auto-rotate"?: "";
  "shadow-intensity"?: string;
  exposure?: string;
  "camera-orbit"?: string;
  "interaction-prompt"?: "auto" | "none";
};

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "model-viewer": ModelViewerProps;
    }
  }
}
