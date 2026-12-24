// Объёмные миниатюры из отдельных мешей. Одна сцена и один буфер на всю группу.
import * as T from './vendor/three.module.min.js';

export function visitors(canvas) {
  const renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const camera = new T.OrthographicCamera(0,1,1,0,1,3000);
  camera.position.z = 1500;
  const scene = new T.Scene();
  scene.add(new T.HemisphereLight(0xfffcf6,0x829dc0,1.66));
  const light = new T.DirectionalLight(0xfff7ea,2.1);
  light.position.set(-4,7,5);
  const rim = new T.DirectionalLight(0xccedff,2.8);
  rim.position.set(3,3,-4);
  scene.add(light,rim);
  const porcelain = new T.MeshStandardMaterial({color:0xffffff,roughness:.65});
  const seams = new T.MeshStandardMaterial({color:0xc2d0e0});
  const sphere = new T.SphereGeometry(1,24,16);
  function visitor(n) {
    const group = new T.Group();
    function part(geometry,material,x,y,z) {
      const m = new T.Mesh(geometry,material);
      m.position.set(x,y,z);
      group.add(m);
      return m;
    }
    function oval(x,y,z,w,h,d,mat=porcelain) {
      const o=part(sphere,mat,x,y,z);
      o.scale.set(w,h,d);
      return o;
    }
    function limb(a,b,r,s) {
      const from=new T.Vector3(...a),to=new T.Vector3(...b);
      const dir=to.clone().sub(from);
      const m=part(new T.CylinderGeometry(s,r,dir.length(),16),porcelain,0,0,0);
      m.position.lerpVectors(from,to,.5);
      m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());
      oval(...a,r,r,r);
      oval(...b,s,s,s);
    }
    // Голова, шея и корпус. Разная поза и комплекция у каждого слушателя.
    const build=[1,.94,1.07,.97,1.02][n];
    oval(0,1.535,.02,.168,.192,.172);
    oval(0,1.34,0,.084,.13,.084);
    const profile=[[0,.77],[.14,.78],[.177,.82],[.177,.91],[.155,1],[.19,1.2],[.185,1.25],[.155,1.29],[.085,1.33],[0,1.33]];
    const torso=part(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),28),porcelain,0,0,0);
    torso.scale.set(build,1,.77);
    for(const side of [-1,1]){
      const x=side*build, shift=(n%2===0 ? side:-side)*.047;
      const foot=x*(.132+n*.006);
      limb([.09*x,.82,0],[.11*x,.48,shift+.024],.093,.072);
      limb([.11*x,.48,shift+.024],[foot,.10,shift],.073,.056);
      oval(foot,.063,shift+.034,.078,.062,.133).rotation.y=.14*side;
      const bent=(n===1&&side===1)||(n===3&&side===-1);
      const elbow=[x*(bent ? .325 : .237),.983, bent ? -.012 : -.03];
      const wrist=bent?[.172*x,.907,.113]:[.233*x,.748,.064];
      limb([.183*x,1.218,0],elbow,.073,.056);
      limb(elbow,wrist,.056,.042);
      oval(wrist[0],wrist[1]-.041,wrist[2],.05,.076,.056);
    }
    if(n===0||n===3) {
      oval(0,1.587,-.158,.085,.084,.075);
      if(n===3)oval(0,1.477,-.179,.053,.125,.061);
    }
    if(n===1||n===4) {
      oval(0,1.55,0,.181,.091,.187);
      oval(0,1.534,.122,.18,.022,.15);
    }
    if(n===2||n===4){
      oval(0,1.058,-.12,.15,.22,.077,seams);
      oval(0,1.063,-.152,.146,.204,.082);
      oval(0,.989,-.215,.107,.079,.03,seams);
    }
    scene.add(group);
    return group;
  }
  const people=Array.from({length:5},(_,i)=>visitor(i));
  let w,h;
  return (width,height,items)=>{
    if(width!==w||height!==h){
      w=width; h=height;
      renderer.setSize(w,h,false);
      camera.right=w;camera.top=h;camera.updateProjectionMatrix();
    }
    people.forEach((g,i)=>{
      const p=items[i];
      g.visible=p.visible;
      if(!p.visible)return;
      g.position.set(p.x,h-p.y,p.depth);
      g.scale.setScalar(p.height/1.74);
      g.rotation.order='YXZ';
      g.rotation.y=p.angle;
      g.rotation.x=p.tilt;
    });
    renderer.render(scene,camera);
  };
}
