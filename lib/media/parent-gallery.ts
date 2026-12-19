export const bucket = "parent-gallery";
export const formats: Record<string,string> = {
  "image/jpeg":"jpg", "image/png":"png", "image/webp":"webp",
  "video/mp4":"mp4", "video/webm":"webm", "video/quicktime":"mov",
};
export function extension(file: Pick<File,"type"|"size">) {
  if (!Object.hasOwn(formats,file.type)) throw Error("Choose a JPG, PNG, WebP, MP4, MOV or WebM file.");
  const max = file.type.startsWith("video/") ? 30 : 5;
  if (!file.size || file.size > max * 1024 * 1024) throw Error("Choose a nonempty file up to " + max + " MB.");
  return formats[file.type];
}
export type Memory = {
  id:string; path:string; pet_id:string; caption:string; created_at:string;
  favorite:boolean; shared_booking:string|null; shared_guru:string|null; url:string;
};
export type Choice = {booking:string; pet:string; guru:string; name:string};
export type Report = {id:string; pet:string; url:string; date:string};
export type Booking = {
  id:string; pet_id:string; customer_id:string; guru_id:string|null; sitter_id:string|null;
  booking_status:string|null; status:string|null;
};
export function eligible(b:Booking,owner:string,pet:string,guru:string) {
  return !!guru && !!owner && !!pet && b.customer_id === owner && b.pet_id === pet &&
    (b.guru_id || b.sitter_id) === guru &&
    ![b.status,b.booking_status].some(s=>/cancel|declin|reject|expir|refund/i.test(s || ""));
}
export function reportUrl(raw:string,base:string) {
  try {
    const u = new URL(raw);
    return u.protocol === "https:" && u.origin === new URL(base).origin &&
      /^\/storage\/v1\/object\/(public|sign)\/(visit-updates|pawreport-photos)\//.test(u.pathname);
  } catch { return false; }
}
export const isVideo = (path:string) => /\.(mov|webm|mp4)$/i.test(path.split("?")[0]);
