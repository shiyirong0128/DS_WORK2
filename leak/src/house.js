'use strict';
const INK=0x194465, WARM=0xfff1cb, LEMON=0xffb422, CORAL=0xf56345, PINE=0x13847c, AQUA=0x56e5ed;
const H=4.5;
function aperture(s,x,r=1.44,sill=.92) {
  s.moveTo(x-r,sill);s.lineTo(x+r,sill);s.lineTo(x+r,2.45);
  s.absarc(x,2.45,r,0,PI,false);s.closePath();return s;
}
function roomShell(p,i){
  const paint=[0xffc06b,0x89d8be,0x6bbacf,0x256a9c][i];
  const frame=i<2?0xfcf3dc:0xacf6e9;
  const s=new THREE.Shape();
  s.moveTo(-6,0);s.lineTo(-6,4.25);s.lineTo(6,4.25);s.lineTo(6,0);s.closePath();
  for(const x of [-3,2.8]){
    s.holes.push(aperture(new THREE.Path(),x));
    const rim=aperture(new THREE.Shape(),x,1.60);
    rim.holes.push(aperture(new THREE.Path(),x,1.44,1.02));
    extrude(p,rim,.12,frame,0,0,-3.83);
    box(p,x,2.43,-3.81,.10,2.99,.15,frame);
    box(p,x,2.45,-3.82,2.95,.12,.15,frame);
    roundBox(p,x,.96,-3.73,3.39,.17,.58,.04,frame);
    for(const a of [-1,1])rod(p,[x,2.45,-3.8],[x+a*1.02,3.47,-3.8],.035,frame);
  }
  extrude(p,s,.3,paint,0,0,-4.13);
  box(p,-6.02,2.12,0,.29,4.24,8.22,paint);
  box(p,-6.02,2.11,4.02,.36,4.24,.29,WARM);
  box(p,-5.81,.26,0,.14,.52,7.98,frame);
  box(p,0,.28,-3.74,11.78,.56,.13,frame);
  box(p,0,4.1,-3.78,12,.18,.29,frame);
  for(const z of [-3.96,3.97]){
    roundBox(p,5.96,2.12,z,.27,4.24,.27,.05,WARM);
    box(p,5.96,3.94,z,.44,.54,.41,WARM);
  }
  for(const z of [-3.67,-.85,2.15]){
    box(p,-5.84,2.2,z,.11,4.1,.18,frame);
  }
  // Exposed plumbing is continuous across all four section cuts.
  for(const [x,z,c,r] of [[-6.38,3.56,CORAL,.163],[-6.33,2.95,LEMON,.083],[5.68,-3.57,PINE,.14]]){
    cyl(p,x,2.04,z,r,r,H,c,12);
    for(const h of [.27,3.82])cyl(p,x,h,z,r+.048,r+.048,.17,INK,12);
  }
  // Beaded frieze and thin terracotta nosing along the slab.
  for(let a=0;a<11;a++)box(p,-5.6+a*1.085,-.16,4.235,.025,.23,.04,0xe0a477);
  for(let a=0;a<4;a++){
    const g=group(p,-5.68,2.3,-1.42+a*.88);
    roundBox(g,0,0,0,.19,1.06,.7,.04,WARM);
    box(g,.11,0,0,.04,.87,.53,[CORAL,INK,PINE,LEMON][a]);
    ball(g,.15,.12,0,.02,.18,.18,WARM,8,5);
  }
}
function shell(p,i){
  const roof=i===4;
  roundBox(p,0,-.185,0,12.44,.37,8.48,.085,WARM);
  roundBox(p,0,-.37,0,12.54,.11,8.57,.04,i===4?CORAL:0x15757b);
  box(p,0,-.004,0,11.94,.022,8.02,[0xf1b873,0xb1dece,0x71b9c8,0x30789b,0xffbc76][i]);
  const grout=[0xd4894c,0x75c6bf,0x539baa,0x478eaa,0xde8348][i];
  for(let j=-5;j<=5;j++)box(p,j,.009,0,.018,.008,8,grout);
  for(let j=-3;j<=3;j++)box(p,0,.009,j,11.94,.008,.018,grout);
  if(!roof)roomShell(p,i);
  // Cantilevered stair on the seaward wall. Front landing and return gallery.
  for(const z of [3.5,-3.5]){
    roundBox(p,7.28,-.17,z,2.38,.34,1.7,.06,WARM);
    box(p,7.26,-.29,z,2.43,.12,1.73,CORAL);
    for(const s of [0,.5,1,1.5]){
      rod(p,[8.4,.015,(2.72+s)*Math.sign(z)],[8.4,1,(2.72+s)*Math.sign(z)],.035,PINE);
    }
    const end=Math.sign(z)*4.24;
    for(let j=0;j<=4;j++)cyl(p,6.18+j*.54,.5,end,.04,.04,1,PINE,8);
    rod(p,[6.12,1,end],[8.4,1,end],.08,CORAL);
    rod(p,[8.4,1,end],[8.4,1,2.65*Math.sign(z)],.08,CORAL);
  }
  if(roof)return;
  for(let j=0;j<24;j++){
    const y=(j+1)*H/24,z=2.65-(j+.5)*5.3/24;
    box(p,7.23,y-.15,z,2.34,.29,.231,0xfac594);
    box(p,7.23,y-.04,z,2.37,.077,.236,0xfff3d7);
    if(j%2===0)cyl(p,8.36,y+.44,z,.034,.034,1.05,PINE,8);
  }
  for(const x of [6.16,8.34]){
    rod(p,[x,-.22,2.65],[x,H-.22,-2.65],.13,CORAL,6);
  }
  rod(p,[8.36,1.06,2.65],[8.36,H+1.06,-2.65],.086,CORAL);
  rod(p,[8.36,.39,2.65],[8.36,H+.39,-2.65],.032,PINE);
  box(p,6.01,.19,0,.10,.38,5.3,PINE);
  for(let j=0;j<3;j++){
    for(const side of [-1,1])rod(p,[6.97+side*.26,.028,3.82-j*.39],[6.97,.03,3.64-j*.39],.042,PINE,6);
  }
}
function lifeRing(p,x,y,z,r) {
  const g=group(p,x,y,z);torus(g,0,0,0,r,r*.31,0xff633c,24);
  for(let i=0;i<4;i++)mesh(g,new THREE.TorusGeometry(r,r*.32,7,4,.55),WARM).rotation.z=i*PI/2-.275;
  return g;
}
function seabed(p,i) {
  const rnd=rand32(190+i);
  const deep=i===3;
  for(let j=0;j<15;j++){
    const x=-5.5+j*.68,z=-1.45-rnd()*1.72,h=.13+rnd()*.56;
    ball(p,x,h*.36,z,.45+rnd()*.72,h,.7,[0x4e8799,0x30607e,0x87bcb1][j%3],8,5);
    if(j%2===0||deep)coral(p,x,h*.67,z+.32,(.67+rnd()*.9)*(deep?1.43:1),[CORAL,LEMON,0xee6c98,0x56e5bc][j%4]);
    if(deep && j%3===0){
      for(let k=-1;k<2;k++){
        const a=x+k*.17,ht=1.2+rnd()*2;
        bend(p,[[a,.2,z],[a+.25,ht*.45,z],[a-.13,ht*.68,z],[a+k*.22,ht,z]],.075,0x1bd9aa,9);
      }
    }
  }
  if(!deep){
    // A ruptured ceiling ring frames the whale.
    hoop(p,-2.22,4.06,-1.1,1.65,.15,INK,32);
    hoop(p,-2.22,3.95,-1.1,1.61,.086,LEMON,32);
    for(let i=0;i<10;i++){
      const a=i*TAU/10;cyl(p,-2.22+Math.sin(a)*1.62,3.90,-1.1+Math.cos(a)*1.62,.083,.083,.16,WARM,8);
    }
    lifeRing(p,4.84,2.43,-3.53,.68);
    const chest=group(p,-4.13,1,.18);chest.rotation.y=.35;
    roundBox(chest,0,0,0,1.72,1.08,1.04,.18,0xb96333);
    for(let j of [-1,1])roundBox(chest,j*.56,0,0,.14,1.11,1.07,.06,LEMON);
    box(chest,0,.02,.55,.36,.4,.08,LEMON);
    box(chest,0,.02,.6,.1,.18,.03,INK);
  } else {
    // A sunken arched loggia with a broken column and a hanging bell.
    for(const x of [-3.82,2.76]){
      cyl(p,x,1.6,-2.62,.29,.35,3.2,0x97d1c5,12);
      for(const y of [.48,.67,3.2,3.4])cyl(p,x,y,-2.62,.52,.52,.18,0xffe6b1,12);
    }
    rod(p,[-3.82,3.58,-2.62],[2.76,3.58,-2.62],.18,0x80cfba,8);
    torus(p,-.48,2.19,-2.62,1.17,.085,LEMON,36);
    torus(p,-.48,2.19,-2.62,1.34,.025,AQUA,36);
    for(let n=0;n<12;n++){
      const a=n*PI/6;
      ball(p,-.48+Math.sin(a)*1.34,2.19+Math.cos(a)*1.34,-2.59,.071,.071,.071,WARM,7,4);
    }
  }
}
function cotton(p,x,y,z,s,c=0xfffdf4){
  const g=group(p,x,y,z);
  g.scale.setScalar(s);
  for(const [a,b,r] of [[-1.27,-.15,.71],[-.68,.27,.82],[.14,.48,1],[1.08,.08,.8],[1.52,-.17,.51],[0,-.21,1.03]]){
    ball(g,a,b,0,r,r*.95,r*.8,c,14,9);
  }
  return g;
}
function terrace(p,level){
  // A cistern, parapet garden and the irrigation line.
  for(const [x,z,w,d] of [[-6,0,.27,8.1],[0,-4,12,.26]]){
    roundBox(p,x,.36,z,w,.76,d,.07,WARM);
    box(p,x,.74,z,w+.11,.14,d+.11,CORAL);
  }
  for(let i=0;i<6;i++)plantPot(p,-5.29,.01,3.21-i*1.18,1.28+.62*(i%2));
  for(let i=0;i<5;i++)plantPot(p,i*1.42-1.92,.01,-3.24,1.42+.56*(i%2));
  for(let x of [-4.35,-2.73])for(let z of [-3.16,-1.48]){
    box(p,x,.62,z,.17,1.24,.17,INK);
    rod(p,[x,.17,z],[-7.08-x,1.13,z],.044,PINE);
  }
  cyl(p,-3.54,1.14,-2.32,1.43,1.43,.22,INK,24);
  cyl(p,-3.54,2.29,-2.32,1.33,1.33,2.24,0x26a2a0,28);
  for(let y of [1.44,2.96,3.36])cyl(p,-3.54,y,-2.32,1.38,1.38,.1,WARM,28);
  cyl(p,-3.54,3.69,-2.32,.26,1.51,.63,CORAL,28);
  ball(p,-3.54,4.04,-2.32,.19,.22,.19,LEMON);
  for(const x of [-3.96,-3.18])cyl(p,x,1.74,-.86,.053,.053,3.54,INK,8);
  for(let j=0;j<9;j++)rod(p,[-3.96,.24+j*.39,-.86],[-3.18,.24+j*.39,-.86],.046,LEMON);
  bend(p,[[-2.28,1.88,-2.32],[-1.87,1.88,-2.32],[-1.62,1.54,-2.32],[-1.62,.67,-2.32],[-1.36,.42,-2.32],[.6,.42,-2.32],[1,.42,-2],[1,.42,.02],[1,.74,.16],[1,1.4,.16],[1.47,1.4,.16],[3.95,1.4,.16],[4.46,1.92,.16],[4.46,5.7,.16],[4,6.18,.16],[1.1,6.18,.16],[.6,5.86,.16],[.6,5.51,.16]],.155,0xe78037,68);
  for(const y of [1.88,3,4.8,5.6])cyl(p,4.46,y,.16,.21,.21,.21,LEMON,12);
  cyl(p,.6,5.43,.16,.22,.83,.51,0xffad23,24);
  cyl(p,.6,5.13,.16,.86,.86,.12,INK,24);
  rod(p,[1,1.4,.15],[1,1.4,.8],.19,INK);
  const valve=part(level,'Valve',1,1.4,.8);
  torus(valve,0,0,0,.65,.103,0xf94636);
  for(let j=0;j<6;j++)rod(valve,[0,0,0],[Math.cos(j*PI/3)*.65,Math.sin(j*PI/3)*.65,0],.06,0xf94636);
  rod(valve,[0,0,-.14],[0,0,.135],.205,LEMON,6);
  const cloud=part(level,'Cloud',.6,3.25,.18);
  cotton(cloud,0,0,0,1.11);
  for(const j of [-1,1]){
    ball(cloud,j*.44,-.08,.815,.077,.125,.074,INK);
    ball(cloud,j*.71,-.27,.74,.17,.08,.043,0xff9688);
  }
  bend(cloud,[[-.16,-.25,.91],[0,-.31,.92],[.16,-.25,.91]],.035,INK,8);
  const sunny=part(level,'Sunny');
  for(const [i,c] of [0xff5951,0xff942e,0xffdc52,0x46dfaa,0x56bffe,0xad98f9].entries()){
    mesh(sunny,new THREE.TorusGeometry(5.3-.305*i,.17,8,36,PI),c,.34,2.52,-3.44);
  }
  const shower=part(level,'wet/shower');
  for(let j=-3;j<=3;j++){
    const x=.6+j*.21;
    rod(shower,[x,5.1,.19],[x+j*.09,3.92,.19],.035,0x47cdff,6);
  }
  return {cloud,valve,sunny};
}
function buildHouse(){
  const levels=[],fishies=[],bells=[],water=[],drops=[],rnd=rand32(990);
  let whaleRig,roof,bucket;
  for(let i=0;i<5;i++){
    const level=part(null,'L'+i,0,i*H,0);levels.push(level);
    const p=part(level,['F1','F2','F3','F4','RF'][i]);
    shell(p,i);
    if(!i){
      living(p);
      bucket=part(level,'Pail',-1,0,.6);
      cyl(bucket,0,.52,0,.49,.36,.86,0xf65332,18);
      cyl(bucket,0,.956,0,.51,.51,.075,WARM,18);
      cyl(bucket,0,1,0,.46,.46,.02,AQUA,18);
      mesh(bucket,new THREE.TorusGeometry(.5,.036,6,16,PI),INK,0,.77,0).rotation.x=.72;
      box(bucket,0,.51,.437,.36,.19,.034,WARM);
      rod(p,[-1,4.05,-3.8],[-1,4.05,.6],.095,0x369695);
      cyl(p,-1,3.92,.6,.16,.16,.34,INK);
      for(let j=0;j<3;j++){
        const drop=part(level,'wet/drop'+j,-1,1.53+j*.93,.6);
        ball(drop,0,0,0,.095,.126,.095,0x1ec5f8,9,6); drops.push(drop);
      }
    }
    if(i===1)fishing(p);
    if(i===2||i===3)seabed(p,i);
    if(i===2){
      whaleRig=part(level,'wet/whale',-.05,2.76,-.63);
      whale(whaleRig,0,0,0);whaleRig.rotation.z=-.25;whaleRig.rotation.y=-.24;
    }
    if(i===3){
      for(const [n,x,y,z,s] of [[0,-3.86,2.08,.46,1.31],[1,-1,2,.5,2.1],[2,2.41,2.55,.5,1.6]]){
        const bell=part(level,'wet/jelly'+n,x,y,z);jelly(bell,0,0,0,s);bells.push(bell);
      }
    }
    if(i===4){roof=terrace(p,level);continue}
    const height=[.14,.4,.69,1.06][i];
    const pool=part(level,'wet/pool'+i,0,height,0);water.push(pool);
    const c=[0x63e5f4,0x3ae0eb,0x27cce7,0x1587ce][i];
    box(pool,0,-height/2,0,11.82,height,7.91,wetMaterial(c,.57));
    const edge=wetMaterial(0x28b6de,.56);
    box(pool,0,-height/2,3.958,11.82,height,.01,edge);
    for(let j=0;j<38;j++){
      const x=rnd()*10.73-5.34,z=rnd()*6.45-2.82;
      const gleam=ball(pool,x,.013,z,.057+rnd()*.34,.008,.017+rnd()*.021,0xbafaff,6,3);
      gleam.castShadow=false;
    }
    for(let j=0;j<3+i*2;j++){
      const x=-4.42+(j*2.79+1.32*i)%8.75,y=height+.13+(i>1?(j%3)*.23:0)+(i===3?rnd()*2:0);
      const swimmer=part(level,'wet/fish'+i+'_'+j,x,y,1.23+rnd()*1.75);
      const sz=(j%3===0?1.05:.68)*(i===3?.84:1);
      fish(swimmer,0,0,0,sz,[0xff7129,0xffb624,0xff6666,0xffbc43][j%4]);
      swimmer.rotation.y=j%2?Math.PI:0;fishies.push(swimmer);
    }
  }
  return {levels,fishies,bells,water,drops,bucket,whaleRig,...roof};
}
