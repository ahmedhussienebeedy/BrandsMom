import Image from "next/image";
import Link from "next/link";

export default function BrandLogo({ footer = false }: { footer?: boolean }) {
  return (
    <Link
      aria-label="أم البراندات - Brands Mom، الصفحة الرئيسية"
      className={footer ? "brand footer-brand" : "brand"}
      href="/"
    >
      <span className="brand-logo-wrap">
        <Image
          alt="شعار أم البراندات Brands Mom"
          className="brand-logo-image"
          height={68}
          priority={!footer}
          src="/brandsmom.jpeg"
          width={74}
        />
      </span>
    </Link>
  );
}
