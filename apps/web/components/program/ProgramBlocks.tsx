"use client";

import type { ProgramItem } from "@namgo/shared";
import type { CSSProperties } from "react";
import { type Block, layoutProgram, type SessionStatus } from "@/lib/program";
import { ProgramCard } from "./ProgramCard";

type Props = { items: ProgramItem[]; statusOf: (item: ProgramItem) => SessionStatus };

function BlockView({
  block,
  statusOf,
  isFirst,
}: { block: Block<ProgramItem>; isFirst: boolean } & Pick<Props, "statusOf">) {
  const card = (item: ProgramItem, shape: Parameters<typeof ProgramCard>[0]["shape"]) => (
    <ProgramCard item={item} status={statusOf(item)} shape={shape} priority={isFirst} />
  );

  switch (block.kind) {
    case "hero":
      return card(block.items[0], "hero");
    case "wide":
      return card(block.items[0], "wide");
    case "duo":
      return (
        <div className="grid grid-cols-2 gap-2.5">
          {card(block.items[0], "square")}
          {card(block.items[1], "square")}
        </div>
      );
    case "trio": {
      const [tall, first, second] = block.items;
      // Mirrored trios put the tall card on the right, so consecutive trios zigzag
      const tallSide = block.mirrored ? "col-start-2" : "col-start-1";
      const shortSide = block.mirrored ? "col-start-1" : "col-start-2";
      return (
        <div className="grid h-104 grid-cols-2 grid-rows-2 gap-2.5">
          <div className={`row-span-2 row-start-1 ${tallSide}`}>{card(tall, "tall")}</div>
          <div className={`row-start-1 ${shortSide}`}>{card(first, "short")}</div>
          <div className={`row-start-2 ${shortSide}`}>{card(second, "short")}</div>
        </div>
      );
    }
  }
}

export function ProgramBlocks({ items, statusOf }: Props) {
  return (
    <ol className="flex flex-col gap-2.5">
      {layoutProgram(items).map((block, i) => (
        <li
          key={block.items[0].slug}
          className="program-block"
          style={{ "--i": i } as CSSProperties}
        >
          <BlockView block={block} statusOf={statusOf} isFirst={i === 0} />
        </li>
      ))}
    </ol>
  );
}
