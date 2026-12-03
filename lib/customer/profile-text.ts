/** Display-only typography: preserve every word and existing list/line break.
 * Never summarize, infer instructions, interpret HTML, or change saved data.
 */
export function profileParagraphs(value:string):string[]{
  const normalized=value.replace(/\r\n?/g,"\n").trim();
  if(!normalized)return [];
  return normalized.split(/\n[ \t]*\n+/).flatMap(block=>{
    // Explicit line formatting, including dosage schedules and lists, wins.
    if(block.includes("\n")||block.length<=320)return [block];
    const pieces:string[]=[];
    let start=0;
    const boundary=/[.!?]+["'”’)\]]*[ \t]+(?=[\p{Lu}\p{N}])/gu;
    for(const match of block.matchAll(boundary)){
      const end=(match.index??0)+match[0].length;
      if(end-start<250||block.length-end<95)continue;
      const previous=block.slice(Math.max(0,end-15),end).trimEnd();
      if(/\b(?:Mr|Mrs|Ms|Dr|St|Jr|Sr|vs|etc|a\.m|p\.m)\.$/i.test(previous)||/\b[A-Z]\.$/.test(previous))continue;
      pieces.push(block.slice(start,end).trim());
      start=end;
    }
    pieces.push(block.slice(start).trim());
    return pieces.filter(Boolean);
  });
}

/** Short hero introduction only; the full text is rendered in a dedicated About section. */
export function profileTextPreview(value:string,maxCharacters=180):{text:string;shortened:boolean}{
  const text=value.trim();
  if(text.length<=maxCharacters)return {text,shortened:false};
  const chars=Array.from(text);
  const excerpt=chars.slice(0,maxCharacters).join("");
  const wordBoundary=excerpt.search(/\s+\S*$/u);
  const end=wordBoundary>maxCharacters*.65?wordBoundary:excerpt.length;
  return {text:excerpt.slice(0,end).trimEnd()+"…",shortened:true};
}
