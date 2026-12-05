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

// Two-tone flame for "Trending now": coral body, sun-yellow core
export const FireIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg aria-hidden="true" width={28} height={28} viewBox="0 0 24 24" {...props}>
    <path
      className="fill-coral"
      d="M12.6 2.2c.7 3.3 5.9 5.7 5.9 11.3a6.5 6.5 0 0 1-13 0c0-2.8 1.5-4.8 3-6.1.2 1.9 1.1 3.2 2.3 3.6-.4-3.2.1-6.1 1.8-8.8z"
    />
    <path
      className="fill-sun"
      d="M12 20.6a2.9 2.9 0 0 1-2.9-2.9c0-1.8 1.4-2.8 2.9-4.6 1.5 1.8 2.9 2.8 2.9 4.6a2.9 2.9 0 0 1-2.9 2.9z"
    />
  </svg>
);

export const ChevronIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon width={20} height={20} {...props}>
    <path d="M9 6l6 6-6 6" />
  </Icon>
);

export const BedIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon {...props}>
    <path d="M3 19V6M3 16h18M21 19v-5a3 3 0 0 0-3-3h-7v5" />
    <circle cx="7" cy="11.5" r="1.8" />
  </Icon>
);

export const RestaurantIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon {...props}>
    <path d="M7 3v18M4 3v4a3 3 0 0 0 6 0V3M17 21V3c-2 1.5-3 4.5-3 8.5 0 1 .5 1.5 1.5 1.5H17" />
  </Icon>
);

export const LandmarkIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon {...props}>
    <path d="M4 21h16M6 21v-7h12v7M10 21v-3a2 2 0 0 1 4 0v3M6 14a6 6 0 0 1 12 0M12 8V4" />
  </Icon>
);

// A card going into a cash machine's slot
export const AtmIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon {...props}>
    <path d="M3 9V6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3M7 9h10M8 9v11h8V9M11 13h2" />
  </Icon>
);

// Four circles, like the category circles the places button opens
export const PlacesIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon {...props}>
    <circle cx="7" cy="7" r="3" />
    <circle cx="17" cy="7" r="3" />
    <circle cx="7" cy="17" r="3" />
    <circle cx="17" cy="17" r="3" />
  </Icon>
);

export const StarIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon width={14} height={14} fill="currentColor" className="text-sun" {...props}>
    <path d="M12 4l2.5 5.1 5.5.8-4 3.9.9 5.6-4.9-2.6-4.9 2.6.9-5.6-4-3.9 5.5-.8z" />
  </Icon>
);

export const PhoneIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon width={18} height={18} {...props}>
    <path d="M6 3h3l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z" />
  </Icon>
);

export const RouteIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon width={18} height={18} {...props}>
    <path d="M21 3L10 14M21 3l-7 18-4-7-7-4z" />
  </Icon>
);

export const LocateIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon width={20} height={20} {...props}>
    <circle cx="12" cy="12" r="6.5" />
    <path d="M12 2v3.5M12 18.5V22M2 12h3.5M18.5 12H22" />
  </Icon>
);

export const CloseIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon width={20} height={20} strokeWidth={2.4} {...props}>
    <path d="M6 6l12 12M18 6L6 18" />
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

export const PlusIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon width={20} height={20} strokeWidth={2.4} {...props}>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);

export const CurrencyIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon width={18} height={18} {...props}>
    <path d="M12 3v18M16.5 7.5C15.8 6 14.2 5 12 5c-2.5 0-4.5 1.3-4.5 3.4S9.5 11.4 12 12s4.5 1.5 4.5 3.6S14.5 19 12 19c-2.2 0-3.8-1-4.5-2.5" />
  </Icon>
);

export const SwapIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon width={20} height={20} strokeWidth={2.4} {...props}>
    <path d="M8 4v16M4 8l4-4 4 4M16 20V4M12 16l4 4 4-4" />
  </Icon>
);

// NamGo's guide: a flower with a friendly face, the AI's mark wherever it appears
export const GuideIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon strokeWidth={1.8} {...props}>
    <path d="M15.3 6.28A3.4 3.4 0 1 1 18.6 12A3.4 3.4 0 1 1 15.3 17.72A3.4 3.4 0 1 1 8.7 17.72A3.4 3.4 0 1 1 5.4 12A3.4 3.4 0 1 1 8.7 6.28A3.4 3.4 0 1 1 15.3 6.28z" />
    <circle cx="12" cy="12" r="4.6" />
    <path d="M10.2 10.6v.8M13.8 10.6v.8M10.6 13.4q1.4 1.1 2.8 0" />
  </Icon>
);

export const AttachIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon width={20} height={20} {...props}>
    <path d="m20 11.5-7.8 7.8a5 5 0 0 1-7.1-7.1l8.2-8.2a3.3 3.3 0 0 1 4.7 4.7l-8.2 8.2a1.7 1.7 0 0 1-2.4-2.4l7.4-7.4" />
  </Icon>
);

export const FileIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon width={20} height={20} {...props}>
    <path d="M14 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V8z" />
    <path d="M14 3v5h5M9 13h6M9 17h4" />
  </Icon>
);

export const MicIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon width={20} height={20} {...props}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
  </Icon>
);

export const SendIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon width={20} height={20} strokeWidth={2.4} {...props}>
    <path d="M12 19V5M6 11l6-6 6 6" />
  </Icon>
);

export const BadgeIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon width={14} height={14} {...props}>
    <path d="M12 3l2.4 1.8 3 .1.9 2.9 2.4 1.8-.9 2.9.9 2.9-2.4 1.8-.9 2.9-3 .1L12 21l-2.4-1.8-3-.1-.9-2.9-2.4-1.8.9-2.9-.9-2.9 2.4-1.8.9-2.9 3-.1z" />
    <path d="M8.5 12l2.5 2.5 4.5-5" />
  </Icon>
);
