/**
 * Convert an image File (PNG, JPG, etc.) to WebP using the browser Canvas API.
 * Optionally scales down large images so the longest side is at most `maxDimension`.
 */
export const convertImageToWebp = (
  file,
  { quality = 0.82, maxDimension = 512 } = {}
) => {
  return new Promise((resolve, reject) => {
    if (!file || !file.type?.startsWith("image/")) {
      reject(new Error("Please select a valid image file"));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read image file"));

    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Failed to decode image"));

      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          const ratio = Math.min(maxDimension / width, maxDimension / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error("WebP conversion failed"));
              return;
            }
            const outReader = new FileReader();
            outReader.onerror = () =>
              reject(new Error("Failed to encode WebP"));
            outReader.onload = () => {
              resolve({
                dataUrl: outReader.result,
                originalSize: file.size,
                webpSize: blob.size,
                width,
                height,
              });
            };
            outReader.readAsDataURL(blob);
          },
          "image/webp",
          quality
        );
      };

      img.src = reader.result;
    };

    reader.readAsDataURL(file);
  });
};
