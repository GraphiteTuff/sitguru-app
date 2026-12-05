// Minimal ZIP (store method), for a small set of trusted, locally generated assets.
export type ZipEntry={name:string;data:Buffer};
function crc32(data:Buffer){let crc=0xffffffff;for(const byte of data){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return (crc^0xffffffff)>>>0;}
export function zipCreatorFiles(entries:ZipEntry[]):Buffer{
 const local:Buffer[]=[],central:Buffer[]=[];let offset=0,centralSize=0;
 for(const e of entries){
  if(!/^[a-zA-Z0-9_.-]+$/.test(e.name))throw new Error("Invalid asset name");
  const name=Buffer.from(e.name),crc=crc32(e.data);
  const header=Buffer.alloc(30);header.writeUInt32LE(0x04034b50,0);header.writeUInt16LE(20,4);header.writeUInt32LE(crc,14);header.writeUInt32LE(e.data.length,18);header.writeUInt32LE(e.data.length,22);header.writeUInt16LE(name.length,26);
  local.push(header,name,e.data);
  const dir=Buffer.alloc(46);dir.writeUInt32LE(0x02014b50,0);dir.writeUInt16LE(20,4);dir.writeUInt16LE(20,6);dir.writeUInt32LE(crc,16);dir.writeUInt32LE(e.data.length,20);dir.writeUInt32LE(e.data.length,24);dir.writeUInt16LE(name.length,28);dir.writeUInt32LE(offset,42);
  central.push(dir,name);centralSize+=dir.length+name.length;offset+=header.length+name.length+e.data.length;
 }
 const end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10);end.writeUInt32LE(centralSize,12);end.writeUInt32LE(offset,16);
 return Buffer.concat([...local,...central,end]);
}
