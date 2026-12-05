// FIRST NOTE Badge Presentation — deterministic pure-Node renderer
// SYMPHONY Detail Passport stamp for psyren.ai, Prelude Pass No. 590
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const W = 1024, H = 1024;
type RGB = [number, number, number];
const px = new Uint8Array(W * H * 4);

function setPx(x: number, y: number, c: RGB, a = 255) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  if (a === 255) { px[i]=c[0]; px[i+1]=c[1]; px[i+2]=c[2]; px[i+3]=255; }
  else { const t=a/255; px[i]=Math.round(px[i]*(1-t)+c[0]*t); px[i+1]=Math.round(px[i+1]*(1-t)+c[1]*t); px[i+2]=Math.round(px[i+2]*(1-t)+c[2]*t); px[i+3]=255; }
}
function fillRect(x:number,y:number,w:number,h:number,c:RGB,a=255){ for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++) setPx(i,j,c,a); }
function strokeRect(x:number,y:number,w:number,h:number,t:number,c:RGB){ fillRect(x,y,w,t,c); fillRect(x,y+h-t,w,t,c); fillRect(x,y,t,h,c); fillRect(x+w-t,y,t,h,c); }
function fillCircle(cx:number,cy:number,r:number,c:RGB){ for(let y=cy-r;y<=cy+r;y++) for(let x=cx-r;x<=cx+r;x++){ const dx=x-cx,dy=y-cy; if(dx*dx+dy*dy<=r*r) setPx(x,y,c);} }
function ring(cx:number,cy:number,r:number,t:number,c:RGB){ for(let y=cy-r-t;y<=cy+r+t;y++) for(let x=cx-r-t;x<=cx+r+t;x++){ const d=Math.sqrt((x-cx)*(x-cx)+(y-cy)*(y-cy)); if(d>=r-t/2 && d<=r+t/2) setPx(x,y,c);} }
function line(x0:number,y0:number,x1:number,y1:number,t:number,c:RGB){ const steps=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1); for(let s=0;s<=steps;s++){ const x=Math.round(x0+(x1-x0)*s/steps), y=Math.round(y0+(y1-y0)*s/steps); fillCircle(x,y,Math.max(1,Math.round(t/2)),c);} }
function roundRect(x:number,y:number,w:number,h:number,r:number,c:RGB){ fillRect(x+r,y,w-2*r,h,c); fillRect(x,y+r,w,h-2*r,c); fillCircle(x+r,y+r,r,c); fillCircle(x+w-r-1,y+r,r,c); fillCircle(x+r,y+h-r-1,r,c); fillCircle(x+w-r-1,y+h-r-1,r,c); }
function insideRound(pxx:number,pyy:number,x:number,y:number,w:number,h:number,r:number){
  if(pxx<x||pyy<y||pxx>=x+w||pyy>=y+h) return false;
  const cx=Math.max(x+r,Math.min(pxx,x+w-r-1)), cy=Math.max(y+r,Math.min(pyy,y+h-r-1));
  const dx=pxx-cx, dy=pyy-cy; return dx*dx+dy*dy<=r*r || (pxx>=x+r&&pxx<x+w-r)||(pyy>=y+r&&pyy<y+h-r);
}
function roundStroke(x:number,y:number,w:number,h:number,r:number,t:number,c:RGB){
  for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++){
    if(insideRound(i,j,x,y,w,h,r) && !insideRound(i,j,x+t,y+t,w-2*t,h-2*t,Math.max(0,r-t))) setPx(i,j,c);
  }
}

