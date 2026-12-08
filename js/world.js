import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

export const WORLD = {
  halfLength: 13,
  halfWidth: 8,
};

const mat = (color, roughness = 0.78, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

function addBox(scene, width, height, depth, color, x, y, z, materialOptions = {}) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    mat(color, materialOptions.roughness ?? 0.78, materialOptions.metalness ?? 0)
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

function addLine(scene, x1, z1, x2, z2, y = 0.30, thickness = 0.085, color = 0xffffff) {
  const dx = x2 - x1, dz = z2 - z1, length = Math.hypot(dx, dz);
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(length, 0.025, thickness),
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.12, roughness: 0.5 })
  );
  mesh.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
  mesh.rotation.y = -Math.atan2(dz, dx);
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

function addArc(scene, cx, cz, radius, start, end, y = 0.30, color = 0xffffff, thickness = 0.075) {
  const points = [];
  const steps = Math.max(24, Math.ceil(Math.abs(end - start) * 18));
  for (let i = 0; i <= steps; i++) {
    const a = start + (end - start) * i / steps;
    points.push(new THREE.Vector3(cx + Math.cos(a) * radius, y, cz + Math.sin(a) * radius));
  }
  const curve = new THREE.CatmullRomCurve3(points);
  const mesh = new THREE.Mesh(
    new THREE.TubeGeometry(curve, steps, thickness / 2, 6, false),
    mat(color, 0.55)
  );
  scene.add(mesh);
  return mesh;
}

function addMark(scene, x, z, radius = 0.085) {
  const mark = new THREE.Mesh(new THREE.CircleGeometry(radius, 24), mat(0xffffff, 0.55));
  mark.rotation.x = -Math.PI / 2;
  mark.position.set(x, 0.305, z);
  scene.add(mark);
  return mark;
}

function createGoal(scene, side, register) {
  const x = side * WORLD.halfLength;
  const goal = new THREE.Group();
  const frame = new THREE.MeshStandardMaterial({
    color: 0xf7fbff, roughness: 0.28, metalness: 0.12
  });
  const post = (w, h, d, px, py, pz) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), frame);
    mesh.position.set(px, py, pz);
    mesh.castShadow = true;
    goal.add(mesh);
  };

  // Mulut gawang tepat di garis gawang; jaring berada di belakang garis.
  post(0.14, 2.05, 0.14, x, 1.025, -1.5);
  post(0.14, 2.05, 0.14, x, 1.025, 1.5);
  post(0.14, 0.14, 3.14, x, 2.05, 0);

  const netMaterial = new THREE.MeshBasicMaterial({
    color: 0xeaf4fa, wireframe: true, transparent: true, opacity: 0.5
  });
  const net = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.95, 2.95), netMaterial);
  net.position.set(x + side * 0.58, 1, 0);
  goal.add(net);

  // Tiang penyangga jaring belakang.
  post(0.08, 0.08, 2.95, x + side * 1.12, 0.08, 0);
  goal.userData.info = {
    icon: "🥅",
    title: "Gawang Futsal",
    html: "<b>Ukuran bagian dalam:</b> lebar 3 meter dan tinggi 2 meter.<br><br>Gawang ditempatkan di tengah setiap garis gawang. Tiang dan mistar memiliki lebar yang sama, sedangkan jaring berada di belakang garis gawang.",
    source: 'FIFA, Futsal Laws of the Game 2026/27, Law 1 – The Pitch. <a href="https://www.thefa.com/football-rules-governance/lawsandrules/futsal" target="_blank" rel="noopener noreferrer">Baca peraturan futsal</a>'
  };
  scene.add(goal);
  register(goal, new THREE.Vector3(x, 0, 0), 3.8);
}


