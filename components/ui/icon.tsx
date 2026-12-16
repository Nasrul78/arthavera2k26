/**
 * Central icon registry.
 *  - All UI & medieval icons: lucide-react (lightweight per-icon ESM modules).
 *  - Social brand icons: tiny inline SVGs (avoids shipping multi-MB icon barrels).
 * Always import icons from here so the set stays consistent.
 */
import type { ComponentType, SVGProps } from "react";
import {
  Crown, Castle, Swords, Shield, ScrollText, Award, Trophy, Sparkles,
  BookOpen, Flame, Megaphone, Feather, Compass, Bird, Flag,
  CircleDot, Volleyball, Gamepad2, Mic, Guitar, Drum, Music,
  Snowflake, Leaf, Calendar, MapPin, Camera,
  Menu, X, Plus, Minus, User, Users, AtSign, ChevronDown, ChevronRight, ChevronLeft,
  ArrowRight, Check, Copy, Info, AlertTriangle, Search, ExternalLink, Download, Loader2,
  Phone, Mail, Clock, Lock, Hourglass,
} from "lucide-react";

type SvgIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

function BrandSvg({ size = 20, children, ...props }: SvgIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {children}
    </svg>
  );
}

const InstagramIcon = (p: SvgIconProps) => (
  <BrandSvg {...p}>
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </BrandSvg>
);

const TiktokIcon = (p: SvgIconProps) => (
  <BrandSvg {...p}>
    <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
  </BrandSvg>
);

const YoutubeIcon = (p: SvgIconProps) => (
  <BrandSvg {...p}>
    <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
    <path d="m10 15 5-3-5-3z" />
  </BrandSvg>
);

const WhatsappIcon = (p: SvgIconProps) => (
  <BrandSvg {...p}>
    <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" />
    <path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1" />
  </BrandSvg>
);

export const icons = {
  // Kingdom / theme
  crown: Crown, castle: Castle, swords: Swords, shield: Shield, scroll: ScrollText,
  laurel: Award, trophy: Trophy, lion: Sparkles, spellbook: BookOpen, torch: Flame,
  bugle: Megaphone, quill: Feather, compass: Compass, dove: Bird, banner: Flag,
  snowflake: Snowflake, leaf: Leaf, calendar: Calendar, location: MapPin, camera: Camera,
  // Competitions & performances
  futsal: CircleDot, handball: Volleyball, esport: Gamepad2, vocal: Mic, band: Guitar,
  drum: Drum, dance: Music,
  // UI utility
  menu: Menu, close: X, plus: Plus, minus: Minus, user: User, users: Users, atSign: AtSign,
  chevronDown: ChevronDown, chevronRight: ChevronRight, chevronLeft: ChevronLeft,
  arrowRight: ArrowRight, check: Check, copy: Copy, info: Info, warning: AlertTriangle, search: Search,
  external: ExternalLink, download: Download, spinner: Loader2,
  phone: Phone, mail: Mail, clock: Clock, lock: Lock, hourglass: Hourglass,
  // Social brands
  instagram: InstagramIcon, tiktok: TiktokIcon, youtube: YoutubeIcon, whatsapp: WhatsappIcon,
} satisfies Record<string, ComponentType<SvgIconProps>>;

export type IconName = keyof typeof icons;

type IconProps = {
  name: IconName;
  size?: number;
  className?: string;
  /** Accessible label. Omit for decorative icons (they get aria-hidden). */
  label?: string;
};

export function Icon({ name, size = 20, className, label }: IconProps) {
  const Cmp = icons[name];
  return (
    <Cmp
      size={size}
      className={className}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? "img" : undefined}
      focusable="false"
    />
  );
}
