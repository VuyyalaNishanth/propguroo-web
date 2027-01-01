import Link from "next/link";
import ProjectView from "@/components/project/ProjectView";
import type { Project } from "@/lib/data";
import type { PropertyMedia } from "@/lib/media";

/** The real property page before it is live. It cannot be clicked, so nobody can send an enquiry from it by mistake. */
export default function Preview({ p, media, back }: { p: Project; media: PropertyMedia; back: string }) {
  return (
    <>
      <div className="sticky top-0 z-50 flex flex-wrap items-center justify-between gap-3 bg-navy px-5 py-3 text-sm text-limewash">
        <p>This is how buyers will see the page. The buttons do not work here.</p>
        <Link href={back} prefetch={false} className="inline-flex min-h-11 items-center rounded-xl bg-limewash px-4 font-semibold text-navy">Back</Link>
      </div>
      {p.units.length ? <div inert><ProjectView p={p} media={media} preview /></div> : <p className="p-10 text-center">Add at least one unit type to see the page.</p>}
    </>
  );
}
