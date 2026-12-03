import {profileParagraphs} from "@/lib/customer/profile-text";

/** Server-rendered, accessible reading layout for existing authorized profile text. */
export default function ReadableProfileText({value,empty="",compact=false}:{value:string;empty?:string;compact?:boolean}){
  const paragraphs=profileParagraphs(value);
  const content=paragraphs.length?paragraphs:profileParagraphs(empty);
  if(!content.length)return null;
  return (
    <div data-readable-profile-text="true" className={"min-w-0 max-w-[72ch] space-y-4 font-normal text-slate-700 [overflow-wrap:anywhere] "+(compact?"text-sm leading-7 sm:text-[15px]":"text-[15px] leading-[1.8] sm:text-base")}>
      {content.map((paragraph,i)=><p key={i} className="whitespace-pre-wrap break-words">{paragraph}</p>)}
    </div>
  );
}
