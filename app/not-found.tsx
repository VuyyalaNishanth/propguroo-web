import Link from "next/link";
import { LogoMark } from "@/components/brand/Logo";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <LogoMark size={72} />
        <h1 className="mt-6 font-serif text-[40px]">We couldn&apos;t find that page</h1>
        <p className="mt-2 text-charcoal/70">The link may be out of date, or the home may have been sold.</p>
        <Link href="/" className="mt-8 inline-flex h-12 items-center rounded-full bg-terracotta px-6 font-semibold text-white">Back to home</Link>
      </div>
    </div>
  );
}
