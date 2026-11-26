import * as THREE from 'three';

const PALETTE = ['#6ee7df', '#ff85b3', '#ffdc87', '#81b6ff'];

export function createShowAtmosphere(scene) {
  const root = new THREE.Group(); root.name = 'Birthday LED show and audience'; scene.add(root);
  const ledUniforms = { time: { value: 0 } };
  const ledMaterial = new THREE.ShaderMaterial({
    uniforms: ledUniforms,
    vertexShader: `varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 vUv; uniform float time;
      void main(){
        vec2 cell=floor(vUv*vec2(12.,36.));
        float level=.3+.55*(.5+.5*sin(cell.x*.6+time*.8));
        float on=1.-smoothstep(level-.025,level+.025,vUv.y);
        vec2 dotUv=fract(vUv*vec2(12.,36.))-.5;
        float pixel=1.-smoothstep(.28,.48,length(dotUv));
        vec3 cyan=vec3(.12,.85,.86),pink=vec3(1.,.24,.49);
        vec3 color=mix(cyan,pink,.5+.5*sin(cell.x*.22+time*.25));
        gl_FragColor=vec4(color*(.06+on*pixel*1.25),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  for(const side of [-1,1])for(let i=0;i<4;i++){
    const panel=new THREE.Mesh(new THREE.PlaneGeometry(1.5,8),ledMaterial);
    panel.position.set(side*(12.5+i*2.3),6,-18.25);root.add(panel);
  }
  // One instanced draw for all coloured LED bars on the runway and back screen.
  const bars=[];
  for(const side of [-1,1]){
    for(let i=0;i<35;i++)bars.push({x:side*5.1,y:.12,z:7+i*.75,sx:.13,sy:.08,sz:.55});
    for(let i=0;i<28;i++)bars.push({x:-21+i*1.55,y:.13,z:side===1?8.9:-18.8,sx:1.15,sy:.09,sz:.15});
    for(let i=0;i<22;i++)bars.push({x:-10.5+i,y:side===1?11.1:3,z:-18.05,sx:.7,sy:.12,sz:.12});
  }
  const strips=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({toneMapped:false}),bars.length);
  const dummy=new THREE.Object3D();
  bars.forEach((b,i)=>{dummy.position.set(b.x,b.y,b.z);dummy.rotation.set(0,0,0);dummy.scale.set(b.sx,b.sy,b.sz);dummy.updateMatrix();strips.setMatrixAt(i,dummy.matrix);strips.setColorAt(i,new THREE.Color(PALETTE[i%4]));});root.add(strips);
  const washes=[];
  // Two broad colour washes. No extra shadow maps or strobe lights.
  for(const side of [-1,1]){const light=new THREE.PointLight(side<0?'#60d9e4':'#ff7cae',45,24,1.5);light.position.set(side*13,5,-9);scene.add(light);washes.push(light);}

  const people=[];
  for(const side of [-1,1])for(let row=0;row<7;row++)for(let col=0;col<6;col++){
    const x=side*(8+col*2.5),z=11+row*3.5;
    people.push({x,z,yaw:Math.atan2(x,z+10),phase:(row*6+col+(side+1)*11)*1.73,mode:(row+col)%3});
  }
  const skin=['#f4c4a4','#d69b79','#a96f50','#ecc0a8'];
  const shirts=['#6eadd1','#e59baa','#9eb89c','#e0b36f','#8c9cc3','#e7d5ba'];
  const basicMat=new THREE.MeshLambertMaterial();
  function instances(geometry,count,name){const batch=new THREE.InstancedMesh(geometry,basicMat,count);batch.name=name;root.add(batch);return batch;}
  const heads=instances(new THREE.SphereGeometry(.22,10,8),people.length,'Audience heads');
  const hair=instances(new THREE.SphereGeometry(.23,10,8),people.length,'Audience hair');
  const bodies=instances(new THREE.CapsuleGeometry(.22,.36,3,8),people.length,'Audience outfits');
  const legs=instances(new THREE.CylinderGeometry(.085,.085,1,7),people.length*4,'Seated legs');
  const arms=instances(new THREE.CylinderGeometry(.067,.075,1,7),people.length*4,'Audience animated arms');
  const hands=instances(new THREE.SphereGeometry(.085,7,6),people.length*2,'Audience hands');
  const eyes=instances(new THREE.SphereGeometry(.024,6,4),people.length*2,'Audience eyes');
  const sticks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.025,.025,.42,6),new THREE.MeshBasicMaterial({toneMapped:false}),people.length);
  sticks.name='Audience glow sticks';root.add(sticks);
  const up=new THREE.Vector3(0,1,0),a=new THREE.Vector3(),b=new THREE.Vector3(),q=new THREE.Quaternion();
  function point(person,x,y,z,out){return out.set(x*Math.cos(person.yaw)+z*Math.sin(person.yaw)+person.x,y,-x*Math.sin(person.yaw)+z*Math.cos(person.yaw)+person.z);}
  function part(batch,index,p,x,y,z,sx,sy,sz,color){point(p,x,y,z,dummy.position);dummy.rotation.set(0,p.yaw,0);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();batch.setMatrixAt(index,dummy.matrix);if(color)batch.setColorAt(index,new THREE.Color(color));}
  function segment(batch,index,p,from,to,color){point(p,...from,a);point(p,...to,b);dummy.position.copy(a).add(b).multiplyScalar(.5);dummy.scale.set(1,a.distanceTo(b),1);q.setFromUnitVectors(up,b.sub(a).normalize());dummy.quaternion.copy(q);dummy.updateMatrix();batch.setMatrixAt(index,dummy.matrix);if(color)batch.setColorAt(index,new THREE.Color(color));}
  people.forEach((p,i)=>{
    const tone=skin[i%skin.length];
    part(heads,i,p,0,1.82,-.02,1,1.12,1,tone);
    part(hair,i,p,0,1.94,.015,1, .65,1,['#322d37','#694639','#4d3431'][i%3]);
    part(bodies,i,p,0,1.27,.03,1,1,1,shirts[i%shirts.length]);
    for(const side of [-1,1]){
      const j=i*4+(side===-1?0:2);
      segment(legs,j,p,[side*.14,.72,0],[side*.14,.68,-.44],'#343c54');
      segment(legs,j+1,p,[side*.14,.68,-.44],[side*.14,.12,-.48],'#343c54');
      part(eyes,i*2+(side===-1?0:1),p,side*.075,1.85,-.22,1,1,1,'#282b3c');
    }
    sticks.setColorAt(i,new THREE.Color(PALETTE[i%4]));
  });
  arms.instanceMatrix.setUsage(THREE.DynamicDrawUsage);hands.instanceMatrix.setUsage(THREE.DynamicDrawUsage);sticks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  // Animation is evaluated at 20Hz; only three small instance buffers change.
  let lastUpdate=-Infinity;
  function update(time){
    ledUniforms.time.value=time;
    if(time-lastUpdate<.05)return;
    lastUpdate=time;
    people.forEach((p,i)=>{
      const beat=Math.sin(time*2.6+p.phase),tone=skin[i%4];
      for(const side of [-1,1]){
        const slot=side===-1?0:1;
        const waving=p.mode===1;
        const handX=waving?side*(.43+beat*.08):side*(.1+.1*(.5+.5*beat));
        const handY=waving?2.17+beat*.08:1.35;
        const handZ=waving?-.12:-.48;
        const elbow=[side*.36,waving?1.75:1.25,-.18];
        segment(arms,i*4+slot*2,p,[side*.23,1.48,0],elbow,shirts[i%6]);
        segment(arms,i*4+slot*2+1,p,elbow,[handX,handY,handZ],tone);
        part(hands,i*2+slot,p,handX,handY,handZ,1,1,1,tone);
        if(side===1)part(sticks,i,p,handX,handY+.2,handZ,p.mode===2?.001:1,p.mode===2?.001:1,p.mode===2?.001:1);
      }
    });
    arms.instanceMatrix.needsUpdate=true;hands.instanceMatrix.needsUpdate=true;sticks.instanceMatrix.needsUpdate=true;
    // Moving arms remain inside the seated crowd bounds; disable stale instance culling.
    arms.frustumCulled=false;hands.frustumCulled=false;sticks.frustumCulled=false;
  }
  update(0);
  return {update, audienceCount:people.length, ledPanelCount:8};
}
