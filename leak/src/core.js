'use strict';
const V=THREE.Vector3, PI=Math.PI, TAU=2*PI;
const mats=new Map();
function group(p,x=0,y=0,z=0){
  const g=new THREE.Group(); g.position.set(x,y,z); if(p)p.add(g);return g;
}
function part(p,name,x=0,y=0,z=0){
  const g=group(p,x,y,z);g.name=name;return g;
}
function material(c){
  if(c && c.isMaterial) return c;
  if(!mats.has(c)) mats.set(c,new THREE.MeshStandardMaterial({color:c,roughness:.75}));
  return mats.get(c);
}
function mesh(p,geom,c,x=0,y=0,z=0){
  const m=new THREE.Mesh(geom,material(c)); m.position.set(x,y,z);
  m.castShadow=m.receiveShadow=!m.material.transparent; p.add(m);return m;
}
function box(p,x,y,z,w,h,d,c){return mesh(p,new THREE.BoxGeometry(w,h,d),c,x,y,z)}
function roundBox(p,x,y,z,w,h,d,r,c){
  r=Math.min(r,w*.49,h*.49,d*.49);
  const geo=new THREE.BoxGeometry(1,1,1,3,3,3);
  const a=geo.attributes.position,n=geo.attributes.normal;
  const dir=new V(),half=[w/2-r,h/2-r,d/2-r];
  for(let i=0;i<a.count;i++){
    const xyz=[a.getX(i),a.getY(i),a.getZ(i)];
    dir.set(...xyz.map(k=>Math.abs(k)>.3?Math.sign(k):0)).normalize();
    n.setXYZ(i,dir.x,dir.y,dir.z);
    a.setXYZ(i,...xyz.map((k,j)=>Math.sign(k)*half[j]+dir.getComponent(j)*r));
  }
  return mesh(p,geo,c,x,y,z);
}
function ball(p,x,y,z,rx,ry,rz,c,seg=12,rings=8){
  const m=mesh(p,new THREE.SphereGeometry(1,seg,rings),c,x,y,z);
  m.scale.set(rx,ry,rz);return m;
}
function cyl(p,x,y,z,rt,rb,h,c,seg=16){return mesh(p,new THREE.CylinderGeometry(rt,rb,h,seg),c,x,y,z)}
function rod(p,a,b,r,c,seg=8){
  const A=new V(...a),B=new V(...b),v=B.clone().sub(A),mid=A.lerp(B,.5);
  const m=cyl(p,...mid.toArray(),r,r,v.length(),c,seg);
  m.quaternion.setFromUnitVectors(new V(0,1,0),v.normalize());return m;
}
function torus(p,x,y,z,r,tube,c,seg=24){
  return mesh(p,new THREE.TorusGeometry(r,tube,6,seg),c,x,y,z);
}
function bend(p,points,r,c,steps=20){
  return mesh(p,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(q=>new V(...q))),steps,r,8),c);
}
function extrude(p,shape,d,c,x=0,y=0,z=0){
  return mesh(p,new THREE.ExtrudeGeometry(shape,{depth:d,curveSegments:12,bevelEnabled:false}),c,x,y,z);
}
function wetMaterial(c,a){
  return new THREE.MeshStandardMaterial({color:c,opacity:a,transparent:true,depthWrite:false,roughness:.22});
}
function hoop(p,x,y,z,r,t,c,seg){const m=torus(p,x,y,z,r,t,c,seg);m.rotation.x=PI/2;return m}
function rand32(n){return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
