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

/** Long notes get more visible lines in the existing editor; no length limit. */
export function profileTextAreaRows(value:string,minRows=3):number{
  const lines=value.replace(/\r\n?/g,"\n").split("\n");
  const estimate=lines.reduce((total,line)=>total+Math.max(1,Math.ceil(line.length/58)),0);
  return Math.max(minRows,Math.min(12,Math.max(4,estimate+1)));
}

export function isLongProfileText(value:string):boolean{
  return value.length>240||value.split(/\r?\n/).length>4;
}
