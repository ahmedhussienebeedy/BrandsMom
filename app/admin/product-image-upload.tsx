"use client";

import Image from "next/image";
import { upload } from "@vercel/blob/client";
import { useState, type ChangeEvent } from "react";

type ProductImageUploadProps = {
  onImageUploaded: (url: string) => void;
};

const imageTypes = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
} as const;

export default function ProductImageUpload({
  onImageUploaded,
}: ProductImageUploadProps) {
  const [imageUrl, setImageUrl] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    const extension = imageTypes[file.type as keyof typeof imageTypes];
    if (!extension) {
      setError("اختاري صورة بصيغة JPG أو PNG أو WebP أو AVIF.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("حجم الصورة لازم يكون 5 ميجابايت أو أقل.");
      event.target.value = "";
      return;
    }

    setError("");
    setImageUrl("");
    onImageUploaded("");
    setProgress(0);

    try {
      const blob = await upload(
        `product-images/${crypto.randomUUID()}.${extension}`,
        file,
        {
          access: "public",
          contentType: file.type,
          handleUploadUrl: "/api/admin/uploads",
          onUploadProgress: ({ percentage }) => setProgress(percentage),
        },
      );
      setImageUrl(blob.url);
      onImageUploaded(blob.url);
      setProgress(null);
    } catch (uploadError) {
      setProgress(null);
      console.error("Could not upload product image.", uploadError);
      setError("تعذر رفع الصورة. تأكدي من إعداد التخزين وحاولي مرة تانية.");
    }
  }

  return (
    <div className="product-image-upload">
      <label>
        صورة المنتج (حتى 5 ميجابايت)
        <input
          accept="image/jpeg,image/png,image/webp,image/avif"
          onChange={handleFileChange}
          type="file"
        />
      </label>
      <span className="upload-hint">JPG أو PNG أو WebP أو AVIF</span>
      {progress !== null && (
        <p aria-live="polite" className="upload-progress" role="status">
          جاري رفع الصورة... {Math.round(progress)}٪
        </p>
      )}
      {error && <p className="upload-error" role="alert">{error}</p>}
      {imageUrl && (
        <div className="uploaded-image-preview">
          <Image alt="معاينة صورة المنتج" height={100} src={imageUrl} unoptimized width={80} />
          <span>الصورة اترفعت وجاهزة ♡ اختاري صورة تانية لتغييرها.</span>
        </div>
      )}
    </div>
  );
}
