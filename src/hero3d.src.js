import { Scene, PerspectiveCamera, WebGLRenderer, Group, IcosahedronGeometry, TorusGeometry, MeshPhysicalMaterial, MeshBasicMaterial,
  LineSegments, EdgesGeometry, LineBasicMaterial, BufferGeometry, Float32BufferAttribute, Points, PointsMaterial, PointLight, AmbientLight,
  Mesh, Color, AdditiveBlending, CanvasTexture, SRGBColorSpace, ACESFilmicToneMapping } from 'three';

export function iniciar3D(canvas){
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let r; try { r = new WebGLRenderer({ canvas, antialias:true, alpha:true, powerPreference:'high-performance' }); } catch(e){ return false; }
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.toneMapping = ACESFilmicToneMapping; r.outputColorSpace = SRGBColorSpace;
  const cena = new Scene(), cam = new PerspectiveCamera(40, 1, .1, 100); cam.position.set(0,0,9);
  const g = new Group(); cena.add(g);

  // núcleo de vidro brilhante
  const nucleo = new Mesh(new IcosahedronGeometry(1.55, 6), new MeshPhysicalMaterial({
    color:new Color('#1b6fb3'), roughness:.12, metalness:.15, clearcoat:1, clearcoatRoughness:.08,
    iridescence:1, iridescenceIOR:1.6, sheen:1, sheenColor:new Color('#9dd6f6'), emissive:new Color('#04213a'), emissiveIntensity:.6 }));
  g.add(nucleo);
  // malha geodésica (rede / computação)
  const malha = new LineSegments(new EdgesGeometry(new IcosahedronGeometry(2.35, 1)),
    new LineBasicMaterial({ color:'#9dd6f6', transparent:true, opacity:.35, blending:AdditiveBlending }));
  g.add(malha);
  // vértices brilhantes da malha
  const vg = new IcosahedronGeometry(2.35, 1); const pos = vg.getAttribute('position');
  const pts = new BufferGeometry(); pts.setAttribute('position', pos);
  const brilho = (()=>{ const c=document.createElement('canvas'); c.width=c.height=64; const x=c.getContext('2d');
    const gr=x.createRadialGradient(32,32,0,32,32,32); gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(.25,'rgba(157,214,246,.9)'); gr.addColorStop(1,'rgba(157,214,246,0)');
    x.fillStyle=gr; x.fillRect(0,0,64,64); const t=new CanvasTexture(c); t.colorSpace=SRGBColorSpace; return t; })();
  g.add(new Points(pts, new PointsMaterial({ size:.22, map:brilho, transparent:true, depthWrite:false, blending:AdditiveBlending })));
  // anéis orbitais
  const anelMat = new MeshBasicMaterial({ color:'#4594d1', transparent:true, opacity:.55, blending:AdditiveBlending });
  const a1 = new Mesh(new TorusGeometry(3.1, .012, 8, 200), anelMat); a1.rotation.x = 1.25; g.add(a1);
  const a2 = new Mesh(new TorusGeometry(3.5, .008, 8, 200), anelMat.clone()); a2.material.opacity=.3; a2.rotation.set(.4, .7, 0); g.add(a2);
  // poeira de partículas ao redor
  const N = 900, arr = new Float32Array(N*3);
  for(let i=0;i<N;i++){ const rr=4+Math.random()*6, t=Math.random()*Math.PI*2, f=Math.acos(2*Math.random()-1);
    arr[i*3]=rr*Math.sin(f)*Math.cos(t); arr[i*3+1]=rr*Math.sin(f)*Math.sin(t)*.6; arr[i*3+2]=rr*Math.cos(f)-2; }
  const poeiraG = new BufferGeometry(); poeiraG.setAttribute('position', new Float32BufferAttribute(arr,3));
  const poeira = new Points(poeiraG, new PointsMaterial({ size:.07, map:brilho, transparent:true, opacity:.8, depthWrite:false, blending:AdditiveBlending }));
  cena.add(poeira);
  // luzes
  cena.add(new AmbientLight('#335577', 1.2));
  const l1 = new PointLight('#9dd6f6', 60, 30); l1.position.set(4,3,5); cena.add(l1);
  const l2 = new PointLight('#005ea1', 80, 30); l2.position.set(-5,-2,3); cena.add(l2);
  const l3 = new PointLight('#ffffff', 25, 20); l3.position.set(0,5,-4); cena.add(l3);

  let mx=0, my=0, tx=0, ty=0, rolagem=0, w=0, h=0, visivel=true;
  addEventListener('pointermove', e => { tx = e.clientX/innerWidth - .5; ty = e.clientY/innerHeight - .5; }, { passive:true });
  addEventListener('scroll', () => { rolagem = Math.min(scrollY / innerHeight, 1); }, { passive:true });
  new IntersectionObserver(([e]) => visivel = e.isIntersecting).observe(canvas);
  function tamanho(){ w = canvas.clientWidth; h = canvas.clientHeight; r.setSize(w,h,false); cam.aspect = w/h; cam.updateProjectionMatrix();
    const celular = w < 760; g.position.x = celular ? 0 : 2.6; g.position.y = celular ? 2.9 : 0; g.scale.setScalar(celular ? .62 : 1); }
  addEventListener('resize', tamanho); tamanho();

  const t0 = performance.now();
  (function loop(now){
    requestAnimationFrame(loop); if(!visivel) return;
    const t = (now - t0)/1000, entra = Math.min(t/1.6, 1), ease = 1 - Math.pow(1-entra, 4);
    mx += (tx-mx)*.05; my += (ty-my)*.05;
    const vel = reduz ? 0 : 1;
    g.rotation.y = t*.18*vel + mx*.8; g.rotation.x = Math.sin(t*.3)*.15*vel + my*.5;
    malha.rotation.y = -t*.1*vel; a1.rotation.z = t*.25*vel; a2.rotation.z = -t*.15*vel;
    nucleo.scale.setScalar((.6 + .4*ease) * (1 + Math.sin(t*1.4)*.025*vel));
    poeira.rotation.y = t*.02*vel + mx*.2;
    cam.position.z = 9 + (1-ease)*4 + rolagem*3; cam.position.y = -rolagem*1.5;
    r.domElement.style.opacity = String(ease * (1 - rolagem*.9));
    r.render(cena, cam);
  })(t0);
  return true;
}