// 5x7 bitmap font
const F: Record<string,string[]> = {
"A":["01110","10001","10001","11111","10001","10001","10001"],
"B":["11110","10001","10001","11110","10001","10001","11110"],
"C":["01110","10001","10000","10000","10000","10001","01110"],
"D":["11100","10010","10001","10001","10001","10010","11100"],
"E":["11111","10000","10000","11110","10000","10000","11111"],
"F":["11111","10000","10000","11110","10000","10000","10000"],
"G":["01110","10001","10000","10111","10001","10001","01111"],
"H":["10001","10001","10001","11111","10001","10001","10001"],
"I":["01110","00100","00100","00100","00100","00100","01110"],
"J":["00111","00010","00010","00010","00010","10010","01100"],
"K":["10001","10010","10100","11000","10100","10010","10001"],
"L":["10000","10000","10000","10000","10000","10000","11111"],
"M":["10001","11011","10101","10101","10001","10001","10001"],
"N":["10001","11001","10101","10011","10001","10001","10001"],
"O":["01110","10001","10001","10001","10001","10001","01110"],
"P":["11110","10001","10001","11110","10000","10000","10000"],
"Q":["01110","10001","10001","10001","10101","10010","01101"],
"R":["11110","10001","10001","11110","10100","10010","10001"],
"S":["01111","10000","10000","01110","00001","00001","11110"],
"T":["11111","00100","00100","00100","00100","00100","00100"],
"U":["10001","10001","10001","10001","10001","10001","01110"],
"V":["10001","10001","10001","10001","10001","01010","00100"],
"W":["10001","10001","10001","10101","10101","10101","01010"],
"X":["10001","01010","00100","00100","00100","01010","10001"],
"Y":["10001","01010","00100","00100","00100","00100","00100"],
"Z":["11111","00001","00010","00100","01000","10000","11111"],
"0":["01110","10001","10011","10101","11001","10001","01110"],
"1":["00100","01100","00100","00100","00100","00100","01110"],
"2":["01110","10001","00001","00010","00100","01000","11111"],
"3":["11111","00010","00100","00010","00001","10001","01110"],
"4":["00010","00110","01010","10010","11111","00010","00010"],
"5":["11111","10000","11110","00001","00001","10001","01110"],
"6":["00110","01000","10000","11110","10001","10001","01110"],
"7":["11111","00001","00010","00100","01000","01000","01000"],
"8":["01110","10001","10001","01110","10001","10001","01110"],
"9":["01110","10001","10001","01111","00001","00010","01100"],
".":["00000","00000","00000","00000","00000","01100","01100"],
"-":["00000","00000","00000","11111","00000","00000","00000"],
"/":["00001","00010","00010","00100","01000","01000","10000"],
":":["00000","01100","01100","00000","01100","01100","00000"],
"·":["00000","00000","00000","01100","01100","00000","00000"],
" ":["00000","00000","00000","00000","00000","00000","00000"],
"—":["00000","00000","00000","11111","00000","00000","00000"],
"(" :["00010","00100","01000","01000","01000","00100","00010"],
")" :["01000","00100","00010","00010","00010","00100","01000"],
"&":["01100","10010","10100","01000","10101","10010","01101"],
"'":["00100","00100","01000","00000","00000","00000","00000"],
",":["00000","00000","00000","00000","01100","00100","01000"],
"#":["01010","01010","11111","01010","11111","01010","01010"],
"!":["00100","00100","00100","00100","00100","00000","00100"],
};
function glyph(ch:string){ const up=ch.toUpperCase(); return F[up]||F[" "]; }
function textW(s:string,scale:number){ return s.length*6*scale-scale; }
function drawText(s:string,x:number,y:number,scale:number,c:RGB, bold=false){
  let cx=x;
  for(const ch of s){
    const g=glyph(ch); const isLower = ch>='a' && ch<='z';
    const hScale = isLower ? Math.max(1,Math.round(scale*0.78)) : scale;
    const yOff = isLower ? (7*scale-7*hScale) : 0;
    for(let r=0;r<7;r++) for(let col=0;col<5;col++) if(g[r][col]==='1'){
      fillRect(cx+col*scale, y+yOff+r*hScale, scale, hScale, c);
      if(bold) fillRect(cx+col*scale+Math.max(1,Math.round(scale*0.35)), y+yOff+r*hScale, scale, hScale, c);
    }
    cx+=6*scale;
  }
}
function drawCenter(s:string,cx:number,y:number,scale:number,c:RGB,bold=false){ drawText(s, Math.round(cx-textW(s,scale)/2), y, scale, c, bold); }

