import { FileIcon } from "@/components/icons";

/** A sent or drafted PDF, shown by its name */
export function PdfChip({ name, className = "" }: { name: string; className?: string }) {
  return (
    <span
      className={`flex max-w-56 items-center gap-2 rounded-16 bg-card px-3 py-2.5 text-meta ${className}`}
    >
      <FileIcon className="flex-none text-coral-text" />
      <span className="truncate">{name}</span>
    </span>
  );
}
