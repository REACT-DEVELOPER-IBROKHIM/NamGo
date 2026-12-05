import Image, { type StaticImageData } from "next/image";
import { rowPetalAt } from "./petals";

/** The small square at the start of a Home list row: a photo, or a petal when there is none */
export function RowThumb({ photo, index }: { photo?: StaticImageData; index: number }) {
  const petal = rowPetalAt(index);
  return (
    <div
      aria-hidden="true"
      className={`relative size-14.5 flex-none overflow-hidden rounded-18 ${petal.ground}`}
    >
      {photo ? (
        <Image src={photo} alt="" fill placeholder="blur" sizes="58px" className="object-cover" />
      ) : (
        <div className={`absolute top-3.5 left-3.5 size-7.5 ${petal.shape} ${petal.petal}`} />
      )}
    </div>
  );
}