function makeSignTexture(title, subtitle, bg = '#123a5b', imagePath = null) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, canvas.width, canvas.height);
  // Header and footer remain readable even while the illustration loads.
  ctx.fillStyle = '#f4c95d'; ctx.fillRect(0, 0, canvas.width, 92);
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 66px Arial'; ctx.fillText(title, 512, 47, 940);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(18, 110, 988, 330);
  if (imagePath) {
    const illustration = new Image();
    illustration.onload = () => {
      ctx.fillStyle = '#ffffff'; ctx.fillRect(18, 110, 988, 330);
      const scale = Math.min(988 / illustration.width, 330 / illustration.height);
      const w = illustration.width * scale, h = illustration.height * scale;
      ctx.drawImage(illustration, 512 - w / 2, 275 - h / 2, w, h);
      texture.needsUpdate = true;
    };
    illustration.src = imagePath;
  }
  ctx.fillStyle = '#f4c95d'; ctx.fillRect(0, 454, canvas.width, 58);
  ctx.fillStyle = '#102b40'; ctx.font = 'bold 34px Arial'; ctx.fillText(subtitle, 512, 483, 960);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createTechniqueBoard(scene, register, x, z, title, subtitle, color, info) {
  const group = new THREE.Group();
  // Papan menghadap ke tengah lapangan (-Z), dengan dua kaki penyangga.
  const frame = new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: .55 });
  const panel = new THREE.Mesh(
    new THREE.BoxGeometry(3.15, 1.72, .16),
    new THREE.MeshStandardMaterial({ map: makeSignTexture(title, subtitle, color, `assets/images/${title.toLowerCase()}.png`), roughness: .72 })
  );
  panel.position.y = 2.05; panel.castShadow = true; group.add(panel);
  const border = new THREE.Mesh(new THREE.BoxGeometry(3.28, 1.84, .12), frame);
  border.position.set(0, 2.05, .105); group.add(border); group.remove(border); // keep frame behind the sign
  const back = new THREE.Mesh(new THREE.BoxGeometry(3.32, 1.9, .12), frame);
  back.position.set(0, 2.05, .13); group.add(back); group.add(panel);
  for (const px of [-1.12, 1.12]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(.16, 1.45, .18), mat(0x526575));
    leg.position.set(px, .73, 0); leg.castShadow = true; group.add(leg);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(.72, .12, .42), mat(0x344c5c));
    foot.position.set(px, .08, 0); group.add(foot);
  }
  group.position.set(x, 0, z);
  group.userData.info = info;
  scene.add(group);
  register(group, new THREE.Vector3(x, 0, z), 4.2);
}

function createScoreboard(scene, register) {
  const group = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.55, .42), mat(0x142b3d, .4, .25));
  frame.position.y = 4.15; group.add(frame);
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(4.82, 2.18),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('FUTSALKIDS  |  0 - 0', 'HOME                 AWAY       •       WAKTU 10:00', '#09233c') })
  );
  face.position.set(0, 4.15, .225); group.add(face);
  for (const x of [-1.8, 1.8]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(.18, 2.2, .18), mat(0x536b7a));
    post.position.set(x, 1.55, 0); group.add(post);
  }
  group.position.set(0, 0, -10.15);
  group.userData.info = {
    icon: '🏆', title: 'Papan Skor Futsal',
    html: '<b>Fungsi:</b> menampilkan skor kedua tim dan waktu pertandingan.<br><br><b>Skor:</b> 0–0 (tampilan awal).<br><b>Waktu:</b> 10:00 (simulasi).<br><br>Papan skor membantu pemain dan penonton mengetahui perkembangan pertandingan.',
    source: 'Materi pengenalan pertandingan futsal; tampilan skor pada media FutsalKids merupakan simulasi pembelajaran.'
  };
  scene.add(group);
  register(group, new THREE.Vector3(0, 0, -9.8), 5.5);
}

