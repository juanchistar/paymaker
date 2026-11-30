import Link from "next/link";

interface BrandLogoProps {
  href?: string;
  className?: string;
}

export function BrandLogo({ href = "/", className = "" }: BrandLogoProps) {
  return (
    <Link
      href={href}
      aria-label="PayMaker — Automated Payment Orders"
      className={`nav-logo-new inline-flex items-center gap-2 rounded-lg py-1 transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-usdc/60 sm:gap-2.5 ${className}`}
    >
      {/* Geometric Neon P + Ascending Arrow Emblem (untouched) */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="8 8 59 50"
        fill="none"
        aria-hidden="true"
        className="h-7 w-auto shrink-0 select-none sm:h-8 md:h-9"
      >
        <defs>
          <linearGradient
            id="pm-brand-neon-grad"
            x1="12"
            y1="56"
            x2="64"
            y2="10"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#1A75FF" />
            <stop offset="55%" stopColor="#00B8FF" />
            <stop offset="100%" stopColor="#2AF5D2" />
          </linearGradient>
          <filter
            id="pm-brand-neon-glow"
            x="-30%"
            y="-30%"
            width="160%"
            height="160%"
          >
            <feGaussianBlur in="SourceGraphic" stdDeviation="2.1" result="blur" />
            <feColorMatrix
              in="blur"
              type="matrix"
              values="0 0 0 0 0.05  0 0 0 0 0.72  0 0 0 0 1  0 0 0 0.65 0"
              result="coloredBlur"
            />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <g filter="url(#pm-brand-neon-glow)">
          <path
            d="M12 36V13C12 11.343 13.343 10 15 10H34C41.5 10 45 14 45 20C45 22.8 44.1 24.8 43 26L37 22C37.6 21.1 38 20.2 38 19.3C38 17.4 36.5 16.5 34 16.5H19.5V28.5L12 36Z"
            stroke="url(#pm-brand-neon-grad)"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M12 56V42L28 26L37 37L54 20L49 17.5L63 11.5L59 26.5L56.5 23.5L38.5 41.5C37.6 42.4 36.2 42.4 35.3 41.5L28 34L19.5 42.5V49L12 56Z"
            stroke="url(#pm-brand-neon-grad)"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </svg>

      {/* Wordmark + Subtitle */}
      <span className="flex flex-col justify-center leading-none">
        <span className="text-[17px] tracking-tight sm:text-[20px] md:text-[22px]">
          <span className="font-normal text-white">Pay</span>
          <span
            className="font-bold"
            style={{
              color: "#2DD4BF",
              backgroundImage:
                "linear-gradient(120deg, #38BDF8 0%, #2DD4BF 52%, #10B981 100%)",
              backgroundClip: "text",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            Maker
          </span>
        </span>
        <span className="mt-0.5 text-[8.5px] font-normal tracking-[0.02em] text-[#8B95A5] sm:text-[9.5px] md:text-[10px]">
          Automated Payment Orders
        </span>
      </span>
    </Link>
  );
}
