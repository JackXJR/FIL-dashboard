import { cn } from "@/lib/utils";

interface SectionTitleProps {
  eyebrow?: string;
  title: string;
  desc?: string;
  right?: React.ReactNode;
  className?: string;
}

export default function SectionTitle({
  eyebrow,
  title,
  desc,
  right,
  className,
}: SectionTitleProps) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-4", className)}>
      <div>
        {eyebrow && <div className="eyebrow mb-2">{eyebrow}</div>}
        <h2 className="font-display text-2xl font-medium text-mist-50">{title}</h2>
        {desc && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-mist-400">{desc}</p>}
      </div>
      {right}
    </div>
  );
}
