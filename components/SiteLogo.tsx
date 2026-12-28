import Image from "next/image";
import Link from "next/link";

type SiteLogoProps = {
  href?: string;
  priority?: boolean;
  imageClassName?: string;
  wrapperClassName?: string;
  variant?: "default" | "halloween" | "thanksgiving" | "christmas" | "newYear";
};

const logos = {
  default: {
    src: "/images/sitguru-2027-logo.webp",
    width: 1050,
    height: 375,
  },
  halloween: {
    src: "/images/sitguru-halloween-logo-footer.png",
    width: 933,
    height: 309,
  },
  thanksgiving: {
    src: "/images/sitguru-thanksgiving-logo-footer.svg",
    width: 1800,
    height: 620,
  },
  christmas: {
    src: "/images/sitguru-christmas-logo.webp",
    width: 1050,
    height: 375,
  },
  newYear: {
    src: "/images/sitguru-2027-logo.webp",
    width: 1050,
    height: 375,
  },
} as const;

export default function SiteLogo({
  href = "/",
  priority = false,
  imageClassName = "",
  wrapperClassName = "",
  variant = "default",
}: SiteLogoProps) {
  const logoFile = logos[variant];
  const logo = (
    <div
      className={`flex shrink-0 items-center justify-start ${
        variant !== "default" ? "" : "overflow-hidden"
      } ${wrapperClassName}`}
    >
      <Image
        src={logoFile.src}
        alt="SitGuru logo"
        width={logoFile.width}
        height={logoFile.height}
        priority={priority}
        unoptimized={logoFile.src.endsWith(".svg") || logoFile.src.endsWith(".webp")}
        className={
          variant !== "default"
            ? `h-auto w-full object-contain object-left ${imageClassName}`
            : `h-full w-auto max-w-none object-contain ${imageClassName}`
        }
      />
    </div>
  );

  if (!href) return logo;

  return (
    <Link
      href={href}
      aria-label="SitGuru home"
      className="inline-flex shrink-0 items-center"
    >
      {logo}
    </Link>
  );
}