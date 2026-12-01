"use client";

import { useState } from "react";
import { createProductAction } from "./actions";
import ProductImageUpload from "./product-image-upload";

export default function ProductForm() {
  const [imageUrl, setImageUrl] = useState("");

  return (
    <form action={createProductAction} className="product-form">
      <label>
        اسم المنتج
        <input autoComplete="off" maxLength={100} name="name" placeholder="مثال: فستان يومك الحلو" required />
      </label>
      <div className="admin-form-row">
        <label>
          القسم
          <select defaultValue="نساء" name="category">
            <option value="نساء">نساء</option>
            <option value="أطفال">أطفال</option>
            <option value="فساتين">فساتين</option>
          </select>
        </label>
        <label>
          السعر بالجنيه
          <input min="1" name="price" placeholder="850" required step="1" type="number" />
        </label>
      </div>
      <label>
        تكلفة الشراء بالجنيه
        <input min="0" name="costPrice" placeholder="500" required step="0.01" type="number" />
      </label>
      <ProductImageUpload onImageUploaded={setImageUrl} />
      <input name="imageUrl" type="hidden" value={imageUrl} />
      <label className="checkbox-label">
        <input name="isNew" type="checkbox" />
        علّمي المنتج كـ &quot;وصل حديثاً&quot;
      </label>
      <button className="admin-submit" disabled={!imageUrl} type="submit">
        {imageUrl ? "إضافة المنتج" : "اختاري صورة لإضافة المنتج"}
        <span aria-hidden="true">←</span>
      </button>
    </form>
  );
}
