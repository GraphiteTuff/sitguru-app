export const MEMBER_TYPES=["guru","pet_parent","partner","ambassador","creator"] as const;
export const STAGES=["prospect","contacted","responded","registered","onboarding","active","retention","closed"] as const;
export type MemberType=typeof MEMBER_TYPES[number];
export type Stage=typeof STAGES[number];
export type Role="admin"|"manager"|"intern";
export type Staff={id:string;role:Role};
export type StaffOption={id:string;name:string};
export type Relationship={
 key:string;memberType:MemberType;name:string;email:string|null;location:string;avatar:string|null;source:string;userId:string|null;
 stage:Stage;ownerId:string|null;isLead:boolean;contactAllowed:boolean;registeredAt:string|null;profileUrl:string|null;completion:number|null;taskCount:number;nextDue:string|null;lastContact:string|null;
};
export type ContactEvent={id:string;actorId:string;action:string;outcome:string;summary:string;at:string};
export type FollowUp={id:string;title:string;status:string;dueAt:string;ownerId:string};
export const MEMBER_LABELS:Record<MemberType,string>={guru:"Gurus",pet_parent:"Pet Parents",partner:"Partners",ambassador:"Ambassadors",creator:"Creators & Podcasters"};
export const STAGE_LABELS:Record<Stage,string>={prospect:"Prospect",contacted:"Contacted",responded:"Responded",registered:"Registered",onboarding:"Onboarding",active:"Active",retention:"Retention",closed:"Closed"};
export function canSeeRelationship(actor:Staff,record:Pick<Relationship,"ownerId">){return actor.role!=="intern"||record.ownerId===actor.id;}
export function canSetStage(isLead:boolean,stage:Stage){return isLead?["prospect","contacted","responded","closed"].includes(stage):!["prospect"].includes(stage);}
export function sourceKey(source:string,id:string){return source+":"+id;}
export function followupKey(task:{crm_relationship_key?:string|null;source_type?:string|null;source_record_id?:string|null}){return task.crm_relationship_key||(task.source_type&&task.source_record_id?sourceKey(task.source_type,task.source_record_id):null);}
export function contactOutcomeIsContact(outcome:string){return outcome==="sent"||outcome==="reply_received";}