// PNG encoder
const crcTable = (()=>{ const t=new Uint32Array(256); for(let n=0;n<256;n++){ let c=n; for(let k=0;k<8;k++) c=c&1?0xedb88320^(c>>>1):c>>>1; t[n]=c>>>0;} return t; })();
function crc32(buf:Uint8Array){ let c=0xffffffff; for(let i=0;i<buf.length;i++) c=crcTable[(c^buf[i])&0xff]^(c>>>8); return (c^0xffffffff)>>>0; }
function chunk(type:string,data:Uint8Array){ const len=new Uint8Array(4); new DataView(len.buffer).setUint32(0,data.length); const td=new Uint8Array(4+data.length); for(let i=0;i<4;i++) td[i]=type.charCodeAt(i); td.set(data,4); const crc=new Uint8Array(4); new DataView(crc.buffer).setUint32(0,crc32(td)); const out=new Uint8Array(4+td.length+4); out.set(len,0); out.set(td,4); out.set(crc,4+td.length); return out; }
function encodePNG(){
  const raw=new Uint8Array(H*(1+W*4));
  for(let y=0;y<H;y++){ raw[y*(1+W*4)]=0; raw.set(px.subarray(y*W*4,(y+1)*W*4), y*(1+W*4)+1); }
  const ihdr=new Uint8Array(13); const dv=new DataView(ihdr.buffer); dv.setUint32(0,W); dv.setUint32(4,H); ihdr[8]=8; ihdr[9]=6; ihdr[10]=0; ihdr[11]=0; ihdr[12]=0;
  const idat=deflateSync(raw,{level:9});
  const sig=new Uint8Array([137,80,78,71,13,10,26,10]);
  const parts=[sig, chunk("IHDR",ihdr), chunk("IDAT",idat), chunk("IEND",new Uint8Array(0))];
  const total=parts.reduce((a,p)=>a+p.length,0); const out=new Uint8Array(total); let o=0; for(const p of parts){ out.set(p,o); o+=p.length; } return out;
}

// Palettes per variant
const variant = (process.env.VARIANT||"A").toUpperCase();
type Pal={bg:RGB;card:RGB;cardEdge:RGB;header:RGB;headerText:RGB;ink:RGB;stamp:RGB;stampBg:RGB;accent:RGB;tile:RGB;tileEdge:RGB;muted:RGB;gold:RGB};
const PALS:Record<string,Pal>={
 A:{bg:[238,230,205],card:[250,246,230],cardEdge:[180,165,125],header:[28,42,72],headerText:[250,246,230],ink:[28,42,72],stamp:[178,34,34],stampBg:[253,248,235],accent:[28,42,72],tile:[255,253,245],tileEdge:[28,42,72],muted:[110,100,80],gold:[178,138,45]},
 B:{bg:[238,230,205],card:[250,246,230],cardEdge:[180,165,125],header:[28,42,72],headerText:[250,246,230],ink:[28,42,72],stamp:[28,42,72],stampBg:[253,248,235],accent:[178,138,45],tile:[255,253,245],tileEdge:[178,138,45],muted:[110,100,80],gold:[178,138,45]},
 C:{bg:[18,20,32],card:[28,32,52],cardEdge:[178,138,45],header:[10,12,22],headerText:[240,220,160],ink:[245,240,220],stamp:[212,175,55],stampBg:[32,36,58],accent:[212,175,55],tile:[38,42,66],tileEdge:[212,175,55],muted:[170,165,150],gold:[212,175,55]},
};
const P = PALS[variant]||PALS.A;

