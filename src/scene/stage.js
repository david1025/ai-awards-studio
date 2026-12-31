import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {createObelisk} from './trophy.js';
export function createStage(){
 const scene=new T.Scene(),renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
 renderer.setSize(960,960,false);renderer.setPixelRatio(1);
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.67;
 renderer.setClearColor(0x000000,0);
 const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment();scene.environment=pmrem.fromScene(room,.04).texture;scene.environmentIntensity=.7;room.dispose();pmrem.dispose();
 const material=(color,roughness)=>new T.MeshStandardMaterial({color,roughness,metalness:.94,envMapIntensity:.58});
 const trophy=createObelisk({gold:material(0xdab77c,.45),trim:material(0xead09b,.4),brushed:material(0xbca072,.48),obsidian:material(0x17120d,.35)});
 scene.add(trophy);const key=new T.DirectionalLight(0xffe2a8,1.45);key.position.set(-2,5,3);scene.add(key);const rim=new T.DirectionalLight(0xd9ad60,1.1);rim.position.set(3,3,-2);scene.add(rim);
 const camera=new T.PerspectiveCamera(35,1,.1,100);camera.position.set(1.4,2.6,6.5);camera.lookAt(0,1.38,0);
 return {canvas:renderer.domElement,render(t,progress=1){trophy.rotation.y=.25+.3*Math.sin(t*.33);trophy.position.y=-.4*(1-progress);renderer.render(scene,camera);}};
}
