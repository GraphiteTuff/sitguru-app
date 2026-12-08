"use client";

import { useState } from "react";
import { PawPrint } from "lucide-react";

type PortraitProps = {
  urls: string[];
  name: string;
  large?: boolean;
};

function PortraitImage({ urls, name, large = false }: PortraitProps) {
  const [index, setIndex] = useState(0);
  const src = urls[index];
  return (
    <span
      className={
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden border border-emerald-100 bg-emerald-50 font-black text-emerald-800 " +
        (large ? "h-24 w-24 rounded-3xl sm:h-28 sm:w-28" : "h-24 w-24 rounded-2xl")
      }
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={src}
          src={src}
          alt={name + " profile photo"}
          className="h-full w-full object-cover object-center"
          loading={large ? "eager" : "lazy"}
          referrerPolicy="no-referrer"
          onError={() => setIndex((current) => current === index ? current + 1 : current)}
        />
      ) : (
        <>
          <PawPrint className={large ? "h-10 w-10" : "h-9 w-9"} aria-hidden="true" />
          <span className="sr-only">Photo unavailable for {name || "Guru"}</span>
        </>
      )}
    </span>
  );
}

export default function GuruDashboardPortrait(props: PortraitProps) {
  // Reset failed candidates when a new profile photo is saved and the page refreshes.
  return <PortraitImage key={JSON.stringify(props.urls)} {...props} />;
}
