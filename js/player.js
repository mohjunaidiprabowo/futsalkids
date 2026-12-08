import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

export function createPlayer(scene) {
  const player=new THREE.Group();scene.add(player);
  const material=(color)=>new THREE.MeshStandardMaterial({color,roughness:.8});
  const skin=material(0xffc58b),shirt=material(0x1769aa),shorts=material(0x102a43),shoe=material(0xffffff);
  const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.42,.72,4,8),shirt);
  torso.position.y=1.35;torso.castShadow=true;player.add(torso);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.36,16,12),skin);
  head.position.y=2.15;head.castShadow=true;player.add(head);
  const hair=new THREE.Mesh(new THREE.SphereGeometry(.37,12,8,0,Math.PI*2,0,Math.PI/2),material(0x3b2b24));
  hair.position.y=2.27;player.add(hair);
  const legs=[],arms=[];
  for(const x of [-.19,.19]){
    const pivot=new THREE.Group();pivot.position.set(x,.82,0);player.add(pivot);
    const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.13,.58,3,6),shorts);leg.position.y=-.24;leg.castShadow=true;pivot.add(leg);
    const foot=new THREE.Mesh(new THREE.BoxGeometry(.25,.14,.4),shoe);foot.position.set(0,-.62,-.12);pivot.add(foot);
    legs.push(pivot);
  }
  for(const x of [-.52,.52]){
    const pivot=new THREE.Group();pivot.position.set(x,1.62,0);player.add(pivot);
    const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.12,.58,3,6),skin);arm.position.y=-.27;arm.castShadow=true;pivot.add(arm);arms.push(pivot);
  }
  return {group:player,legs,arms,torso,head,walkPhase:0,kickTimer:0,kickLeg:1,jumpVelocity:0,onGround:true,jumpSquash:0};
}

export function triggerKickAnimation(character) {
  // Tendangan memakai kaki kanan (pivot indeks 1) dan dapat dipicu saat tombol tendang ditekan.
  character.kickTimer = 0.42;
}

export function updatePlayerAnimation(character,moving,dt) {
  if(moving){
    character.walkPhase+=dt*11;
    const swing=Math.sin(character.walkPhase)*.58;
    character.legs[0].rotation.x=swing;character.legs[1].rotation.x=-swing;
    character.arms[0].rotation.x=-swing*.65;character.arms[1].rotation.x=swing*.65;
    const bounce=Math.abs(Math.sin(character.walkPhase*2))*.045;
    character.torso.position.y=1.35+bounce;character.head.position.y=2.15+bounce;
  } else {
    for(const limb of [...character.legs,...character.arms]) limb.rotation.x=THREE.MathUtils.damp(limb.rotation.x,0,10,dt);
    character.torso.position.y=THREE.MathUtils.damp(character.torso.position.y,1.35,10,dt);
    character.head.position.y=THREE.MathUtils.damp(character.head.position.y,2.15,10,dt);
  }

  // Gerakan tendangan: ayunkan kaki kanan ke depan, lalu tarik kembali.
  if(character.kickTimer>0){
    character.kickTimer=Math.max(0,character.kickTimer-dt);
    const progress=1-character.kickTimer/0.42;
    const swing=progress<0.38 ? THREE.MathUtils.smoothstep(progress,0,0.38)*1.05
      : (1-THREE.MathUtils.smoothstep(progress,0.38,1))*1.05;
    character.legs[character.kickLeg].rotation.x=swing;
    character.arms[0].rotation.x=-swing*.22;
    character.torso.rotation.x=-swing*.07;
  } else {
    character.torso.rotation.x=THREE.MathUtils.damp(character.torso.rotation.x,0,12,dt);
  }
}


export function jumpPlayer(character) {
  if (!character.onGround) return false;
  character.jumpVelocity = 6.2;
  character.onGround = false;
  return true;
}

export function updateJump(character,dt) {
  if (!character.onGround) {
    character.jumpVelocity -= 16 * dt;
    character.group.position.y += character.jumpVelocity * dt;
    if (character.group.position.y <= 0) {
      character.group.position.y = 0;
      character.jumpVelocity = 0;
      character.onGround = true;
    }
  }
}
