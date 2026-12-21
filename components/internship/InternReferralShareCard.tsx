"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Clipboard, Download, QrCode } from "lucide-react";
import { internReferralQrUrl } from "@/lib/internship/intern-referrals";

export default function InternReferralShareCard({
  internName,
  code,
  invitationUrl,
}: {
  internName: string;
  code: string;
  invitationUrl: string;
}) {
  const [qrData, setQrData] = useState("");
  const [qrError, setQrError] = useState("");
  const [copied, setCopied] = useState(false);
  const [clipboardError, setClipboardError] = useState("");
  const qrUrl = internReferralQrUrl(code);

  useEffect(() => {
    let active = true;
    void QRCode.toDataURL(qrUrl, {
      width: 360,
      margin: 2,
      errorCorrectionLevel: "M",
      color: { dark: "#0D5C3A", light: "#FFFFFF" },
    })
      .then((data) => {
        if (active) {
          setQrData(data);
          setQrError("");
        }
      })
      .catch(() => {
        if (active) {
          setQrData("");
          setQrError("QR graphic unavailable. You can still copy the invitation link.");
        }
      });
    return () => {
      active = false;
    };
  }, [qrUrl]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(invitationUrl);
      setCopied(true);
      setClipboardError("");
    } catch {
      setCopied(false);
      setClipboardError("Clipboard permission is unavailable. Select the visible URL to copy it.");
    }
  }

  return (
    <section className="rounded-3xl border border-emerald-200 bg-white p-5 shadow-sm sm:p-6">
      <p className="text-xs font-black uppercase tracking-[0.14em] text-emerald-800">Personal intern invitation</p>
      <h2 className="mt-2 text-2xl font-black !text-slate-950">{internName}</h2>
      <p className="mt-1 text-sm font-bold text-emerald-900">Referral code: {code}</p>
      <p className="mt-3 break-all rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-950">{invitationUrl}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void copy()}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-800 px-4 text-sm font-black !text-white"
        >
          {copied ? <Check size={16} aria-hidden="true" /> : <Clipboard size={16} aria-hidden="true" />}
          {copied ? "Copied" : "Copy link"}
        </button>
        {qrData ? (
          <a
            href={qrData}
            download={`sitguru-${code.toLowerCase()}-intern-qr.png`}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 text-sm font-black text-emerald-900"
          >
            <Download size={16} aria-hidden="true" /> Download QR
          </a>
        ) : null}
      </div>
      {clipboardError ? <p className="mt-2 text-sm font-semibold text-rose-800">{clipboardError}</p> : null}
      <div className="mt-5 flex flex-col items-center rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
        {qrData ? (
          <img
            src={qrData}
            alt={`QR code for ${internName}'s SitGuru intern invitation`}
            width={240}
            height={240}
            className="h-[240px] w-[240px] rounded-xl bg-white p-3"
          />
        ) : (
          <p className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <QrCode size={18} aria-hidden="true" /> {qrError || "Preparing your QR code…"}
          </p>
        )}
        <p className="mt-3 text-center text-xs font-semibold text-slate-600">
          Scan to open your invitation. People can join as a Pet Parent, Guru, Ambassador, Creator, or Partner.
        </p>
      </div>
    </section>
  );
}
