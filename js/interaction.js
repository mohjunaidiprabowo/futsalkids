import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

export function createInteraction(scene,camera,renderer,player,toast) {
  const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
  const targets=[];
  const panel=document.querySelector("#infoPanel");
  const stepLessons={
    passing:[
      ['step_1_1.webp','1. Berdiri menghadap teman dan perhatikan posisi bola serta sasaran.'],
      ['step_1_2.webp','2. Dekati bola dan letakkan kaki tumpu di samping bola.'],
      ['step_1_3.webp','3. Sentuh bagian tengah bola menggunakan kaki bagian dalam.'],
      ['step_1_4.webp','4. Ayunkan kaki ke arah teman dan lanjutkan gerakan.']
    ],
    dribbling:[
      ['step_2_1.webp','1. Siapkan posisi tubuh seimbang dengan bola di depan kaki.'],
      ['step_2_2.webp','2. Sentuh bola perlahan dengan kaki bagian dalam atau luar.'],
      ['step_2_3.webp','3. Jaga bola tetap dekat dan bergerak dengan langkah pendek.'],
      ['step_2_4.webp','4. Ubah arah sambil tetap menguasai bola.']
    ],
    shooting:[
      ['step_3_1.webp','1. Bergerak mendekati bola sambil memperhatikan posisi gawang.'],
      ['step_3_2.webp','2. Letakkan kaki tumpu di samping bola dan arahkan ke sasaran.'],
      ['step_3_3.webp','3. Ayunkan kaki penendang dan kenai bola dengan punggung kaki.'],
      ['step_3_4.webp','4. Lanjutkan ayunan ke arah sasaran dan jaga keseimbangan.']
    ]
  };
  const show=(info)=>{
    if(!info)return;
    document.querySelector("#infoIcon").textContent=info.icon||"ℹ️";
    document.querySelector("#infoTitle").textContent=info.title||"Informasi";
    document.querySelector("#infoBody").innerHTML=(info.html||"")+(info.source?`<hr><b>Sumber:</b><br>${info.source}`:"");
    panel.classList.add("open");
    panel.querySelectorAll('[data-tech-steps]').forEach((stepper)=>{
      stepper.dataset.index='0';
      renderStep(stepper);
    });
  };
  const renderStep=(stepper)=>{
    const key=stepper.dataset.techSteps,steps=stepLessons[key];
    if(!steps)return;
    const i=Number(stepper.dataset.index)||0,step=steps[i];
    const img=stepper.querySelector('.tech-step-image');
    img.src=`assets/images/steps/${step[0]}`;
    img.alt=`Langkah ${i+1} ${key}`;
    stepper.querySelector('.tech-step-caption').textContent=step[1];
    stepper.querySelector('[data-step-count]').textContent=`${i+1} / ${steps.length}`;
    stepper.querySelector('[data-step-prev]').disabled=i===0;
    stepper.querySelector('[data-step-next]').disabled=i===steps.length-1;
  };
  panel.addEventListener('click',(event)=>{
    const stepper=event.target.closest('[data-tech-steps]');
    if(!stepper)return;
    const key=stepper.dataset.techSteps,steps=stepLessons[key];
    if(!steps)return;
    let i=Number(stepper.dataset.index)||0;
    if(event.target.closest('[data-step-prev]'))i=Math.max(0,i-1);
    else if(event.target.closest('[data-step-next]'))i=Math.min(steps.length-1,i+1);
    else return;
    stepper.dataset.index=String(i);renderStep(stepper);
  });
  const register=(object,anchor,radius=3)=>targets.push({object,anchor:anchor.clone(),radius});
  const findInfo=(obj)=>{while(obj&&!obj.userData.info)obj=obj.parent;return obj?.userData.info;};
  const interactNearby=()=>{
    let nearest=null,best=Infinity;
    for(const target of targets){
      const d=Math.hypot(player.position.x-target.anchor.x,player.position.z-target.anchor.z);
      if(d<=target.radius&&d<best){nearest=target;best=d;}
    }
    if(nearest)show(findInfo(nearest.object));
    else toast("Dekati lapangan, gawang, bola, papan teknik, atau papan skor lalu tekan INTERAKSI.");
  };
  renderer.domElement.addEventListener("click",(event)=>{
    const rect=renderer.domElement.getBoundingClientRect();
    pointer.x=((event.clientX-rect.left)/rect.width)*2-1;
    pointer.y=-((event.clientY-rect.top)/rect.height)*2+1;
    raycaster.setFromCamera(pointer,camera);
    const hits=raycaster.intersectObjects(targets.map(t=>t.object),true);
    if(hits.length)show(findInfo(hits[0].object));
  });
  document.querySelector("#interactButton").addEventListener("click",interactNearby);
  document.querySelector("#closeInfo").addEventListener("click",()=>panel.classList.remove("open"));
  return {register,interactNearby,show};
}