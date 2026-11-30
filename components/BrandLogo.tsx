import Image from "next/image";
import Link from "next/link";

interface BrandLogoProps {
  href?: string;
  className?: string;
}

export function BrandLogo({ href = "/", className = "" }: BrandLogoProps) {
  return (
    <Link
      href={href}
      aria-label="PayMaker — Ir al inicio"
      className={`nav-logo-new inline-flex items-center rounded-lg py-1 transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-usdc/60 ${className}`}
    >
      <Image
        src="/images/paymaker_logo_neon.svg"
        alt="PayMaker — Automated Payment Orders"
        width={210}
        height={46}
        priority
        className="logo-neon-full h-7 w-auto shrink-0 select-none sm:h-9 md:h-11"
      />
    </Link>
  );
}
