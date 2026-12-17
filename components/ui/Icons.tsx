import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };
const b = ({ size = 20, ...r }: P) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  ...r,
});

export const IStar = (p: P) => <svg {...b(p)}><path d="m12 3 2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z" /></svg>;
export const IFlame = (p: P) => <svg {...b(p)}><path d="M12 21c-3.6 0-6-2.4-6-5.6 0-3.6 3-5.4 3.6-8.9C12 8 13 10 13 12c1-.6 1.6-1.8 1.7-3C16.9 10.6 18 12.8 18 15.4 18 18.6 15.6 21 12 21z" /></svg>;
export const IPlot = (p: P) => <svg {...b(p)}><path d="M3 7h18M3 7l2-3h14l2 3M5 7v12h14V7M9 21v-6h6v6" /></svg>;
export const IFlat = (p: P) => <svg {...b(p)}><rect x="6" y="3" width="12" height="18" rx="1" /><path d="M9.5 7h1M13.5 7h1M9.5 11h1M13.5 11h1M9.5 15h1M13.5 15h1" /></svg>;
export const IVilla = (p: P) => <svg {...b(p)}><path d="m3 11 9-7 9 7M5 9.5V20h14V9.5M10 20v-5h4v5" /></svg>;
export const ITower = (p: P) => <svg {...b(p)}><path d="M4 21V9l6-3v15M10 21V3l10 4v14M3 21h18M13 9h4M13 13h4M13 17h4" /></svg>;
export const IBriefcase = (p: P) => <svg {...b(p)}><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18" /></svg>;
export const ICube = (p: P) => <svg {...b(p)}><path d="m12 2 9 5v10l-9 5-9-5V7z" /><path d="m3 7 9 5 9-5M12 12v10" /></svg>;
export const IHeart = ({ filled, ...p }: P & { filled?: boolean }) => <svg {...b(p)} fill={filled ? "currentColor" : "none"}><path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" /></svg>;
export const ISearch = (p: P) => <svg {...b(p)}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>;
export const IPin = (p: P) => <svg {...b(p)}><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>;
export const IArrowRight = (p: P) => <svg {...b(p)}><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
export const IArrowUp = (p: P) => <svg {...b(p)}><path d="M12 19V5M6 11l6-6 6 6" /></svg>;
export const IChevronLeft = (p: P) => <svg {...b(p)}><path d="m15 18-6-6 6-6" /></svg>;
export const IChevronRight = (p: P) => <svg {...b(p)}><path d="m9 6 6 6-6 6" /></svg>;
export const IChevronDown = (p: P) => <svg {...b(p)}><path d="m6 9 6 6 6-6" /></svg>;
export const IClose = (p: P) => <svg {...b(p)}><path d="M18 6 6 18M6 6l12 12" /></svg>;
export const IPlay = (p: P) => <svg {...b(p)}><path d="M7 4.5v15l12-7.5z" /></svg>;
export const IPause = (p: P) => <svg {...b(p)}><path d="M8 5v14M16 5v14" /></svg>;
export const ICheck = (p: P) => <svg {...b(p)}><path d="M20 6 9 17l-5-5" /></svg>;
export const IPhone = (p: P) => <svg {...b(p)}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" /></svg>;
export const IWhatsApp = (p: P) => <svg {...b(p)}><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z" /><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 0 1-1.8-1.8l.8-1-1-2z" /></svg>;
export const ICalc = (p: P) => <svg {...b(p)}><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M8 7h8M8 11h2M12 11h2M8 15h2M12 15h2M16 11v6" /></svg>;
export const IShare = (p: P) => <svg {...b(p)}><circle cx="18" cy="5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="19" r="2.5" /><path d="m8.2 10.8 7.6-4.5M8.2 13.2l7.6 4.5" /></svg>;
export const IHome = (p: P) => <svg {...b(p)}><path d="m3 11 9-8 9 8v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" /></svg>;
export const ICompass = (p: P) => <svg {...b(p)}><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></svg>;
export const ICalendar = (p: P) => <svg {...b(p)}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></svg>;
export const IUser = (p: P) => <svg {...b(p)}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>;
export const ISound = ({ off, ...p }: P & { off?: boolean }) => <svg {...b(p)}><path d="M4 9v6h4l5 4V5L8 9z" />{off ? <path d="m17 9 4 6M21 9l-4 6" /> : <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />}</svg>;
export const IShield = (p: P) => <svg {...b(p)}><path d="M12 3 5 6v6c0 4.5 3 8 7 9 4-1 7-4.5 7-9V6z" /><path d="m9 12 2 2 4-4" /></svg>;
export const ITag = (p: P) => <svg {...b(p)}><path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z" /><circle cx="8" cy="8" r="1.5" /></svg>;

import type { Category } from "@/lib/data";
export function CategoryIcon({ icon, ...p }: P & { icon: Category["icon"] }) {
  const C = { star: IStar, flame: IFlame, plot: IPlot, flat: IFlat, villa: IVilla, tower: ITower, briefcase: IBriefcase }[icon];
  return <C {...p} />;
}
export const IEye = (p: P) => <svg {...b(p)}><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /></svg>;
export const ILink = (p: P) => <svg {...b(p)}><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1" /><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" /></svg>;
export const IUsers = (p: P) => <svg {...b(p)}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.2a6.5 6.5 0 0 1 3.5 5.8" /></svg>;
export const IChat = (p: P) => <svg {...b(p)}><path d="M4 5h16v11H9l-5 4z" /></svg>;
export const ISend = (p: P) => <svg {...b(p)}><path d="M4 12 20 4l-6 16-3-7z" /><path d="m11 13 9-9" /></svg>;
export const IPlus = (p: P) => <svg {...b(p)}><path d="M12 5v14M5 12h14" /></svg>;
export const IClock = (p: P) => <svg {...b(p)}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;
export const IStarFill = ({ filled, ...p }: P & { filled?: boolean }) => <svg {...b(p)} fill={filled ? "currentColor" : "none"}><path d="m12 3 2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z" /></svg>;
export const IMail = (p: P) => <svg {...b(p)}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3.5 6.5 8.5 6.5 8.5-6.5" /></svg>;
export const IHelp = (p: P) => <svg {...b(p)}><circle cx="12" cy="12" r="9" /><path d="M9.5 9.3a2.6 2.6 0 0 1 5 .9c0 1.8-2.5 2.3-2.5 3.8M12 17h.01" /></svg>;
