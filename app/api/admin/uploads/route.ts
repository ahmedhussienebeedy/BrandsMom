import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { getAdminSession, secureOriginMatches } from "@/src/lib/admin-auth";

const productImagePath =
  /^product-images\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|avif)$/i;

export async function POST(request: Request) {
  const contentLengthHeader = request.headers.get("content-length");
  if (
    contentLengthHeader &&
    (!/^\d+$/.test(contentLengthHeader) ||
      Number(contentLengthHeader) > 16_384)
  ) {
    return NextResponse.json(
      { error: "بيانات رفع الصورة أكبر من المسموح." },
      { status: 413 },
    );
  }

  let body: HandleUploadBody;
  try {
    if (!request.body) {
      return NextResponse.json(
        { error: "بيانات رفع الصورة غير صالحة." },
        { status: 400 },
      );
    }

    const reader = request.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 16_384) {
        await reader.cancel();
        return NextResponse.json(
          { error: "بيانات رفع الصورة أكبر من المسموح." },
          { status: 413 },
        );
      }
      chunks.push(value);
    }

    const payload = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      payload.set(chunk, offset);
      offset += chunk.byteLength;
    }
    body = JSON.parse(new TextDecoder().decode(payload)) as HandleUploadBody;
  } catch {
    return NextResponse.json(
      { error: "بيانات رفع الصورة غير صالحة." },
      { status: 400 },
    );
  }

  if (
    !body ||
    (body.type !== "blob.generate-client-token" &&
      body.type !== "blob.upload-completed")
  ) {
    return NextResponse.json(
      { error: "نوع طلب الرفع غير صالح." },
      { status: 400 },
    );
  }

  if (body.type === "blob.generate-client-token") {
    if (
      !secureOriginMatches(
        request.headers.get("origin"),
        request.headers.get("host"),
      )
    ) {
      return NextResponse.json({ error: "الطلب غير صالح." }, { status: 403 });
    }

    if (!(await getAdminSession())) {
      return NextResponse.json(
        { error: "سجّلي الدخول للإدارة قبل رفع الصور." },
        { status: 401 },
      );
    }
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json(
      { error: "اربطِي Vercel Blob بالمشروع لإعداد تخزين الصور أول مرة." },
      { status: 503 },
    );
  }

  try {
    const response = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!(await getAdminSession())) {
          throw new Error("يجب تسجيل الدخول قبل رفع الصور.");
        }
        if (!productImagePath.test(pathname)) {
          throw new Error("اسم ملف الصورة غير صالح.");
        }

        return {
          allowedContentTypes: [
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/avif",
          ],
          maximumSizeInBytes: 5 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
    });

    return NextResponse.json(response);
  } catch (error) {
    console.error("Could not process product image upload.", error);
    return NextResponse.json(
      { error: "فشل رفع الصورة. تأكدي من إعداد التخزين وحاولي مرة تانية." },
      { status: 400 },
    );
  }
}
