// An orbit of cross-sections. Rotate the curve itself, then project its rings.
(() => {
  const canvas = document.getElementById('sculpture');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const {sin, cos, PI, hypot, atan2} = Math;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let yaw = 0, pitch = 0, pointer, scheduled;
  const count = 276;
  function draw() {
    scheduled = false;
    const w = canvas.width, h = canvas.height;
    const size = Math.min(w / 5.25, h / 4.05);
    const rings = [];
    const tilt = -.32 + pitch;
    const point = t => {
      const x = 1.7 * cos(t);
      const y = .66 * sin(2 * t + .45);
      const z = 1.45 * sin(t);
      const u = x * cos(yaw) + z * sin(yaw);
      const v = z * cos(yaw) - x * sin(yaw);
      return [u, y * cos(tilt) - v * sin(tilt), v * cos(tilt) + y * sin(tilt)];
    };
    for (let i = 0; i < count; i++) {
      const t = i * 2 * PI / count;
      const [x,y,z] = point(t);
      const a = point(t - .001), b = point(t + .001);
      const dx = b[0]-a[0], dy = b[1]-a[1], dz = b[2]-a[2];
      const r = .655 + .10*cos(3*t+.5);
      rings.push({x,y,z,r, angle:atan2(dy,dx), ratio:Math.abs(dz)/hypot(dx,dy,dz)});
    }
    ctx.clearRect(0,0,w,h);
    ctx.setTransform(size,0,0,size,w*.49,h*.54);
    ctx.rotate(-.24);
    rings.sort((a,b)=>a.z-b.z);
    for (const {x,y,z,r,angle,ratio} of rings) {
      const color = ctx.createLinearGradient(x-.12,y-r,x+.12,y+r);
      color.addColorStop(0,'#8196ff');
      color.addColorStop(.24,'#394bff');
      color.addColorStop(.67,'#2430f5');
      color.addColorStop(1,'#5544ff');
      ctx.beginPath();
      ctx.ellipse(x,y,r*ratio,r,angle,0,2*PI);
      ctx.strokeStyle=color;
      ctx.lineWidth=.014;
      ctx.fillStyle='rgba(249,250,252,.075)';
      ctx.fill();
      ctx.stroke();
    }
    ctx.resetTransform();
  }
  const redraw = () => {
    if (!scheduled) { scheduled = true; requestAnimationFrame(draw); }
  };
  new ResizeObserver(() => {
    const density = Math.max(2, Math.min(3, devicePixelRatio * 1.5));
    canvas.width = Math.round(canvas.clientWidth * density);
    canvas.height = Math.round(canvas.clientHeight * density);
    redraw();
  }).observe(canvas);
  canvas.onpointerdown = e => {
    canvas.setPointerCapture(e.pointerId);
    pointer = {x:e.clientX, y:e.clientY, yaw, pitch};
  };
  canvas.onpointermove = e => {
    if (!pointer) return;
    yaw = pointer.yaw + (e.clientX-pointer.x)*.009;
    pitch = pointer.pitch + (e.clientY-pointer.y)*.009;
    redraw();
  };
  canvas.onlostpointercapture = () => { pointer = null; };
  canvas.ondblclick = () => { yaw = pitch = 0; redraw(); };
  if (!reduce.matches) {
    canvas.animate([{opacity:0, transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:520});
  }
})();
