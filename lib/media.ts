/** Photos, video, 3D video and 360 tour of a property. Shared by the site and the staff panel. */

export type LinkKind = "video" | "video3d" | "tour";
export const LINKS: Record<LinkKind, { label: string; tab: string; hint: string }> = {
  video: { label: "Video", tab: "Video", hint: "YouTube link" },
  video3d: { label: "3D video", tab: "3D video", hint: "YouTube link" },
  tour: { label: "360 walkthrough", tab: "360 tour", hint: "Matterport, Kuula or YouTube 360 link" },
};
export const MAX_PHOTOS = 30;
export const MAX_PHOTO_MB = 15;

export interface PropertyMedia {
  /** addresses of our own photos, cover first */
  photos: string[];
  /** addresses to show in a frame */
  links: Partial<Record<LinkKind, string>>;
}

/**
 * The address to show in a frame, or null when the link is not from a site we know.
 * Only known sites are framed, and the address is rebuilt here, so a link can never put another page inside ours.
 */
export function embedUrl(kind: LinkKind, link: string): string | null {
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(link) ? link : `https://${link}`);
  } catch {
    return null;
  }
  const host = u.hostname.toLowerCase().replace(/^(www|m)\./, "");
  const parts = u.pathname.split("/").filter(Boolean);
  if (host === "youtube.com" || host === "youtu.be" || host === "youtube-nocookie.com") {
    const id = host === "youtu.be" ? parts[0] : parts[0] === "watch" ? u.searchParams.get("v") : ["shorts", "embed", "live"].includes(parts[0]) ? parts[1] : null;
    return id && /^[\w-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1` : null;
  }
  if (kind !== "tour") return null;
  if (host === "my.matterport.com") {
    const id = u.searchParams.get("m");
    return id && /^[A-Za-z0-9]{8,20}$/.test(id) ? `https://my.matterport.com/show/?m=${id}` : null;
  }
  if (host === "kuula.co") return /^\/share(\/collection)?\/[A-Za-z0-9]{3,20}$/.test(u.pathname) ? `https://kuula.co${u.pathname}` : null;
  return null;
}
