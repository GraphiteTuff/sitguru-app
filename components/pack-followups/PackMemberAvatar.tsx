"use client";

import Image from "next/image";
import { useState } from "react";
import { Building2, PawPrint, UserRound } from "lucide-react";

type Props = {
  name: string;
  memberType: string;
  url?: string | null;
};

export default function PackMemberAvatar({ name, memberType, url }: Props) {
  const [failed, setFailed] = useState(false);
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "?";
  const showPhoto = Boolean(url && !failed);
  return (
    <span
      aria-label={`${name} profile picture`}
      className={`relative inline-flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white shadow ring-2 ${
        memberType === "guru"
          ? "bg-emerald-100 text-emerald-800 ring-emerald-200"
          : memberType === "pet_parent"
            ? "bg-sky-100 text-sky-800 ring-sky-200"
            : "bg-violet-100 text-violet-800 ring-violet-200"
      }`}
    >
      {showPhoto ? (
        <Image
          src={url!}
          alt={`${name}'s profile photo`}
          fill
          sizes="48px"
          unoptimized
          onError={() => setFailed(true)}
          className="object-cover object-center"
        />
      ) : (
        <span className="flex flex-col items-center justify-center" aria-hidden="true">
          {memberType === "partner" ? <Building2 size={16} /> : memberType === "guru" ? <PawPrint size={14} /> : <UserRound size={14} />}
          <span className="text-[10px] font-black leading-3">{initials}</span>
        </span>
      )}
    </span>
  );
}
