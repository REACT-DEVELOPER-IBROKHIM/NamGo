import type { ReactNode, SVGProps } from "react";

// Line icons from the NamGo design: 24px grid, round caps, stroke follows text color
function Icon({ children, ...props }: SVGProps<SVGSVGElement> & { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      width={22}
      height={22}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {children}
    </svg>
  );
}

export const ExploreIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon {...props}>
    <circle cx="12" cy="12" r="9" />
    <path d="M15.5 8.5l-2 5-5 2 2-5z" />
  </Icon>
);

export const MapIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon {...props}>
    <path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14" />
  </Icon>
);

export const TripIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon {...props}>
    <rect x="4" y="5" width="16" height="15" rx="3" />
    <path d="M8 3v4M16 3v4M4 10h16" />
  </Icon>
);

export const BackIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon width={20} height={20} strokeWidth={2.4} {...props}>
    <path d="M15 6l-6 6 6 6" />
  </Icon>
);

export const PinIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon width={16} height={16} {...props}>
    <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" />
    <circle cx="12" cy="9.5" r="2.5" />
  </Icon>
);

export const ArrowIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon width={18} height={18} strokeWidth={2.4} {...props}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Icon>
);

export const TrendIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon width={14} height={14} strokeWidth={2.4} {...props}>
    <path d="M3 17l6-6 4 4 8-8M15 7h6v6" />
  </Icon>
);

export const ChevronIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon width={20} height={20} {...props}>
    <path d="M9 6l6 6-6 6" />
  </Icon>
);

export const LanguageIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon width={18} height={18} {...props}>
    <path d="M4 5h9M8.5 3v2M6 9c1.3 2.6 3.4 4.6 6 6M11 5c-.9 4-3.4 7.4-7 9.5M13 21l4-9 4 9M14.5 18h5" />
  </Icon>
);

export const CheckIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon width={18} height={18} strokeWidth={2.4} {...props}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Icon>
);
