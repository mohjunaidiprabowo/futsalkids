import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

export function createBall(scene,register) {
  const ball=new THREE.Group();
  const sphere=new THREE.Mesh(new THREE.SphereGeometry(.42,24,16),
    new THREE.MeshStandardMaterial({color:0xffffff,roughness:.42}));
  sphere.castShadow=true;ball.add(sphere);
  for(let i=0;i<5;i++){
    const patch=new THREE.Mesh(new THREE.CircleGeometry(.105,5),new THREE.MeshStandardMaterial({color:0x17202a}));
    patch.position.set(Math.sin(i*1.256)*.39,Math.cos(i*1.256)*.18,Math.cos(i*1.256)*.2);
    patch.lookAt(patch.position.clone().multiplyScalar(2));ball.add(patch);
  }
  ball.position.set(-2,.44,1);scene.add(ball);
  ball.userData.info={icon:"⚽",title:"Bola Futsal",html:
    "<b>Ukuran:</b> nomor 4.<br><b>Keliling:</b> sekitar 62–64 cm.<br><b>Berat:</b> sekitar 400–440 gram pada awal pertandingan.<br><br>Bola futsal memiliki pantulan lebih rendah dibandingkan bola sepak standar.",source:'FIFA, Futsal Laws of the Game 2026/27, Law 2 – The Ball. <a href="https://www.thefa.com/football-rules-governance/lawsandrules/futsal" target="_blank" rel="noopener noreferrer">Baca peraturan futsal</a>'};
  register(ball,ball.position.clone(),2.7);
  return {group:ball,velocity:new THREE.Vector3()};
}

export function kickBall(player,ball) {
  const p=new THREE.Vector3(player.position.x,0,player.position.z);
  const b=new THREE.Vector3(ball.group.position.x,0,ball.group.position.z);
  const rel=b.clone().sub(p);
  const distance=rel.length();
  const facing=new THREE.Vector3(-Math.sin(player.rotation.y),0,-Math.cos(player.rotation.y)).normalize();
  const forward=rel.dot(facing);
  const lateral=Math.abs(rel.x*facing.z-rel.z*facing.x);
  if(distance>2.25 || forward < -0.25 || lateral>1.25) return false;
  // Kontak di bagian bawah bola menghasilkan lambungan; tendangan saat
  // pemain melompat memberi sudut elevasi lebih tinggi.
  const jumpHeight=Math.max(0,player.position.y);
  const lift=0.65 + jumpHeight*2.0 + Math.max(0,ball.group.position.y-.42)*1.1;
  ball.velocity.set(facing.x*8.6,lift,facing.z*8.6);
  return true;
}

export function headBall(player,ball) {
  if (player.position.y < 0.45) return false;
  const headPos=new THREE.Vector3(player.position.x,player.position.y+2.15,player.position.z);
  const delta=ball.group.position.clone().sub(headPos);
  if(delta.length()>1.05) return false;
  const facing=new THREE.Vector3(-Math.sin(player.rotation.y),0,-Math.cos(player.rotation.y)).normalize();
  ball.velocity.set(facing.x*7.2,2.8,facing.z*7.2);
  return true;
}

export function updateBall(ball,dt) {
  const mesh=ball.group,v=ball.velocity;
  v.y-=9.8*dt;
  mesh.position.addScaledVector(v,dt);
  if(mesh.position.y<.42){mesh.position.y=.42;v.y=Math.abs(v.y)*.34;if(Math.abs(v.y)<.18)v.y=0;}

  // Batas bola mengikuti tepi arena/pembatas fisik, bukan garis putih lapangan.
  // Bola boleh melewati garis gawang hanya melalui celah di antara kedua tiang.
  // Ukuran arena luar sekitar 31.5 x 21.5 m; radius bola diperhitungkan.
  const sideLimit = 10.25; // tepi arena sisi kiri/kanan (Z), bukan garis lapangan +/-8 m
  if (mesh.position.z > sideLimit) {
    mesh.position.z = sideLimit;
    if (v.z > 0) v.z = -Math.abs(v.z) * 0.28;
  } else if (mesh.position.z < -sideLimit) {
    mesh.position.z = -sideLimit;
    if (v.z < 0) v.z = Math.abs(v.z) * 0.28;
  }

  const inGoalMouth = Math.abs(mesh.position.z) <= 1.08;
  const arenaEndLimit = 15.25; // tepi arena pada sisi belakang gawang
  const goalBackLimit = 14.05; // bagian belakang jaring
  if (!inGoalMouth && mesh.position.x > arenaEndLimit) {
    mesh.position.x = arenaEndLimit;
    if (v.x > 0) v.x = -Math.abs(v.x) * 0.28;
  } else if (!inGoalMouth && mesh.position.x < -arenaEndLimit) {
    mesh.position.x = -arenaEndLimit;
    if (v.x < 0) v.x = Math.abs(v.x) * 0.28;
  }
  // Di jalur gawang, bola boleh melewati garis akhir dan masuk ke jaring.
  // Bola baru tertahan ketika mencapai bagian belakang jaring.
  if (inGoalMouth && mesh.position.x > goalBackLimit) {
    mesh.position.x = goalBackLimit;
    if (v.x > 0) v.x = -Math.abs(v.x) * 0.2;
  } else if (inGoalMouth && mesh.position.x < -goalBackLimit) {
    mesh.position.x = -goalBackLimit;
    if (v.x < 0) v.x = Math.abs(v.x) * 0.2;
  }

  v.multiplyScalar(Math.pow(.992,dt*60));
  if(Math.abs(v.x)+Math.abs(v.z)<.003){v.x=0;v.z=0;}
  mesh.rotation.x+=v.z*dt*2;mesh.rotation.z-=v.x*dt*2;
}