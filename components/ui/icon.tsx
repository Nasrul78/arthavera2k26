/**
 * Central icon registry.
 *  - Thematic / medieval icons: react-icons "Game Icons" set (gi) — crowns, swords, shields, castles.
 *  - Utility UI icons (menu, close, chevrons, etc.): lucide-react.
 * Always import icons from here so the set stays consistent and tree-shakeable.
 */
import type { ComponentType, SVGProps } from "react";
import {
  GiCrown, GiCastle, GiCrossedSwords, GiShield, GiScrollUnfurled, GiLaurelCrown, GiTrophyCup,
  GiLion, GiSpellBook, GiTorch, GiBugleCall, GiQuillInk, GiCompass, GiDove, GiKnightBanner,
  GiSoccerBall, GiHandheldFan, GiGamepad, GiMicrophone, GiGuitar, GiDrum, GiBallerinaShoes,
  GiSnowflake1, GiOakLeaf, GiCalendar, GiPositionMarker, GiPhotoCamera,
} from "react-icons/gi";
import {
  Menu, X, ChevronDown, ChevronRight, ChevronLeft, ArrowRight, Check, Info, AlertTriangle,
  Search, ExternalLink, Download, Loader2, Phone, Mail, Clock,
} from "lucide-react";
import { FaInstagram, FaTiktok, FaYoutube, FaWhatsapp } from "react-icons/fa6";

export const icons = {
  // Kingdom / theme
  crown: GiCrown, castle: GiCastle, swords: GiCrossedSwords, shield: GiShield, scroll: GiScrollUnfurled,
  laurel: GiLaurelCrown, trophy: GiTrophyCup, lion: GiLion, spellbook: GiSpellBook, torch: GiTorch,
  bugle: GiBugleCall, quill: GiQuillInk, compass: GiCompass, dove: GiDove, banner: GiKnightBanner,
  snowflake: GiSnowflake1, leaf: GiOakLeaf, calendar: GiCalendar, location: GiPositionMarker, camera: GiPhotoCamera,
  // Competitions & performances
  futsal: GiSoccerBall, handball: GiHandheldFan, esport: GiGamepad, vocal: GiMicrophone, band: GiGuitar,
  drum: GiDrum, dance: GiBallerinaShoes,
  // UI utility
  menu: Menu, close: X, chevronDown: ChevronDown, chevronRight: ChevronRight, chevronLeft: ChevronLeft,
  arrowRight: ArrowRight, check: Check, info: Info, warning: AlertTriangle, search: Search,
  external: ExternalLink, download: Download, spinner: Loader2, phone: Phone,
  mail: Mail, clock: Clock,
  // Social brands (Font Awesome 6)
  instagram: FaInstagram, tiktok: FaTiktok, youtube: FaYoutube, whatsapp: FaWhatsapp,
} satisfies Record<string, ComponentType<SVGProps<SVGSVGElement> & { size?: number | string }>>;

export type IconName = keyof typeof icons;

type IconProps = {
  name: IconName;
  size?: number;
  className?: string;
  /** Accessible label. Omit for decorative icons (they get aria-hidden). */
  label?: string;
};

export function Icon({ name, size = 20, className, label }: IconProps) {
  const Cmp = icons[name] as ComponentType<SVGProps<SVGSVGElement> & { size?: number }>;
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
