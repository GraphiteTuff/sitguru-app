import { formatDisplayName } from "../gurus/display-name";
export type OutreachDraftInput={name:string;memberType:string;taskType?:string|null;hasContact?:boolean};
export function outreachDraft(input:OutreachDraftInput){
 const greeting=(input.memberType==="partner"||input.memberType==="creator"?input.name.trim():formatDisplayName(input.name,"")).split(/\s+/)[0]||"there";
 const type=input.memberType;
 const subject=input.hasContact?"Checking in from SitGuru":type==="guru"?"Welcome to the SitGuru Pack!":type==="partner"?"Welcome to the SitGuru community!":"Welcome to SitGuru!";
 const intro=input.hasContact?"I wanted to check in and see how things are going since our last outreach.":type==="guru"?"Welcome to the SitGuru Pack! We're excited to have you as part of our local pet care community.":type==="partner"?"We're excited to have you as part of our SitGuru partner community.":"We're excited to welcome you to SitGuru!";
 const detail=input.taskType==="profile"?"Do you have any questions about your profile or need help getting set up?":input.taskType==="support"?"Is there anything we can help you with right now?":input.taskType==="referral"?"Would you like to hear more about ways to connect with our growing community?":type==="guru"?"How is everything going with your profile and getting started? We're here to help if you have any questions.":type==="partner"?"How can we help you make the most of your relationship with SitGuru?":"Let us know if you need help finding local care or exploring SitGuru.";
 return {subject,body:"Hi "+greeting+",\n\n"+intro+"\n\n"+detail+"\n\nWe'd love to hear from you!\n\nWarmly,\nThe SitGuru Community Growth Team"};
}
export function emailComposeLinks(email:string,subject:string,body:string){
 // The address is validated by the authorized server contact resolver.
 const query="subject="+encodeURIComponent(subject.replace(/[\r\n]/g," "))+"&body="+encodeURIComponent(body);
 return {mail:"mailto:"+encodeURIComponent(email)+"?"+query,outlook:"https://outlook.office.com/mail/deeplink/compose?to="+encodeURIComponent(email)+"&"+query};
}
export function outreachSummary(summary:string){
 const match=/^Outreach \| (email|sitguru|phone|other) \| (sent|reply_received|no_response|attempted) \| ([\s\S]+)$/.exec(summary);
 return match?{channel:match[1],result:match[2],note:match[3]}:null;
}
