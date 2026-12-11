import Link from "next/link";
import { Reveal } from "./Reveal";
export function SectionHead({ eyebrow, title, href, linkLabel = "View all", center = false }: { eyebrow: string; title: React.ReactNode; href?: string; linkLabel?: string; center?: boolean }) {
  return (
    <Reveal className={`mb-12 flex flex-col gap-4 ${center ? "items-center text-center" : "sm:flex-row sm:items-end sm:justify-between"}`}>
      <div><p className="eyebrow">{eyebrow}</p><h2 className="mt-3 text-4xl leading-tight text-burgundy sm:text-5xl">{title}</h2></div>
      {href && <Link href={href} className="link-u self-start text-[12px] uppercase tracking-[0.22em] text-burgundy sm:self-auto">{linkLabel} →</Link>}
    </Reveal>
  );
}
