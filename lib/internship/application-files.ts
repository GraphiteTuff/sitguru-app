import { canAdministerInternshipOnboarding, internshipActorKind } from "./manager-access";

export function applicationPath(id:string,kind:string) {
  if(!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) return null;
  if(kind!=="resume" && kind!=="headshot") return null;
  return "applications/"+id+(kind==="resume" ? ".pdf" : ".png");
}

export function canReviewFiles(actor:{id:string;role?:string|null;isSuperUser?:boolean;canAccessAdmin:boolean},manager:string|null,eligible:boolean) {
  return (actor.canAccessAdmin && canAdministerInternshipOnboarding(actor)) ||
    (eligible && !!manager && actor.id===manager && internshipActorKind(actor)==="manager");
}