// ---- Scene ----
// background
fillRect(0,0,W,H,P.bg);
// subtle passport pattern dots
for(let y=24;y<H;y+=48) for(let x=24;x<W;x+=48) fillCircle(x,y,2,P.cardEdge);
// header strip (profile page)
fillRect(0,0,W,92,P.header);
drawText("SYMPHONY",36,22,4,P.headerText,true);
drawText("- MY PROFILE",36+textW("SYMPHONY ",4),26,3,P.headerText);
drawText("DETAIL PASSPORT", W-36-textW("DETAIL PASSPORT",3), 30, 3, P.gold, true);
// card
roundRect(36,116,952,872,28,P.card);
roundStroke(36,116,952,872,28,3,P.cardEdge);
strokeRect(56,136,912,832,1,P.cardEdge);
// section label inside card
drawCenter("DETAIL PASSPORT",512,156,3,P.muted,true);
line(320,196,704,196,3,P.gold);

// STAMP — dominant center subject
const sx=122, sy=220, sw=780, sh=300;
roundRect(sx,sy,sw,sh,36,P.stampBg);
roundStroke(sx,sy,sw,sh,36,10,P.stamp);
roundStroke(sx+22,sy+22,sw-44,sh-44,26,4,P.stamp);
// small musical note mark: circle + stem
fillCircle(512,262,10,P.stamp); fillRect(520,232,4,32,P.stamp);
drawCenter("FIRST NOTE",512,292,12,P.stamp,true);
drawCenter("SOUNDCHECK - DAY 1",512,400,5,P.stamp,true);
drawCenter("BADGE",512,458,3,P.stamp);

// Name + Pass (annotations point here via labels)
drawCenter("NAME",512,548,2,P.muted,true);
drawCenter("psyren.ai",512,572,9,P.ink,true);
drawCenter("PRELUDE PASS NO. 590",512,652,6,P.ink,true);

// melody tiles
drawCenter("8-NOTE MELODY",512,724,3,P.muted,true);
const notes:[string,string][]=[["E4","1/2"],["A4","1"],["G5","1"],["G5","1"],["G5","1/2"],["C5","1"],["D5","1"],["G4","1/2"]];
const tw=104, th=104, gap=10, totalW=8*tw+7*gap, startX=Math.round((W-totalW)/2), ty=760;
notes.forEach(([n,b],i)=>{
  const x=startX+i*(tw+gap);
  roundRect(x,ty,tw,th,14,P.tile);
  roundStroke(x,ty,tw,th,14,3,P.tileEdge);
  drawCenter(n,x+tw/2,ty+16,5,P.ink,true);
  drawCenter(b,x+tw/2,ty+60,4,P.stamp,true);
});
// staff contour under tiles (pitch line) — keep subtle
const pitches=[3,4,7,7,7,6,6.5,4];
const staffY=896;
line(startX,staffY,startX+totalW,staffY,2,P.cardEdge);
for(let i=0;i<pitches.length-1;i++){
  const x1=startX+i*(tw+gap)+tw/2, x2=startX+(i+1)*(tw+gap)+tw/2;
  const y1=staffY-(pitches[i]-3)*6, y2=staffY-(pitches[i+1]-3)*6;
  line(x1,y1,x2,y2,3,P.accent);
}
pitches.forEach((p,i)=>{ const x=startX+i*(tw+gap)+tw/2; fillCircle(x,staffY-(p-3)*6,5,P.stamp); });

drawCenter("MELODY NO. 590  -  REGISTERED 28 NOV 2026",512,928,2,P.muted);

// output — proven make.fun convention
let outDir = process.env.MAKEFUN_OUTPUT_DIR || process.env.OUTPUT_DIR || "/output";
try{ mkdirSync(outDir,{recursive:true}); }catch{ outDir="./output"; mkdirSync(outDir,{recursive:true}); }
writeFileSync(join(outDir,"entry.png"), encodePNG());
console.log(`wrote ${join(outDir,"entry.png")} variant=${variant}`);
