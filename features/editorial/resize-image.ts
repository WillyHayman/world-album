/**
 * Shrinks a picture in the browser before upload. Pages stay fast, and hidden details such as the place a
 * photo was taken are left behind. Falls back to PNG in browsers that cannot write WebP.
 */
export async function resizeImage(file: File, longest = 800): Promise<Blob> {
  const picture = await createImageBitmap(file);
  const scale = Math.min(1, longest / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  canvas.getContext("2d")!.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("empty"))), "image/webp", 0.85),
  );
}
