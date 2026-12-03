import QRCode from "qrcode";

export const GURU_QR_SIZE=640;
/** Large high-contrast code, full four-module quiet zone, robust H-level error correction. */
export function renderGuruQrPng(url:string){
  return QRCode.toBuffer(url,{type:"png",errorCorrectionLevel:"H",margin:4,width:GURU_QR_SIZE,color:{dark:"#07132F",light:"#FFFFFF"}});
}
