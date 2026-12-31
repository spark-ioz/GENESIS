import{Ctx as me,rm as g,box as v,plain as _,tex as B,T as z,cyl as r,tube as te,boltRing as ue,terrain as De,fbm as Ee,lathe as ke,U as Ue}from"./core-CTIrc5Yb.js";import{makeTextures as Gt}from"./core-CTIrc5Yb.js";import{G as X,k as H,T as ne,g as de,o as Ae,aL as Ye,C as fe,m as be,D as we,p as Xe,E as qe,l as je,aw as $e,B as We,I as Ke,O as Qe,a6 as Je,aM as Be,S as Pe,au as et,U as Me,a as oe,aq as tt,P as ot,b as Se,aN as Re,ac as Oe,W as Te,aO as Fe,H as Ze,a0 as Le,aP as at,aQ as st,aR as rt,aB as nt,aD as ct,aS as it,aE as Ie,aG as lt,ad as Ne,x as Ge,aH as dt,aF as ut,aT as ft,ax as ht,as as mt}from"./three-1cPqn2hm.js";import{P as pt,F as vt,O as gt,E as wt,R as xt,a as yt}from"./OutputPass-K1kVlUo0.js";import{R as bt}from"./RoomEnvironment-CUsJPdGO.js";const W=Math.PI,ae=e=>(e.rotation.z=W/2,e),pe=e=>(e.rotation.x=W/2,e),ve=(e=3,o=2,t=12302254)=>_({color:t,map:B(z.concrete,e,o),bumpMap:B(z.concrete,e,o),bumpScale:1.5,roughness:.93});function Mt(){const e=new me;e.cam={p:[24,27,33],t:[0,-1.8,0]},e.shadow=70,e.ground="none",[["Branch E-2",1.1,100],["Branch C-2",.2,27],["Branch A-2",.3,23],["Branch F-2",.1,15]].forEach((s,n)=>e.part(n,...s));const o=2.1,t=-1.7,c=[-21,-7,7,21],w=[-12,0,12],x=_({map:B(z.soil,6,1),bumpMap:B(z.bump,6,1),bumpScale:2}),P=_({map:B(z.grass,8,8),bumpMap:B(z.bump,8,8),bumpScale:1.5,roughness:.95}),E=_({color:14270602,map:B(z.gravel,20,4),roughness:1}),T=(s,n={})=>g(-1,{color:s,roughness:.38,metalness:.55,map:z.paint,...n}),a=g(-1,{color:7042176,roughness:.45,metalness:.7}),i=g(-1,{color:2764595,roughness:.5}),U=g(-1,{color:10133928,roughness:.3,metalness:.9});g(-1,{color:12855324,roughness:.45});const S=(s,n)=>{n.traverse(u=>{(u.isMesh||u.isInstancedMesh)&&(u.castShadow=!0,u.receiveShadow=!0,s>=0&&e.parts[s].objs.push(u))}),e.root.add(n)},f=(s,n,u,l,y=3)=>{const k=n-s,L=l-u,ee=new X,m=v(k,y,L,x,(s+n)/2,-y/2,(u+l)/2),p=v(k,.14,L,P,(s+n)/2,.03,(u+l)/2);m.material=x,ee.add(m,p),S(-1,ee)};for(let s=0;s<3;s++)for(let n=0;n<2;n++)f(c[s]+o,c[s+1]-o,w[n]+o,w[n+1]-o);f(-90,c[0]-o-1.4,o,90),f(-90,c[0]-o-1.4,-90,-o),f(c[3]+o+1.4,90,o,90),f(c[3]+o+1.4,90,-90,-o),f(c[0]-o-1.4,c[3]+o+1.4,w[2]+o,90),f(c[0]-o-1.4,c[3]+o+1.4,-90,w[0]-o),e.add(v(200,.5,130,E,0,-2.78,0)),e.add(v(220,.4,220,_({color:2759698,map:B(z.soil,8,8)}),0,-3.3,0));const h=.62,M=.46,G=(s,n,u,l)=>{const y=r(l*1.38,l*1.38,.14,a,s,t,n,40);u==="x"?y.rotation.z=W/2:y.rotation.x=W/2;const k=ue(l*1.2,12,.04,U,.2);k.position.set(s,t,n),u==="x"?k.rotation.z=W/2:k.rotation.x=W/2;const L=new X;return L.add(y,k),L},D=(s,n,u,l,y,k,L=-1,ee=null)=>{const m=Math.sign(l-u),p=Math.abs(l-u),I=Math.max(1,Math.round(p/7)),Y=p/I,le=ee||T(k);for(let re=0;re<I;re++){const ze=u+m*re*Y,He=ze+m*Y,_e=(ze+He)/2,Ve=Y-.1,ge=r(y,y,Ve,le,0,t,0,44);s==="x"?(ge.rotation.z=W/2,ge.position.set(_e,t,n)):(ge.rotation.x=W/2,ge.position.set(n,t,_e)),S(L,ge)}const se=[];for(let re=1;re<I;re++)se.push(u+m*re*Y);se.push(u+m*y*1.9,l-m*y*1.9),se.forEach(re=>S(-1,G(s==="x"?re:n,s==="x"?n:re,s,y)))};D("x",0,-60,60,h,2781086),[-12,12].forEach(s=>D("x",s,c[0],c[3],M,2781086));const R=[];c.forEach((s,n)=>[[w[0],w[1]],[w[1],w[2]]].forEach(([u,l],y)=>R.push({x:s,a:u,b:l,key:`${n}${y}`})));const O={"1-1":0,"2-1":1,"1-0":2,"3-1":3};R.forEach(s=>{const n=c.indexOf(s.x),u=s.a===w[0]?0:1,l=O[`${n}-${u}`],y=l!==void 0?g(l,{color:2781086,roughness:.45,metalness:.5,map:z.paint,rustScale:3}):null;D("z",s.x,s.a+(s.a===0?h*0:0),s.b,M,2781086,l??-1,y)}),c.forEach(s=>w.forEach(n=>{const u=n===0?h:M,l=new H(new de(u*1.12,28,20),T(2781086));l.position.set(s,t,n),S(-1,l)}));const d=(s,n,u,l,y=-1,k=2054794)=>{const L=p=>y>=0?g(y,{color:p,roughness:.5,rustScale:4}):T(p),ee=new X;ee.add(v(l*1.7,l*1.5,l*1.7,L(k),s,t+l*1,n),r(l*.75,l*.75,.35,L(k),s,t+l*1.9,n,28),r(.05,.05,1.15,U,s,t+l*2.4,n,10));const m=new H(new ne(.42,.05,10,32),L(12855324));m.rotation.x=W/2,m.position.set(s,t+l*2.4+.55,n),ee.add(m);for(let p=0;p<4;p++){const I=r(.03,.03,.84,L(12855324),s,m.position.y,n,6);I.rotation.z=W/2,I.rotation.y=p*W/4,ee.add(I)}for(const p of[-1,1])ee.add(u==="x"?r(l*1.5,l*1.5,.16,a,s+p*l*1,t,n,36).rotateZ(W/2):r(l*1.5,l*1.5,.16,a,s,t,n+p*l*1,36).rotateX(W/2));S(y,ee)};d(-14,0,"x",h),d(14,0,"x",h),d(-35,0,"x",h),d(35,0,"x",h),[-1,1].forEach(s=>{d(-14,12*s,"x",M),d(14,12*s,"x",M)}),d(c[1],6,"z",M,0,11739418),d(c[2],6,"z",M,1),d(c[1],-6,"z",M,2),d(c[3],6,"z",M,3),d(c[0],6,"z",M),d(c[0],-6,"z",M),d(c[2],-6,"z",M),d(c[3],-6,"z",M);const b=(s,n,u,l,y)=>{const k=new X,L=u-s,ee=l-n,m=Math.hypot(L,ee),p=r(.3,.3,m,y(2781086),(s+u)/2,t,(n+l)/2,24);p.rotation.set(ee!==0?W/2:0,0,L!==0?W/2:0),k.add(p);const I=new H(new de(.31,18,14),y(2781086));return I.position.set(u,t,l),k.add(I),k.add(r(.3,.3,-t+.1,y(2781086),u,t/2+.05,l,24)),k},j=(s,n,u,l=11739418)=>{const y=L=>u>=0?g(u,{color:L,roughness:.5,rustScale:4}):T(L,{roughness:.5}),k=new X;return k.position.set(s,0,n),k.add(r(.5,.5,.14,y(2764595),0,.1,0,28),r(.27,.3,1.5,y(l),0,.85,0,28),r(.3,.3,.12,y(l),0,1.6,0,28),ke([[0,0],[.3,0],[.31,.1],[.22,.3],[0,.34]],y(l)).translateY(1.65),r(.12,.12,.9,y(l),0,1.15,0,20).rotateZ(W/2),r(.15,.15,.16,y(8947848),.5,1.15,0,20).rotateZ(W/2),r(.15,.15,.16,y(8947848),-.5,1.15,0,20).rotateZ(W/2),r(.2,.2,.2,y(8947848),0,1.15,.5,20).rotateX(W/2),r(.09,.09,.15,y(8947848),0,2.15,0)),k},F=(s,n,u)=>{const l=k=>g(u,{color:k,roughness:.5,rustScale:4}),y=new X;return y.position.set(s,0,n),y.add(r(.34,.34,.8,l(3107642),0,.5,0),new H(new de(.52,28,18,0,W*2,0,W/2),l(3107642)).translateY(.9),r(.12,.12,.5,l(8949398),0,1.65,0,14),new H(new de(.15,14,10),l(5593696)).translateY(1.95),r(.55,.55,.14,l(2764595),0,.1,0,28)),y},Q=(s,n,u)=>{const l=k=>g(u,{color:k,roughness:.5,rustScale:4}),y=new X;return y.position.set(s,0,n),y.add(r(.3,.3,1.5,l(2781086),0,.8,0),new H(new ne(.5,.3,16,24,W/2),l(2781086)).translateX(.5).translateY(1.55).rotateZ(W/2),r(.3,.3,1.2,l(2781086),1.1,2.05,0).rotateZ(W/2),r(.52,.52,.16,l(2764595),1.78,2.05,0).rotateZ(W/2),r(.5,.5,.14,l(2764595),0,.1,0,28)),y},J=(s,n,u)=>{const l=k=>g(u,{color:k,roughness:.55,rustScale:4,metalness:.4}),y=new X;return y.position.set(s,0,n),y.add(v(1.7,.5,1.7,ve(1,1,12170667),0,.22,0),v(1.2,.12,1.2,l(2303530),0,.52,0),r(.25,.25,.1,l(12107462),0,.62,0,24),r(.08,.08,1,l(2054794),.4,1,0,12),r(.2,.2,.08,_({color:15921906}),.4,1.55,0,24).rotateX(W/2)),y},$=(s,n,u,l,y)=>{const k=ee=>s>=0?g(s,{color:ee,roughness:.5,rustScale:4}):T(ee),L=n+l*3.5;S(s,b(n,u,L,u,k)),S(s,y(L,u,s))};$(0,c[1],6,1,j),$(1,c[2],6,-1,F),$(2,c[1],-6,-1,Q),$(3,c[3],6,-1,J),[[-14,0,1,1],[14,0,-1,-1],[c[0],-6,1,1],[c[2],-6,1,1]].forEach(([s,n,u,l],y)=>{if(n===0){const k=new X,L=I=>T(I,{roughness:.5}),ee=l*4.6,m=r(.3,.3,4.6,L(2781086),s,t,l*2.3,24);m.rotation.x=W/2,k.add(m);const p=new H(new de(.31,18,14),L(2781086));p.position.set(s,t,ee),k.add(p),k.add(r(.3,.3,-t+.1,L(2781086),s,t/2+.05,ee,24)),S(-1,k),S(-1,j(s,ee,-1,y%2?14197784:11739418))}else{const k=s+u*3.5;S(-1,b(s,n,k,n,L=>T(L))),S(-1,j(k,n,-1))}});{const s=new X;s.add(v(9,4.4,6,ve(3,2,13617597),-42,2.2,-8),v(9.6,.5,6.6,g(-1,{color:7031338,roughness:.7,metalness:.2}),-42,4.65,-8),v(1.6,2.6,.12,g(-1,{color:2846350,roughness:.5,metalness:.4}),-42,1.3,-4.95));for(let l=0;l<4;l++)s.add(v(.9,1.2,.1,i,-45+l*2,3.1,-4.95));s.add(r(.35,.35,3,a,-39.5,5.9,-9,16)),S(-1,s);const n=new X,u=r(.5,.5,7.4,T(2781086),-42,t,-4,30);u.rotation.x=W/2,n.add(u),S(-1,n)}{const s=new X,n=g(-1,{color:14212577,roughness:.5,metalness:.4,map:z.paint});s.add(r(3.6,3.6,7,n,48,3.5,-9,56),new H(new Ae(3.7,1,56),n).translateX(48).translateY(7.5).translateZ(-9),r(3.9,3.9,.4,ve(3,1),48,.2,-9,56));for(let l=0;l<18;l++)s.add(v(.5,.04,.04,g(-1,{color:14197784}),51.6,.6+l*.38,-9));const u=r(.5,.5,6.6,T(2781086),48,t,-5.4,28);u.rotation.x=W/2,s.add(u),s.add(r(.5,.5,4.4,T(2781086),48,t/2+.4,-9,28)),S(-1,s)}const C=_({map:B(z.road,1,1),roughness:.95});C.map.repeat.set(24,1),e.add(v(200,.06,8,C,0,.1,27)),e.add(v(200,.22,.35,ve(40,1),0,.15,22.8)),e.add(v(200,.22,.35,ve(40,1),0,.15,31.2));for(let s=-60;s<=60;s+=6)e.add(v(2.6,.01,.2,_({color:15921906}),s,.13,27));const N=_({color:4863526,map:B(z.rock,1,3),roughness:1}),Z=(s,n,u)=>{const l=new X;l.add(r(.18*u,.28*u,3*u,N,0,1.5*u,0,8));for(let y=0;y<4;y++){const k=new H(new Ye((1.7-y*.22)*u,2),_({color:new fe().setHSL(.27+y*.008,.5,.22+y*.035),roughness:.95}));k.position.set(Math.sin(y*2)*.5*u,(3.4+y*.9)*u,Math.cos(y*2)*.5*u),l.add(k)}l.position.set(s,0,n),S(-1,l)};[[-30,-22,1.4],[-18,-26,1.7],[-4,-24,1.3],[10,-28,1.8],[24,-23,1.4],[36,-26,1.6],[-50,-20,1.5],[60,-22,1.3],[-56,14,1.5],[58,12,1.4],[-34,36,1.5],[0,38,1.7],[30,36,1.4]].forEach(([s,n,u])=>Z(s,n,u));const q=(s,n)=>{const u=new X;u.add(r(.12,.3,.7,_({color:16738832,roughness:.6}),0,.35,0,20),r(.17,.17,.05,_({color:16777215}),0,.5,0,20),v(.6,.04,.6,_({color:2236962}),0,.02,0)),u.position.set(s,0,n),S(-1,u)};[[-23.5,-13.5],[-23.5,13.5],[23.5,-13.5],[23.5,13.5],[-3,14.8],[3,-14.8],[-24,2.2],[24,-2.2]].forEach(([s,n])=>q(s,n)),e.add(v(120,.02,.05,_({color:16765952}),0,.9,14.5)),e.add(v(120,.02,.05,_({color:16765952}),0,.9,-14.5)),[[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([s,n])=>e.add(v(1.9,1.5,1.9,ve(1,1,11775909),c[s<0?0:3]+s*1.45,-2,n*12.8))),[-28,28].forEach(s=>{const n=h*1.14;e.add(ae(r(n,n,.9,g(-1,{color:1711392,roughness:.85,metalness:.1}),s,t,0,36)));for(let u=0;u<4;u++){const l=u*W/2+W/4;e.add(ae(r(.035,.035,1.5,U,s,t+Math.cos(l)*n*1.35,Math.sin(l)*n*1.35,8)))}e.add(ae(r(h*1.4,h*1.4,.14,a,s-.5,t,0,40))),e.add(ae(r(h*1.4,h*1.4,.14,a,s+.5,t,0,40)))}),[-14,0,14].forEach((s,n)=>{const u=new X;u.add(r(.05,.05,1.3,a,0,.65,0,8),v(.34,.22,.12,_({color:16761856,roughness:.5}),0,1.3,0)),u.position.set(s,0,-15.6),S(-1,u),e.tag2("CP-"+(n+1),s,2.1,-15.6,.55)});const V=_({color:16118244,emissive:16118244,emissiveIntensity:.25,roughness:.5}),K=[],ie=(s,n,u,l,y)=>{for(let k=n;k<u;k+=y){const L=new H(new Ae(l*.38,l*.9,4),V);L.rotation.z=-W/2,L.position.set(k,t+l+.04,s),L.scale.set(1,1,.45),L.userData={x0:n,x1:u,z:s},e.root.add(L),K.push(L)}};return ie(0,-58,58,h,8),ie(12,-21,21,M,7),ie(-12,-21,21,M,7),e.anim.push((s,n)=>{K.forEach(u=>{u.position.x+=n*2.6,u.position.x>u.userData.x1&&(u.position.x=u.userData.x0)})}),e.tag2("DN600 trunk main",-33,1.6,0,.75),e.tag2("DN400 ring main",-9.5,1.2,12,.7),e.tag2("DN400 ring main",9.5,1.2,-12,.7),e.tag2("PS-1 pump house",-42,6.4,-8,.8),e.tag2("ST-1 storage tank 500 m3",48,9.6,-9,.8),[[-14,0,"V-101"],[14,0,"V-102"],[-35,0,"V-103"],[35,0,"V-104"]].forEach(([s,n,u])=>e.tag2(u,s,1.4,n,.5)),e.tag2("Dismantling joint DJ-1",-28,1.5,0,.5),e.tag2("Dismantling joint DJ-2",28,1.5,0,.5),e.tag2("Branch E-2 isolation valve",c[1],1.2,6,.55,1),e.tag2("Branch C-2",c[2],1.2,6,.5),e.tag2("Branch A-2",c[1],1.2,-6,.5),e.tag2("Branch F-2",c[3],1.2,6,.5),e.tag2("Hydrant H-1",c[1]+3.5,2.7,6,.55),e.tag2("Air valve AV-1",c[2]-3.5,2.7,6,.55),e.tag2("Flushing outlet FO-1",c[1]-3.5,3.2,-6,.55),e.tag2("Meter box MB-1",c[3]-3.5,2,6,.55),e.tag2("Thrust block",c[0]-1.45,.9,-12.8,.45),e}function Ct(){const e=new me;e.cam={p:[26,12,30],t:[0,3,0]},e.shadow=36,e.ground="none",e.water={y:-5.2,size:400},[["Arch rib · left springing",3.9,19],["Arch rib · right springing",3.9,19],["Arch rib · right quarter",3.1,17],["Left abutment",2.3,17]].forEach((f,h)=>e.part(h,...f));const o=(f,h=3,M=2)=>f>=0?g(f,{color:12302254,map:B(z.concrete,h,M),bumpMap:B(z.concrete,h,M),bumpScale:1.5,roughness:.93,metalness:0,rustScale:2}):_({color:12302254,map:B(z.concrete,h,M),bumpMap:B(z.concrete,h,M),bumpScale:1.5,roughness:.93});_({map:B(z.rock,6,3),bumpMap:B(z.rock,6,3),bumpScale:3,roughness:1});const t=_({map:B(z.grass,14,14),roughness:1}),c=(f,h)=>{const M=Math.abs(f),G=Math.min(1,Math.max(0,(M-17)/11));return-6.2+G*G*(3-2*G)*9.4+(M>22?Ee(f*.05+4,h*.05+4,8,4)*2.4*Math.min(1,(M-22)/20):0)};e.root.add(De(320,200,180,c,t));const w=44,x=(f,h=1855342)=>g(f,{color:h,roughness:.45,metalness:.55,rustScale:3}),P=_({map:B(z.road,1,6),roughness:.95});P.map.repeat.set(1,8),e.add(v(w,.35,8.2,P,0,3,0));for(const f of[-1,1]){e.add(v(w,1.2,.5,x(-1,2830648),0,2.2,f*3.6)),e.add(v(w,.5,.9,o(-1,10,1),0,3.25,f*4)),e.add(v(w,.08,.2,x(-1,10791859),0,3.95,f*4));for(let h=-w/2+1;h<w/2;h+=2)e.add(r(.045,.045,.75,x(-1,9344412),h,3.6,f*4,8))}for(let f=-w/2+1.5;f<w/2;f+=3)e.add(v(.25,.5,7.4,x(-1,2830648),f,2.5,0));const E=11,T=w-4,a=f=>[-T/2+T*f,3+E*4*f*(1-f),0],i=[[0,.13,0],[.13,.62,-1],[.62,.88,2],[.88,1,1]];for(const f of[-1,1])for(const[h,M,G]of i){const D=[];for(let d=0;d<=16;d++){const b=h+(M-h)*d/16,j=a(b);D.push([j[0],j[1],f*3.7])}const R=G>=0?x(G,1855342):x(-1),O=te(D,.42,R,24,12);O.castShadow=!0,O.receiveShadow=!0,e.root.add(O),G>=0&&e.parts[G].objs.push(O)}for(let f=.06;f<.95;f+=.06)for(const h of[-1,1]){const M=a(f);e.add(r(.05,.05,M[1]-3.1,x(-1,10133928),M[0],(M[1]+3.1)/2,h*3.7,8))}for(let f=.15;f<.9;f+=.15){const h=a(f);e.add(v(.28,.28,7.4,x(-1),h[0],h[1],0))}for(const f of[-1,1]){const h=f*T/2;for(const M of[-3.7,3.7])e.add(v(1.8,1,1.6,x(-1,3752008),h,2.3,M))}const U=(f,h)=>{const M=f*(w/2+2.4);[v(5.5,9.5,10,o(h,3,2),M,-1.9,0),v(5,1.4,10.6,o(h,3,1),M,3.2-.3,0),v(2.6,1.4,11,o(h,2,1),M-f*1.5,-6.4,0)].forEach(D=>{e.add(D,h)});for(const D of[-5.2,5.2])e.add(v(5.5,7,.7,o(-1,2,2),M+f*2.2,-2,D*1.15),-1)};U(-1,3),U(1,-1);for(const f of[-1,1])e.add(r(.9,1.2,8.8,o(-1,2,3),f*(w/2-3),-2.4-0,0));for(const f of[-1,1])e.add(v(30,.35,8.2,P,f*(w/2+17),3,0));const S=new X;return e.root.add(S),e}function St(){const e=new me;e.cam={p:[12,7.2,13.5],t:[-.5,1.6,0]},e.shadow=11,e.ground="none",e.indoor=!0,[["Lube oil system",9.7,92],["Main bearings",17.1,86],["Cylinder 2",6.4,83],["Cylinder 1",3.5,79]].forEach((a,i)=>e.part(i,...a));const o=a=>g(a,{color:2976341,roughness:.42,metalness:.5}),t=(a,i=7239552)=>g(a,{color:i,roughness:.4,metalness:.75}),c=a=>g(a,{color:1382170,roughness:.55,metalness:.6}),w=g(-1,{color:12568012,roughness:.35,metalness:.9}),x=g(-1,{color:11569724,roughness:.35,metalness:.9});g(-1,{color:1053204,roughness:.7,metalness:.1}),e.add(v(15,.2,9,_({map:B(z.checker,22,13),color:11449274,roughness:.45,metalness:.7}),0,-.1,0)),e.add(v(80,.2,60,_({map:B(z.concrete,20,15),color:8027264,roughness:.75}),0,-.25,0)),e.add(v(80,18,.6,_({map:B(z.concrete,14,3),color:7304056,roughness:.9}),0,9,-9)),e.add(v(.6,18,60,_({map:B(z.concrete,14,3),color:7304056,roughness:.9}),-14,9,0));for(const a of[-10,0,10])e.add(v(.6,5,.9,_({color:16777215,emissive:16774109,emissiveIntensity:2.2}),a,13,-8.5));e.add(v(14,.2,3,_({color:16777215,emissive:16774109,emissiveIntensity:1.6}),0,15,0)),e.add(v(13.4,.5,4.6,g(-1,{color:1908772,roughness:.5}),0,.25,0));for(const a of[-2.2,2.2])e.add(v(13.4,.3,.35,g(-1,{color:14197784,roughness:.5}),0,.6,a));for(let a=-6;a<=6;a+=1.5)for(const i of[-2.2,2.2])e.add(r(.12,.12,.16,g(-1,{color:10133928}),a,.78,i,6));e.add(v(7.4,1.5,2.2,o(-1),-.4,1.5,0)),e.add(v(7.4,.35,2.4,t(-1,4870746),-.4,.8,0)),e.add(v(7,.8,2,t(0,3883336),-.4,.38+.1,0),0);for(let a=0;a<2;a++)e.add(r(.38,.38,1.5,t(0,2846350),4.6,1.1,-1.5+a*1),0),e.add(r(.42,.42,.12,t(0,2106924),4.6,1.9,-1.5+a*1),0);e.add(r(.34,.34,1.9,t(0,9277333),4.6,1.15,1.6),0),e.add(ae(r(.3,.3,1.6,t(0,9277333),5,1,1.6)),0),e.add(te([[4.6,1.9,-1.5],[4.6,2.4,-1],[2.5,2.3,-1.15],[1.5,2,-1.15]],.09,x,20,8),0),e.add(te([[4.6,.5,1],[4,.45,1.8],[2,.5,1.5],[-.2,.55,1.15]],.1,x,24,8),0),e.add(te([[-3.5,.95,-1.1],[-1,.8,-1.5],[3,.7,-1.7],[4.6,1,-1.5]],.11,c(0),24,8),0);for(let a=0;a<5;a++){const i=-3.2+a*1.7;e.add(v(.9,.6,2.45,t(1,5923177),i,1,0),1);for(const U of[-1,1])for(const S of[-.3,.3])e.add(r(.05,.05,.5,x,i+S,1.15,U*1.25,8));e.add(pe(r(.18,.18,2.6,t(1,12107462),i,1,0,20)),1)}for(let a=0;a<4;a++){const i=a===0?3:a===1?2:-1,U=-3+a*1.8,S=new X;S.position.set(U,0,0);const f=h=>{S.add(h)};f(r(.62,.66,.9,o(i),0,2.7,0,32)),f(r(.72,.72,.28,t(i,6055020),0,3.28,0,32)),f(v(1.2,.5,1.4,o(i),0,3.7,0)),f(v(1,.18,1.2,t(i,4146765),0,4.05,0));for(const h of[-.4,.4])f(r(.05,.05,.9,t(i,12107462),h,4.45,.2,8)),f(r(.12,.12,.1,x,h,4.95,.2,12));f(ae(r(.07,.07,1.3,t(i,12107462),0,4,-.5,10))),f(pe(r(.16,.16,.8,c(i),0,3.5,1,14))),f(r(.12,.12,.4,t(i,12107462),0,3.5,1.5,14).rotateX(W/2)),S.add(ue(.62,10,.04,x,.12).translateY(3.4)),S.traverse(h=>{(h.isMesh||h.isInstancedMesh)&&(h.castShadow=!0,h.receiveShadow=!0,i>=0&&e.parts[i].objs.push(h))}),e.root.add(S)}e.add(ae(r(.3,.3,6.8,w,-.4,3,-1.4)));for(let a=0;a<4;a++)e.add(r(.17,.17,.8,w,-3+a*1.8,2.7,-1.35));e.add(ae(r(.42,.42,1.1,t(-1,9081241),4.3,3.2,-1.4)));const P=new H(new ne(.55,.38,20,36),t(-1,7031338));P.position.set(3.4,3.2,-1.4),P.rotation.y=W/2,e.add(P),e.add(ae(r(.5,.5,.9,w,2.6,3.2,-1.4))),e.add(te([[4.3,3.2,-1.4],[5.2,3.2,-1.4],[5.9,4,-1.4],[5.9,5.6,-1.4]],.34,w,24,14)),e.add(te([[3.4,3.7,-1.4],[3.4,4.5,-.5],[1.5,4.8,.6],[-1.5,4.8,1.1]],.28,t(-1,4870746),28,12)),e.add(v(6.2,.7,1.1,t(-1,4870746),-.4,4.7,1.4)),e.add(ae(r(1.55,1.55,.55,t(-1,2764339),-4.5,1.7,0,64)));const E=new H(new ne(1.52,.07,6,80),t(-1,9278619));E.rotation.y=W/2,E.position.set(-4.5,1.7,0),e.add(E),e.add(ae(r(.26,.26,1,t(-1,12107462),-5.3,1.7,0)));const T=ae(r(1.25,1.25,3,g(-1,{color:2969466,roughness:.4,metalness:.55}),-7,1.55,0,48));T.position.set(-6.3,1.55,0),e.add(T);for(let a=0;a<14;a++)e.add(ae(r(1.3,1.3,.06,g(-1,{color:2969466,roughness:.4,metalness:.55}),-7.6+a*.2,1.55,0,48)));e.add(v(1,.9,1.4,g(-1,{color:2106924,roughness:.5}),-6.3,3.1,0)),e.add(te([[-3,1,2.1],[-1,1.6,2.6],[2,1.2,2.6],[5.8,1,2]],.17,g(-1,{color:12855324,roughness:.5}),24,10)),e.add(te([[-3,1.3,-2.1],[0,1.2,-2.5],[4,1.1,-2.3]],.17,g(-1,{color:3107760,roughness:.5}),24,10));for(const a of[-2.5,2.5]){const i=pe(r(.3,.3,.1,_({color:15921906,roughness:.3}),a,2.1,2.4,32));e.add(i),e.add(pe(r(.33,.33,.08,x,a,2.1,2.36,32)))}e.add(v(1.4,2.3,.8,g(-1,{color:7041144,roughness:.5}),3.4,1.35,3.6)),e.add(pe(r(.24,.24,.06,_({color:6219424,emissive:3129202,emissiveIntensity:.8}),3.4,2.1,4.03))),e.add(ae(r(.09,.09,7,x,-.4,4.75,-.35,14)));for(let a=0;a<4;a++){const i=-3+a*1.8;for(const U of[-.4,.4])e.add(te([[i+U*.5,4.75,-.35],[i+U*.5,5.15,-.1],[i+U,5.1,.2]],.035,x,10,6))}e.add(ae(r(.3,.3,1,t(-1,4870746),4.2,4.6,-.3))),e.add(te([[3.7,4.6,-.3],[3,4.75,-.35]],.09,x,8,8)),e.add(ae(r(.42,.42,2.4,g(-1,{color:3107760,roughness:.45,metalness:.5}),-1.8,5.5,-.9,36))),e.add(v(.1,.8,.12,_({color:13496063,emissive:8964351,emissiveIntensity:.5}),-2.4,5.5,-.5)),e.add(te([[-1.8,5.1,-.9],[-1.8,4.5,-1],[-1.4,3.6,-1.1]],.13,g(-1,{color:3107760,roughness:.5}),14,10));for(const a of[-2.6,-.8,1,2.8]){e.add(v(1.15,.85,.06,g(-1,{color:3899240,roughness:.4,metalness:.5}),a,1.55,1.13));for(const[i,U]of[[-.5,-.35],[.5,-.35],[-.5,.35],[.5,.35]])e.add(pe(r(.045,.045,.06,x,a+i,1.55+U,1.17,8)))}for(const a of[-5.5,-2,1.5,5])for(const i of[-2.2,2.2])e.add(r(.28,.3,.22,_({color:1381653,roughness:.9}),a,.1,i,20));for(let a=-3.6;a<=3.2;a+=.9)for(const i of[-1.2,1.2])e.add(r(.07,.07,.14,x,a,2.28,i,6));return e.tag("Cylinder head 1",-3,5.6,.2,.6,1),e.tag("Cylinder head 2",-1.2,5.6,.2,.6,1),e.tag("Cylinder head 3",.6,5.6,.2,.6),e.tag("Cylinder head 4",2.4,5.6,.2,.6),e.tag("Turbocharger",3.4,4.7,-1.4,.6),e.tag("Flywheel",-4.5,3.6,0,.6),e.tag("Alternator",-6.3,3.7,0,.6),e.tag("Lube oil filters",4.6,2.7,-1.5,.6,1),e.tag("Oil sump",-.4,-.2,1.2,.55,1),e.tag("Main bearing caps",0,.55,1.5,.55,1),e.tag("Fuel injection rail",-.4,5.4,-.35,.5),e.tag("Coolant header tank",-1.8,6.3,-.9,.55),e.tag("Exhaust manifold (lagged)",-.4,3.7,-1.9,.55),e.tag("Crankcase inspection door",.3,1.6,1.8,.5),e}const A=Math.PI,xe=e=>(e.rotation.z=A/2,e),ce=(e,o,t)=>{t.traverse(c=>{(c.isMesh||c.isInstancedMesh)&&(c.castShadow=!0,c.receiveShadow=!0,o>=0&&e.parts[o].objs.push(c))}),e.root.add(t)},he=(e=3,o=2,t=12302254)=>_({color:t,map:B(z.concrete,e,o),bumpMap:B(z.concrete,e,o),bumpScale:1.5,roughness:.93});function Dt(){const e=new me;e.cam={p:[19,12,21],t:[0,4.5,0]},e.shadow=26,e.ground="none",[["Shell course 1 (bottom)",20.2,45],["Nozzles and manway",24.6,44],["Roof",9.2,40],["Shell course 3",3.4,26]].forEach((C,N)=>e.part(N,...C));const o=6,t=2.2,c=14277855,w=C=>g(C,{color:c,roughness:.5,metalness:.35,map:B(z.paint,6,1),bumpMap:B(z.bump,6,1),bumpScale:1,rustScale:4}),x=g(-1,{color:9278104,roughness:.45,metalness:.7});e.add(r(19,19,.4,_({map:B(z.gravel,10,10),roughness:1}),0,-.2,0,64)),e.add(v(600,.2,600,_({map:B(z.grass,220,220),roughness:1}),0,-.5,0));const P=new H(new be(17,18.6,96).rotateX(-A/2),_({color:0}));P.visible=!1;const E=new H(new je(18.6,18.6,1.6,96,1,!0),he(14,1));E.material.side=we,E.position.y=.6,e.add(E),e.add(new H(new be(17,18.6,96).rotateX(-A/2),he(12,1)).translateY(1.4)),e.add(r(o+.6,o+.6,.5,he(4,1),0,.05,0,64));for(let C=0;C<5;C++){const N=C===0?0:C===2?3:-1,Z=.3+t*C+t/2;if(e.add(r(o,o,t,w(N),0,Z,0,96),N),C>0){const q=new H(new ne(o+.02,.05,6,96),x);q.rotation.x=A/2,q.position.y=.3+t*C,e.add(q)}for(let q=0;q<12;q++){const V=q/12*A*2+C*.4;e.add(v(.07,t,.07,x,Math.cos(V)*(o+.02),Z,Math.sin(V)*(o+.02)).rotateY(-V))}}const T=.3+t*5,a=new H(new ne(o+.45,.13,8,96),g(-1,{color:7107708,roughness:.5,metalness:.7}));a.rotation.x=A/2,a.position.y=T-.4,e.add(a);for(let C=0;C<24;C++){const N=C/24*A*2;e.add(v(.3,.1,.5,x,Math.cos(N)*(o+.25),T-.5,Math.sin(N)*(o+.25)).rotateY(-N))}const i=ke([[o+.1,0],[o*.75,.55],[o*.45,1],[o*.15,1.35],[0,1.45]],g(2,{color:12830667,roughness:.55,metalness:.4,map:B(z.paint,8,2),rustScale:3,side:we}),96);i.position.y=T,e.add(i,2),e.add(r(.5,.5,.5,g(2,{color:10133928}),0,T+1.6,0,24),2),e.add(new H(new de(.55,24,12,0,A*2,0,A/2),g(2,{color:10133928})).translateY(T+1.85),2);for(let C=0;C<6;C++){const N=C/6*A*2;e.add(r(.25,.25,.5,g(2,{color:10133928}),Math.cos(N)*o*.55,T+.85,Math.sin(N)*o*.55,16),2)}const U=new H(new ne(o+.85,.04,6,96),g(-1,{color:14197784}));U.rotation.x=A/2,U.position.y=T+.5,e.add(U);const S=U.clone();S.position.y=T-.05,e.add(S),e.add(new H(new be(o+.08,o+.85,96).rotateX(-A/2),_({map:B(z.checker,18,1),color:9409948,metalness:.6,roughness:.5,side:we})).translateY(T-.45));for(let C=0;C<32;C++){const N=C/32*A*2;e.add(r(.04,.04,1,g(-1,{color:14197784}),Math.cos(N)*(o+.85),T,Math.sin(N)*(o+.85),6))}const f=g(-1,{color:9409948,roughness:.5,metalness:.7}),h=new We(.95,.06,.34),M=110,G=new Ke(h,f,M),D=new Qe;for(let C=0;C<M;C++){const N=C/M,Z=-1.1+N*A*2*1.05,q=o+.75,V=.5+N*(T-1);D.position.set(Math.cos(Z)*q,V,Math.sin(Z)*q),D.rotation.set(0,-Z,0),D.updateMatrix(),G.setMatrixAt(C,D.matrix)}G.castShadow=!0,e.root.add(G);for(let C=0;C<44;C++){const N=C/44,Z=-1.1+N*A*2*1.05,q=o+1.2,V=.5+N*(T-1);e.add(r(.03,.03,1,g(-1,{color:14197784}),Math.cos(Z)*q,V+.5,Math.sin(Z)*q,6))}const R=new X,O=g(1,{color:7107708,roughness:.5,metalness:.7,rustScale:4}),d=g(-1,{color:10133928,metalness:.9,roughness:.3}),b=(C,N,Z,q)=>{const V=new X;V.add(xe(r(Z,Z,q,O,q/2,0,0,32)),xe(r(Z*1.55,Z*1.55,.16,O,q,0,0,40)));const K=ue(Z*1.28,12,.045,d,.22);return K.rotation.z=A/2,K.position.x=q,V.add(K),V.position.set(Math.cos(C)*o,N,Math.sin(C)*o),V.rotation.y=-C,R.add(V),V};b(.9,1.3,.38,1.4),b(1.3,2.6,.3,1.2),b(-.5,1,.28,1.2);const j=b(2.3,1.4,.62,.55),F=r(.95,.95,.14,O,.6,0,0,40);F.rotation.z=A/2,j.add(F),R.add(te([[Math.cos(.9)*(o+1.4),1.3,Math.sin(.9)*(o+1.4)],[Math.cos(.9)*(o+2.5),.8,Math.sin(.9)*(o+2.5)],[Math.cos(.9)*(o+5),.8,Math.sin(.9)*(o+5)]],.38,O,20,16));const Q=Math.cos(.9)*(o+3.6),J=Math.sin(.9)*(o+3.6);R.add(v(.6,.9,.9,O,Q,1.2,J).rotateY(-.9)),R.add(new H(new ne(.35,.04,8,24),g(1,{color:12855324})).translateX(Q).translateY(1.9).translateZ(J).rotateX(A/2)),ce(e,1,R);for(const C of[o+3,o+6.5])e.add(v(.25,1.6,.25,g(-1,{color:4871520}),Math.cos(.9)*C,.8,Math.sin(.9)*C));e.add(r(.03,.03,8,_({color:16777215}),o+.3,5.1,0,8).translateZ(-.35));const $=new X;for(let C=0;C<20;C++)$.add(v(.5,.04,.04,g(-1,{color:14197784}),0,C*.42,0));return $.position.set(0,.4,-o-.1),ce(e,-1,$),e}function Et(e=9,o=.75){const w=[],x=[],P=[];for(let a=0;a<14;a++){const i=a/14*A*2;P.push([Math.cos(i)*.5+.5,Math.sin(i)*(1-(Math.cos(i)*.5+.5-.3)**2*0)*.12*(Math.cos(i)>-.2?1:.6)+.02*Math.cos(i*1)])}for(let a=0;a<=22;a++){const i=a/22,U=i<.08?o*(.55+i/.08*.45):o*(1-.62*Math.pow((i-.08)/.92,.8)),S=(1-i)*.45,f=i<.1?1.6:1;for(const[h,M]of P){const G=(h-.3)*U,D=M*U*f,R=G*Math.cos(S)-D*Math.sin(S),O=G*Math.sin(S)+D*Math.cos(S);w.push(R,1+i*e,O)}}for(let a=0;a<22;a++)for(let i=0;i<14;i++){const U=a*14+i,S=a*14+(i+1)%14,f=(a+1)*14+i,h=(a+1)*14+(i+1)%14;x.push(U,f,S,S,f,h)}const E=new Je;E.setAttribute("position",new Be(w,3));const T=[];for(let a=0;a<=22;a++)for(let i=0;i<14;i++)T.push(a/22*3,i/14);return E.setAttribute("uv",new Be(T,2)),E.setIndex(x),E.computeVertexNormals(),E}function kt(){const e=new me;e.cam={p:[52,30,70],t:[0,21,0]},e.shadow=42,e.ground="none",[["Blade 2",.7,64],["Blade 3",.6,61],["Yaw drive",.2,55],["Hub and pitch system",.2,54]].forEach((d,b)=>e.part(b,...d));const o=_({map:B(z.grass,40,40),bumpMap:B(z.bump,40,40),bumpScale:2,roughness:1});e.root.add(De(260,260,120,(d,b)=>{const j=Math.hypot(d,b);return Math.max(0,j-20)*0+Ee(d*.012+3,b*.012+3,6,4)*9*Math.min(1,Math.max(0,(j-14)/40))-3},o).translateY(-0));const t=32,c=d=>g(d,{color:15132906,roughness:.5,metalness:.3,map:B(z.paint,1,6),rustScale:3});[[0,10.7],[10.7,21.4],[21.4,t]].forEach(([d,b],j)=>{const F=2-d/t*.85,Q=2-b/t*.85;if(e.add(r(Q,F,b-d,c(-1),0,(d+b)/2,0,64)),j){e.add(r(F+.12,F+.12,.3,g(-1,{color:11581116,roughness:.5,metalness:.7}),0,d,0,64));const J=ue(F+.05,36,.05,g(-1,{color:8949398,metalness:.9}),.25);J.position.y=d+.25,e.add(J)}}),e.add(r(2.4,2.6,.5,he(4,1),0,.25,0,48)),e.add(r(1,1,2.6,_({color:2764595,roughness:.6,metalness:.6}),1.9,1.3,0,12).rotateY(0)),e.root.children.at(-1).visible=!1;const x=v(.1,1.8,.9,g(-1,{color:4871520}),1.95,1.2,0);e.add(x);const P=new X;P.position.y=t;const E=g(2,{color:2830648,roughness:.5,metalness:.7});P.add(r(1.5,1.5,.5,E,0,.25,0,64));const T=ue(1.35,40,.05,g(-1,{color:10133928,metalness:.9}),.3);T.position.y=.5,P.add(T);for(let d=0;d<6;d++){const b=d/6*A*2;P.add(r(.2,.2,.7,g(2,{color:2119834,roughness:.45}),Math.cos(b)*1.25,.85,Math.sin(b)*1.25,20)),P.add(r(.12,.12,.3,E,Math.cos(b)*1.25,.35,Math.sin(b)*1.25,12))}ce(e,2,P);const a=new X;a.position.set(0,t+1.5,0);const i=g(-1,{color:15330285,roughness:.42,metalness:.25,map:B(z.paint,2,1)}),U=new H(new $e(1.45,4.4,14,32),i);U.rotation.z=A/2,U.scale.set(1,1,.9),U.position.set(1.6,.2,0),a.add(U),a.add(v(2.6,.3,1.6,g(-1,{color:3817800}),2.6,1.55,0));const S=r(.03,.03,1.2,g(-1,{color:8949398}),3.2,2.2,.4,8);a.add(S),a.add(r(.2,.2,.04,_({color:546}),3.2,2.85,.4,12)),ce(e,-1,a);const f=new X;f.position.set(-2.55,t+1.7,0);const h=d=>g(d,{color:15790578,roughness:.4,metalness:.3,map:B(z.paint,2,2),rustScale:3}),M=new X,G=new H(new de(1.35,40,28),h(3));G.scale.set(1.1,1,1),M.add(G);const D=new H(new de(1.2,36,24,0,A*2,0,A/2),h(3));D.rotation.z=A/2,D.position.x=-.9,D.scale.set(1.3,1,1),M.add(D),ce(e,3,M),f.add(M);const R=Et(),O=d=>g(d,{color:15527663,roughness:.38,metalness:.1,map:B(z.paint,1,1),dirt:!0,rustScale:2.5});new X;for(let d=0;d<3;d++){const b=d===0?-1:d===1?0:1,j=new X,F=new H(R,O(b));F.castShadow=!0,F.receiveShadow=!0,j.add(F),b>=0&&e.parts[b].objs.push(F);const Q=r(.62,.62,1.2,h(3),0,.9,0,32);Q.castShadow=!0,j.add(Q),e.parts[3].objs.push(Q);const J=ue(.5,18,.04,g(-1,{color:10133928,metalness:.9}),.2);J.position.y=1.5,j.add(J),j.rotation.x=d*A*2/3,f.add(j)}return f.rotation.order="XYZ",e.root.add(f),e.anim.push((d,b)=>{f.rotation.x+=b*.35}),e}function Pt(){const e=new me;e.cam={p:[50,40,100],t:[0,10,0]},e.shadow=70,e.ground="none",e.water={y:19.5,size:360,only:"up"},[["Toe and stilling basin",8.2,30],["Spillway",6.8,25],["Right monolith",5.6,21],["Left monolith",5,20]].forEach((a,i)=>e.part(i,...a));const o=a=>a>=0?g(a,{color:12170667,map:B(z.concrete,2,2),bumpMap:B(z.concrete,2,2),bumpScale:2,roughness:.94,metalness:0,rustScale:2.2,dirt:!0}):he(2,2,12170667),t=_({color:13813944,map:B(z.rock,10,6),bumpMap:B(z.rock,10,6),bumpScale:5,roughness:1}),c=(a,i)=>{const U=Math.abs(a),S=Math.max(0,U-24)*.3,f=Ee(a*.03+5,i*.03+5,8,5)*8;return S+f*Math.min(1,U/60)-2+(i<-10?(i+10)*-0:0)},w=De(240,300,140,(a,i)=>c(a,i),t);e.root.add(w);const x=new Xe;x.moveTo(-8,0),x.lineTo(8,0),x.lineTo(1.5,22),x.lineTo(-1.5,22),x.closePath();const P=8,E=9.6;for(let a=0;a<P;a++){const i=(a-(P-1)/2)*10,U=a===3||a===4,S=a===0?3:a===P-1?2:U?1:-1,f=new qe(x,{depth:E,bevelEnabled:!1});f.translate(0,0,-E/2),f.rotateY(-A/2);const h=new H(f,o(S));if(h.position.set(i,0,0),e.add(h,S),!U)e.add(v(E,.3,4,_({map:B(z.road,1,2),roughness:.95}),i,22.15,-0),S),e.add(v(E,.9,.3,o(S),i,22.7,1.8),S),e.add(v(E,.9,.3,o(S),i,22.7,-1.8),S);else{e.add(v(E,2,4.2,o(1),i,21,0),1);for(const G of[-1,1])e.add(v(1.2,6,4.2,o(1),i+G*E/2-G*.6,25,0),1);const M=new H(new je(6.5,6.5,E-2.4,28,1,!0,A*.72,A*.5),g(1,{color:5925458,roughness:.5,metalness:.6,side:we,rustScale:3}));M.rotation.z=A/2,M.position.set(i,24.6,-.2),e.add(M,1);for(const G of[-1,1])e.add(te([[i+G*3.9,20.5,1.8],[i+G*3.9,24.6,4.8]],.12,g(1,{color:3817800}),6,8),1);e.add(v(E-1.8,.7,1.2,g(1,{color:3817800}),i,28.6,1.2),1)}e.add(v(.08,22,.02,_({color:2763304}),i+E/2+.1,11,0))}e.add(v(84,1.2,24,o(0),0,.6+.1,14),0);for(let a=-4;a<=4;a++)e.add(v(1.4,1.6,1.4,o(0),a*7.5,1.6,20),0);e.add(v(84,.5,1.5,o(0),0,1.5,27),0);for(const a of[-1,1])e.add(v(1.4,6,24,o(0),a*42.8,3,14),0);e.add(v(300,.2,160,_({color:0}),0,-3,0)).visible=!1;for(let a=0;a<8;a++)e.add(r(.08,.08,3.6,g(-1,{color:5593696}),(a-3.5)*10,24,1.9,8));e.add(v(4,12,4,o(-1),-30,24,-6)),e.add(v(5,.6,5,o(-1),-30,30.2,-6)),e.add(v(2,6,2,o(-1),-30,28,-6));const T=v(1.2,.3,12,g(-1,{color:7041144}),-30,30,0);return e.add(T),e}function Tt(){const e=new me;e.cam={p:[14,8,15],t:[0,6.2,0]},e.shadow=20,e.ground="none",e.indoor=!1,[["Manway",16.7,69],["Inlet nozzle N1",16.1,60],["Outlet nozzle N2",16.1,60],["Shell course 2",14.8,38]].forEach((d,b)=>e.part(b,...d));const o=1.9,t=3,c=(d,b=10134701)=>g(d,{color:b,roughness:.38,metalness:.75,rustScale:3});e.add(v(24,.6,24,he(8,8,11052186),0,-.3,0)),e.add(v(600,.2,600,_({map:B(z.gravel,260,260),roughness:1}),0,-.65,0)),e.add(v(7,.8,7,he(2,2),0,.4,0)),e.add(v(2,1e-4,2,_({}),0,0,0)).visible=!1,e.add(r(o*.92,o*.92,2,c(-1,5923434),0,1.8,0,64)),e.add(r(o*1.25,o*1.25,.2,c(-1,3817800),0,.9,0,64)),e.add(ue(o*1.1,24,.06,c(-1,11581116),.3).translateY(1.05));const w=2.8;for(let d=0;d<3;d++){const b=d===1?3:-1,j=w+t*d+t/2;if(e.add(r(o,o,t,c(b),0,j,0,80),b),d){const F=new H(new ne(o+.01,.05,6,80),c(-1,7107708));F.rotation.x=A/2,F.position.y=w+t*d,e.add(F)}}const x=w+t*3,P=d=>{const b=[];for(let j=0;j<=16;j++){const F=j/16*A/2;b.push([Math.cos(F)*o,Math.sin(F)*o*.5])}return ke(b,c(-1),64)},E=P();E.position.y=x,e.add(E);const T=P();T.rotation.x=A,T.position.y=w,e.add(T),e.add(r(o+.18,o+.18,t*.98,g(-1,{color:13159890,roughness:.35,metalness:.9,map:B(z.paint,8,1)}),0,w+t*2.5,0,80));for(let d=0;d<8;d++){const b=new H(new ne(o+.19,.03,6,80),g(-1,{color:9278619,metalness:.9,roughness:.4}));b.rotation.x=A/2,b.position.y=w+t*2+d*.37+.15,e.add(b)}const a=g(-1,{color:11581116,metalness:.9,roughness:.3}),i=(d,b,j,F,Q,J=10134701)=>{const $=new X;$.add(xe(r(F,F,Q,c(d,J),Q/2,0,0,32)),xe(r(F*1.6,F*1.6,.16,c(d,J),Q,0,0,40)),xe(r(F*1.3,F*1.3,.2,c(d,J),.1,0,0,32)));const C=ue(F*1.3,12,.045,a,.24);return C.rotation.z=A/2,C.position.x=Q+.02,$.add(C),$.position.set(Math.cos(b)*o,j,Math.sin(b)*o),$.rotation.y=-b,$},U=i(1,.6,w+t*2.5,.34,1.4),S=i(2,2.5,w+t*.45,.34,1.4);ce(e,1,U),ce(e,2,S);const f=i(0,-1.3,w+t*1.4,.6,.55),h=r(.95,.95,.16,c(0),.62,0,0,40);h.rotation.z=A/2,f.add(h);const M=te([[.7,0,0],[.7,.9,0],[.7,1.2,.5],[.3,1.2,1]],.05,c(0,4870746),12,8);f.add(M),ce(e,0,f);const G=g(-1,{color:9147034,roughness:.4,metalness:.8});e.add(te([[Math.cos(.6)*(o+1.45),w+t*2.5,Math.sin(.6)*(o+1.45)],[Math.cos(.6)*(o+2.4),w+t*2.5,Math.sin(.6)*(o+2.4)],[Math.cos(.6)*(o+3),w+t*2.5-1.2,Math.sin(.6)*(o+3)],[Math.cos(.6)*(o+3),.6,Math.sin(.6)*(o+3)]],.34,G,24,16)),e.add(te([[Math.cos(2.5)*(o+1.45),w+t*.45,Math.sin(2.5)*(o+1.45)],[Math.cos(2.5)*(o+2.4),w+t*.45,Math.sin(2.5)*(o+2.4)],[Math.cos(2.5)*(o+3),w+t*.45-.8,Math.sin(2.5)*(o+3)],[Math.cos(2.5)*(o+3),.6,Math.sin(2.5)*(o+3)]],.34,G,24,16)),e.add(r(.22,.22,1,c(-1,12855324),0,x+1.3,0,24)),e.add(r(.34,.34,.12,c(-1,4870746),0,x+.78,0,24)),e.add(te([[0,x+1.8,0],[0,x+2.4,0],[.9,x+2.7,0],[1.6,x+2.7,0]],.15,G,20,10));const D=new H(new be(o+.02,o+1,64,1,0,A*1.3).rotateX(-A/2),_({map:B(z.checker,4,1),color:9409948,metalness:.6,side:we}));D.position.y=w+t*2,D.rotation.y=1.3,e.add(D);for(let d=0;d<14;d++){const b=1.3+d/13*A*1.3;e.add(r(.035,.035,1,g(-1,{color:14197784}),Math.cos(-b)*(o+1),w+t*2+.5,Math.sin(-b)*(o+1),6))}const R=new X,O=g(-1,{color:9409948,metalness:.7,roughness:.5});for(let d=0;d<34;d++)R.add(r(.03,.03,.55,O,0,d*.3,0,6).rotateZ(A/2));for(const d of[-.27,.27])R.add(r(.035,.035,10.2,O,d,5.1,0,6));for(let d=0;d<8;d++){const b=new H(new ne(.5,.02,6,24,A*1.5),O);b.position.set(0,3+d*1,0),b.rotation.set(0,0,A*.75+A),b.rotation.x=A/2,b.position.z=0,R.add(b)}R.position.set(o*Math.cos(-2.2),1,o*Math.sin(-2.2)+0),R.position.x+=Math.cos(-2.2)*.4,R.position.z+=Math.sin(-2.2)*.4,R.rotation.y=2.2+A/2*0,R.rotation.y=2.2+A,ce(e,-1,R);for(const d of[-1,1])e.add(v(.25,3.6,.25,g(-1,{color:3817800}),Math.cos(.6)*(o+3.4)+d*0+0,1.8,Math.sin(.6)*(o+3.4)+d*1));return e.add(r(.22,.22,1.4,g(-1,{color:3107760}),-4,.7,3,20)),e.add(v(1.2,1.5,.6,g(-1,{color:7041144}),-4.4,.75,-3)),e}class Ce extends H{constructor(){const o=Ce.SkyShader,t=new Pe({name:o.name,uniforms:Me.clone(o.uniforms),vertexShader:o.vertexShader,fragmentShader:o.fragmentShader,side:et,depthWrite:!1});super(new We(1,1,1),t),this.isSky=!0}}Ce.SkyShader={name:"SkyShader",uniforms:{turbidity:{value:2},rayleigh:{value:1},mieCoefficient:{value:.005},mieDirectionalG:{value:.8},sunPosition:{value:new oe},up:{value:new oe(0,1,0)}},vertexShader:`
		uniform vec3 sunPosition;
		uniform float rayleigh;
		uniform float turbidity;
		uniform float mieCoefficient;
		uniform vec3 up;

		varying vec3 vWorldPosition;
		varying vec3 vSunDirection;
		varying float vSunfade;
		varying vec3 vBetaR;
		varying vec3 vBetaM;
		varying float vSunE;

		// constants for atmospheric scattering
		const float e = 2.71828182845904523536028747135266249775724709369995957;
		const float pi = 3.141592653589793238462643383279502884197169;

		// wavelength of used primaries, according to preetham
		const vec3 lambda = vec3( 680E-9, 550E-9, 450E-9 );
		// this pre-calculation replaces older TotalRayleigh(vec3 lambda) function:
		// (8.0 * pow(pi, 3.0) * pow(pow(n, 2.0) - 1.0, 2.0) * (6.0 + 3.0 * pn)) / (3.0 * N * pow(lambda, vec3(4.0)) * (6.0 - 7.0 * pn))
		const vec3 totalRayleigh = vec3( 5.804542996261093E-6, 1.3562911419845635E-5, 3.0265902468824876E-5 );

		// mie stuff
		// K coefficient for the primaries
		const float v = 4.0;
		const vec3 K = vec3( 0.686, 0.678, 0.666 );
		// MieConst = pi * pow( ( 2.0 * pi ) / lambda, vec3( v - 2.0 ) ) * K
		const vec3 MieConst = vec3( 1.8399918514433978E14, 2.7798023919660528E14, 4.0790479543861094E14 );

		// earth shadow hack
		// cutoffAngle = pi / 1.95;
		const float cutoffAngle = 1.6110731556870734;
		const float steepness = 1.5;
		const float EE = 1000.0;

		float sunIntensity( float zenithAngleCos ) {
			zenithAngleCos = clamp( zenithAngleCos, -1.0, 1.0 );
			return EE * max( 0.0, 1.0 - pow( e, -( ( cutoffAngle - acos( zenithAngleCos ) ) / steepness ) ) );
		}

		vec3 totalMie( float T ) {
			float c = ( 0.2 * T ) * 10E-18;
			return 0.434 * c * MieConst;
		}

		void main() {

			vec4 worldPosition = modelMatrix * vec4( position, 1.0 );
			vWorldPosition = worldPosition.xyz;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			gl_Position.z = gl_Position.w; // set z to camera.far

			vSunDirection = normalize( sunPosition );

			vSunE = sunIntensity( dot( vSunDirection, up ) );

			vSunfade = 1.0 - clamp( 1.0 - exp( ( sunPosition.y / 450000.0 ) ), 0.0, 1.0 );

			float rayleighCoefficient = rayleigh - ( 1.0 * ( 1.0 - vSunfade ) );

			// extinction (absorption + out scattering)
			// rayleigh coefficients
			vBetaR = totalRayleigh * rayleighCoefficient;

			// mie coefficients
			vBetaM = totalMie( turbidity ) * mieCoefficient;

		}`,fragmentShader:`
		varying vec3 vWorldPosition;
		varying vec3 vSunDirection;
		varying float vSunfade;
		varying vec3 vBetaR;
		varying vec3 vBetaM;
		varying float vSunE;

		uniform float mieDirectionalG;
		uniform vec3 up;

		// constants for atmospheric scattering
		const float pi = 3.141592653589793238462643383279502884197169;

		const float n = 1.0003; // refractive index of air
		const float N = 2.545E25; // number of molecules per unit volume for air at 288.15K and 1013mb (sea level -45 celsius)

		// optical length at zenith for molecules
		const float rayleighZenithLength = 8.4E3;
		const float mieZenithLength = 1.25E3;
		// 66 arc seconds -> degrees, and the cosine of that
		const float sunAngularDiameterCos = 0.999956676946448443553574619906976478926848692873900859324;

		// 3.0 / ( 16.0 * pi )
		const float THREE_OVER_SIXTEENPI = 0.05968310365946075;
		// 1.0 / ( 4.0 * pi )
		const float ONE_OVER_FOURPI = 0.07957747154594767;

		float rayleighPhase( float cosTheta ) {
			return THREE_OVER_SIXTEENPI * ( 1.0 + pow( cosTheta, 2.0 ) );
		}

		float hgPhase( float cosTheta, float g ) {
			float g2 = pow( g, 2.0 );
			float inverse = 1.0 / pow( 1.0 - 2.0 * g * cosTheta + g2, 1.5 );
			return ONE_OVER_FOURPI * ( ( 1.0 - g2 ) * inverse );
		}

		void main() {

			vec3 direction = normalize( vWorldPosition - cameraPosition );

			// optical length
			// cutoff angle at 90 to avoid singularity in next formula.
			float zenithAngle = acos( max( 0.0, dot( up, direction ) ) );
			float inverse = 1.0 / ( cos( zenithAngle ) + 0.15 * pow( 93.885 - ( ( zenithAngle * 180.0 ) / pi ), -1.253 ) );
			float sR = rayleighZenithLength * inverse;
			float sM = mieZenithLength * inverse;

			// combined extinction factor
			vec3 Fex = exp( -( vBetaR * sR + vBetaM * sM ) );

			// in scattering
			float cosTheta = dot( direction, vSunDirection );

			float rPhase = rayleighPhase( cosTheta * 0.5 + 0.5 );
			vec3 betaRTheta = vBetaR * rPhase;

			float mPhase = hgPhase( cosTheta, mieDirectionalG );
			vec3 betaMTheta = vBetaM * mPhase;

			vec3 Lin = pow( vSunE * ( ( betaRTheta + betaMTheta ) / ( vBetaR + vBetaM ) ) * ( 1.0 - Fex ), vec3( 1.5 ) );
			Lin *= mix( vec3( 1.0 ), pow( vSunE * ( ( betaRTheta + betaMTheta ) / ( vBetaR + vBetaM ) ) * Fex, vec3( 1.0 / 2.0 ) ), clamp( pow( 1.0 - dot( up, vSunDirection ), 5.0 ), 0.0, 1.0 ) );

			// nightsky
			float theta = acos( direction.y ); // elevation --> y-axis, [-pi/2, pi/2]
			float phi = atan( direction.z, direction.x ); // azimuth --> x-axis [-pi/2, pi/2]
			vec2 uv = vec2( phi, theta ) / vec2( 2.0 * pi, pi ) + vec2( 0.5, 0.0 );
			vec3 L0 = vec3( 0.1 ) * Fex;

			// composition + solar disc
			float sundisk = smoothstep( sunAngularDiameterCos, sunAngularDiameterCos + 0.00002, cosTheta );
			L0 += ( vSunE * 19000.0 * Fex ) * sundisk;

			vec3 texColor = ( Lin + L0 ) * 0.04 + vec3( 0.0, 0.0003, 0.00075 );

			vec3 retColor = pow( texColor, vec3( 1.0 / ( 1.2 + ( 1.2 * vSunfade ) ) ) );

			gl_FragColor = vec4( retColor, 1.0 );

			#include <tonemapping_fragment>
			#include <colorspace_fragment>

		}`};class zt extends H{constructor(o,t={}){super(o),this.isWater=!0;const c=this,w=t.textureWidth!==void 0?t.textureWidth:512,x=t.textureHeight!==void 0?t.textureHeight:512,P=t.clipBias!==void 0?t.clipBias:0,E=t.alpha!==void 0?t.alpha:1,T=t.time!==void 0?t.time:0,a=t.waterNormals!==void 0?t.waterNormals:null,i=t.sunDirection!==void 0?t.sunDirection:new oe(.70707,.70707,0),U=new fe(t.sunColor!==void 0?t.sunColor:16777215),S=new fe(t.waterColor!==void 0?t.waterColor:8355711),f=t.eye!==void 0?t.eye:new oe(0,0,0),h=t.distortionScale!==void 0?t.distortionScale:20,M=t.side!==void 0?t.side:tt,G=t.fog!==void 0?t.fog:!1,D=new ot,R=new oe,O=new oe,d=new oe,b=new Se,j=new oe(0,0,-1),F=new Re,Q=new oe,J=new oe,$=new Re,C=new Se,N=new Oe,Z=new Te(w,x),q={name:"MirrorShader",uniforms:Me.merge([Fe.fog,Fe.lights,{normalSampler:{value:null},mirrorSampler:{value:null},alpha:{value:1},time:{value:0},size:{value:1},distortionScale:{value:20},textureMatrix:{value:new Se},sunColor:{value:new fe(8355711)},sunDirection:{value:new oe(.70707,.70707,0)},eye:{value:new oe},waterColor:{value:new fe(5592405)}}]),vertexShader:`
				uniform mat4 textureMatrix;
				uniform float time;

				varying vec4 mirrorCoord;
				varying vec4 worldPosition;

				#include <common>
				#include <fog_pars_vertex>
				#include <shadowmap_pars_vertex>
				#include <logdepthbuf_pars_vertex>

				void main() {
					mirrorCoord = modelMatrix * vec4( position, 1.0 );
					worldPosition = mirrorCoord.xyzw;
					mirrorCoord = textureMatrix * mirrorCoord;
					vec4 mvPosition =  modelViewMatrix * vec4( position, 1.0 );
					gl_Position = projectionMatrix * mvPosition;

				#include <beginnormal_vertex>
				#include <defaultnormal_vertex>
				#include <logdepthbuf_vertex>
				#include <fog_vertex>
				#include <shadowmap_vertex>
			}`,fragmentShader:`
				uniform sampler2D mirrorSampler;
				uniform float alpha;
				uniform float time;
				uniform float size;
				uniform float distortionScale;
				uniform sampler2D normalSampler;
				uniform vec3 sunColor;
				uniform vec3 sunDirection;
				uniform vec3 eye;
				uniform vec3 waterColor;

				varying vec4 mirrorCoord;
				varying vec4 worldPosition;

				vec4 getNoise( vec2 uv ) {
					vec2 uv0 = ( uv / 103.0 ) + vec2(time / 17.0, time / 29.0);
					vec2 uv1 = uv / 107.0-vec2( time / -19.0, time / 31.0 );
					vec2 uv2 = uv / vec2( 8907.0, 9803.0 ) + vec2( time / 101.0, time / 97.0 );
					vec2 uv3 = uv / vec2( 1091.0, 1027.0 ) - vec2( time / 109.0, time / -113.0 );
					vec4 noise = texture2D( normalSampler, uv0 ) +
						texture2D( normalSampler, uv1 ) +
						texture2D( normalSampler, uv2 ) +
						texture2D( normalSampler, uv3 );
					return noise * 0.5 - 1.0;
				}

				void sunLight( const vec3 surfaceNormal, const vec3 eyeDirection, float shiny, float spec, float diffuse, inout vec3 diffuseColor, inout vec3 specularColor ) {
					vec3 reflection = normalize( reflect( -sunDirection, surfaceNormal ) );
					float direction = max( 0.0, dot( eyeDirection, reflection ) );
					specularColor += pow( direction, shiny ) * sunColor * spec;
					diffuseColor += max( dot( sunDirection, surfaceNormal ), 0.0 ) * sunColor * diffuse;
				}

				#include <common>
				#include <packing>
				#include <bsdfs>
				#include <fog_pars_fragment>
				#include <logdepthbuf_pars_fragment>
				#include <lights_pars_begin>
				#include <shadowmap_pars_fragment>
				#include <shadowmask_pars_fragment>

				void main() {

					#include <logdepthbuf_fragment>
					vec4 noise = getNoise( worldPosition.xz * size );
					vec3 surfaceNormal = normalize( noise.xzy * vec3( 1.5, 1.0, 1.5 ) );

					vec3 diffuseLight = vec3(0.0);
					vec3 specularLight = vec3(0.0);

					vec3 worldToEye = eye-worldPosition.xyz;
					vec3 eyeDirection = normalize( worldToEye );
					sunLight( surfaceNormal, eyeDirection, 100.0, 2.0, 0.5, diffuseLight, specularLight );

					float distance = length(worldToEye);

					vec2 distortion = surfaceNormal.xz * ( 0.001 + 1.0 / distance ) * distortionScale;
					vec3 reflectionSample = vec3( texture2D( mirrorSampler, mirrorCoord.xy / mirrorCoord.w + distortion ) );

					float theta = max( dot( eyeDirection, surfaceNormal ), 0.0 );
					float rf0 = 0.3;
					float reflectance = rf0 + ( 1.0 - rf0 ) * pow( ( 1.0 - theta ), 5.0 );
					vec3 scatter = max( 0.0, dot( surfaceNormal, eyeDirection ) ) * waterColor;
					vec3 albedo = mix( ( sunColor * diffuseLight * 0.3 + scatter ) * getShadowMask(), ( vec3( 0.1 ) + reflectionSample * 0.9 + reflectionSample * specularLight ), reflectance);
					vec3 outgoingLight = albedo;
					gl_FragColor = vec4( outgoingLight, alpha );

					#include <tonemapping_fragment>
					#include <colorspace_fragment>
					#include <fog_fragment>	
				}`},V=new Pe({name:q.name,uniforms:Me.clone(q.uniforms),vertexShader:q.vertexShader,fragmentShader:q.fragmentShader,lights:!0,side:M,fog:G});V.uniforms.mirrorSampler.value=Z.texture,V.uniforms.textureMatrix.value=C,V.uniforms.alpha.value=E,V.uniforms.time.value=T,V.uniforms.normalSampler.value=a,V.uniforms.sunColor.value=U,V.uniforms.waterColor.value=S,V.uniforms.sunDirection.value=i,V.uniforms.distortionScale.value=h,V.uniforms.eye.value=f,c.material=V,c.onBeforeRender=function(K,ie,s){if(O.setFromMatrixPosition(c.matrixWorld),d.setFromMatrixPosition(s.matrixWorld),b.extractRotation(c.matrixWorld),R.set(0,0,1),R.applyMatrix4(b),Q.subVectors(O,d),Q.dot(R)>0)return;Q.reflect(R).negate(),Q.add(O),b.extractRotation(s.matrixWorld),j.set(0,0,-1),j.applyMatrix4(b),j.add(d),J.subVectors(O,j),J.reflect(R).negate(),J.add(O),N.position.copy(Q),N.up.set(0,1,0),N.up.applyMatrix4(b),N.up.reflect(R),N.lookAt(J),N.far=s.far,N.updateMatrixWorld(),N.projectionMatrix.copy(s.projectionMatrix),C.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),C.multiply(N.projectionMatrix),C.multiply(N.matrixWorldInverse),D.setFromNormalAndCoplanarPoint(R,O),D.applyMatrix4(N.matrixWorldInverse),F.set(D.normal.x,D.normal.y,D.normal.z,D.constant);const n=N.projectionMatrix;$.x=(Math.sign(F.x)+n.elements[8])/n.elements[0],$.y=(Math.sign(F.y)+n.elements[9])/n.elements[5],$.z=-1,$.w=(1+n.elements[10])/n.elements[14],F.multiplyScalar(2/F.dot($)),n.elements[2]=F.x,n.elements[6]=F.y,n.elements[10]=F.z+1-P,n.elements[14]=F.w,f.setFromMatrixPosition(s.matrixWorld);const u=K.getRenderTarget(),l=K.xr.enabled,y=K.shadowMap.autoUpdate;c.visible=!1,K.xr.enabled=!1,K.shadowMap.autoUpdate=!1,K.setRenderTarget(Z),K.state.buffers.depth.setMask(!0),K.autoClear===!1&&K.clear(),K.render(ie,N),c.visible=!0,K.xr.enabled=l,K.shadowMap.autoUpdate=y,K.setRenderTarget(u);const k=s.viewport;k!==void 0&&K.state.viewport(k)}}}const ye={defines:{DEPTH_PACKING:1,PERSPECTIVE_CAMERA:1},uniforms:{tColor:{value:null},tDepth:{value:null},focus:{value:1},aspect:{value:1},aperture:{value:.025},maxblur:{value:.01},nearClip:{value:1},farClip:{value:1e3}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		#include <common>

		varying vec2 vUv;

		uniform sampler2D tColor;
		uniform sampler2D tDepth;

		uniform float maxblur; // max blur amount
		uniform float aperture; // aperture - bigger values for shallower depth of field

		uniform float nearClip;
		uniform float farClip;

		uniform float focus;
		uniform float aspect;

		#include <packing>

		float getDepth( const in vec2 screenPosition ) {
			#if DEPTH_PACKING == 1
			return unpackRGBAToDepth( texture2D( tDepth, screenPosition ) );
			#else
			return texture2D( tDepth, screenPosition ).x;
			#endif
		}

		float getViewZ( const in float depth ) {
			#if PERSPECTIVE_CAMERA == 1
			return perspectiveDepthToViewZ( depth, nearClip, farClip );
			#else
			return orthographicDepthToViewZ( depth, nearClip, farClip );
			#endif
		}


		void main() {

			vec2 aspectcorrect = vec2( 1.0, aspect );

			float viewZ = getViewZ( getDepth( vUv ) );

			float factor = ( focus + viewZ ); // viewZ is <= 0, so this is a difference equation

			vec2 dofblur = vec2 ( clamp( factor * aperture, -maxblur, maxblur ) );

			vec2 dofblur9 = dofblur * 0.9;
			vec2 dofblur7 = dofblur * 0.7;
			vec2 dofblur4 = dofblur * 0.4;

			vec4 col = vec4( 0.0 );

			col += texture2D( tColor, vUv.xy );
			col += texture2D( tColor, vUv.xy + ( vec2(  0.0,   0.4  ) * aspectcorrect ) * dofblur );
			col += texture2D( tColor, vUv.xy + ( vec2(  0.15,  0.37 ) * aspectcorrect ) * dofblur );
			col += texture2D( tColor, vUv.xy + ( vec2(  0.29,  0.29 ) * aspectcorrect ) * dofblur );
			col += texture2D( tColor, vUv.xy + ( vec2( -0.37,  0.15 ) * aspectcorrect ) * dofblur );
			col += texture2D( tColor, vUv.xy + ( vec2(  0.40,  0.0  ) * aspectcorrect ) * dofblur );
			col += texture2D( tColor, vUv.xy + ( vec2(  0.37, -0.15 ) * aspectcorrect ) * dofblur );
			col += texture2D( tColor, vUv.xy + ( vec2(  0.29, -0.29 ) * aspectcorrect ) * dofblur );
			col += texture2D( tColor, vUv.xy + ( vec2( -0.15, -0.37 ) * aspectcorrect ) * dofblur );
			col += texture2D( tColor, vUv.xy + ( vec2(  0.0,  -0.4  ) * aspectcorrect ) * dofblur );
			col += texture2D( tColor, vUv.xy + ( vec2( -0.15,  0.37 ) * aspectcorrect ) * dofblur );
			col += texture2D( tColor, vUv.xy + ( vec2( -0.29,  0.29 ) * aspectcorrect ) * dofblur );
			col += texture2D( tColor, vUv.xy + ( vec2(  0.37,  0.15 ) * aspectcorrect ) * dofblur );
			col += texture2D( tColor, vUv.xy + ( vec2( -0.4,   0.0  ) * aspectcorrect ) * dofblur );
			col += texture2D( tColor, vUv.xy + ( vec2( -0.37, -0.15 ) * aspectcorrect ) * dofblur );
			col += texture2D( tColor, vUv.xy + ( vec2( -0.29, -0.29 ) * aspectcorrect ) * dofblur );
			col += texture2D( tColor, vUv.xy + ( vec2(  0.15, -0.37 ) * aspectcorrect ) * dofblur );

			col += texture2D( tColor, vUv.xy + ( vec2(  0.15,  0.37 ) * aspectcorrect ) * dofblur9 );
			col += texture2D( tColor, vUv.xy + ( vec2( -0.37,  0.15 ) * aspectcorrect ) * dofblur9 );
			col += texture2D( tColor, vUv.xy + ( vec2(  0.37, -0.15 ) * aspectcorrect ) * dofblur9 );
			col += texture2D( tColor, vUv.xy + ( vec2( -0.15, -0.37 ) * aspectcorrect ) * dofblur9 );
			col += texture2D( tColor, vUv.xy + ( vec2( -0.15,  0.37 ) * aspectcorrect ) * dofblur9 );
			col += texture2D( tColor, vUv.xy + ( vec2(  0.37,  0.15 ) * aspectcorrect ) * dofblur9 );
			col += texture2D( tColor, vUv.xy + ( vec2( -0.37, -0.15 ) * aspectcorrect ) * dofblur9 );
			col += texture2D( tColor, vUv.xy + ( vec2(  0.15, -0.37 ) * aspectcorrect ) * dofblur9 );

			col += texture2D( tColor, vUv.xy + ( vec2(  0.29,  0.29 ) * aspectcorrect ) * dofblur7 );
			col += texture2D( tColor, vUv.xy + ( vec2(  0.40,  0.0  ) * aspectcorrect ) * dofblur7 );
			col += texture2D( tColor, vUv.xy + ( vec2(  0.29, -0.29 ) * aspectcorrect ) * dofblur7 );
			col += texture2D( tColor, vUv.xy + ( vec2(  0.0,  -0.4  ) * aspectcorrect ) * dofblur7 );
			col += texture2D( tColor, vUv.xy + ( vec2( -0.29,  0.29 ) * aspectcorrect ) * dofblur7 );
			col += texture2D( tColor, vUv.xy + ( vec2( -0.4,   0.0  ) * aspectcorrect ) * dofblur7 );
			col += texture2D( tColor, vUv.xy + ( vec2( -0.29, -0.29 ) * aspectcorrect ) * dofblur7 );
			col += texture2D( tColor, vUv.xy + ( vec2(  0.0,   0.4  ) * aspectcorrect ) * dofblur7 );

			col += texture2D( tColor, vUv.xy + ( vec2(  0.29,  0.29 ) * aspectcorrect ) * dofblur4 );
			col += texture2D( tColor, vUv.xy + ( vec2(  0.4,   0.0  ) * aspectcorrect ) * dofblur4 );
			col += texture2D( tColor, vUv.xy + ( vec2(  0.29, -0.29 ) * aspectcorrect ) * dofblur4 );
			col += texture2D( tColor, vUv.xy + ( vec2(  0.0,  -0.4  ) * aspectcorrect ) * dofblur4 );
			col += texture2D( tColor, vUv.xy + ( vec2( -0.29,  0.29 ) * aspectcorrect ) * dofblur4 );
			col += texture2D( tColor, vUv.xy + ( vec2( -0.4,   0.0  ) * aspectcorrect ) * dofblur4 );
			col += texture2D( tColor, vUv.xy + ( vec2( -0.29, -0.29 ) * aspectcorrect ) * dofblur4 );
			col += texture2D( tColor, vUv.xy + ( vec2(  0.0,   0.4  ) * aspectcorrect ) * dofblur4 );

			gl_FragColor = col / 41.0;
			gl_FragColor.a = 1.0;

		}`};class _t extends pt{constructor(o,t,c){super(),this.scene=o,this.camera=t;const w=c.focus!==void 0?c.focus:1,x=c.aperture!==void 0?c.aperture:.025,P=c.maxblur!==void 0?c.maxblur:1;this._renderTargetDepth=new Te(1,1,{minFilter:Le,magFilter:Le,type:Ze}),this._renderTargetDepth.texture.name="BokehPass.depth",this._materialDepth=new at,this._materialDepth.depthPacking=st,this._materialDepth.blending=rt;const E=Me.clone(ye.uniforms);E.tDepth.value=this._renderTargetDepth.texture,E.focus.value=w,E.aspect.value=t.aspect,E.aperture.value=x,E.maxblur.value=P,E.nearClip.value=t.near,E.farClip.value=t.far,this.materialBokeh=new Pe({defines:Object.assign({},ye.defines),uniforms:E,vertexShader:ye.vertexShader,fragmentShader:ye.fragmentShader}),this.uniforms=E,this._fsQuad=new vt(this.materialBokeh),this._oldClearColor=new fe}render(o,t,c){this.scene.overrideMaterial=this._materialDepth,o.getClearColor(this._oldClearColor);const w=o.getClearAlpha(),x=o.autoClear;o.autoClear=!1,o.setClearColor(16777215),o.setClearAlpha(1),o.setRenderTarget(this._renderTargetDepth),o.clear(),o.render(this.scene,this.camera),this.uniforms.tColor.value=c.texture,this.uniforms.nearClip.value=this.camera.near,this.uniforms.farClip.value=this.camera.far,this.renderToScreen?(o.setRenderTarget(null),this._fsQuad.render(o)):(o.setRenderTarget(t),o.clear(),this._fsQuad.render(o)),this.scene.overrideMaterial=null,o.setClearColor(this._oldClearColor),o.setClearAlpha(w),o.autoClear=x}setSize(o,t){this.materialBokeh.uniforms.aspect.value=o/t,this._renderTargetDepth.setSize(o,t)}dispose(){this._renderTargetDepth.dispose(),this._materialDepth.dispose(),this.materialBokeh.dispose(),this._fsQuad.dispose()}}const Ut={pipeline:Mt,bridge:Ct,engine:St,tank:Dt,turbine:kt,dam:Pt,vessel:Tt};function Lt(e,o){const t={labels:!0,id:"pipeline",years:10,dof:!0,shadows:!0,auto:!1,quality:"high",model:null,water:null,sel:-1,rustOn:!0};Object.assign(t,o.init||{});const c=new nt({canvas:e,antialias:!0,powerPreference:"high-performance"});c.toneMapping=ct,c.toneMappingExposure=.85,c.shadowMap.enabled=!0,c.shadowMap.type=it;const w=new Ie,x=new Oe(40,1,.1,3e3),P=new gt(x,e);P.enableDamping=!0,P.dampingFactor=.07,P.maxPolarAngle=1.52;const E=new lt(c),T=new oe().setFromSphericalCoords(1,Ne.degToRad(56),Ne.degToRad(150)),a=()=>{const m=new Ce;m.scale.setScalar(1500);const p=m.material.uniforms;return p.turbidity.value=4,p.rayleigh.value=1.6,p.mieCoefficient.value=.004,p.mieDirectionalG.value=.85,p.sunPosition.value.copy(T),m},i=a(),U=new Ie;U.add(a());const S=E.fromScene(U,0,.1,2e3).texture,f=E.fromScene(new bt,.04).texture,h=new Ge(16773596,3.2);h.castShadow=!0,w.add(h,h.target);const M=new dt(12374766,3813408,.35);w.add(M);const G=new Ge(10205152,.5);G.position.set(-30,20,-20),w.add(G);let D=null,R=null;function O(){const m=e.clientWidth,p=e.clientHeight;c.setPixelRatio(t.quality==="high"?Math.min(devicePixelRatio,2):1),c.setSize(m,p,!1),x.aspect=m/p,x.updateProjectionMatrix(),D&&(D.setPixelRatio(c.getPixelRatio()),D.setSize(m,p))}function d(){const m=e.clientWidth,p=e.clientHeight,I=new Te(m,p,{type:Ze,samples:4});D=new wt(c,I),D.addPass(new xt(w,x)),R=new _t(w,x,{focus:20,aperture:6e-5,maxblur:.012}),D.addPass(R),D.addPass(new yt),O()}function b(m){h.shadow.mapSize.set(t.quality==="high"?4096:1536,t.quality==="high"?4096:1536);const p=h.shadow.camera;p.left=-m,p.right=m,p.top=m,p.bottom=-m,p.near=1,p.far=400,p.updateProjectionMatrix(),h.shadow.bias=-4e-4,h.shadow.normalBias=.04,h.shadow.map&&(h.shadow.map.dispose(),h.shadow.map=null)}function j(m){m.traverse(p=>{var Y,le;(le=(Y=p.geometry)==null?void 0:Y.dispose)==null||le.call(Y),(Array.isArray(p.material)?p.material:p.material?[p.material]:[]).forEach(se=>{var re;return(re=se.dispose)==null?void 0:re.call(se)})})}function F(){t.model&&(w.remove(t.model.root),j(t.model.root)),t.water&&(w.remove(t.water),j(t.water),t.water=null)}function Q(m){F(),t.id=m;const p=Ut[m]();t.model=p,w.add(p.root);const I=!!p.indoor;if(w.environment=I?f:S,w.environmentIntensity=I?.9:.55,i.visible=!I,I?w.remove(i):w.add(i),w.background=I?new fe(1382428):null,w.fog=I?new ut(1382428,25,70):new ft(12175834,m==="dam"||m==="turbine"?.0042:m==="pipeline"?.0028:.0075),M.intensity=I?.1:.35,h.intensity=I?2.2:3.2,h.color.set(I?16770760:16773596),h.position.copy(T).multiplyScalar(120),I&&h.position.set(12,22,14),h.target.position.set(0,0,0),b(p.shadow),p.water){const Y=p.water,le=new ht(Y.size,Y.only?Y.size/2:Y.size),se=new zt(le,{textureWidth:512,textureHeight:512,waterNormals:z.water,sunDirection:T.clone(),sunColor:16773596,waterColor:m==="dam"?998218:2574908,distortionScale:2.2,fog:!0,alpha:.96});se.rotation.x=-Math.PI/2,se.position.set(0,Y.y,Y.only?-Y.size/4-6:0),se.material.uniforms.size.value=6,w.add(se),t.water=se}x.position.set(...p.cam.p),P.target.set(...p.cam.t),P.minDistance=3,P.maxDistance=m==="dam"||m==="turbine"||m==="bridge"?160:70,P.update(),t.sel=-1,o.onModel(p,m),$()}function J(m){if(m.series&&m.series.length>1){const p=Math.min(m.series.length-1,t.years/15*(m.series.length-1)),I=Math.floor(p),Y=Math.min(m.series.length-1,I+1);return m.series[I]+(m.series[Y]-m.series[I])*(p-I)}return m.risk0+(m.risk15-m.risk0)*(t.years/15)}function $(){t.model&&(t.model.parts.forEach((m,p)=>{Ue[p].value=t.rustOn?Math.min(1,Math.pow(J(m)/100,.85)*1.05):0}),c.shadowMap.enabled=t.shadows,t.model.labels.visible=t.labels,o.onRisk(t.model.parts.map((m,p)=>({name:m.name,risk:J(m),rust:Ue[p].value}))))}function C(m){const p=new mt;t.model.parts[m].objs.forEach(le=>p.expandByObject(le));const I=p.getCenter(new oe),Y=p.getSize(new oe);return{c:I,d:Math.max(5,Y.length()*1.5)}}function N(m){t.model&&(m.slice(0,4).forEach((p,I)=>{Object.assign(t.model.parts[I],p)}),o.onModel(t.model,t.id),$())}let Z=null;function q(m){t.sel=m;const{c:p,d:I}=C(m),Y=x.position.clone().sub(P.target).normalize();Z={t:0,p0:x.position.clone(),t0:P.target.clone(),p1:p.clone().add(Y.multiplyScalar(I)),t1:p}}function V(){const m=t.model;Z={t:0,p0:x.position.clone(),t0:P.target.clone(),p1:new oe(...m.cam.p),t1:new oe(...m.cam.t)},t.sel=-1}let K=performance.now(),ie=0,s=0,n=0,u=0;function l(m){if(!y)return;requestAnimationFrame(l);const p=Math.min(.05,(m-K)/1e3);if(K=m,t.hold===1||t.hold===2&&m-u<160)return;if(u=m,Z){Z.t=Math.min(1,Z.t+p/.9);const Y=1-Math.pow(1-Z.t,3);x.position.lerpVectors(Z.p0,Z.p1,Y),P.target.lerpVectors(Z.t0,Z.t1,Y),Z.t>=1&&(Z=null)}if(P.autoRotate=t.auto,P.autoRotateSpeed=.6,P.update(),t.model&&t.model.anim.forEach(Y=>Y(m/1e3,p)),t.water&&(t.water.material.uniforms.time.value+=p*.35),t.dof&&t.quality==="high"){D||d(),R.uniforms.focus.value=x.position.distanceTo(P.target);const Y=R.uniforms.focus.value;R.uniforms.aperture.value=.0011/Math.max(6,Y),D.render()}else c.render(w,x);s++,n+=p,n>.5&&(ie=Math.round(s/n),s=0,n=0,o.onFps(ie))}let y=!0;const k=()=>O();addEventListener("resize",k);const L=typeof ResizeObserver<"u"?new ResizeObserver(()=>O()):null;L==null||L.observe(e),O(),requestAnimationFrame(l);function ee(){var m,p;y=!1,removeEventListener("resize",k),L==null||L.disconnect(),P.dispose(),F();try{S.dispose(),f.dispose(),E.dispose(),(m=D==null?void 0:D.dispose)==null||m.call(D),(p=R==null?void 0:R.dispose)==null||p.call(R)}catch{}c.dispose()}return{select:Q,setParts:N,dispose:ee,set(m,p){var I;t[m]=p,m!=="hold"&&(m==="quality"&&(b(t.model.shadow),D&&((I=D.dispose)==null||I.call(D),D=null),O()),$())},focus:q,home:V,state:t,shot:()=>(c.render(w,x),e.toDataURL("image/png"))}}export{Gt as makeTextures,Lt as start};
