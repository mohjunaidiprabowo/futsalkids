import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import {createWorld} from "./world.js";
import {createPlayer,updatePlayerAnimation,triggerKickAnimation,jumpPlayer,updateJump} from "./player.js";
import {createBall,kickBall,headBall,updateBall} from "./physics.js";
import {createInteraction} from "./interaction.js";

const mount=document.querySelector("#game");
function showStartupError(error){
  const box=document.querySelector("#startupError");
  const text=document.querySelector("#startupErrorText");
  if(box){box.style.display="block";text.textContent=String(error?.message||error||"Unknown error")+" — pastikan internet aktif karena Three.js dimuat dari jsDelivr CDN.";}
  console.error("FutsalKids startup error:",error);
}
window.addEventListener("error",e=>showStartupError(e.error||e.message));
window.addEventListener("unhandledrejection",e=>showStartupError(e.reason));
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(60,innerWidth/innerHeight,.1,200);
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setSize(innerWidth,innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
mount.appendChild(renderer.domElement);

let toastTimer;
function toast(message){
  const el=document.querySelector("#toast");el.textContent=message;el.classList.add("show");
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2200);
}
const player=createPlayer(scene);
const interaction=createInteraction(scene,camera,renderer,player.group,toast);
createWorld(scene,interaction.register);
const ball=createBall(scene,interaction.register);

let yaw=0,thirdPerson=true,kicks=0,phase=0;
const keys={};
addEventListener("keydown",(e)=>{
  keys[e.key.toLowerCase()]=true;
  if(e.code==="Space"){e.preventDefault();doKick();}
  if(e.key.toLowerCase()==="j"){jumpPlayer(player);}
});
addEventListener("keyup",(e)=>keys[e.key.toLowerCase()]=false);
document.querySelector("#kickButton").addEventListener("click",doKick);
document.querySelector("#jumpButton").addEventListener("click",()=>jumpPlayer(player));
document.querySelector("#resetButton").addEventListener("click",()=>{
  player.group.position.set(-5,0,1);ball.group.position.set(-2,.44,1);ball.velocity.set(0,0,0);yaw=0;lastDribbleBeat=0;
  toast("Posisi pemain dan bola direset.");
});
document.querySelector("#cameraButton").addEventListener("click",()=>{
  thirdPerson=!thirdPerson;toast(thirdPerson?"Kamera mengikuti pemain":"Kamera pandangan lapangan");
});
function doKick(){
  if(headBall(player.group,ball)){toast("Sundulan berhasil! ⚽");return;}
  if(kickBall(player.group,ball)){triggerKickAnimation(player);kicks++;document.querySelector("#kickCount").textContent=kicks;toast("Tendangan berhasil! ⚽");}
  else toast("Dekati bola terlebih dahulu sebelum menendang.");
}
document.querySelectorAll("[data-key]").forEach(btn=>{
  const key=btn.dataset.key.toLowerCase();
  btn.addEventListener("pointerdown",e=>{e.preventDefault();keys[key]=true;});
  ["pointerup","pointerleave","pointercancel"].forEach(ev=>btn.addEventListener(ev,()=>keys[key]=false));
});

let dragging=false,lastX=0;
renderer.domElement.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"&&e.clientY>90){dragging=true;lastX=e.clientX;}});
addEventListener("pointerup",()=>dragging=false);
addEventListener("pointermove",e=>{if(dragging){yaw-=(e.clientX-lastX)*.006;lastX=e.clientX;}});

let lastDribbleBeat=0;
function updateDribbleTarget(move,dt){
  // Dribble dengan sentuhan berkala: bola didorong dari kaki ke depan,
  // bukan ditarik/diikat ke posisi pemain seperti magnet.
  if(move.lengthSq()<0.0001) return;
  const dir=move.clone().normalize();
  const rel=new THREE.Vector3(
    ball.group.position.x-player.group.position.x, 0,
    ball.group.position.z-player.group.position.z
  );
  const forward=rel.dot(dir);
  const lateral=Math.abs(rel.x*dir.z-rel.z*dir.x);
  const distance=rel.length();
  const now=player.walkPhase;
  // Sentuhan bola setiap kira-kira satu langkah, hanya jika bola berada
  // di area kaki/depan pemain. Bola yang tertinggal tidak diseret dari belakang.
  if(distance<1.35 && forward>-0.45 && forward<1.35 && lateral<0.78 && now-lastDribbleBeat>Math.PI*0.9){
    const touch=dir.clone().multiplyScalar(2.6);
    ball.velocity.x+=touch.x;
    ball.velocity.z+=touch.z;
    // Koreksi kecil ke tengah jalur agar sentuhan tidak membuat bola menyamping.
    const sideSign=Math.sign(rel.x*dir.z-rel.z*dir.x);
    if(lateral>0.22){
      const correction=new THREE.Vector3(-dir.z*sideSign,0,dir.x*sideSign);
      ball.velocity.addScaledVector(correction,-0.45);
    }
    const speed=Math.hypot(ball.velocity.x,ball.velocity.z);
    const maxSpeed=6.0;
    if(speed>maxSpeed){ball.velocity.x=ball.velocity.x/speed*maxSpeed;ball.velocity.z=ball.velocity.z/speed*maxSpeed;}
    lastDribbleBeat=now;
  }
}

const clock=new THREE.Clock();
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.04);
  const forward=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0);
  const side=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);
  const move=new THREE.Vector3(Math.sin(yaw)*forward+Math.cos(yaw)*side,0,-Math.cos(yaw)*forward+Math.sin(yaw)*side);
  const moving=move.length()>0;
  if(moving){
    move.normalize();const step=dt*5.2;
    const nx=player.group.position.x+move.x*step,nz=player.group.position.z+move.z*step;
    if(nx>=-12.35&&nx<=12.35)player.group.position.x=nx;
    if(nz>=-7.35&&nz<=7.35)player.group.position.z=nz;
    // Model karakter dibangun menghadap sumbu -Z (ujung sepatu berada di -Z),
    // jadi rotasi harus mengikuti arah gerak dengan konvensi -Z sebagai depan.
    player.group.rotation.y=Math.atan2(-move.x,-move.z);
  }
  updateJump(player,dt);
  updatePlayerAnimation(player,moving,dt);
  if(moving) updateDribbleTarget(move,dt);
  updateBall(ball,dt);

  if(thirdPerson){
    const desired=new THREE.Vector3(player.group.position.x+Math.sin(yaw)*7,5.3,player.group.position.z+Math.cos(yaw)*7);
    camera.position.lerp(desired,.09);camera.lookAt(player.group.position.x,1.1,player.group.position.z);
  }else{
    camera.position.lerp(new THREE.Vector3(0,24,16),.04);camera.lookAt(0,0,0);
  }
  renderer.render(scene,camera);
}
animate();
addEventListener("resize",()=>{
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);
});
toast("Selamat datang di FutsalKids 3D World! Dekati objek untuk belajar.");
