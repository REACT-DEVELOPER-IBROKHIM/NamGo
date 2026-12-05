import type { GuideAttachment } from "@namgo/shared";
import type { ShownAttachment } from "./store";

/** A file picked in the composer: what goes to the guide, and what the chat shows */
export type Draft = { attachment: GuideAttachment; shown: ShownAttachment };

// Claude scales anything larger down to this anyway, so bigger only costs upload time
const MAX_SIDE = 1568;
const JPEG_QUALITY = 0.8;
// The API's limit on a PDF's base64 length; base64 turns every 3 bytes into 4 characters
const MAX_PDF_BASE64 = 4_000_000;

export const pdfFits = (bytes: number) => Math.ceil(bytes / 3) * 4 <= MAX_PDF_BASE64;

const toBase64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    // A data URL is "data:<type>;base64,<data>"; the API takes only the data
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

// Re-encoding as JPEG also turns PNG, WebP and (where the browser decodes it) HEIC into one format
async function shrinkPhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("encode failed"))),
      "image/jpeg",
      JPEG_QUALITY,
    ),
  );
}

/** The file ready to send, or "rejected" when it isn't a photo the browser can read or a PDF up to 3 MB */
export async function readAttachment(file: File): Promise<Draft | "rejected"> {
  try {
    if (file.type === "application/pdf") {
      if (!pdfFits(file.size)) return "rejected";
      const data = await toBase64(file);
      return {
        attachment: { kind: "pdf", mediaType: "application/pdf", data, name: file.name },
        shown: { kind: "pdf", name: file.name },
      };
    }
    if (file.type.startsWith("image/")) {
      const photo = await shrinkPhoto(file);
      return {
        attachment: { kind: "image", mediaType: "image/jpeg", data: await toBase64(photo) },
        shown: { kind: "image", url: URL.createObjectURL(photo) },
      };
    }
  } catch {
    // An image the browser can't decode lands here
  }
  return "rejected";
}

/** Frees a photo preview the chat won't show */
export function dropDraft(draft?: Draft) {
  if (draft?.shown.kind === "image") URL.revokeObjectURL(draft.shown.url);
}
