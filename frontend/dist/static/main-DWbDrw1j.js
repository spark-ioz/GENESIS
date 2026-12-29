import{Ctx as ue,rm as v,box as g,plain as A,tex as R,T,cyl as n,tube as ee,boltRing as ie,terrain as Se,fbm as De,lathe as ke,U as Te}from"./core-KFTQdIc0.js";import{makeTextures as It}from"./core-KFTQdIc0.js";import{G as H,M as Z,T as ae,S as re,C as Ue,I as Ye,a as le,R as xe,D as pe,b as Xe,E as qe,c as je,d as Ke,B as Ge,e as $e,O as Qe,f as Je,F as Ae,g as Ee,h as et,U as ye,V as te,i as tt,P as ot,j as Ce,k as Be,l as We,W as Pe,m as Fe,n as at,H as Ze,N as Re,o as st,p as nt,q as rt,r as ct,s as it,A as lt,t as dt,u as Le,v as ut,w as ft,x as Ie,y as ht,z as Ne,J as mt,K as pt,L as vt,Q as gt,X as wt,Y as xt,Z as yt,_ as bt}from"./index-BJC7UT5c.js";const G=Math.PI,oe=e=>(e.rotation.z=G/2,e),fe=e=>(e.rotation.x=G/2,e),he=(e=3,o=2,t=12302254)=>A({color:t,map:R(T.concrete,e,o),bumpMap:R(T.concrete,e,o),bumpScale:1.5,roughness:.93});function Mt(){const e=new ue;e.cam={p:[24,27,33],t:[0,-1.8,0]},e.shadow=70,e.ground="none",[["Branch E-2",1.1,100],["Branch C-2",.2,27],["Branch A-2",.3,23],["Branch F-2",.1,15]].forEach((s,i)=>e.part(i,...s));const o=2.1,t=-1.7,c=[-21,-7,7,21],w=[-12,0,12],x=A({map:R(T.soil,6,1),bumpMap:R(T.bump,6,1),bumpScale:2}),P=A({map:R(T.grass,8,8),bumpMap:R(T.bump,8,8),bumpScale:1.5,roughness:.95}),_=A({color:14270602,map:R(T.gravel,20,4),roughness:1}),z=(s,i={})=>v(-1,{color:s,roughness:.38,metalness:.55,map:T.paint,...i}),a=v(-1,{color:7042176,roughness:.45,metalness:.7}),l=v(-1,{color:2764595,roughness:.5}),B=v(-1,{color:10133928,roughness:.3,metalness:.9});v(-1,{color:12855324,roughness:.45});const S=(s,i)=>{i.traverse(f=>{(f.isMesh||f.isInstancedMesh)&&(f.castShadow=!0,f.receiveShadow=!0,s>=0&&e.parts[s].objs.push(f))}),e.root.add(i)},h=(s,i,f,d,y=3)=>{const r=i-s,u=d-f,E=new H,I=g(r,y,u,x,(s+i)/2,-y/2,(f+d)/2),q=g(r,.14,u,P,(s+i)/2,.03,(f+d)/2);I.material=x,E.add(I,q),S(-1,E)};for(let s=0;s<3;s++)for(let i=0;i<2;i++)h(c[s]+o,c[s+1]-o,w[i]+o,w[i+1]-o);h(-90,c[0]-o-1.4,o,90),h(-90,c[0]-o-1.4,-90,-o),h(c[3]+o+1.4,90,o,90),h(c[3]+o+1.4,90,-90,-o),h(c[0]-o-1.4,c[3]+o+1.4,w[2]+o,90),h(c[0]-o-1.4,c[3]+o+1.4,-90,w[0]-o),e.add(g(200,.5,130,_,0,-2.78,0)),e.add(g(220,.4,220,A({color:2759698,map:R(T.soil,8,8)}),0,-3.3,0));const m=.62,b=.46,L=(s,i,f,d)=>{const y=n(d*1.38,d*1.38,.14,a,s,t,i,40);f==="x"?y.rotation.z=G/2:y.rotation.x=G/2;const r=ie(d*1.2,12,.04,B,.2);r.position.set(s,t,i),f==="x"?r.rotation.z=G/2:r.rotation.x=G/2;const u=new H;return u.add(y,r),u},U=(s,i,f,d,y,r,u=-1,E=null)=>{const I=Math.sign(d-f),q=Math.abs(d-f),Q=Math.max(1,Math.round(q/7)),ge=q/Q,Ve=E||z(r);for(let se=0;se<Q;se++){const _e=f+I*se*ge,He=_e+I*ge,ze=(_e+He)/2,Oe=ge-.1,me=n(y,y,Oe,Ve,0,t,0,44);s==="x"?(me.rotation.z=G/2,me.position.set(ze,t,i)):(me.rotation.x=G/2,me.position.set(i,t,ze)),S(u,me)}const Me=[];for(let se=1;se<Q;se++)Me.push(f+I*se*ge);Me.push(f+I*y*1.9,d-I*y*1.9),Me.forEach(se=>S(-1,L(s==="x"?se:i,s==="x"?i:se,s,y)))};U("x",0,-60,60,m,2781086),[-12,12].forEach(s=>U("x",s,c[0],c[3],b,2781086));const N=[];c.forEach((s,i)=>[[w[0],w[1]],[w[1],w[2]]].forEach(([f,d],y)=>N.push({x:s,a:f,b:d,key:`${i}${y}`})));const M={"1-1":0,"2-1":1,"1-0":2,"3-1":3};N.forEach(s=>{const i=c.indexOf(s.x),f=s.a===w[0]?0:1,d=M[`${i}-${f}`],y=d!==void 0?v(d,{color:2781086,roughness:.45,metalness:.5,map:T.paint,rustScale:3}):null;U("z",s.x,s.a+(s.a===0?m*0:0),s.b,b,2781086,d??-1,y)}),c.forEach(s=>w.forEach(i=>{const f=i===0?m:b,d=new Z(new re(f*1.12,28,20),z(2781086));d.position.set(s,t,i),S(-1,d)}));const p=(s,i,f,d,y=-1,r=2054794)=>{const u=q=>y>=0?v(y,{color:q,roughness:.5,rustScale:4}):z(q),E=new H;E.add(g(d*1.7,d*1.5,d*1.7,u(r),s,t+d*1,i),n(d*.75,d*.75,.35,u(r),s,t+d*1.9,i,28),n(.05,.05,1.15,B,s,t+d*2.4,i,10));const I=new Z(new ae(.42,.05,10,32),u(12855324));I.rotation.x=G/2,I.position.set(s,t+d*2.4+.55,i),E.add(I);for(let q=0;q<4;q++){const Q=n(.03,.03,.84,u(12855324),s,I.position.y,i,6);Q.rotation.z=G/2,Q.rotation.y=q*G/4,E.add(Q)}for(const q of[-1,1])E.add(f==="x"?n(d*1.5,d*1.5,.16,a,s+q*d*1,t,i,36).rotateZ(G/2):n(d*1.5,d*1.5,.16,a,s,t,i+q*d*1,36).rotateX(G/2));S(y,E)};p(-14,0,"x",m),p(14,0,"x",m),p(-35,0,"x",m),p(35,0,"x",m),[-1,1].forEach(s=>{p(-14,12*s,"x",b),p(14,12*s,"x",b)}),p(c[1],6,"z",b,0,11739418),p(c[2],6,"z",b,1),p(c[1],-6,"z",b,2),p(c[3],6,"z",b,3),p(c[0],6,"z",b),p(c[0],-6,"z",b),p(c[2],-6,"z",b),p(c[3],-6,"z",b);const D=(s,i,f,d,y)=>{const r=new H,u=f-s,E=d-i,I=Math.hypot(u,E),q=n(.3,.3,I,y(2781086),(s+f)/2,t,(i+d)/2,24);q.rotation.set(E!==0?G/2:0,0,u!==0?G/2:0),r.add(q);const Q=new Z(new re(.31,18,14),y(2781086));return Q.position.set(f,t,d),r.add(Q),r.add(n(.3,.3,-t+.1,y(2781086),f,t/2+.05,d,24)),r},W=(s,i,f,d=11739418)=>{const y=u=>f>=0?v(f,{color:u,roughness:.5,rustScale:4}):z(u,{roughness:.5}),r=new H;return r.position.set(s,0,i),r.add(n(.5,.5,.14,y(2764595),0,.1,0,28),n(.27,.3,1.5,y(d),0,.85,0,28),n(.3,.3,.12,y(d),0,1.6,0,28),ke([[0,0],[.3,0],[.31,.1],[.22,.3],[0,.34]],y(d)).translateY(1.65),n(.12,.12,.9,y(d),0,1.15,0,20).rotateZ(G/2),n(.15,.15,.16,y(8947848),.5,1.15,0,20).rotateZ(G/2),n(.15,.15,.16,y(8947848),-.5,1.15,0,20).rotateZ(G/2),n(.2,.2,.2,y(8947848),0,1.15,.5,20).rotateX(G/2),n(.09,.09,.15,y(8947848),0,2.15,0)),r},j=(s,i,f)=>{const d=r=>v(f,{color:r,roughness:.5,rustScale:4}),y=new H;return y.position.set(s,0,i),y.add(n(.34,.34,.8,d(3107642),0,.5,0),new Z(new re(.52,28,18,0,G*2,0,G/2),d(3107642)).translateY(.9),n(.12,.12,.5,d(8949398),0,1.65,0,14),new Z(new re(.15,14,10),d(5593696)).translateY(1.95),n(.55,.55,.14,d(2764595),0,.1,0,28)),y},Y=(s,i,f)=>{const d=r=>v(f,{color:r,roughness:.5,rustScale:4}),y=new H;return y.position.set(s,0,i),y.add(n(.3,.3,1.5,d(2781086),0,.8,0),new Z(new ae(.5,.3,16,24,G/2),d(2781086)).translateX(.5).translateY(1.55).rotateZ(G/2),n(.3,.3,1.2,d(2781086),1.1,2.05,0).rotateZ(G/2),n(.52,.52,.16,d(2764595),1.78,2.05,0).rotateZ(G/2),n(.5,.5,.14,d(2764595),0,.1,0,28)),y},J=(s,i,f)=>{const d=r=>v(f,{color:r,roughness:.55,rustScale:4,metalness:.4}),y=new H;return y.position.set(s,0,i),y.add(g(1.7,.5,1.7,he(1,1,12170667),0,.22,0),g(1.2,.12,1.2,d(2303530),0,.52,0),n(.25,.25,.1,d(12107462),0,.62,0,24),n(.08,.08,1,d(2054794),.4,1,0,12),n(.2,.2,.08,A({color:15921906}),.4,1.55,0,24).rotateX(G/2)),y},K=(s,i,f,d,y)=>{const r=E=>s>=0?v(s,{color:E,roughness:.5,rustScale:4}):z(E),u=i+d*3.5;S(s,D(i,f,u,f,r)),S(s,y(u,f,s))};K(0,c[1],6,1,W),K(1,c[2],6,-1,j),K(2,c[1],-6,-1,Y),K(3,c[3],6,-1,J),[[-14,0,1,1],[14,0,-1,-1],[c[0],-6,1,1],[c[2],-6,1,1]].forEach(([s,i,f,d],y)=>{if(i===0){const r=new H,u=Q=>z(Q,{roughness:.5}),E=d*4.6,I=n(.3,.3,4.6,u(2781086),s,t,d*2.3,24);I.rotation.x=G/2,r.add(I);const q=new Z(new re(.31,18,14),u(2781086));q.position.set(s,t,E),r.add(q),r.add(n(.3,.3,-t+.1,u(2781086),s,t/2+.05,E,24)),S(-1,r),S(-1,W(s,E,-1,y%2?14197784:11739418))}else{const r=s+f*3.5;S(-1,D(s,i,r,i,u=>z(u))),S(-1,W(r,i,-1))}});{const s=new H;s.add(g(9,4.4,6,he(3,2,13617597),-42,2.2,-8),g(9.6,.5,6.6,v(-1,{color:7031338,roughness:.7,metalness:.2}),-42,4.65,-8),g(1.6,2.6,.12,v(-1,{color:2846350,roughness:.5,metalness:.4}),-42,1.3,-4.95));for(let d=0;d<4;d++)s.add(g(.9,1.2,.1,l,-45+d*2,3.1,-4.95));s.add(n(.35,.35,3,a,-39.5,5.9,-9,16)),S(-1,s);const i=new H,f=n(.5,.5,7.4,z(2781086),-42,t,-4,30);f.rotation.x=G/2,i.add(f),S(-1,i)}{const s=new H,i=v(-1,{color:14212577,roughness:.5,metalness:.4,map:T.paint});s.add(n(3.6,3.6,7,i,48,3.5,-9,56),new Z(new Ue(3.7,1,56),i).translateX(48).translateY(7.5).translateZ(-9),n(3.9,3.9,.4,he(3,1),48,.2,-9,56));for(let d=0;d<18;d++)s.add(g(.5,.04,.04,v(-1,{color:14197784}),51.6,.6+d*.38,-9));const f=n(.5,.5,6.6,z(2781086),48,t,-5.4,28);f.rotation.x=G/2,s.add(f),s.add(n(.5,.5,4.4,z(2781086),48,t/2+.4,-9,28)),S(-1,s)}const C=A({map:R(T.road,1,1),roughness:.95});C.map.repeat.set(24,1),e.add(g(200,.06,8,C,0,.1,27)),e.add(g(200,.22,.35,he(40,1),0,.15,22.8)),e.add(g(200,.22,.35,he(40,1),0,.15,31.2));for(let s=-60;s<=60;s+=6)e.add(g(2.6,.01,.2,A({color:15921906}),s,.13,27));const k=A({color:4863526,map:R(T.rock,1,3),roughness:1}),$=(s,i,f)=>{const d=new H;d.add(n(.18*f,.28*f,3*f,k,0,1.5*f,0,8));for(let y=0;y<4;y++){const r=new Z(new Ye((1.7-y*.22)*f,2),A({color:new le().setHSL(.27+y*.008,.5,.22+y*.035),roughness:.95}));r.position.set(Math.sin(y*2)*.5*f,(3.4+y*.9)*f,Math.cos(y*2)*.5*f),d.add(r)}d.position.set(s,0,i),S(-1,d)};[[-30,-22,1.4],[-18,-26,1.7],[-4,-24,1.3],[10,-28,1.8],[24,-23,1.4],[36,-26,1.6],[-50,-20,1.5],[60,-22,1.3],[-56,14,1.5],[58,12,1.4],[-34,36,1.5],[0,38,1.7],[30,36,1.4]].forEach(([s,i,f])=>$(s,i,f));const O=(s,i)=>{const f=new H;f.add(n(.12,.3,.7,A({color:16738832,roughness:.6}),0,.35,0,20),n(.17,.17,.05,A({color:16777215}),0,.5,0,20),g(.6,.04,.6,A({color:2236962}),0,.02,0)),f.position.set(s,0,i),S(-1,f)};[[-23.5,-13.5],[-23.5,13.5],[23.5,-13.5],[23.5,13.5],[-3,14.8],[3,-14.8],[-24,2.2],[24,-2.2]].forEach(([s,i])=>O(s,i)),e.add(g(120,.02,.05,A({color:16765952}),0,.9,14.5)),e.add(g(120,.02,.05,A({color:16765952}),0,.9,-14.5)),[[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([s,i])=>e.add(g(1.9,1.5,1.9,he(1,1,11775909),c[s<0?0:3]+s*1.45,-2,i*12.8))),[-28,28].forEach(s=>{const i=m*1.14;e.add(oe(n(i,i,.9,v(-1,{color:1711392,roughness:.85,metalness:.1}),s,t,0,36)));for(let f=0;f<4;f++){const d=f*G/2+G/4;e.add(oe(n(.035,.035,1.5,B,s,t+Math.cos(d)*i*1.35,Math.sin(d)*i*1.35,8)))}e.add(oe(n(m*1.4,m*1.4,.14,a,s-.5,t,0,40))),e.add(oe(n(m*1.4,m*1.4,.14,a,s+.5,t,0,40)))}),[-14,0,14].forEach((s,i)=>{const f=new H;f.add(n(.05,.05,1.3,a,0,.65,0,8),g(.34,.22,.12,A({color:16761856,roughness:.5}),0,1.3,0)),f.position.set(s,0,-15.6),S(-1,f),e.tag2("CP-"+(i+1),s,2.1,-15.6,.55)});const V=A({color:16118244,emissive:16118244,emissiveIntensity:.25,roughness:.5}),X=[],ne=(s,i,f,d,y)=>{for(let r=i;r<f;r+=y){const u=new Z(new Ue(d*.38,d*.9,4),V);u.rotation.z=-G/2,u.position.set(r,t+d+.04,s),u.scale.set(1,1,.45),u.userData={x0:i,x1:f,z:s},e.root.add(u),X.push(u)}};return ne(0,-58,58,m,8),ne(12,-21,21,b,7),ne(-12,-21,21,b,7),e.anim.push((s,i)=>{X.forEach(f=>{f.position.x+=i*2.6,f.position.x>f.userData.x1&&(f.position.x=f.userData.x0)})}),e.tag2("DN600 trunk main",-33,1.6,0,.75),e.tag2("DN400 ring main",-9.5,1.2,12,.7),e.tag2("DN400 ring main",9.5,1.2,-12,.7),e.tag2("PS-1 pump house",-42,6.4,-8,.8),e.tag2("ST-1 storage tank 500 m3",48,9.6,-9,.8),[[-14,0,"V-101"],[14,0,"V-102"],[-35,0,"V-103"],[35,0,"V-104"]].forEach(([s,i,f])=>e.tag2(f,s,1.4,i,.5)),e.tag2("Dismantling joint DJ-1",-28,1.5,0,.5),e.tag2("Dismantling joint DJ-2",28,1.5,0,.5),e.tag2("Branch E-2 isolation valve",c[1],1.2,6,.55,1),e.tag2("Branch C-2",c[2],1.2,6,.5),e.tag2("Branch A-2",c[1],1.2,-6,.5),e.tag2("Branch F-2",c[3],1.2,6,.5),e.tag2("Hydrant H-1",c[1]+3.5,2.7,6,.55),e.tag2("Air valve AV-1",c[2]-3.5,2.7,6,.55),e.tag2("Flushing outlet FO-1",c[1]-3.5,3.2,-6,.55),e.tag2("Meter box MB-1",c[3]-3.5,2,6,.55),e.tag2("Thrust block",c[0]-1.45,.9,-12.8,.45),e}function Ct(){const e=new ue;e.cam={p:[26,12,30],t:[0,3,0]},e.shadow=36,e.ground="none",e.water={y:-5.2,size:400},[["Arch rib · left springing",3.9,19],["Arch rib · right springing",3.9,19],["Arch rib · right quarter",3.1,17],["Left abutment",2.3,17]].forEach((h,m)=>e.part(m,...h));const o=(h,m=3,b=2)=>h>=0?v(h,{color:12302254,map:R(T.concrete,m,b),bumpMap:R(T.concrete,m,b),bumpScale:1.5,roughness:.93,metalness:0,rustScale:2}):A({color:12302254,map:R(T.concrete,m,b),bumpMap:R(T.concrete,m,b),bumpScale:1.5,roughness:.93});A({map:R(T.rock,6,3),bumpMap:R(T.rock,6,3),bumpScale:3,roughness:1});const t=A({map:R(T.grass,14,14),roughness:1}),c=(h,m)=>{const b=Math.abs(h),L=Math.min(1,Math.max(0,(b-17)/11));return-6.2+L*L*(3-2*L)*9.4+(b>22?De(h*.05+4,m*.05+4,8,4)*2.4*Math.min(1,(b-22)/20):0)};e.root.add(Se(320,200,180,c,t));const w=44,x=(h,m=1855342)=>v(h,{color:m,roughness:.45,metalness:.55,rustScale:3}),P=A({map:R(T.road,1,6),roughness:.95});P.map.repeat.set(1,8),e.add(g(w,.35,8.2,P,0,3,0));for(const h of[-1,1]){e.add(g(w,1.2,.5,x(-1,2830648),0,2.2,h*3.6)),e.add(g(w,.5,.9,o(-1,10,1),0,3.25,h*4)),e.add(g(w,.08,.2,x(-1,10791859),0,3.95,h*4));for(let m=-w/2+1;m<w/2;m+=2)e.add(n(.045,.045,.75,x(-1,9344412),m,3.6,h*4,8))}for(let h=-w/2+1.5;h<w/2;h+=3)e.add(g(.25,.5,7.4,x(-1,2830648),h,2.5,0));const _=11,z=w-4,a=h=>[-z/2+z*h,3+_*4*h*(1-h),0],l=[[0,.13,0],[.13,.62,-1],[.62,.88,2],[.88,1,1]];for(const h of[-1,1])for(const[m,b,L]of l){const U=[];for(let p=0;p<=16;p++){const D=m+(b-m)*p/16,W=a(D);U.push([W[0],W[1],h*3.7])}const N=L>=0?x(L,1855342):x(-1),M=ee(U,.42,N,24,12);M.castShadow=!0,M.receiveShadow=!0,e.root.add(M),L>=0&&e.parts[L].objs.push(M)}for(let h=.06;h<.95;h+=.06)for(const m of[-1,1]){const b=a(h);e.add(n(.05,.05,b[1]-3.1,x(-1,10133928),b[0],(b[1]+3.1)/2,m*3.7,8))}for(let h=.15;h<.9;h+=.15){const m=a(h);e.add(g(.28,.28,7.4,x(-1),m[0],m[1],0))}for(const h of[-1,1]){const m=h*z/2;for(const b of[-3.7,3.7])e.add(g(1.8,1,1.6,x(-1,3752008),m,2.3,b))}const B=(h,m)=>{const b=h*(w/2+2.4);[g(5.5,9.5,10,o(m,3,2),b,-1.9,0),g(5,1.4,10.6,o(m,3,1),b,3.2-.3,0),g(2.6,1.4,11,o(m,2,1),b-h*1.5,-6.4,0)].forEach(U=>{e.add(U,m)});for(const U of[-5.2,5.2])e.add(g(5.5,7,.7,o(-1,2,2),b+h*2.2,-2,U*1.15),-1)};B(-1,3),B(1,-1);for(const h of[-1,1])e.add(n(.9,1.2,8.8,o(-1,2,3),h*(w/2-3),-2.4-0,0));for(const h of[-1,1])e.add(g(30,.35,8.2,P,h*(w/2+17),3,0));const S=new H;return e.root.add(S),e}function St(){const e=new ue;e.cam={p:[12,7.2,13.5],t:[-.5,1.6,0]},e.shadow=11,e.ground="none",e.indoor=!0,[["Lube oil system",9.7,92],["Main bearings",17.1,86],["Cylinder 2",6.4,83],["Cylinder 1",3.5,79]].forEach((a,l)=>e.part(l,...a));const o=a=>v(a,{color:2976341,roughness:.42,metalness:.5}),t=(a,l=7239552)=>v(a,{color:l,roughness:.4,metalness:.75}),c=a=>v(a,{color:1382170,roughness:.55,metalness:.6}),w=v(-1,{color:12568012,roughness:.35,metalness:.9}),x=v(-1,{color:11569724,roughness:.35,metalness:.9});v(-1,{color:1053204,roughness:.7,metalness:.1}),e.add(g(15,.2,9,A({map:R(T.checker,22,13),color:11449274,roughness:.45,metalness:.7}),0,-.1,0)),e.add(g(80,.2,60,A({map:R(T.concrete,20,15),color:8027264,roughness:.75}),0,-.25,0)),e.add(g(80,18,.6,A({map:R(T.concrete,14,3),color:7304056,roughness:.9}),0,9,-9)),e.add(g(.6,18,60,A({map:R(T.concrete,14,3),color:7304056,roughness:.9}),-14,9,0));for(const a of[-10,0,10])e.add(g(.6,5,.9,A({color:16777215,emissive:16774109,emissiveIntensity:2.2}),a,13,-8.5));e.add(g(14,.2,3,A({color:16777215,emissive:16774109,emissiveIntensity:1.6}),0,15,0)),e.add(g(13.4,.5,4.6,v(-1,{color:1908772,roughness:.5}),0,.25,0));for(const a of[-2.2,2.2])e.add(g(13.4,.3,.35,v(-1,{color:14197784,roughness:.5}),0,.6,a));for(let a=-6;a<=6;a+=1.5)for(const l of[-2.2,2.2])e.add(n(.12,.12,.16,v(-1,{color:10133928}),a,.78,l,6));e.add(g(7.4,1.5,2.2,o(-1),-.4,1.5,0)),e.add(g(7.4,.35,2.4,t(-1,4870746),-.4,.8,0)),e.add(g(7,.8,2,t(0,3883336),-.4,.38+.1,0),0);for(let a=0;a<2;a++)e.add(n(.38,.38,1.5,t(0,2846350),4.6,1.1,-1.5+a*1),0),e.add(n(.42,.42,.12,t(0,2106924),4.6,1.9,-1.5+a*1),0);e.add(n(.34,.34,1.9,t(0,9277333),4.6,1.15,1.6),0),e.add(oe(n(.3,.3,1.6,t(0,9277333),5,1,1.6)),0),e.add(ee([[4.6,1.9,-1.5],[4.6,2.4,-1],[2.5,2.3,-1.15],[1.5,2,-1.15]],.09,x,20,8),0),e.add(ee([[4.6,.5,1],[4,.45,1.8],[2,.5,1.5],[-.2,.55,1.15]],.1,x,24,8),0),e.add(ee([[-3.5,.95,-1.1],[-1,.8,-1.5],[3,.7,-1.7],[4.6,1,-1.5]],.11,c(0),24,8),0);for(let a=0;a<5;a++){const l=-3.2+a*1.7;e.add(g(.9,.6,2.45,t(1,5923177),l,1,0),1);for(const B of[-1,1])for(const S of[-.3,.3])e.add(n(.05,.05,.5,x,l+S,1.15,B*1.25,8));e.add(fe(n(.18,.18,2.6,t(1,12107462),l,1,0,20)),1)}for(let a=0;a<4;a++){const l=a===0?3:a===1?2:-1,B=-3+a*1.8,S=new H;S.position.set(B,0,0);const h=m=>{S.add(m)};h(n(.62,.66,.9,o(l),0,2.7,0,32)),h(n(.72,.72,.28,t(l,6055020),0,3.28,0,32)),h(g(1.2,.5,1.4,o(l),0,3.7,0)),h(g(1,.18,1.2,t(l,4146765),0,4.05,0));for(const m of[-.4,.4])h(n(.05,.05,.9,t(l,12107462),m,4.45,.2,8)),h(n(.12,.12,.1,x,m,4.95,.2,12));h(oe(n(.07,.07,1.3,t(l,12107462),0,4,-.5,10))),h(fe(n(.16,.16,.8,c(l),0,3.5,1,14))),h(n(.12,.12,.4,t(l,12107462),0,3.5,1.5,14).rotateX(G/2)),S.add(ie(.62,10,.04,x,.12).translateY(3.4)),S.traverse(m=>{(m.isMesh||m.isInstancedMesh)&&(m.castShadow=!0,m.receiveShadow=!0,l>=0&&e.parts[l].objs.push(m))}),e.root.add(S)}e.add(oe(n(.3,.3,6.8,w,-.4,3,-1.4)));for(let a=0;a<4;a++)e.add(n(.17,.17,.8,w,-3+a*1.8,2.7,-1.35));e.add(oe(n(.42,.42,1.1,t(-1,9081241),4.3,3.2,-1.4)));const P=new Z(new ae(.55,.38,20,36),t(-1,7031338));P.position.set(3.4,3.2,-1.4),P.rotation.y=G/2,e.add(P),e.add(oe(n(.5,.5,.9,w,2.6,3.2,-1.4))),e.add(ee([[4.3,3.2,-1.4],[5.2,3.2,-1.4],[5.9,4,-1.4],[5.9,5.6,-1.4]],.34,w,24,14)),e.add(ee([[3.4,3.7,-1.4],[3.4,4.5,-.5],[1.5,4.8,.6],[-1.5,4.8,1.1]],.28,t(-1,4870746),28,12)),e.add(g(6.2,.7,1.1,t(-1,4870746),-.4,4.7,1.4)),e.add(oe(n(1.55,1.55,.55,t(-1,2764339),-4.5,1.7,0,64)));const _=new Z(new ae(1.52,.07,6,80),t(-1,9278619));_.rotation.y=G/2,_.position.set(-4.5,1.7,0),e.add(_),e.add(oe(n(.26,.26,1,t(-1,12107462),-5.3,1.7,0)));const z=oe(n(1.25,1.25,3,v(-1,{color:2969466,roughness:.4,metalness:.55}),-7,1.55,0,48));z.position.set(-6.3,1.55,0),e.add(z);for(let a=0;a<14;a++)e.add(oe(n(1.3,1.3,.06,v(-1,{color:2969466,roughness:.4,metalness:.55}),-7.6+a*.2,1.55,0,48)));e.add(g(1,.9,1.4,v(-1,{color:2106924,roughness:.5}),-6.3,3.1,0)),e.add(ee([[-3,1,2.1],[-1,1.6,2.6],[2,1.2,2.6],[5.8,1,2]],.17,v(-1,{color:12855324,roughness:.5}),24,10)),e.add(ee([[-3,1.3,-2.1],[0,1.2,-2.5],[4,1.1,-2.3]],.17,v(-1,{color:3107760,roughness:.5}),24,10));for(const a of[-2.5,2.5]){const l=fe(n(.3,.3,.1,A({color:15921906,roughness:.3}),a,2.1,2.4,32));e.add(l),e.add(fe(n(.33,.33,.08,x,a,2.1,2.36,32)))}e.add(g(1.4,2.3,.8,v(-1,{color:7041144,roughness:.5}),3.4,1.35,3.6)),e.add(fe(n(.24,.24,.06,A({color:6219424,emissive:3129202,emissiveIntensity:.8}),3.4,2.1,4.03))),e.add(oe(n(.09,.09,7,x,-.4,4.75,-.35,14)));for(let a=0;a<4;a++){const l=-3+a*1.8;for(const B of[-.4,.4])e.add(ee([[l+B*.5,4.75,-.35],[l+B*.5,5.15,-.1],[l+B,5.1,.2]],.035,x,10,6))}e.add(oe(n(.3,.3,1,t(-1,4870746),4.2,4.6,-.3))),e.add(ee([[3.7,4.6,-.3],[3,4.75,-.35]],.09,x,8,8)),e.add(oe(n(.42,.42,2.4,v(-1,{color:3107760,roughness:.45,metalness:.5}),-1.8,5.5,-.9,36))),e.add(g(.1,.8,.12,A({color:13496063,emissive:8964351,emissiveIntensity:.5}),-2.4,5.5,-.5)),e.add(ee([[-1.8,5.1,-.9],[-1.8,4.5,-1],[-1.4,3.6,-1.1]],.13,v(-1,{color:3107760,roughness:.5}),14,10));for(const a of[-2.6,-.8,1,2.8]){e.add(g(1.15,.85,.06,v(-1,{color:3899240,roughness:.4,metalness:.5}),a,1.55,1.13));for(const[l,B]of[[-.5,-.35],[.5,-.35],[-.5,.35],[.5,.35]])e.add(fe(n(.045,.045,.06,x,a+l,1.55+B,1.17,8)))}for(const a of[-5.5,-2,1.5,5])for(const l of[-2.2,2.2])e.add(n(.28,.3,.22,A({color:1381653,roughness:.9}),a,.1,l,20));for(let a=-3.6;a<=3.2;a+=.9)for(const l of[-1.2,1.2])e.add(n(.07,.07,.14,x,a,2.28,l,6));return e.tag("Cylinder head 1",-3,5.6,.2,.6,1),e.tag("Cylinder head 2",-1.2,5.6,.2,.6,1),e.tag("Cylinder head 3",.6,5.6,.2,.6),e.tag("Cylinder head 4",2.4,5.6,.2,.6),e.tag("Turbocharger",3.4,4.7,-1.4,.6),e.tag("Flywheel",-4.5,3.6,0,.6),e.tag("Alternator",-6.3,3.7,0,.6),e.tag("Lube oil filters",4.6,2.7,-1.5,.6,1),e.tag("Oil sump",-.4,-.2,1.2,.55,1),e.tag("Main bearing caps",0,.55,1.5,.55,1),e.tag("Fuel injection rail",-.4,5.4,-.35,.5),e.tag("Coolant header tank",-1.8,6.3,-.9,.55),e.tag("Exhaust manifold (lagged)",-.4,3.7,-1.9,.55),e.tag("Crankcase inspection door",.3,1.6,1.8,.5),e}const F=Math.PI,ve=e=>(e.rotation.z=F/2,e),ce=(e,o,t)=>{t.traverse(c=>{(c.isMesh||c.isInstancedMesh)&&(c.castShadow=!0,c.receiveShadow=!0,o>=0&&e.parts[o].objs.push(c))}),e.root.add(t)},de=(e=3,o=2,t=12302254)=>A({color:t,map:R(T.concrete,e,o),bumpMap:R(T.concrete,e,o),bumpScale:1.5,roughness:.93});function Dt(){const e=new ue;e.cam={p:[19,12,21],t:[0,4.5,0]},e.shadow=26,e.ground="none",[["Shell course 1 (bottom)",20.2,45],["Nozzles and manway",24.6,44],["Roof",9.2,40],["Shell course 3",3.4,26]].forEach((C,k)=>e.part(k,...C));const o=6,t=2.2,c=14277855,w=C=>v(C,{color:c,roughness:.5,metalness:.35,map:R(T.paint,6,1),bumpMap:R(T.bump,6,1),bumpScale:1,rustScale:4}),x=v(-1,{color:9278104,roughness:.45,metalness:.7});e.add(n(19,19,.4,A({map:R(T.gravel,10,10),roughness:1}),0,-.2,0,64)),e.add(g(600,.2,600,A({map:R(T.grass,220,220),roughness:1}),0,-.5,0));const P=new Z(new xe(17,18.6,96).rotateX(-F/2),A({color:0}));P.visible=!1;const _=new Z(new je(18.6,18.6,1.6,96,1,!0),de(14,1));_.material.side=pe,_.position.y=.6,e.add(_),e.add(new Z(new xe(17,18.6,96).rotateX(-F/2),de(12,1)).translateY(1.4)),e.add(n(o+.6,o+.6,.5,de(4,1),0,.05,0,64));for(let C=0;C<5;C++){const k=C===0?0:C===2?3:-1,$=.3+t*C+t/2;if(e.add(n(o,o,t,w(k),0,$,0,96),k),C>0){const O=new Z(new ae(o+.02,.05,6,96),x);O.rotation.x=F/2,O.position.y=.3+t*C,e.add(O)}for(let O=0;O<12;O++){const V=O/12*F*2+C*.4;e.add(g(.07,t,.07,x,Math.cos(V)*(o+.02),$,Math.sin(V)*(o+.02)).rotateY(-V))}}const z=.3+t*5,a=new Z(new ae(o+.45,.13,8,96),v(-1,{color:7107708,roughness:.5,metalness:.7}));a.rotation.x=F/2,a.position.y=z-.4,e.add(a);for(let C=0;C<24;C++){const k=C/24*F*2;e.add(g(.3,.1,.5,x,Math.cos(k)*(o+.25),z-.5,Math.sin(k)*(o+.25)).rotateY(-k))}const l=ke([[o+.1,0],[o*.75,.55],[o*.45,1],[o*.15,1.35],[0,1.45]],v(2,{color:12830667,roughness:.55,metalness:.4,map:R(T.paint,8,2),rustScale:3,side:pe}),96);l.position.y=z,e.add(l,2),e.add(n(.5,.5,.5,v(2,{color:10133928}),0,z+1.6,0,24),2),e.add(new Z(new re(.55,24,12,0,F*2,0,F/2),v(2,{color:10133928})).translateY(z+1.85),2);for(let C=0;C<6;C++){const k=C/6*F*2;e.add(n(.25,.25,.5,v(2,{color:10133928}),Math.cos(k)*o*.55,z+.85,Math.sin(k)*o*.55,16),2)}const B=new Z(new ae(o+.85,.04,6,96),v(-1,{color:14197784}));B.rotation.x=F/2,B.position.y=z+.5,e.add(B);const S=B.clone();S.position.y=z-.05,e.add(S),e.add(new Z(new xe(o+.08,o+.85,96).rotateX(-F/2),A({map:R(T.checker,18,1),color:9409948,metalness:.6,roughness:.5,side:pe})).translateY(z-.45));for(let C=0;C<32;C++){const k=C/32*F*2;e.add(n(.04,.04,1,v(-1,{color:14197784}),Math.cos(k)*(o+.85),z,Math.sin(k)*(o+.85),6))}const h=v(-1,{color:9409948,roughness:.5,metalness:.7}),m=new Ge(.95,.06,.34),b=110,L=new $e(m,h,b),U=new Qe;for(let C=0;C<b;C++){const k=C/b,$=-1.1+k*F*2*1.05,O=o+.75,V=.5+k*(z-1);U.position.set(Math.cos($)*O,V,Math.sin($)*O),U.rotation.set(0,-$,0),U.updateMatrix(),L.setMatrixAt(C,U.matrix)}L.castShadow=!0,e.root.add(L);for(let C=0;C<44;C++){const k=C/44,$=-1.1+k*F*2*1.05,O=o+1.2,V=.5+k*(z-1);e.add(n(.03,.03,1,v(-1,{color:14197784}),Math.cos($)*O,V+.5,Math.sin($)*O,6))}const N=new H,M=v(1,{color:7107708,roughness:.5,metalness:.7,rustScale:4}),p=v(-1,{color:10133928,metalness:.9,roughness:.3}),D=(C,k,$,O)=>{const V=new H;V.add(ve(n($,$,O,M,O/2,0,0,32)),ve(n($*1.55,$*1.55,.16,M,O,0,0,40)));const X=ie($*1.28,12,.045,p,.22);return X.rotation.z=F/2,X.position.x=O,V.add(X),V.position.set(Math.cos(C)*o,k,Math.sin(C)*o),V.rotation.y=-C,N.add(V),V};D(.9,1.3,.38,1.4),D(1.3,2.6,.3,1.2),D(-.5,1,.28,1.2);const W=D(2.3,1.4,.62,.55),j=n(.95,.95,.14,M,.6,0,0,40);j.rotation.z=F/2,W.add(j),N.add(ee([[Math.cos(.9)*(o+1.4),1.3,Math.sin(.9)*(o+1.4)],[Math.cos(.9)*(o+2.5),.8,Math.sin(.9)*(o+2.5)],[Math.cos(.9)*(o+5),.8,Math.sin(.9)*(o+5)]],.38,M,20,16));const Y=Math.cos(.9)*(o+3.6),J=Math.sin(.9)*(o+3.6);N.add(g(.6,.9,.9,M,Y,1.2,J).rotateY(-.9)),N.add(new Z(new ae(.35,.04,8,24),v(1,{color:12855324})).translateX(Y).translateY(1.9).translateZ(J).rotateX(F/2)),ce(e,1,N);for(const C of[o+3,o+6.5])e.add(g(.25,1.6,.25,v(-1,{color:4871520}),Math.cos(.9)*C,.8,Math.sin(.9)*C));e.add(n(.03,.03,8,A({color:16777215}),o+.3,5.1,0,8).translateZ(-.35));const K=new H;for(let C=0;C<20;C++)K.add(g(.5,.04,.04,v(-1,{color:14197784}),0,C*.42,0));return K.position.set(0,.4,-o-.1),ce(e,-1,K),e}function kt(e=9,o=.75){const w=[],x=[],P=[];for(let a=0;a<14;a++){const l=a/14*F*2;P.push([Math.cos(l)*.5+.5,Math.sin(l)*(1-(Math.cos(l)*.5+.5-.3)**2*0)*.12*(Math.cos(l)>-.2?1:.6)+.02*Math.cos(l*1)])}for(let a=0;a<=22;a++){const l=a/22,B=l<.08?o*(.55+l/.08*.45):o*(1-.62*Math.pow((l-.08)/.92,.8)),S=(1-l)*.45,h=l<.1?1.6:1;for(const[m,b]of P){const L=(m-.3)*B,U=b*B*h,N=L*Math.cos(S)-U*Math.sin(S),M=L*Math.sin(S)+U*Math.cos(S);w.push(N,1+l*e,M)}}for(let a=0;a<22;a++)for(let l=0;l<14;l++){const B=a*14+l,S=a*14+(l+1)%14,h=(a+1)*14+l,m=(a+1)*14+(l+1)%14;x.push(B,h,S,S,h,m)}const _=new Je;_.setAttribute("position",new Ae(w,3));const z=[];for(let a=0;a<=22;a++)for(let l=0;l<14;l++)z.push(a/22*3,l/14);return _.setAttribute("uv",new Ae(z,2)),_.setIndex(x),_.computeVertexNormals(),_}function Et(){const e=new ue;e.cam={p:[52,30,70],t:[0,21,0]},e.shadow=42,e.ground="none",[["Blade 2",.7,64],["Blade 3",.6,61],["Yaw drive",.2,55],["Hub and pitch system",.2,54]].forEach((M,p)=>e.part(p,...M));const o=A({map:R(T.grass,40,40),bumpMap:R(T.bump,40,40),bumpScale:2,roughness:1});e.root.add(Se(260,260,120,(M,p)=>{const D=Math.hypot(M,p);return Math.max(0,D-20)*0+De(M*.012+3,p*.012+3,6,4)*9*Math.min(1,Math.max(0,(D-14)/40))-3},o).translateY(-0));const t=32,c=M=>v(M,{color:15132906,roughness:.5,metalness:.3,map:R(T.paint,1,6),rustScale:3});[[0,10.7],[10.7,21.4],[21.4,t]].forEach(([M,p],D)=>{const W=2-M/t*.85,j=2-p/t*.85;if(e.add(n(j,W,p-M,c(-1),0,(M+p)/2,0,64)),D){e.add(n(W+.12,W+.12,.3,v(-1,{color:11581116,roughness:.5,metalness:.7}),0,M,0,64));const Y=ie(W+.05,36,.05,v(-1,{color:8949398,metalness:.9}),.25);Y.position.y=M+.25,e.add(Y)}}),e.add(n(2.4,2.6,.5,de(4,1),0,.25,0,48)),e.add(n(1,1,2.6,A({color:2764595,roughness:.6,metalness:.6}),1.9,1.3,0,12).rotateY(0)),e.root.children.at(-1).visible=!1;const x=g(.1,1.8,.9,v(-1,{color:4871520}),1.95,1.2,0);e.add(x);const P=new H;P.position.y=t;const _=v(2,{color:2830648,roughness:.5,metalness:.7});P.add(n(1.5,1.5,.5,_,0,.25,0,64));const z=ie(1.35,40,.05,v(-1,{color:10133928,metalness:.9}),.3);z.position.y=.5,P.add(z);for(let M=0;M<6;M++){const p=M/6*F*2;P.add(n(.2,.2,.7,v(2,{color:2119834,roughness:.45}),Math.cos(p)*1.25,.85,Math.sin(p)*1.25,20)),P.add(n(.12,.12,.3,_,Math.cos(p)*1.25,.35,Math.sin(p)*1.25,12))}ce(e,2,P);const a=new H;a.position.set(0,t+1.5,0);const l=v(-1,{color:15330285,roughness:.42,metalness:.25,map:R(T.paint,2,1)}),B=new Z(new Ke(1.45,4.4,14,32),l);B.rotation.z=F/2,B.scale.set(1,1,.9),B.position.set(1.6,.2,0),a.add(B),a.add(g(2.6,.3,1.6,v(-1,{color:3817800}),2.6,1.55,0));const S=n(.03,.03,1.2,v(-1,{color:8949398}),3.2,2.2,.4,8);a.add(S),a.add(n(.2,.2,.04,A({color:546}),3.2,2.85,.4,12)),ce(e,-1,a);const h=new H;h.position.set(-2.55,t+1.7,0);const m=M=>v(M,{color:15790578,roughness:.4,metalness:.3,map:R(T.paint,2,2),rustScale:3}),b=new H;b.add(new Z(new re(1.35,40,28),m(3)).scale.set(1.1,1,1)&&new Z(new re(1.35,40,28),m(3)));const L=new Z(new re(1.2,36,24,0,F*2,0,F/2),m(3));L.rotation.z=F/2,L.position.x=-.9,L.scale.set(1.3,1,1),b.add(L),ce(e,3,b),h.add(b);const U=kt(),N=M=>v(M,{color:15527663,roughness:.38,metalness:.1,map:R(T.paint,1,1),dirt:!0,rustScale:2.5});new H;for(let M=0;M<3;M++){const p=M===0?-1:M===1?0:1,D=new H,W=new Z(U,N(p));W.castShadow=!0,W.receiveShadow=!0,D.add(W),p>=0&&e.parts[p].objs.push(W);const j=n(.62,.62,1.2,m(3),0,.9,0,32);j.castShadow=!0,D.add(j),e.parts[3].objs.push(j);const Y=ie(.5,18,.04,v(-1,{color:10133928,metalness:.9}),.2);Y.position.y=1.5,D.add(Y),D.rotation.x=M*F*2/3,h.add(D)}return h.rotation.order="XYZ",e.root.add(h),e.anim.push((M,p)=>{h.rotation.x+=p*.35}),e}function Pt(){const e=new ue;e.cam={p:[50,40,100],t:[0,10,0]},e.shadow=70,e.ground="none",e.water={y:19.5,size:360,only:"up"},[["Toe and stilling basin",8.2,30],["Spillway",6.8,25],["Right monolith",5.6,21],["Left monolith",5,20]].forEach((a,l)=>e.part(l,...a));const o=a=>a>=0?v(a,{color:12170667,map:R(T.concrete,2,2),bumpMap:R(T.concrete,2,2),bumpScale:2,roughness:.94,metalness:0,rustScale:2.2,dirt:!0}):de(2,2,12170667),t=A({color:13813944,map:R(T.rock,10,6),bumpMap:R(T.rock,10,6),bumpScale:5,roughness:1}),c=(a,l)=>{const B=Math.abs(a),S=Math.max(0,B-24)*.3,h=De(a*.03+5,l*.03+5,8,5)*8;return S+h*Math.min(1,B/60)-2+(l<-10?(l+10)*-0:0)},w=Se(240,300,140,(a,l)=>c(a,l),t);e.root.add(w);const x=new Xe;x.moveTo(-8,0),x.lineTo(8,0),x.lineTo(1.5,22),x.lineTo(-1.5,22),x.closePath();const P=8,_=9.6;for(let a=0;a<P;a++){const l=(a-(P-1)/2)*10,B=a===3||a===4,S=a===0?3:a===P-1?2:B?1:-1,h=new qe(x,{depth:_,bevelEnabled:!1});h.translate(0,0,-_/2),h.rotateY(-F/2);const m=new Z(h,o(S));if(m.position.set(l,0,0),e.add(m,S),!B)e.add(g(_,.3,4,A({map:R(T.road,1,2),roughness:.95}),l,22.15,-0),S),e.add(g(_,.9,.3,o(S),l,22.7,1.8),S),e.add(g(_,.9,.3,o(S),l,22.7,-1.8),S);else{e.add(g(_,2,4.2,o(1),l,21,0),1);for(const L of[-1,1])e.add(g(1.2,6,4.2,o(1),l+L*_/2-L*.6,25,0),1);const b=new Z(new je(6.5,6.5,_-2.4,28,1,!0,F*.72,F*.5),v(1,{color:5925458,roughness:.5,metalness:.6,side:pe,rustScale:3}));b.rotation.z=F/2,b.position.set(l,24.6,-.2),e.add(b,1);for(const L of[-1,1])e.add(ee([[l+L*3.9,20.5,1.8],[l+L*3.9,24.6,4.8]],.12,v(1,{color:3817800}),6,8),1);e.add(g(_-1.8,.7,1.2,v(1,{color:3817800}),l,28.6,1.2),1)}e.add(g(.08,22,.02,A({color:2763304}),l+_/2+.1,11,0))}e.add(g(84,1.2,24,o(0),0,.6+.1,14),0);for(let a=-4;a<=4;a++)e.add(g(1.4,1.6,1.4,o(0),a*7.5,1.6,20),0);e.add(g(84,.5,1.5,o(0),0,1.5,27),0);for(const a of[-1,1])e.add(g(1.4,6,24,o(0),a*42.8,3,14),0);e.add(g(300,.2,160,A({color:0}),0,-3,0)).visible=!1;for(let a=0;a<8;a++)e.add(n(.08,.08,3.6,v(-1,{color:5593696}),(a-3.5)*10,24,1.9,8));e.add(g(4,12,4,o(-1),-30,24,-6)),e.add(g(5,.6,5,o(-1),-30,30.2,-6)),e.add(g(2,6,2,o(-1),-30,28,-6));const z=g(1.2,.3,12,v(-1,{color:7041144}),-30,30,0);return e.add(z),e}function _t(){const e=new ue;e.cam={p:[14,8,15],t:[0,6.2,0]},e.shadow=20,e.ground="none",e.indoor=!1,[["Manway",16.7,69],["Inlet nozzle N1",16.1,60],["Outlet nozzle N2",16.1,60],["Shell course 2",14.8,38]].forEach((p,D)=>e.part(D,...p));const o=1.9,t=3,c=(p,D=10134701)=>v(p,{color:D,roughness:.38,metalness:.75,rustScale:3});e.add(g(24,.6,24,de(8,8,11052186),0,-.3,0)),e.add(g(600,.2,600,A({map:R(T.gravel,260,260),roughness:1}),0,-.65,0)),e.add(g(7,.8,7,de(2,2),0,.4,0)),e.add(g(2,1e-4,2,A({}),0,0,0)).visible=!1,e.add(n(o*.92,o*.92,2,c(-1,5923434),0,1.8,0,64)),e.add(n(o*1.25,o*1.25,.2,c(-1,3817800),0,.9,0,64)),e.add(ie(o*1.1,24,.06,c(-1,11581116),.3).translateY(1.05));const w=2.8;for(let p=0;p<3;p++){const D=p===1?3:-1,W=w+t*p+t/2;if(e.add(n(o,o,t,c(D),0,W,0,80),D),p){const j=new Z(new ae(o+.01,.05,6,80),c(-1,7107708));j.rotation.x=F/2,j.position.y=w+t*p,e.add(j)}}const x=w+t*3,P=p=>{const D=[];for(let W=0;W<=16;W++){const j=W/16*F/2;D.push([Math.cos(j)*o,Math.sin(j)*o*.5])}return ke(D,c(-1),64)},_=P();_.position.y=x,e.add(_);const z=P();z.rotation.x=F,z.position.y=w,e.add(z),e.add(n(o+.18,o+.18,t*.98,v(-1,{color:13159890,roughness:.35,metalness:.9,map:R(T.paint,8,1)}),0,w+t*2.5,0,80));for(let p=0;p<8;p++){const D=new Z(new ae(o+.19,.03,6,80),v(-1,{color:9278619,metalness:.9,roughness:.4}));D.rotation.x=F/2,D.position.y=w+t*2+p*.37+.15,e.add(D)}const a=v(-1,{color:11581116,metalness:.9,roughness:.3}),l=(p,D,W,j,Y,J=10134701)=>{const K=new H;K.add(ve(n(j,j,Y,c(p,J),Y/2,0,0,32)),ve(n(j*1.6,j*1.6,.16,c(p,J),Y,0,0,40)),ve(n(j*1.3,j*1.3,.2,c(p,J),.1,0,0,32)));const C=ie(j*1.3,12,.045,a,.24);return C.rotation.z=F/2,C.position.x=Y+.02,K.add(C),K.position.set(Math.cos(D)*o,W,Math.sin(D)*o),K.rotation.y=-D,K},B=l(1,.6,w+t*2.5,.34,1.4),S=l(2,2.5,w+t*.45,.34,1.4);ce(e,1,B),ce(e,2,S);const h=l(0,-1.3,w+t*1.4,.6,.55),m=n(.95,.95,.16,c(0),.62,0,0,40);m.rotation.z=F/2,h.add(m);const b=ee([[.7,0,0],[.7,.9,0],[.7,1.2,.5],[.3,1.2,1]],.05,c(0,4870746),12,8);h.add(b),ce(e,0,h);const L=v(-1,{color:9147034,roughness:.4,metalness:.8});e.add(ee([[Math.cos(.6)*(o+1.45),w+t*2.5,Math.sin(.6)*(o+1.45)],[Math.cos(.6)*(o+2.4),w+t*2.5,Math.sin(.6)*(o+2.4)],[Math.cos(.6)*(o+3),w+t*2.5-1.2,Math.sin(.6)*(o+3)],[Math.cos(.6)*(o+3),.6,Math.sin(.6)*(o+3)]],.34,L,24,16)),e.add(ee([[Math.cos(2.5)*(o+1.45),w+t*.45,Math.sin(2.5)*(o+1.45)],[Math.cos(2.5)*(o+2.4),w+t*.45,Math.sin(2.5)*(o+2.4)],[Math.cos(2.5)*(o+3),w+t*.45-.8,Math.sin(2.5)*(o+3)],[Math.cos(2.5)*(o+3),.6,Math.sin(2.5)*(o+3)]],.34,L,24,16)),e.add(n(.22,.22,1,c(-1,12855324),0,x+1.3,0,24)),e.add(n(.34,.34,.12,c(-1,4870746),0,x+.78,0,24)),e.add(ee([[0,x+1.8,0],[0,x+2.4,0],[.9,x+2.7,0],[1.6,x+2.7,0]],.15,L,20,10));const U=new Z(new xe(o+.02,o+1,64,1,0,F*1.3).rotateX(-F/2),A({map:R(T.checker,4,1),color:9409948,metalness:.6,side:pe}));U.position.y=w+t*2,U.rotation.y=1.3,e.add(U);for(let p=0;p<14;p++){const D=1.3+p/13*F*1.3;e.add(n(.035,.035,1,v(-1,{color:14197784}),Math.cos(-D)*(o+1),w+t*2+.5,Math.sin(-D)*(o+1),6))}const N=new H,M=v(-1,{color:9409948,metalness:.7,roughness:.5});for(let p=0;p<34;p++)N.add(n(.03,.03,.55,M,0,p*.3,0,6).rotateZ(F/2));for(const p of[-.27,.27])N.add(n(.035,.035,10.2,M,p,5.1,0,6));for(let p=0;p<8;p++){const D=new Z(new ae(.5,.02,6,24,F*1.5),M);D.position.set(0,3+p*1,0),D.rotation.set(0,0,F*.75+F),D.rotation.x=F/2,D.position.z=0,N.add(D)}N.position.set(o*Math.cos(-2.2),1,o*Math.sin(-2.2)+0),N.position.x+=Math.cos(-2.2)*.4,N.position.z+=Math.sin(-2.2)*.4,N.rotation.y=2.2+F/2*0,N.rotation.y=2.2+F,ce(e,-1,N);for(const p of[-1,1])e.add(g(.25,3.6,.25,v(-1,{color:3817800}),Math.cos(.6)*(o+3.4)+p*0+0,1.8,Math.sin(.6)*(o+3.4)+p*1));return e.add(n(.22,.22,1.4,v(-1,{color:3107760}),-4,.7,3,20)),e.add(v(-1,{})&&g(1.2,1.5,.6,v(-1,{color:7041144}),-4.4,.75,-3)),e}class be extends Z{constructor(){const o=be.SkyShader,t=new Ee({name:o.name,uniforms:ye.clone(o.uniforms),vertexShader:o.vertexShader,fragmentShader:o.fragmentShader,side:et,depthWrite:!1});super(new Ge(1,1,1),t),this.isSky=!0}}be.SkyShader={name:"SkyShader",uniforms:{turbidity:{value:2},rayleigh:{value:1},mieCoefficient:{value:.005},mieDirectionalG:{value:.8},sunPosition:{value:new te},up:{value:new te(0,1,0)}},vertexShader:`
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

		}`};class zt extends Z{constructor(o,t={}){super(o),this.isWater=!0;const c=this,w=t.textureWidth!==void 0?t.textureWidth:512,x=t.textureHeight!==void 0?t.textureHeight:512,P=t.clipBias!==void 0?t.clipBias:0,_=t.alpha!==void 0?t.alpha:1,z=t.time!==void 0?t.time:0,a=t.waterNormals!==void 0?t.waterNormals:null,l=t.sunDirection!==void 0?t.sunDirection:new te(.70707,.70707,0),B=new le(t.sunColor!==void 0?t.sunColor:16777215),S=new le(t.waterColor!==void 0?t.waterColor:8355711),h=t.eye!==void 0?t.eye:new te(0,0,0),m=t.distortionScale!==void 0?t.distortionScale:20,b=t.side!==void 0?t.side:tt,L=t.fog!==void 0?t.fog:!1,U=new ot,N=new te,M=new te,p=new te,D=new Ce,W=new te(0,0,-1),j=new Be,Y=new te,J=new te,K=new Be,C=new Ce,k=new We,$=new Pe(w,x),O={name:"MirrorShader",uniforms:ye.merge([Fe.fog,Fe.lights,{normalSampler:{value:null},mirrorSampler:{value:null},alpha:{value:1},time:{value:0},size:{value:1},distortionScale:{value:20},textureMatrix:{value:new Ce},sunColor:{value:new le(8355711)},sunDirection:{value:new te(.70707,.70707,0)},eye:{value:new te},waterColor:{value:new le(5592405)}}]),vertexShader:`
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
				}`},V=new Ee({name:O.name,uniforms:ye.clone(O.uniforms),vertexShader:O.vertexShader,fragmentShader:O.fragmentShader,lights:!0,side:b,fog:L});V.uniforms.mirrorSampler.value=$.texture,V.uniforms.textureMatrix.value=C,V.uniforms.alpha.value=_,V.uniforms.time.value=z,V.uniforms.normalSampler.value=a,V.uniforms.sunColor.value=B,V.uniforms.waterColor.value=S,V.uniforms.sunDirection.value=l,V.uniforms.distortionScale.value=m,V.uniforms.eye.value=h,c.material=V,c.onBeforeRender=function(X,ne,s){if(M.setFromMatrixPosition(c.matrixWorld),p.setFromMatrixPosition(s.matrixWorld),D.extractRotation(c.matrixWorld),N.set(0,0,1),N.applyMatrix4(D),Y.subVectors(M,p),Y.dot(N)>0)return;Y.reflect(N).negate(),Y.add(M),D.extractRotation(s.matrixWorld),W.set(0,0,-1),W.applyMatrix4(D),W.add(p),J.subVectors(M,W),J.reflect(N).negate(),J.add(M),k.position.copy(Y),k.up.set(0,1,0),k.up.applyMatrix4(D),k.up.reflect(N),k.lookAt(J),k.far=s.far,k.updateMatrixWorld(),k.projectionMatrix.copy(s.projectionMatrix),C.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),C.multiply(k.projectionMatrix),C.multiply(k.matrixWorldInverse),U.setFromNormalAndCoplanarPoint(N,M),U.applyMatrix4(k.matrixWorldInverse),j.set(U.normal.x,U.normal.y,U.normal.z,U.constant);const i=k.projectionMatrix;K.x=(Math.sign(j.x)+i.elements[8])/i.elements[0],K.y=(Math.sign(j.y)+i.elements[9])/i.elements[5],K.z=-1,K.w=(1+i.elements[10])/i.elements[14],j.multiplyScalar(2/j.dot(K)),i.elements[2]=j.x,i.elements[6]=j.y,i.elements[10]=j.z+1-P,i.elements[14]=j.w,h.setFromMatrixPosition(s.matrixWorld);const f=X.getRenderTarget(),d=X.xr.enabled,y=X.shadowMap.autoUpdate;c.visible=!1,X.xr.enabled=!1,X.shadowMap.autoUpdate=!1,X.setRenderTarget($),X.state.buffers.depth.setMask(!0),X.autoClear===!1&&X.clear(),X.render(ne,k),c.visible=!0,X.xr.enabled=d,X.shadowMap.autoUpdate=y,X.setRenderTarget(f);const r=s.viewport;r!==void 0&&X.state.viewport(r)}}}const we={defines:{DEPTH_PACKING:1,PERSPECTIVE_CAMERA:1},uniforms:{tColor:{value:null},tDepth:{value:null},focus:{value:1},aspect:{value:1},aperture:{value:.025},maxblur:{value:.01},nearClip:{value:1},farClip:{value:1e3}},vertexShader:`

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

		}`};class Tt extends at{constructor(o,t,c){super(),this.scene=o,this.camera=t;const w=c.focus!==void 0?c.focus:1,x=c.aperture!==void 0?c.aperture:.025,P=c.maxblur!==void 0?c.maxblur:1;this._renderTargetDepth=new Pe(1,1,{minFilter:Re,magFilter:Re,type:Ze}),this._renderTargetDepth.texture.name="BokehPass.depth",this._materialDepth=new st,this._materialDepth.depthPacking=nt,this._materialDepth.blending=rt;const _=ye.clone(we.uniforms);_.tDepth.value=this._renderTargetDepth.texture,_.focus.value=w,_.aspect.value=t.aspect,_.aperture.value=x,_.maxblur.value=P,_.nearClip.value=t.near,_.farClip.value=t.far,this.materialBokeh=new Ee({defines:Object.assign({},we.defines),uniforms:_,vertexShader:we.vertexShader,fragmentShader:we.fragmentShader}),this.uniforms=_,this._fsQuad=new ct(this.materialBokeh),this._oldClearColor=new le}render(o,t,c){this.scene.overrideMaterial=this._materialDepth,o.getClearColor(this._oldClearColor);const w=o.getClearAlpha(),x=o.autoClear;o.autoClear=!1,o.setClearColor(16777215),o.setClearAlpha(1),o.setRenderTarget(this._renderTargetDepth),o.clear(),o.render(this.scene,this.camera),this.uniforms.tColor.value=c.texture,this.uniforms.nearClip.value=this.camera.near,this.uniforms.farClip.value=this.camera.far,this.renderToScreen?(o.setRenderTarget(null),this._fsQuad.render(o)):(o.setRenderTarget(t),o.clear(),this._fsQuad.render(o)),this.scene.overrideMaterial=null,o.setClearColor(this._oldClearColor),o.setClearAlpha(w),o.autoClear=x}setSize(o,t){this.materialBokeh.uniforms.aspect.value=o/t,this._renderTargetDepth.setSize(o,t)}dispose(){this._renderTargetDepth.dispose(),this._materialDepth.dispose(),this.materialBokeh.dispose(),this._fsQuad.dispose()}}const Ut={pipeline:Mt,bridge:Ct,engine:St,tank:Dt,turbine:Et,dam:Pt,vessel:_t};function Ft(e,o){const t={labels:!0,id:"pipeline",years:10,dof:!0,shadows:!0,auto:!1,quality:"high",model:null,water:null,sel:-1,rustOn:!0};Object.assign(t,o.init||{});const c=new it({canvas:e,antialias:!0,powerPreference:"high-performance"});c.toneMapping=lt,c.toneMappingExposure=.85,c.shadowMap.enabled=!0,c.shadowMap.type=dt;const w=new Le,x=new We(40,1,.1,3e3),P=new ut(x,e);P.enableDamping=!0,P.dampingFactor=.07,P.maxPolarAngle=1.52;const _=new ft(c),z=new te().setFromSphericalCoords(1,Ie.degToRad(56),Ie.degToRad(150)),a=()=>{const r=new be;r.scale.setScalar(1500);const u=r.material.uniforms;return u.turbidity.value=4,u.rayleigh.value=1.6,u.mieCoefficient.value=.004,u.mieDirectionalG.value=.85,u.sunPosition.value.copy(z),r},l=a(),B=new Le;B.add(a());const S=_.fromScene(B,0,.1,2e3).texture,h=_.fromScene(new ht,.04).texture,m=new Ne(16773596,3.2);m.castShadow=!0,w.add(m,m.target);const b=new mt(12374766,3813408,.35);w.add(b);const L=new Ne(10205152,.5);L.position.set(-30,20,-20),w.add(L);let U=null,N=null;function M(){const r=e.clientWidth,u=e.clientHeight;c.setPixelRatio(t.quality==="high"?Math.min(devicePixelRatio,2):1),c.setSize(r,u,!1),x.aspect=r/u,x.updateProjectionMatrix(),U&&(U.setPixelRatio(c.getPixelRatio()),U.setSize(r,u))}function p(){const r=e.clientWidth,u=e.clientHeight,E=new Pe(r,u,{type:Ze,samples:4});U=new wt(c,E),U.addPass(new xt(w,x)),N=new Tt(w,x,{focus:20,aperture:6e-5,maxblur:.012}),U.addPass(N),U.addPass(new yt),M()}function D(r){m.shadow.mapSize.set(t.quality==="high"?4096:1536,t.quality==="high"?4096:1536);const u=m.shadow.camera;u.left=-r,u.right=r,u.top=r,u.bottom=-r,u.near=1,u.far=400,u.updateProjectionMatrix(),m.shadow.bias=-4e-4,m.shadow.normalBias=.04,m.shadow.map&&(m.shadow.map.dispose(),m.shadow.map=null)}function W(){t.model&&(w.remove(t.model.root),t.model.root.traverse(r=>{var u,E;(E=(u=r.geometry)==null?void 0:u.dispose)==null||E.call(u)})),t.water&&(w.remove(t.water),t.water=null)}function j(r){W(),t.id=r;const u=Ut[r]();t.model=u,w.add(u.root);const E=!!u.indoor;if(w.environment=E?h:S,w.environmentIntensity=E?.9:.55,l.visible=!E,E?w.remove(l):w.add(l),w.background=E?new le(1382428):null,w.fog=E?new pt(1382428,25,70):new vt(12175834,r==="dam"||r==="turbine"?.0042:r==="pipeline"?.0028:.0075),b.intensity=E?.1:.35,m.intensity=E?2.2:3.2,m.color.set(E?16770760:16773596),m.position.copy(z).multiplyScalar(120),E&&m.position.set(12,22,14),m.target.position.set(0,0,0),D(u.shadow),u.water){const I=u.water,q=new gt(I.size,I.only?I.size/2:I.size),Q=new zt(q,{textureWidth:512,textureHeight:512,waterNormals:T.water,sunDirection:z.clone(),sunColor:16773596,waterColor:r==="dam"?998218:2574908,distortionScale:2.2,fog:!0,alpha:.96});Q.rotation.x=-Math.PI/2,Q.position.set(0,I.y,I.only?-I.size/4-6:0),Q.material.uniforms.size.value=6,w.add(Q),t.water=Q}x.position.set(...u.cam.p),P.target.set(...u.cam.t),P.minDistance=3,P.maxDistance=r==="dam"||r==="turbine"||r==="bridge"?160:70,P.update(),t.sel=-1,o.onModel(u,r),J()}function Y(r){if(r.series&&r.series.length>1){const u=Math.min(r.series.length-1,t.years/15*(r.series.length-1)),E=Math.floor(u),I=Math.min(r.series.length-1,E+1);return r.series[E]+(r.series[I]-r.series[E])*(u-E)}return r.risk0+(r.risk15-r.risk0)*(t.years/15)}function J(){t.model&&(t.model.parts.forEach((r,u)=>{Te[u].value=t.rustOn?Math.min(1,Math.pow(Y(r)/100,.85)*1.05):0}),c.shadowMap.enabled=t.shadows,t.model.labels.visible=t.labels,o.onRisk(t.model.parts.map((r,u)=>({name:r.name,risk:Y(r),rust:Te[u].value}))))}function K(r){const u=new bt;t.model.parts[r].objs.forEach(q=>u.expandByObject(q));const E=u.getCenter(new te),I=u.getSize(new te);return{c:E,d:Math.max(5,I.length()*1.5)}}function C(r){t.model&&(r.slice(0,4).forEach((u,E)=>{Object.assign(t.model.parts[E],u)}),o.onModel(t.model,t.id),J())}let k=null;function $(r){t.sel=r;const{c:u,d:E}=K(r),I=x.position.clone().sub(P.target).normalize();k={t:0,p0:x.position.clone(),t0:P.target.clone(),p1:u.clone().add(I.multiplyScalar(E)),t1:u}}function O(){const r=t.model;k={t:0,p0:x.position.clone(),t0:P.target.clone(),p1:new te(...r.cam.p),t1:new te(...r.cam.t)},t.sel=-1}let V=performance.now(),X=0,ne=0,s=0;function i(r){if(!f)return;requestAnimationFrame(i);const u=Math.min(.05,(r-V)/1e3);if(V=r,k){k.t=Math.min(1,k.t+u/.9);const I=1-Math.pow(1-k.t,3);x.position.lerpVectors(k.p0,k.p1,I),P.target.lerpVectors(k.t0,k.t1,I),k.t>=1&&(k=null)}if(P.autoRotate=t.auto,P.autoRotateSpeed=.6,P.update(),t.model&&t.model.anim.forEach(I=>I(r/1e3,u)),t.water&&(t.water.material.uniforms.time.value+=u*.35),t.dof&&t.quality==="high"){U||p(),N.uniforms.focus.value=x.position.distanceTo(P.target);const I=N.uniforms.focus.value;N.uniforms.aperture.value=.0011/Math.max(6,I),U.render()}else c.render(w,x);ne++,s+=u,s>.5&&(X=Math.round(ne/s),ne=0,s=0,o.onFps(X))}let f=!0;const d=()=>M();addEventListener("resize",d),M(),requestAnimationFrame(i);function y(){f=!1,removeEventListener("resize",d),P.dispose(),W(),c.dispose()}return{select:j,setParts:C,dispose:y,set(r,u){var E;t[r]=u,r==="quality"&&(D(t.model.shadow),U&&((E=U.dispose)==null||E.call(U),U=null),M()),J()},focus:$,home:O,state:t,shot:()=>(c.render(w,x),e.toDataURL("image/png"))}}export{It as makeTextures,Ft as start};