export function createWorld(scene, register) {
  scene.background = new THREE.Color(0x9bd7f2);
  scene.fog = new THREE.Fog(0x9bd7f2, 48, 110);

  scene.add(new THREE.HemisphereLight(0xeaf7ff, 0x355d42, 1.75));
  const sun = new THREE.DirectionalLight(0xfff5df, 2.35);
  sun.position.set(-16, 28, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -32;
  sun.shadow.camera.right = 32;
  sun.shadow.camera.top = 32;
  sun.shadow.camera.bottom = -32;
  sun.shadow.bias = -0.0002;
  scene.add(sun);

  // Lantai luar dan alas arena.
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), mat(0x76b978));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.18;
  ground.receiveShadow = true;
  scene.add(ground);

  addBox(scene, 31.5, 0.28, 21.5, 0x153f56, 0, -0.015, 0);
  addBox(scene, 30.8, 0.16, 20.8, 0x2a8b57, 0, 0.12, 0);

  // Permukaan lapangan hijau dengan striping rumput halus.
  const field = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 16),
    new THREE.MeshStandardMaterial({ color: 0x369c61, roughness: 0.94 })
  );
  field.rotation.x = -Math.PI / 2;
  field.position.y = 0.205;
  field.receiveShadow = true;
  scene.add(field);

  for (let i = 0; i < 13; i++) {
    const stripe = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 15.88),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0x4cac70 : 0x2f9258,
        transparent: true,
        opacity: 0.12
      })
    );
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(-12 + i * 2, 0.212, 0);
    scene.add(stripe);
  }

  // Border apron di sekeliling lapangan.
  addLine(scene, -13, -8, 13, -8, 0.30, 0.12, 0xe8fff2);
  addLine(scene, -13, 8, 13, 8, 0.30, 0.12, 0xe8fff2);
  addLine(scene, -13, -8, -13, 8, 0.30, 0.12, 0xe8fff2);
  addLine(scene, 13, -8, 13, 8, 0.30, 0.12, 0xe8fff2);

  // Marking utama lapangan.
  addLine(scene, -13, -8, 13, -8);
  addLine(scene, -13, 8, 13, 8);
  addLine(scene, -13, -8, -13, 8);
  addLine(scene, 13, -8, 13, 8);
  addLine(scene, 0, -8, 0, 8);
  addArc(scene, 0, 0, 3, 0, Math.PI * 2, 0.30, 0xffffff, 0.075);
  addMark(scene, 0, 0, 0.095);

  // Kotak area penalti dibuat tegas dan mudah dikenali untuk pembelajaran siswa.
  // Kedua kotak berada di depan gawang pada ujung pendek lapangan.
  for (const side of [-1, 1]) {
    const goalLineX = side * 13;
    const boxFrontX = side * 8.5;
    const halfBoxWidth = 3.4;
    addLine(scene, goalLineX, -halfBoxWidth, boxFrontX, -halfBoxWidth, 0.30, 0.085);
    addLine(scene, goalLineX, halfBoxWidth, boxFrontX, halfBoxWidth, 0.30, 0.085);
    addLine(scene, boxFrontX, -halfBoxWidth, boxFrontX, halfBoxWidth, 0.30, 0.085);
    // Penanda titik penalti dan titik penalti kedua.
    addMark(scene, side * 7, 0, 0.12);
    addMark(scene, side * 3, 0, 0.10);
  }

  // Busur sudut dan tanda pergantian pemain.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cx = sx * 13, cz = sz * 8;
      const start = sx * sz > 0 ? Math.PI : Math.PI / 2;
      const a1 = Math.atan2(-sz, -sx);
      const a2 = Math.atan2(-sz, sx);
      addArc(scene, cx, cz, 0.25, a1, a2, 0.30, 0xffffff, 0.065);
    }
  }
  // Zona pergantian pemain ditandai pendek di sisi lapangan dekat garis tengah.
  for (const z of [-8, 8]) {
    addLine(scene, -2.5, z, -1.5, z, 0.30, 0.09, 0xffdf72);
    addLine(scene, 1.5, z, 2.5, z, 0.30, 0.09, 0xffdf72);
  }

  const fieldInfo = {
    icon: "📐",
    title: "Lapangan Futsal",
    html: "<b>Bentuk:</b> persegi panjang.<br><b>Ukuran umum:</b><br>• Non-internasional: panjang 25–42 m dan lebar 16–25 m.<br>• Internasional: panjang 38–42 m dan lebar 20–25 m.<br><br><b>Marking yang dapat diamati:</b> garis samping, garis gawang, garis tengah, lingkaran tengah, kotak area penalti, titik penalti, dan busur sudut.<br><br><b>Catatan pembelajaran:</b> kotak area penalti pada visual ini disederhanakan agar mudah dikenali siswa; sesuaikan bentuk akhir dengan diagram peraturan yang dijadikan acuan sekolah.<br><br><b>Catatan:</b> lapangan 3D ini merupakan miniatur visual untuk eksplorasi, bukan model skala ukur presisi.",
    source: 'FIFA, Futsal Laws of the Game 2026/27, Law 1 – The Pitch. <a href="https://www.thefa.com/football-rules-governance/lawsandrules/futsal" target="_blank" rel="noopener noreferrer">Baca peraturan futsal</a>'
  };
  field.userData.info = fieldInfo;
  register(field, new THREE.Vector3(0, 0, 0), 8);

  createGoal(scene, -1, register);
  createGoal(scene, 1, register);

  // Zona belajar teknik: papan-papan baru di sisi lapangan, tidak menggantikan objek permainan.
  createTechniqueBoard(scene, register, -7.2, 9.25, 'PASSING', 'Mengoper bola', '#145b45', {
    icon: '📘', title: 'Teknik Passing (Mengoper)',
    html: '<b>Pengertian:</b> mengirimkan bola kepada teman satu tim.<br><br><b>Urutan gerakan:</b><div class="tech-steps" data-tech-steps="passing"><img class="tech-step-image" src="assets/images/steps/step_1_1.webp" alt="Langkah 1 passing"><div class="tech-step-caption">1. Berdiri menghadap teman dan perhatikan posisi bola serta sasaran.</div><div class="tech-step-controls"><button type="button" data-step-prev disabled>‹ Sebelumnya</button><span data-step-count>1 / 4</span><button type="button" data-step-next>Berikutnya ›</button></div></div><br><b>Tips:</b> sesuaikan kekuatan operan dengan jarak teman.',
    source: 'Materi teknik dasar permainan futsal untuk pembelajaran PJOK sekolah dasar.'
  });
  createTechniqueBoard(scene, register, 0, 9.25, 'DRIBBLING', 'Menggiring bola', '#175a91', {
    icon: '📘', title: 'Teknik Dribbling (Menggiring)',
    html: '<b>Pengertian:</b> membawa bola sambil bergerak untuk melewati lawan atau mencari ruang.<br><br><b>Urutan gerakan:</b><div class="tech-steps" data-tech-steps="dribbling"><img class="tech-step-image" src="assets/images/steps/step_2_1.webp" alt="Langkah 1 dribbling"><div class="tech-step-caption">1. Siapkan posisi tubuh seimbang dengan bola di depan kaki.</div><div class="tech-step-controls"><button type="button" data-step-prev disabled>‹ Sebelumnya</button><span data-step-count>1 / 4</span><button type="button" data-step-next>Berikutnya ›</button></div></div><br><b>Tips:</b> jangan menendang bola terlalu jauh dari jangkauan.',
    source: 'Materi teknik dasar permainan futsal untuk pembelajaran PJOK sekolah dasar.'
  });
  createTechniqueBoard(scene, register, 7.2, 9.25, 'SHOOTING', 'Menembak ke gawang', '#8a3c2e', {
    icon: '📘', title: 'Teknik Shooting (Menembak)',
    html: '<b>Pengertian:</b> menendang bola ke arah gawang untuk mencetak gol.<br><br><b>Urutan gerakan:</b><div class="tech-steps" data-tech-steps="shooting"><img class="tech-step-image" src="assets/images/steps/step_3_1.webp" alt="Langkah 1 shooting"><div class="tech-step-caption">1. Bergerak mendekati bola sambil memperhatikan posisi gawang.</div><div class="tech-step-controls"><button type="button" data-step-prev disabled>‹ Sebelumnya</button><span data-step-count>1 / 4</span><button type="button" data-step-next>Berikutnya ›</button></div></div><br><b>Tips:</b> utamakan ketepatan sebelum kekuatan.',
    source: 'Materi teknik dasar permainan futsal untuk pembelajaran PJOK sekolah dasar.'
  });
  createScoreboard(scene, register);

  // Dinding rendah/pagar arena yang membingkai area permainan.
  for (const side of [-1, 1]) {
    addBox(scene, 31.5, 0.42, 0.22, 0x164c69, 0, 0.28, side * 10.45);
    addBox(scene, 0.22, 0.42, 20.8, 0x164c69, side * 15.65, 0.28, 0);
    addBox(scene, 31.5, 0.08, 0.3, 0xf4b84b, 0, 0.54, side * 10.45);
  }

  // Tribun modern bertingkat di luar garis samping.
  for (const side of [-1, 1]) {
    for (let row = 0; row < 3; row++) {
      addBox(scene, 30, 0.48, 1.05,
        [0x1769aa, 0x145783, 0x103d62][row],
        0, 0.48 + row * 0.48, side * (12.0 + row * 0.82));
      addBox(scene, 30, 0.07, 0.08, 0x62b9d6,
        0, 0.76 + row * 0.48, side * (12.48 + row * 0.82));
    }
  }

  // Tiang lampu stadion di luar sudut arena.
  for (const x of [-17, 17]) {
    for (const z of [-12, 12]) {
      addBox(scene, 0.18, 7.2, 0.18, 0x526c7a, x, 3.6, z);
      addBox(scene, 1.4, 0.16, 0.42, 0xf4f8fb, x, 7.25, z);
      for (let i = -1; i <= 1; i++) {
        const lamp = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, 0.12, 0.12),
          new THREE.MeshBasicMaterial({ color: 0xfff1bd })
        );
        lamp.position.set(x + i * 0.34, 7.2, z);
        scene.add(lamp);
      }
    }
  }

  // Pohon dekoratif dipindah lebih jauh dari arena agar tidak mengganggu lapangan.
  for (let x = -18; x <= 18; x += 4) {
    for (const z of [-20, 20]) {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.18, 2.5, 12),
        mat(0x805b3b)
      );
      trunk.position.set(x, 1.25, z);
      scene.add(trunk);
      const crown = new THREE.Mesh(
        new THREE.SphereGeometry(0.9, 14, 10),
        mat(0x398a4c)
      );
      crown.position.set(x, 3, z);
      crown.scale.set(1.05, 1.2, 1.05);
      scene.add(crown);
    }
  }
}
