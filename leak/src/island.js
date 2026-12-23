'use strict';
// Flatten decorative pieces in their parent's local frame, preserving moving rigs.
function batch(root){
  root.updateWorldMatrix(true,true);
  const inv=root.matrixWorld.clone().invert(), sets=new Map();
  root.traverse(m=>{
    if(!m.isMesh)return;
    const mat=m.material,k=mat.transparent?mat.uuid:'solid';
    if(!sets.has(k))sets.set(k,{p:[],n:[],c:[],f:[],mat});
    const {p,n,c,f}=sets.get(k),base=p.length/3;
    const geo=m.geometry,at=geo.attributes,tm=inv.clone().multiply(m.matrixWorld),nm=new THREE.Matrix3().getNormalMatrix(tm);
    const v=new V(),color=mat.color;
    for(let i=0;i<at.position.count;i++){
      v.fromBufferAttribute(at.position,i).applyMatrix4(tm);
      p.push(v.x,v.y,v.z);
      v.fromBufferAttribute(at.normal,i).applyMatrix3(nm).normalize();
      n.push(v.x,v.y,v.z);
      c.push(color.r,color.g,color.b);
    }
    if(geo.index)for(const i of geo.index.array)f.push(i+base);
    else for(let i=0;i<at.position.count;i++)f.push(i+base);
  });
  root.clear();
  for(const {p,n,c,f,mat} of sets.values()){
    const geo=new THREE.BufferGeometry();
    for(const [k,a] of Object.entries({position:p,normal:n,color:c}))geo.setAttribute(k,new THREE.Float32BufferAttribute(a,3));
    geo.setIndex(f);
    const mix=new THREE.MeshLambertMaterial({vertexColors:true,transparent:mat.transparent,opacity:mat.opacity,depthWrite:mat.depthWrite});
    mesh(root,geo,mix);
  }
  return root;
}
function littleDiver(p){
  const g=group(p);
  const leg=[],arm=[];
  for(const sign of [-1,1]){
    const l=group(g,sign*.142,.5,0);
    cyl(l,0,-.21,0,.109,.093,.37,0x213655);
    roundBox(l,0,-.38,.045,.238,.24,.364,.083,0xf46139);
    box(l,0,-.473,.045,.236,.052,.35,INK);
    leg.push(l);
    const a=group(g,sign*.314,.91,0);a.rotation.z=sign*.23;
    cyl(a,0,-.17,0,.112,.128,.36,LEMON);
    ball(a,0,-.369,0,.123,.13,.129,0x293c55);
    arm.push(a);
  }
  cyl(g,0,.743,0,.276,.381,.578,0xffae14);
  cyl(g,0,.53,0,.371,.38,.067,WARM);
  roundBox(g,0,.824,-.323,.52,.58,.28,.085,CORAL);
  for(let i=0;i<3;i++)ball(g,0,.62+i*.147,.361-i*.026,.036,.036,.036,INK);
  ball(g,0,1.292,0,.475,.47,.442,LEMON,22,14);
  ball(g,0,1.293,.255,.392,.35,.236,0xffd6ad,20,10);
  for(const s of [-1,1]){
    ball(g,.154*s,1.298,.481,.038,.07,.027,0x142638);
    ball(g,.238*s,1.203,.435,.06,.035,.035,0xff8774);
  }
  ball(g,0,1.552,.267,.57,.065,.376,0xffbe13);
  ball(g,0,1.69,0,.326,.149,.329,0xffca2d);
  rod(g,[0,1.674,.255],[0,1.674,.37],.126,INK,12);
  rod(g,[0,1.674,.37],[0,1.674,.389],.091,0xfff4c5,12);
  return {g,leg,arm};
}
function buildIsland(scene){
  const ground=group(scene),rnd=rand32(602);
  roundBox(ground,.62,-.87,0,18.82,.98,11.96,.6,0xffe0a3);
  roundBox(ground,.62,-1.36,0,19.42,.38,12.7,.18,0xffefce);
  roundBox(ground,.62,-.47,0,18.31,.17,11.54,.08,0x82ca79);
  box(ground,1,-.37,4.95,14,.13,1.38,0xfed595);
  for(let i=0;i<21;i++)box(ground,-5.7+i*.68,-.278,4.94,.63,.09,1.28,0xffe9ba);
  for(const x of [-7.38,9.11]){
    for(let i=0;i<9;i++){
      const z=4.65-i*1.11,s=.6+rnd()*.6;
      ball(ground,x,-.2,z,s,s*.79,s,[0x42ae84,0x80c969,0x2f9f7e][i%3],9,6);
      if(i%3===0)for(let j=0;j<5;j++){
        const a=TAU*j/5;ball(ground,x+.44*Math.sin(a),.36,z+.45*Math.cos(a),.117,.13,.118,j%2?WARM:LEMON,7,4);
      }
    }
    for(const z of [-3.6,.7]){
      const a=x<0?1.03:.88;
      rod(ground,[x,0,z],[x,2.07*a,z],.145,0x894637);
      for(let j=0;j<5;j++){
        const r=j===4?1.02:.85;
        ball(ground,x+Math.sin(j*1.57)*.53,2.18*a+(j===4?.76:0),z+Math.cos(j*1.57)*.53,r,r*1.25,r,[0x3db577,0x72c257,0x45985e,0x3daa67,0x87ce61][j],10,7);
      }
    }
  }
  for(let j=0;j<10;j++)box(ground,-4.1,-1.11,6.1+j*.57,2.34,.22,.53,0xdf8750);
  for(let i=0;i<3;i++)for(let s of [-1,1]){
    cyl(ground,-4.1+s*1.16,-1.55,6.15+i*2.63,.127,.157,2,0x99533b,10);
    cyl(ground,-4.1+s*1.16,-.69,6.15+i*2.63,.135,.135,.14,WARM,10);
  }
  lifeRing(ground,-2.92,-.98,10.05,.47).rotation.x=1.41;
  batch(ground);
  const sea=group(scene,0,-1.65,0);
  // Below the waterline the vertical skirt keeps the near clipping plane
  // from cutting through the ocean in a low, orthographic section view.
  cyl(sea,0,-.46,0,125,125,.87,0x36c6d9,56);
  const skirt=cyl(sea,0,-21.08,0,42,42,42,0x36c6d9,56);
  skirt.castShadow=false;
  for(let i=0;i<430;i++){
    const x=rnd()*98-49,z=rnd()*93-68;
    if(Math.abs(x)<9.8&&Math.abs(z)<6.12)continue;
    const r=.38+rnd()*.94;
    ball(sea,x,0,z,r,.044,r*.107,[0x99ffff,0x70e8ed,0x1cb9d5][i%3],7,4);
  }
  for(const [x,z,s] of [[-19,-28,3.6],[16,-32,3.6],[29,-24,4.6],[-36,-18,3.5],[3,-46,6.4],[-29,-47,5.6]]){
    ball(sea,x,-.4,z,2*s,s,1.84*s,0x66d8b5,14,8);
    ball(sea,x-1.45*s,-.3,z,1.2*s,s*1.45,s,0x51c7ad,12,8);
    ball(sea,x+1.5*s,-.3,z,1.25*s,s*.63,s,0x71dab3,12,8);
  }
  for(const [x,z,s] of [[-12,-6,.7],[15,-5,1],[14,11,.56],[-22,8,1.2]]){
    const g=group(sea,x,0,z);g.rotation.y=-.38;g.scale.setScalar(s);
    roundBox(g,0,.2,0,2.52,.43,.95,.2,CORAL);
    cyl(g,0,1.54,0,.035,.054,2.99,INK);
    for(const sign of [-1,1]){
      const shape=new THREE.Shape();shape.moveTo(sign*.079,.63);shape.lineTo(sign*.079,sign===1?3:2.54);shape.lineTo(sign*(sign===1?1.25:.9),.63);
      extrude(g,shape,.03,sign===1?WARM:LEMON);
    }
  }
  batch(sea);
  // Match the colour of the sea surface at the lip of the section.
  const seaBatch=sea.children[0],geo=seaBatch.geometry;
  const pos=geo.attributes.position,nrm=geo.attributes.normal,clr=geo.attributes.color;
  for(let i=0;i<pos.count;i++){
    const r=Math.hypot(pos.getX(i),pos.getZ(i));
    if(Math.abs(r-42)<.04){
      nrm.setXYZ(i,0,1,0);
      if(pos.getY(i)<-1)clr.setXYZ(i,.015,.25,.58);
    }
  }
  const sky=group(scene);
  for(let i=0;i<26;i++){
    const x=(i%9-4)*10.2+rnd()*7;
    cotton(sky,x,3+Math.floor(i/9)*11+rnd()*4,-13-rnd()*20,1.32+rnd()*1.36);
  }
  batch(sky);
  sky.children.forEach(m=>{m.castShadow=false;m.receiveShadow=false;m.material=new THREE.MeshBasicMaterial({color:0xfffcf1,fog:false})});
  return {sky,ground,sea};
}
