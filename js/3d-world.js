import { state, save, notify } from './main.js';

export async function bootCozy3D(){
  const menu=document.getElementById('main-menu'), world=document.getElementById('game-world'), host=document.getElementById('world-canvas');
  if(!menu||!world||!host)return;
  document.body.classList.add('cozy-game-mode');
  const enter=()=>{menu.hidden=true;world.hidden=false;};
  document.getElementById('enter-island').onclick=enter;
  document.getElementById('back-menu').onclick=()=>{world.hidden=true;menu.hidden=false;};
  let THREE;
  try{THREE=await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');}
  catch(e){host.innerHTML='<div class="fallback3d">🌷 The island needs a connection to load its 3D scene. Refresh when online.</div>';return;}
  const scene=new THREE.Scene();scene.background=new THREE.Color('#b9e2ed');scene.fog=new THREE.Fog('#b9e2ed',36,110);
  const camera=new THREE.PerspectiveCamera(48,1,0.1,180);camera.position.set(0,18,24);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;host.appendChild(renderer.domElement);
  const hemi=new THREE.HemisphereLight(0xeafaff,0x8aaf7c,2.0);scene.add(hemi);
  const sun=new THREE.DirectionalLight(0xfff3d4,2.5);sun.position.set(-16,26,18);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-35;sun.shadow.camera.right=35;sun.shadow.camera.top=35;sun.shadow.camera.bottom=-35;scene.add(sun);
  const mats={grass:new THREE.MeshStandardMaterial({color:'#83c78a',roughness:1}),grass2:new THREE.MeshStandardMaterial({color:'#9bd492',roughness:1}),sand:new THREE.MeshStandardMaterial({color:'#f4d9a3',roughness:1}),water:new THREE.MeshStandardMaterial({color:'#78c9dd',roughness:.25,metalness:.05}),path:new THREE.MeshStandardMaterial({color:'#e7c894',roughness:1}),wood:new THREE.MeshStandardMaterial({color:'#b47c52'}),cream:new THREE.MeshStandardMaterial({color:'#fff1d8'}),roof:new THREE.MeshStandardMaterial({color:'#dc8b86'}),leaf:new THREE.MeshStandardMaterial({color:'#58a86e'}),leaf2:new THREE.MeshStandardMaterial({color:'#78bd77'}),stone:new THREE.MeshStandardMaterial({color:'#d8d0bd'}),flower:new THREE.MeshStandardMaterial({color:'#f7c6d7'})};
  const ground=(w,d,mat,y=0)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,.25,d),mat);m.position.y=y;m.receiveShadow=true;m.userData.ground=true;scene.add(m);return m;};
  ground(120,120,mats.water,-.4);ground(78,78,mats.sand,-.18);ground(68,68,mats.grass,0);
  // Irregular coastline scallops: decorative connected circular lobes
  for(let i=0;i<28;i++){const a=i/28*Math.PI*2,r=33+Math.sin(i*2.1)*2.3;const l=new THREE.Mesh(new THREE.SphereGeometry(3.2,16,10),mats.grass);l.scale.set(1,.06,1);l.position.set(Math.cos(a)*r,.03,Math.sin(a)*r);scene.add(l);}
  // winding sandy path
  const pathPoints=[[-22,0,12],[-14,0,8],[-6,0,4],[2,0,1],[8,0,-4],[16,0,-8],[23,0,-14]];
  const curve=new THREE.CatmullRomCurve3(pathPoints.map(p=>new THREE.Vector3(...p)));const pathMesh=new THREE.Mesh(new THREE.TubeGeometry(curve,80,2.25,8,false),mats.path);pathMesh.position.y=.12;scene.add(pathMesh);
  const makeHouse=(x,z,scale,roofColor,label,accent='#fff0d8')=>{
    const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(scale);
    const body=new THREE.Mesh(new THREE.BoxGeometry(5,3.6,4.5),new THREE.MeshStandardMaterial({color:accent,roughness:1}));body.position.y=2.1;body.castShadow=true;body.receiveShadow=true;g.add(body);
    const roof=new THREE.Mesh(new THREE.ConeGeometry(4.2,2.4,4),new THREE.MeshStandardMaterial({color:roofColor,roughness:1}));roof.rotation.y=Math.PI/4;roof.position.y=5;roof.castShadow=true;g.add(roof);
    const door=new THREE.Mesh(new THREE.BoxGeometry(.95,1.8,.15),mats.wood);door.position.set(0,1.05,2.3);g.add(door);
    const windowMat=new THREE.MeshStandardMaterial({color:'#9ed7e8',emissive:'#6aaec3',emissiveIntensity:.18});
    for(const side of [-1,1]){const win=new THREE.Mesh(new THREE.BoxGeometry(.9,.9,.12),windowMat);win.position.set(side*1.55,2.35,2.33);g.add(win);}
    // porch step + chimney + sign
    const step=new THREE.Mesh(new THREE.BoxGeometry(1.7,.3,.65),mats.stone);step.position.set(0,.16,2.65);g.add(step);
    const chimney=new THREE.Mesh(new THREE.BoxGeometry(.65,2,.65),mats.wood);chimney.position.set(1.3,5.1,-1);g.add(chimney);
    g.userData.place={label,roofColor};scene.add(g);return g;
  };
  const homes=[
    makeHouse(-15,7,1,'#e98f87','Mei Mei’s Cottage','#fff3dc'),
    makeHouse(12,-12,.95,'#87b7d7','Friend House','#f4f0d9'),
    makeHouse(-13,-16,.9,'#b79bdb','Garden Club','#fff2e6'),
    makeHouse(18,9,.95,'#e6b46e','Little Market','#f4e5cf')
  ];
  // Trees with custom rounded canopy clusters, textured-looking stylized models
  const makeTree=(x,z,s=1)=>{const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(s);const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.35,.5,2.6,8),mats.wood);trunk.position.y=1.3;trunk.castShadow=true;g.add(trunk);const colors=[mats.leaf,mats.leaf2,new THREE.MeshStandardMaterial({color:'#91cf85'})];for(let j=0;j<5;j++){const puff=new THREE.Mesh(new THREE.IcosahedronGeometry(1.8+Math.random()*.5,1),colors[j%3]);puff.position.set((Math.random()-.5)*1.7,2.8+Math.random()*1.4,(Math.random()-.5)*1.7);puff.scale.y=.85;puff.castShadow=true;g.add(puff);}scene.add(g);return g;};
  for(let i=0;i<90;i++){const a=Math.random()*Math.PI*2,r=20+Math.random()*12,x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.abs(x+15)<7&&Math.abs(z-7)<7)continue;makeTree(x,z,.65+Math.random()*.65);}
  // flower beds and tiny rocks
  for(let i=0;i<120;i++){const x=(Math.random()-.5)*55,z=(Math.random()-.5)*55;if(Math.hypot(x,z)<10)continue;const f=new THREE.Mesh(new THREE.SphereGeometry(.22,8,6),mats.flower);f.scale.set(1,.55,1);f.position.set(x,.3,z);scene.add(f);}
  // Pond in garden and small island rocks
  const pond=new THREE.Mesh(new THREE.CircleGeometry(6,32),mats.water);pond.rotation.x=-Math.PI/2;pond.position.set(-23,.16,-3);pond.receiveShadow=true;scene.add(pond);
  for(let i=0;i<9;i++){const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.65+Math.random()*.4),mats.stone);rock.position.set(-23+Math.cos(i)*6.3,.35,-3+Math.sin(i)*6.3);rock.scale.y=.5;scene.add(rock);}
  // character as a 2D plane sprite using the project's actual SVG; placed on walkable ground
  const textureLoader=new THREE.TextureLoader();let char;
  textureLoader.load('../assets/images/mei-mei.svg',tex=>{tex.colorSpace=THREE.SRGBColorSpace;const mat=new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false});char=new THREE.Mesh(new THREE.PlaneGeometry(2.5,3.5),mat);char.position.set(0,1.75,0);char.castShadow=false;scene.add(char);},undefined,()=>{const mat=new THREE.MeshBasicMaterial({color:'#ffe2bd'});char=new THREE.Mesh(new THREE.PlaneGeometry(2.2,3.1),mat);char.position.y=1.55;scene.add(char);});
  const npcData=[['🐻','Mochi'],['🐰','Clover'],['🐧','Pip'],['🦊','Juniper'],['🐸','Boba'],['🐶','Sunny'],['🐱','Luna'],['🦝','Maple'],['🦉','Olive'],['🐹','Peaches'],['🦌','Fern'],['🐼','Bamboo']];
  function emojiSprite(emoji){const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;const c=canvas.getContext('2d');c.font='180px serif';c.textAlign='center';c.textBaseline='middle';c.fillText(emoji,128,130);const tex=new THREE.CanvasTexture(canvas);return new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true}));}
  const npcGroups=[];
  npcData.forEach(([emoji,name],i)=>{const spr=emojiSprite(emoji);spr.scale.set(2.2,2.4,1);const angle=i/12*Math.PI*2,r=12+Math.random()*17;spr.position.set(Math.cos(angle)*r,1.3,Math.sin(angle)*r);spr.userData.npc=name;scene.add(spr);npcGroups.push(spr);});
  // decorative sign posts with labels
  const sign=(x,z,text)=>{const group=new THREE.Group();const pole=new THREE.Mesh(new THREE.CylinderGeometry(.1,.12,1.6,6),mats.wood);pole.position.y=.8;group.add(pole);const plate=new THREE.Mesh(new THREE.BoxGeometry(2.6,.65,.16),mats.cream);plate.position.y=1.65;group.add(plate);group.position.set(x,0,z);scene.add(group);};
  sign(-4,12,'Village');sign(21,-7,'Market');
  const locations=[{label:'Mei Mei’s Cottage',emoji:'🏡',pos:new THREE.Vector3(-15,0,7),target:'#home'},{label:'Fishing Pond',emoji:'🎣',pos:new THREE.Vector3(-23,0,-3),target:'#activities'},{label:'Garden Club',emoji:'🌷',pos:new THREE.Vector3(-13,0,-16),target:'#wardrobe'},{label:'Market',emoji:'🛍️',pos:new THREE.Vector3(18,0,9),target:'#shop'},{label:'Kitchen',emoji:'🍳',pos:new THREE.Vector3(-4,0,12),target:'#activities'}];
  const controls={up:false,down:false,left:false,right:false};const keys={ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'};
  let yaw=0,dragging=false,lastX=0,lastY=0,lookPitch=0.28,scaleQuality='high';const player=new THREE.Vector3(0,0,0);
  const keyDown=e=>{if(keys[e.key]){controls[keys[e.key]]=true;e.preventDefault();}};const keyUp=e=>{if(keys[e.key])controls[keys[e.key]]=false;};
  window.addEventListener('keydown',keyDown);window.addEventListener('keyup',keyUp);
  renderer.domElement.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});
  renderer.domElement.addEventListener('pointerup',()=>dragging=false);
  renderer.domElement.addEventListener('pointermove',e=>{if(!dragging)return;yaw-=(e.clientX-lastX)*.005;lookPitch=Math.max(.15,Math.min(.65,lookPitch+(e.clientY-lastY)*.002));lastX=e.clientX;lastY=e.clientY;});
  const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
  renderer.domElement.addEventListener('click',e=>{const rect=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height*2-1));raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects([...homes,...npcGroups],true);if(hits.length){let obj=hits[0].object;while(obj.parent&&!obj.userData.place&&!obj.userData.npc)obj=obj.parent;if(obj.userData.place){openPlace(obj.userData.place.label);}else if(obj.userData.npc){npcSpeak(obj.userData.npc);}}});
  const modal=document.getElementById('world-modal');function closeModal(){modal.hidden=true;modal.innerHTML='';}
  function openPlace(label){modal.hidden=false;modal.innerHTML='<button class="modal-close" aria-label="Close">×</button><span class="eyebrow">Explore a place</span><h2>'+label+'</h2><p>Welcome! This little spot is part of your island. Choose what to do here.</p><div class="actions"><button class="button" data-modal-action="activities">Play activities</button><button class="button" data-modal-action="decorate">Decorate home</button><button class="button" data-modal-action="town">Town map</button></div>';modal.querySelector('.modal-close').onclick=closeModal;modal.querySelectorAll('[data-modal-action]').forEach(b=>b.onclick=()=>{const act=b.dataset.modalAction;closeModal();if(act==='activities')document.getElementById('activities').scrollIntoView();if(act==='decorate')document.getElementById('home').scrollIntoView();if(act==='town')openMap();});}
  function npcSpeak(name){const found=npcData.find(n=>n[1]===name);const messages=['The island feels extra sunny today!','I wonder what little adventure is waiting nearby.','Did you see all the flowers by the pond?','Your cottage looks so cosy!','I brought a snack for our walk.'];modal.hidden=false;modal.innerHTML='<button class="modal-close">×</button><span class="eyebrow">Island neighbour</span><h2>'+found[0]+' '+name+'</h2><p>'+messages[Math.floor(Math.random()*messages.length)]+'</p><div class="actions"><button class="button" data-talk>Chat again</button></div>';modal.querySelector('.modal-close').onclick=closeModal;modal.querySelector('[data-talk]').onclick=()=>npcSpeak(name);}
  function openMap(){modal.hidden=false;modal.innerHTML='<button class="modal-close">×</button><span class="eyebrow">Your island</span><h2>Meadow Village Map</h2><p>Places to discover: Cottage, Sunny Pond, Garden Club, Market, Kitchen. Walk around and look for neighbours!</p><div class="actions">'+locations.map(l=>'<button class="option" data-dest="'+l.label+'">'+l.emoji+' '+l.label+'</button>').join('')+'</div>';modal.querySelector('.modal-close').onclick=closeModal;modal.querySelectorAll('[data-dest]').forEach(b=>b.onclick=()=>{const l=locations.find(x=>x.label===b.dataset.dest);player.set(l.pos.x,0,l.pos.z);closeModal();});}
  function openSettings(){modal.hidden=false;modal.innerHTML='<button class="modal-close">×</button><span class="eyebrow">Make it comfy for your device</span><h2>Graphics settings</h2><p>Choose a quality level. Lower settings help the game run more smoothly.</p><div class="actions"><button class="option" data-quality="low">🌿 Low</button><button class="option" data-quality="medium">🌼 Medium</button><button class="option" data-quality="high">✨ High</button><button class="option" data-quality="ultra">🌟 Ultra</button></div><p id="quality-note">Current setting: '+scaleQuality+'</p>';modal.querySelector('.modal-close').onclick=closeModal;modal.querySelectorAll('[data-quality]').forEach(b=>b.onclick=()=>{scaleQuality=b.dataset.quality;const levels={low:[.6,0],medium:[1,1],high:[1.5,2],ultra:[2,3]};renderer.setPixelRatio(Math.min(devicePixelRatio,levels[scaleQuality][0]));sun.shadow.mapSize.set(512*levels[scaleQuality][1]||512,512*levels[scaleQuality][1]||512);sun.castShadow=scaleQuality!=='low';modal.querySelector('#quality-note').textContent='Current setting: '+scaleQuality+' · applied';});}
  document.getElementById('settings-open').onclick=openSettings;document.querySelectorAll('[data-world-action]').forEach(b=>b.onclick=()=>{const act=b.dataset.worldAction;if(act==='map')openMap();else if(act==='quests'){document.getElementById('town').scrollIntoView();}else if(act==='wardrobe')document.getElementById('wardrobe').scrollIntoView();else if(act==='home')document.getElementById('home').scrollIntoView();else if(act==='fishing'||act==='cooking')document.getElementById('activities').scrollIntoView();});
  // Resize with device and container
  const resize=()=>{const w=host.clientWidth||innerWidth,h=host.clientHeight||innerHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);};new ResizeObserver(resize).observe(host);resize();
  let prev=performance.now();function loop(now){requestAnimationFrame(loop);const dt=Math.min(.05,(now-prev)/1000);prev=now;const speed=8*dt;if(controls.up)player.z-=speed;if(controls.down)player.z+=speed;if(controls.left)player.x-=speed;if(controls.right)player.x+=speed;player.x=Math.max(-30,Math.min(30,player.x));player.z=Math.max(-30,Math.min(30,player.z));if(char){char.position.x=player.x;char.position.z=player.z;char.material.rotation=0;char.rotation.y=-yaw;char.position.y=1.75;}const dir=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw));const target=new THREE.Vector3(player.x,0,player.z);const camPos=target.clone().add(new THREE.Vector3(-dir.x*23,12,-dir.z*23));camera.position.lerp(camPos,.08);camera.lookAt(target.clone().add(new THREE.Vector3(0,2,0)));for(let i=0;i<npcGroups.length;i++){const n=npcGroups[i];n.position.y=1.35+Math.sin(now*.001+i)*.12;}renderer.render(scene,camera);}requestAnimationFrame(loop);
  document.querySelectorAll('[data-open]').forEach(btn=>btn.addEventListener('click',()=>{world.hidden=true;document.querySelectorAll('.legacy-section').forEach(s=>s.style.display='block');document.body.classList.remove('cozy-game-mode');}));
}
