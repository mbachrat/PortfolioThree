import rearSprite from '../assets/images/BMWRaceRear.webp';
import supraSprite from '../assets/images/RivalSupra.webp';
import yellowSprite from '../assets/images/RivalYellow.webp';
import civicSprite from '../assets/images/RivalCivic.webp';

// The supplied rear render is the player's exact model, only resized for the
// small canvas. Each supplied rival render preserves its own silhouette.
const loadSprite=src=>{const im=new Image();im.src=src;return im;};
export const playerSprite=loadSprite(rearSprite);
const rivalSprites={coupe:loadSprite(supraSprite),sports:loadSprite(yellowSprite),hatch:loadSprite(civicSprite)};
export const raceSprites=[playerSprite,...Object.values(rivalSprites)];
let redSprite,hitSprite;
function tintImage(color){
  const c=document.createElement('canvas');c.width=playerSprite.naturalWidth;c.height=playerSprite.naturalHeight;
  const ctx=c.getContext('2d');ctx.drawImage(playerSprite,0,0);ctx.globalCompositeOperation='source-atop';
  ctx.fillStyle=color;ctx.fillRect(0,0,c.width,c.height);return c;
}
function shape(ctx,fill,points){
  ctx.fillStyle=fill;ctx.beginPath();ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);ctx.closePath();ctx.fill();
}
export function drawPlayer(ctx,x,y,size,red,hit,steer){
  if(!playerSprite.complete||!playerSprite.naturalWidth){drawRival(ctx,x,y,size,'coupe');return;}
  const height=size*playerSprite.naturalHeight/playerSprite.naturalWidth;
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.imageSmoothingEnabled=false;
  ctx.fillStyle='#11151180';ctx.fillRect(-size*.43,0,size*.86,3);
  let sprite=playerSprite;
  if(red){redSprite=redSprite||tintImage('rgba(246,26,28,.60)');sprite=redSprite;}
  else if(hit){hitSprite=hitSprite||tintImage('rgba(246,210,165,.42)');sprite=hitSprite;}
  ctx.drawImage(sprite,Math.round(-size/2+steer*1.5),Math.round(-height),Math.round(size),Math.round(height));
  ctx.restore();
}

const models={
  coupe:{paint:['#a84f37','#de8c57','#7c3228','#542720'],roof:-.71,shoulder:.43,glass:'#51606b',lamp:'strip',spoiler:true},
  hatch:{paint:['#b2a04b','#d7c56a','#897b34','#5c5628'],roof:-.86,shoulder:.40,glass:'#4b555d',lamp:'vertical',spoiler:true},
  sports:{paint:['#919fa7','#d3d9d9','#65717b','#3e4a53'],roof:-.61,shoulder:.46,glass:'#3e5366',lamp:'round',spoiler:false},
};
export function drawRival(ctx,x,y,size,model){
  const sprite=rivalSprites[model];
  if(sprite?.complete&&sprite.naturalWidth){
    const height=size*sprite.naturalHeight/sprite.naturalWidth;
    ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.imageSmoothingEnabled=false;
    ctx.fillStyle='#12181880';ctx.fillRect(-size*.43,0,size*.86,Math.max(1,size*.035));
    ctx.drawImage(sprite,Math.round(-size/2),Math.round(-height),Math.round(size),Math.round(height));
    ctx.restore();return;
  }
  // Geometric fallback while a sprite is loading.
  const m=models[model]||models.coupe,[body,lit,shade,dark]=m.paint,roof=m.roof,sh=m.shoulder;
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(size,size);
  const face=(color,points)=>shape(ctx,color,points);
  // Rear tires, dimensional rear window and boxy low-poly bumper.
  face('#101419',[[-.48,-.29],[-.32,-.29],[-.31,.01],[-.45,.01]]);
  face('#11141a',[[.32,-.29],[.48,-.29],[.45,.01],[.31,.01]]);
  face(dark,[[-.5,-.36],[-sh,-.51],[-.30,roof+.05],[-.20,roof],[.20,roof],[.30,roof+.05],[sh,-.51],[.5,-.36],[.47,-.11],[.33,-.03],[-.33,-.03],[-.47,-.11]]);
  face(body,[[-.5,-.36],[-sh,-.51],[sh,-.51],[.5,-.36],[.46,-.14],[.30,-.08],[-.30,-.08],[-.46,-.14]]);
  face(lit,[[-sh,-.51],[-.30,roof+.05],[-.20,roof],[.20,roof],[.30,roof+.05],[sh,-.51],[.33,-.47],[-.33,-.47]]);
  face('#242e39',[[-.29,roof+.085],[.29,roof+.085],[.36,-.49],[-.36,-.49]]);
  face(m.glass,[[-.25,roof+.10],[.25,roof+.10],[.29,-.52],[-.31,-.52]]);
  face('#79858b',[[-.25,roof+.103],[.25,roof+.103],[.22,roof+.13],[-.24,roof+.13]]);
  face(lit,[[-sh,-.51],[sh,-.51],[.43,-.42],[-.43,-.42]]);
  face(shade,[[-.47,-.36],[-.34,-.24],[-.30,-.08],[-.46,-.14]]);
  face(shade,[[.47,-.36],[.34,-.24],[.30,-.08],[.46,-.14]]);
  face(dark,[[-.38,-.19],[.38,-.19],[.31,-.08],[-.31,-.08]]);
  face(lit,[[-.40,-.18],[.40,-.18],[.33,-.15],[-.33,-.15]]);
  if(m.spoiler){ctx.fillStyle='#262a2d';ctx.fillRect(-.34,-.49,.06,.06);ctx.fillRect(.28,-.49,.06,.06);face(shade,[[-.47,-.48],[.47,-.48],[.43,-.44],[-.43,-.44]]);}
  for(const side of [-1,1]){
    const p=(a,b)=>[a*side,b];
    if(m.lamp==='vertical'){
      face('#7e2427',[p(.30,-.42),p(.43,-.41),p(.46,-.25),p(.33,-.25)]);
      face('#e86552',[p(.33,-.405),p(.41,-.40),p(.43,-.34),p(.34,-.34)]);
      face('#eab777',[p(.34,-.32),p(.43,-.32),p(.44,-.28),p(.35,-.28)]);
    }else if(m.lamp==='round'){
      for(const pos of [.29,.39]){face('#782a32',[p(pos-.045,-.38),p(pos+.045,-.38),p(pos+.06,-.33),p(pos+.04,-.28),p(pos-.04,-.28),p(pos-.06,-.33)]);face('#ed6d63',[p(pos-.025,-.36),p(pos+.025,-.36),p(pos+.032,-.31),p(pos-.032,-.31)]);}
    }else{
      face('#85292a',[p(.14,-.37),p(.46,-.37),p(.43,-.26),p(.17,-.27)]);
      face('#f4795c',[p(.16,-.36),p(.44,-.36),p(.43,-.32),p(.16,-.32)]);
    }
    face('#9da7a6',[p(.20,-.06),p(.31,-.06),p(.30,-.015),p(.21,-.015)]);
    face('#20252a',[p(.22,-.05),p(.29,-.05),p(.28,-.025),p(.23,-.025)]);
  }
  face('#171d22',[[-.125,-.31],[.125,-.31],[.12,-.22],[-.12,-.22]]);
  face('#bcc2b5',[[-.10,-.29],[.10,-.29],[.10,-.255],[-.10,-.255]]);
  ctx.restore();
}
