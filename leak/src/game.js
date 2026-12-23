'use strict';
const $=id=>document.getElementById(id);
try{startWorld()}catch(err){
  $('cover').hidden=true;$('error').hidden=false;
  $('error').textContent='3D 场景未能加载。请使用开启硬件加速的 Chrome、Edge 或 Safari 浏览器打开。';
  console.error(err);
}
function startWorld(){
  const canvas=$('port'),renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  const scene=new THREE.Scene(),cam=new THREE.OrthographicCamera(-15,15,15,-15,.1,220);
  scene.fog=new THREE.Fog(0xc6f7ff,70,114);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const skyLight=new THREE.HemisphereLight(0xfffaff,0xffdcca,2.01);
  const sun=new THREE.DirectionalLight(0xfff1d8,2.12);
  sun.position.set(-12,26,19);sun.target.position.set(0,9,0);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-17,right:17,top:18,bottom:-17,near:.2,far:65});
  sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00023;sun.shadow.normalBias=.028;
  const rim=new THREE.DirectionalLight(0xb2faff,1.07);rim.position.set(2,12,-16);
  scene.add(skyLight,sun,sun.target,rim);
  const house=buildHouse(), {levels,fishies,bells,cloud,sunny,valve,whaleRig,bucket}=house;
  // Keep the float out of the kitchen batch so the timing cue is visible.
  const float=levels[1].getObjectByName('Fishing_Float');
  levels[1].attach(float);
  const goldfish=fish(levels[0],-1,1.06,.6,.53,0xff9e29);
  goldfish.name='wet/catch';
  const rescued=group(scene);
  whale(rescued,0,0,0);batch(rescued);
  for(const level of levels){
    scene.add(level);
    for(const node of level.children){batch(node);node.userData.rest=node.position.clone()}
  }
  sunny.visible=false;
  const landscape=buildIsland(scene);
  const ripples=fishies.map(f=>{
    const r=hoop(f,0,-.08,0,.37,.019,0x9ef6fc,16);
    r.material=new THREE.MeshBasicMaterial({color:0xecffff,opacity:.68,transparent:true,depthWrite:false});
    r.castShadow=false;
    return r;
  });
  const plumes=group(scene,1.3,H+.42,1);
  for(let j=0;j<8;j++){
    const a=j*PI/4;
    ball(plumes,Math.sin(a)*.26,.16,Math.cos(a)*.26,.036,.09,.036,AQUA,7,4);
  }
  batch(plumes);
  const shallow=new THREE.Color(0xfffaff),deep=new THREE.Color(0x78caff);
  const inkSky=new THREE.Color(0x308ec1),brightSky=new THREE.Color(0xc6f7ff);
  let blue=0;
  const moon=new THREE.PointLight(0x61fbff,0,8);moon.position.set(-.5,16.95,1.3);scene.add(moon);
  const readout=$('section');
  const floorTags=levels.map((l,i)=>{
    const label=document.createElement('span');
    label.innerHTML='<b>'+['1F','2F','3F','4F','RF'][i]+'</b>'+['±0.00','+4.50','+9.00','+13.50','+18.00'][i];
    readout.appendChild(label);return label;
  });
  const player=littleDiver(scene),actor=player.g;
  actor.position.set(-3.45,0,2.44);actor.rotation.y=.56;
  const glow=new THREE.PointLight(0xffdfa0,4,4);
  actor.add(glow);glow.position.set(0,2.42,.5);
  const halo=hoop(scene,0,.18,0,.54,.04,0xffec79,28);
  halo.material=new THREE.MeshBasicMaterial({color:0xffec79});
  const jets=group(scene,1.65,11.63,-.2);
  for(let i=0;i<13;i++)ball(jets,0,0,0,.068,.12,.068,AQUA,8,5);
  jets.visible=false;
  const bubbles=group(scene),random=rand32(19);
  const bubbleMat=new THREE.MeshBasicMaterial({color:0xd0fcff,transparent:true,opacity:.81});
  for(let i=0;i<39;i++){
    const b=torus(bubbles,random()*10.3-5.1,random()*4,random()*3.2-.4,.02+random()*.07,.011,bubbleMat,9);
    b.userData.seed=random()*4.1;b.castShadow=false;
  }
  const rings=bells.map(b=>{
    const r=hoop(b,0,.06,0,.66,.055,0xffd938);r.material=new THREE.MeshBasicMaterial({color:0xfffc7e});r.visible=false;return r;
  });
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),smooth=n=>n*n*(3-2*n);
  const actions=[
    ['漏水的客厅','101 室 · 小叶','我刚放了个桶接水，里面好像有东西在动。','查看水桶',[-1,1.42,.6]],
    ['餐桌钓场','201 室 · 陈伯','先别走，鱼漂动了！帮我收一下线。','去收线',[1.3,.95,1]],
    ['鲸鱼来客','301 室 · 阿澄','它卡在楼板里了。轻轻挠挠它的下巴，试试？','靠近鲸鱼',[1.95,2.13,.9]],
    ['水母回廊','401 室 · 潜水员','三盏水母灯里藏着通往楼顶的路。','唤醒水母',[-1,2.93,.5]],
    ['屋顶花园','屋顶 · 园丁','糟了！我昨晚给云浇完水，好像忘了关花洒。','检查阀门',[1,1.92,.8]]
  ];
  const found=[
    ['接到一条金鱼','鱼鳍上绕着根鱼线，一直伸到二楼……'],
    ['钓上来一根水管','管子另一头忽然打了个喷嚏。上面住着什么？'],
    ['鲸鱼打了个喷嚏','它把天花板喷开了！上面竟然是一整片海。'],
    ['水母灯全亮了','光顺着管道一路往上，照出了天台的花洒。']
  ];
  let mode='cover',phase='idle',floor=0,progress=0,elapsed=0,phaseSince=0,target=null,route=null;
  let t=0,frame=performance.now(),wt=0,angle=0,tilt=0,width=0,height=0,aspect=1,portrait=false;
  let rig=null,look=null,panSaved=null,dry=0,noticeAt=0,drag=null;
  let sound=false,audio,breakAt=0,beat=0,mistakes=0;
  const targets=[],keys=new Set(),scaleNotes=[523.25,659.26,783.99,1046.5];
  const planar=new THREE.Plane(new V(0,1,0),0),cast=new THREE.Raycaster();
  function note(hz,dur=.28,delay=0,vol=.055){
    if(!sound||!audio)return;
    const at=audio.currentTime+delay,osc=audio.createOscillator(),gain=audio.createGain();
    osc.type='sine';osc.frequency.setValueAtTime(hz,at);osc.frequency.exponentialRampToValueAtTime(hz*1.012,at+dur);
    gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(vol,at+.013);
    gain.gain.exponentialRampToValueAtTime(.0001,at+dur);osc.connect(gain);gain.connect(audio.destination);osc.start(at);osc.stop(at+dur+.02);
  }
  function chime(){[0,1,2,3].forEach((k,i)=>note(scaleNotes[k],.58,i*.093,.045))}
  $('audio').onclick=()=>{
    try{
      audio ||= new (window.AudioContext||window.webkitAudioContext)();
      sound=!sound;if(sound){audio.resume();chime()}else audio.suspend();
      $('audio').setAttribute('aria-pressed',String(sound));$('audio').querySelector('use').setAttribute('href',sound?'#loud':'#mute');
      $('audio').title=sound?'关闭声音':'打开声音';$('audio').setAttribute('aria-label',$('audio').title);
    }catch{$('audio').hidden=true}
  };
  function resize(){
    width=innerWidth;height=innerHeight;aspect=width/height;portrait=aspect<=1;
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.8,Math.sqrt(3200000/(width*height))));
    renderer.setSize(width,height,false);rig=null;
  }
  addEventListener('resize',resize);resize();
  function framing(dt){
    const overview=mode!=='play',showcase=mode==='cover'||mode==='end';
    const isStairs=!!route;
    let yaw=(mode==='pan'?.04:overview?.34:.265)+angle,el=(mode==='pan'?.065:overview?.175:.414)+tilt;
    const W=portrait?Math.max(18.6/aspect,45):Math.max(30.7,33/aspect);
    let size=overview?(showcase?W:Math.max(37,26/aspect)):Math.max(12.65,18.1/aspect);
    if(mode==='end'&&!portrait)size=Math.max(size,33.9);
    if(mode==='play'&&height<515)size=Math.max(16.45,size);
    if(overview&&portrait&&showcase)size=Math.max(W,mode==='end'?57.5:50.3);
    if(!overview&&portrait)size=Math.max(14.5,16.9/aspect);
    const close=mode==='play'&&['detail','drain'].includes(phase);
    if(close&&portrait)size=Math.max(14.25,(floor===3?11.85:9.75)/aspect);
    const focus=overview?(mode==='end'?12:10.95):(isStairs?actor.position.y+1.3:floor*H+(floor===4?2.12:1.56));
    const u=showcase&&!portrait?-.187:mode==='pan'?-.068:0;
    const v=showcase&&portrait?(mode==='end'?.115:.079):mode==='play'?(portrait?-.052:-.028):mode==='pan'?-.055:0;
    const centerX=[0,1.1,0,-.54,.63][floor];
    const aim={yaw,el,size,focus,u,v,x:overview?.95:close&&portrait?centerX:1.03};
    if(!rig||reduced)rig=aim;
    for(const k in rig)rig[k]+=(aim[k]-rig[k])*(1-Math.exp(-dt*(k==='focus'?6.8:5.9)));
    rig.el=Math.max(rig.el,mode==='pan'?.05:.125);
    const c=Math.cos(rig.yaw),s=Math.sin(rig.yaw),e=Math.cos(rig.el),f=Math.sin(rig.el);
    look=new V(rig.x,rig.focus,0).addScaledVector(new V(c,0,-s),rig.u*rig.size*aspect).addScaledVector(new V(-s*f,e,-c*f),rig.v*rig.size);
    cam.position.copy(look).addScaledVector(new V(s*e,f,c*e),60);cam.lookAt(look);
    cam.left=-rig.size*aspect/2;cam.right=-cam.left;cam.top=rig.size/2;cam.bottom=-cam.top;
    cam.updateProjectionMatrix();cam.updateMatrixWorld();
    for(let i=0;i<5;i++){
      levels[i].visible=overview||i<=floor||(isStairs&&i===floor+1);
    }
    if(mode==='pan'){
      for(const [i,tag] of floorTags.entries()){
        const vec=new V(-6.15,i*H,4.07).project(cam);
        tag.style.top=((1-vec.y)*height/2)+'px';
        tag.style.left=Math.max(9,(1+vec.x)*width/2-(portrait?82:176))+'px';
        tag.classList.toggle('here',i===floor);
      }
    }
    for(const entry of targets){
      const v=entry.pt.clone().project(cam);
      const x=clamp((v.x+1)*width/2+(floor===4?Math.min(82,width*.144):floor===2?Math.min(52,width*.093):0),26,width-26);
      const y=clamp((1-v.y)*height/2-25+(reduced?0:3*Math.sin(t*3.8)),78,height-105);
      entry.el.style.left=x+'px';entry.el.style.top=y+'px';
    }
  }
  function setMode(m){
    mode=m;$('game').dataset.mode=m;
    $('cover').hidden=m!=='cover';$('ending').hidden=m!=='end';$('play').hidden=m!=='play';
    $('home').hidden=!['play','pan'].includes(m);$('location').hidden=m==='play';
    $('pan').hidden=m!=='play';$('return').hidden=m!=='pan';readout.hidden=m!=='pan';keys.clear();angle=tilt=0;
  }
  function clearPins(){$('markers').replaceChildren();targets.length=0}
  function pin(pos,txt,cb,index='!'){
    const b=document.createElement('button');b.className='pin';b.textContent=index;
    b.setAttribute('aria-label',txt);b.title=txt;b.onclick=cb;$('markers').appendChild(b);
    targets.push({el:b,pt:new V(pos[0],floor*H+pos[1],pos[2])});
  }
  function talk(who,say,btn,go){
    $('who').textContent=who;$('say').textContent=say;
    const b=$('action');b.hidden=!btn;b.textContent=btn||'';b.onclick=go||null;
    $('game').dataset.phase=phase;$('game').dataset.floor=floor+1;
  }
  function setPhase(s){phase=s;phaseSince=elapsed;clearPins();$('game').dataset.phase=s}
  function enter(){
    setPhase('explore');target=null;progress=mistakes=0;route=null;
    const [room,who,say,btn,pos]=actions[floor];
    $('num').textContent=floor===4?'RF':floor+1+'F';$('room').textContent=room;
    $('progress').innerHTML=[0,1,2,3,4].map(i=>'<i class="'+(i===floor?'now':i<floor?'done':'')+'"></i>').join('');
    pin(pos,btn,visit);talk(who,say,btn,visit);
    $('tip').textContent=portrait?'轻点标记调查 · 拖动环视':'点标记调查 · 拖动环视 · WASD 移动';
  }
  function reset(){
    setMode('cover');setPhase('idle');route=target=null;floor=progress=dry=0;actor.position.set(-3.45,0,2.44);actor.rotation.y=.56;
    for(const l of levels)for(const n of l.children)n.visible=n!==sunny;
    rings.forEach(r=>r.visible=false);valve.rotation.z=0;whaleRig.rotation.z=-.25;
    jets.visible=false;mistakes=0;beat=0;wt=elapsed=0;breakAt=0;
  }
  function begin(){
    reset();setMode('play');enter();chime();
  }
  $('start').onclick=begin;$('retry').onclick=begin;$('home').onclick=reset;
  $('pan').onclick=()=>{panSaved={angle,tilt};setMode('pan')};
  $('return').onclick=()=>{setMode('play');({angle,tilt}=panSaved)};
  function walkTo(x,z,cb){
    target={x,z,cb};keys.clear();
  }
  function visit(){
    if(phase!=='explore')return;
    setPhase('approach');const [,who,say]=actions[floor];talk(who,say);
    const x=[-1.78,.38,1.44,-1.82,.19][floor];
    walkTo(x,1.94,investigate);
  }
  function investigate(){
    actor.rotation.y=2.68;note(660);setPhase('detail');
    if(!floor){finishFloor();return}
    if(floor===1){
      const pull=()=>{
        // A bite lasts one second. Missing it never erases progress.
        const bite=(elapsed-phaseSince)%2.35;
        if(bite>1.15||mistakes>=2){finishFloor();return}
        mistakes++;note(220);$('say').textContent='再等一下，等鱼漂沉下去再收线。';
      };
      talk('等鱼上钩','等鱼漂沉进水里，再点「收线」。','收线',pull);
      pin([1.3,.72,1],'收线',pull,'↟');
    }
    if(floor===2){
      function tickle(){
        progress++;note(312+progress*103);noticeAt=t;
        if(progress>=3){jets.visible=true;breakAt=t;finishFloor();return}
        talk('鲸鱼 · 小满',progress===1?'阿……还差两下。':'阿、阿……再挠一下！','挠下巴 '+progress+'/3',tickle);
      }
      pin([1.95,2.13,.9],'挠挠下巴',tickle,'♡');talk('鲸鱼 · 小满','轻点三次，帮我打出这个喷嚏。','挠下巴 0/3',tickle);
    }
    if(floor===3){
      const seq=[1,0,2], labels=['左','中','右'];
      function tap(j){
        if(j!==seq[progress]){
          note(245);$('say').textContent='水流的方向是 中 → 左 → 右。下一盏在'+labels[seq[progress]]+'边。';return;
        }
        rings[j].visible=true;targets[j].el.hidden=true;
        note(scaleNotes[progress],.56);progress++;
        if(progress===3){finishFloor();return}
        $('say').textContent='中 → 左 → 右　 已点亮 '+progress+' / 3';
        $('action').textContent='点亮'+labels[seq[progress]]+'灯';
      }
      bells.forEach((b,i)=>pin([b.position.x,b.position.y+.46,b.position.z],labels[i]+'侧水母',()=>tap(i),labels[i]));
      talk('跟着气泡点灯','按水流方向点亮三只水母。中 → 左 → 右','点亮中灯',()=>tap(seq[progress]));
    }
    if(floor===4){
      function turn(){
        progress++;note(350-progress*45);
        if(progress===3){
          setPhase('drain');talk('报修进度 · 已关水','嘘，听……滴水声停了。');chime();return;
        }
        talk('屋顶 · 红色阀门','水流变小了，再转'+(3-progress)+'圈。','拧紧 '+progress+'/3',turn);
      }
      pin([1,1.92,.8],'转动阀门',turn,'↻');talk('屋顶 · 红色阀门','顺时针拧三圈，把花洒关紧。','拧紧 0/3',turn);
    }
  }
  function finishFloor(){
    setPhase('solved');chime();
    const title=floor===3?'上天台':'上'+(floor+2)+'楼';
    talk(...found[floor],title,climb);pin([6.97,.48,3.16],title,climb,'↑');
  }
  function climb(){
    if(phase!=='solved')return;
    setPhase('stairs');target=null;keys.clear();angle=tilt=0;
    talk('海盐公寓 · 外楼梯','顺着水迹，去'+(floor===3?'天台':(floor+2)+'楼')+'看看。');
    const y=floor*H;
    route=[[4.96,y,2.25],[5.58,y,3.28],[7.19,y,3.28],[7.19,y,2.65],[7.19,y+H,-2.65],[7.19,y+H,-3.35],[5.39,y+H,-3.35],[5.39,y+H,2.37],[3.26,y+H,2.37]].map(a=>new V(...a));
  }
  function motion(dt){
    if(mode!=='play')return;
    elapsed+=dt;
    const v=new V(),pos=actor.position;
    let moving=false;
    if(route){
      const end=route[0],speed=reduced?60:7.92;
      v.subVectors(end,pos);moving=true;
      if(v.length()<=dt*speed){
        pos.copy(end);route.shift();
        if(!route.length){floor++;enter();note(scaleNotes[floor%4])}
      }else pos.addScaledVector(v.normalize(),speed*dt);
    }else if(target){
      v.set(target.x-pos.x,0,target.z-pos.z);moving=true;
      const step=(reduced?48:5.8)*dt;
      if(v.length()<=step){pos.x=target.x;pos.z=target.z;const done=target.cb;target=null;done?.();moving=false}
      else pos.addScaledVector(v.normalize(),step);
    }else if(keys.size&&['explore','solved'].includes(phase)){
      const key=(a,b)=>Number(keys.has(a)||keys.has(b));
      v.set(key('KeyD','ArrowRight')-key('KeyA','ArrowLeft'),0,key('KeyS','ArrowDown')-key('KeyW','ArrowUp'));
      moving=v.lengthSq()>0;pos.addScaledVector(v.normalize(),dt*4.1);
      pos.x=clamp(pos.x,-5.15,5.73);pos.z=clamp(pos.z,1.35,3.53);
      if(phase==='explore'&&Math.hypot(pos.x-actions[floor][4][0],pos.z-1.67)<.87)visit();
      if(phase==='solved'&&pos.x>5.52&&pos.z>2.38)climb();
    }
    if(moving)actor.rotation.y=Math.atan2(v.x,v.z);
    wt+=moving?dt*14:0;
    for(let i=0;i<2;i++){
      const swing=moving?Math.sin(wt+i*PI)*.68:0;
      player.leg[i].rotation.x=swing;player.arm[i].rotation.x=-swing;
    }
    if(!route){
      pos.y=floor*H+(moving&&!reduced?Math.abs(Math.sin(wt))*.062:0);
      if(floor>0&&floor<4)pos.y+=[0,.09,.38,.73][floor]*(1-dry);
    }
    if(phase==='detail'&&floor===1){
      const bite=(elapsed-phaseSince)%2.35>1.15||mistakes>=2;
      $('action').textContent=bite?'现在收线！':'等一等…';
      $('action').style.background=bite?'#ffcf30':'#fffae2';
      targets[0].el.textContent=bite?'!':'…';
      targets[0].pt.y=H+(bite?.36:.82);
      if(bite)$('say').textContent='鱼漂沉了，快收线！';
      else if(!mistakes)$('say').textContent='等鱼漂沉进水里，再点「收线」。';
    }else $('action').style.background='';
    if(floor===4&&phase!=='explore')valve.rotation.z+=(-progress*TAU-valve.rotation.z)*(1-Math.exp(-dt*6));
    if(phase==='drain'){
      dry=clamp((elapsed-phaseSince)/2.3,0,1);
      if(dry>=1){setPhase('complete');setMode('end');chime()}
    }
    if(sound&&phase!=='drain'&&Math.floor(elapsed/2.4)>beat){beat++;note([876,1144,988,756][beat%4],.24,0,.016)}
  }
  function animate(){
    const time=reduced?0:t;
    const bite=floor===1&&phase==='detail'&&((elapsed-phaseSince)%2.35>1.15||mistakes>=2);
    float.position.y=bite?.12:.4+.046*Math.sin(time*4.1);
    plumes.visible=bite;
    plumes.scale.setScalar(1.25+.32*Math.cos(time*7));
    goldfish.position.y=1.06+((floor===0&&phase==='solved')?.26+.37*Math.abs(Math.sin(time*3)):0);
    goldfish.rotation.z=phase==='solved'?Math.sin(time*3)*.45:0;
    rescued.visible=dry>.85;
    rescued.scale.setScalar(clamp((dry-.85)*4.1,0,.61));
    rescued.position.set(-7.45+.26*Math.sin(time*.76),-.675+.3*Math.cos(time*1.67),8.55);
    rescued.rotation.z=.23*Math.sin(time*1.67);
    for(const [i,ring] of ripples.entries()){
      ring.visible=i<8;
      ring.position.y=-(fishies[i].position.y-fishies[i].userData.rest.y+.115);
      ring.scale.set(1.31+.17*Math.sin(time*3+i),.62,1);
    }
    blue+=((mode==='play'&&floor===3&&!route?1:0)-blue)*.094;
    skyLight.color.copy(shallow).lerp(deep,blue);sun.intensity=2.12-1.43*blue;
    moon.intensity=blue*5.7;scene.fog.color.copy(brightSky).lerp(inkSky,blue);
    landscape.sky.visible=blue<.55;
    sunny.visible=dry>.24;sunny.scale.setScalar(Math.max(.01,smooth(dry)));
    cloud.position.y=3.25+.16*Math.sin(time*1.47)+dry*.71;
    landscape.sky.position.x=2.4*Math.sin(time*.115);
    for(const [i,b] of bells.entries()){
      b.position.y=b.userData.rest.y+.14*Math.sin(time*1.7+i);
      b.scale.setScalar(1+.035*Math.sin(time*2.3+i));
    }
    const tickle=floor===2&&phase==='detail'&&t-noticeAt<.32;
    whaleRig.position.y=2.73+.095*Math.sin(time*1.3)+(tickle?.135*Math.sin(t*35):0);
    whaleRig.rotation.z=-.263+.04*Math.sin(time)+(floor>2||floor===2&&['solved','stairs'].includes(phase)?.2:0);
    for(let i=0;i<fishies.length;i++){
      const f=fishies[i],p=f.userData.rest;
      f.position.x=p.x+Math.sin(time*.79+i*1.78)*(Math.abs(p.x)>3.45?.67:1.36);
      f.position.y=p.y+.087*Math.sin(i+time*2.08);
      f.rotation.y=PI*(.5-.5*Math.tanh(10*Math.cos(time*.79+i*1.78)))+.135*Math.sin(time*6.2+i);
    }
    for(const [i,drop] of house.drops.entries())drop.position.y=3.71-((time*3.71+i*.92)%2.77);
    const firing=jets.visible&&(t-breakAt)<2.3;
    if(firing){
      jets.children.forEach((n,i)=>{
        const u=((t-breakAt)*1.32+i*.069)%1;
        n.position.set((i%2?1:-1)*u*(1.52+i*.056),.64+u*(1-u)*5,.12+i*.044);
      });
    }else jets.visible=false;
    bubbles.visible=mode==='play'&&floor>0&&floor<4&&!route;
    for(const a of bubbles.children)a.position.y=floor*H+(a.userData.seed+time*.456)%4.12;
    for(const [i,p] of house.water.entries())p.position.y=p.userData.rest.y*(1-dry)-.029*dry;
    for(const l of levels)for(const b of l.children)if(b.name.startsWith('wet/')){
      b.visible=dry<1;
      if(!b.name.startsWith('wet/pool'))b.scale.setScalar((b===goldfish?.53:1)*(1-dry));

    }
    halo.position.copy(actor.position);halo.position.y=Math.max(halo.position.y+.055,(house.water[floor]?.position.y||0)+floor*H+.043);
    halo.visible=mode==='play'&&!route;
    actor.scale.y=1+Math.sin(time*3.2)*.012;
  }
  function point(x,y){
    if(mode!=='play'||!['explore','solved'].includes(phase))return;
    cast.setFromCamera({x:2*x/width-1,y:1-2*y/height},cam);
    const dst=new V();
    const pin=targets[0]?.pt.clone().project(cam);
    if(pin&&Math.hypot((pin.x+1)*width/2-x,(1-pin.y)*height/2-y)<Math.min(91,height*.104)){
      targets[0].el.click();return;
    }
    planar.constant=-floor*H-(house.water[floor]?.position.y||0);
    if(!cast.ray.intersectPlane(planar,dst)||dst.z>4.4||dst.z<-4||dst.x<-6||dst.x>8.5)return;
    if(phase==='solved'&&dst.x>5.66){climb();return}
    walkTo(clamp(dst.x,-5.15,5.64),clamp(dst.z,1.35,3.53));
  }
  canvas.addEventListener('pointerdown',e=>{
    canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,a:angle,h:tilt,id:e.pointerId};
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    angle=clamp(drag.a+(drag.x-e.clientX)*.005,-.92,.66);
    tilt=clamp(drag.h+(e.clientY-drag.y)*.003,-.118,.265);
  });
  canvas.addEventListener('pointerup',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)point(e.clientX,e.clientY);
    drag=null;
  });
  canvas.addEventListener('pointercancel',()=>{drag=null});
  addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.code==='Escape'){if(mode==='pan')$('return').click();else angle=tilt=0;return}
    if(['Enter','Space','KeyE'].includes(e.code)&&e.target.tagName!=='BUTTON'&&!e.repeat){
      e.preventDefault();
      if(mode==='cover')begin();else if(mode==='play'&&!$('action').hidden)$('action').click();
      else if(mode==='pan')$('return').click();else if(mode==='end')begin();
    }
    if(mode==='play'&&/^(Arrow(Up|Down|Left|Right)|Key[WASD])$/.test(e.code)){
      e.preventDefault();keys.add(e.code);if(!target?.cb)target=null;
    }
  });
  addEventListener('keyup',e=>keys.delete(e.code));
  addEventListener('blur',()=>{keys.clear();drag=null});
  reset();
  function draw(now){
    const dt=Math.min(.092,Math.max(0,(now-frame)/1000));frame=now;
    if(!document.hidden){
      t+=dt;motion(dt);animate();framing(dt);renderer.render(scene,cam);
    }
    requestAnimationFrame(draw);
  }
  draw(performance.now());
}
