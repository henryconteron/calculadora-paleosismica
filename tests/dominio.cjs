const test = require("node:test");
const assert = require("node:assert/strict");
const P = require(process.env.BASE_CALC || "../js/calc.js");
const cerca = (x,y,e=1e-9)=>assert.ok(Math.abs(x-y)<e, x+" frente a "+y);
const ad = (v,t,origenAD)=>P.magnitudes({AD:v},t,{origenAD});
const normal = {tipo:"N", xL:.2, Mmin:7.4, Mmax:7.6};
test("El origen de AD determina la familia",()=>{
  assert.deepEqual(ad(1,"R","superficie").map(r=>r.ref),["WC94"]);
  assert.deepEqual(ad(1,"R","plano").map(r=>r.ref),["TMG17"]);
  assert.deepEqual(ad(1,"R","puntual"),[]);
  assert.deepEqual(ad(1,"R",undefined),[]);
  assert.deepEqual(ad(1,"SZ","superficie"),[]);
});
test("Separar regresiones no significativas y extrapolaciones",()=>{
  assert.equal(ad(1,"R","superficie")[0].principal,false);
  assert.equal(ad(1,"R","plano")[0].principal,true);
  assert.equal(ad(8,"SS","superficie")[0].principal,true);
  const pal=ad(8.6,"SS","superficie")[0];
  cerca(pal.M,7.87170362,1e-7);
  assert.equal(pal.principal,false);
  assert.match(pal.estado,/Extrapolación/);
  assert.equal(P.magnitudes({RLD:3},"N").find(r=>r.ref==="L10").principal,false);
  assert.equal(P.magnitudes({RA:500},"SS",{scr:true}).find(r=>r.ref==="L10").principal,false);
});
test("Incertidumbre parcial, desconocida y total",()=>{
  const h=P.magnitudHB02(100,.5), l=P.magnitudL10("RA","DS",1000,100);
  cerca(h.sigmaEnt,.00217147241);
  for(const v of [h,l]){
    assert.equal(v.sigmaTotal,null);
    assert.equal(v.incertidumbre,"Solo entrada");
  }
  assert.equal(P.magnitudHB02(100).incertidumbre,"Desconocida");
  const w=P.magnitudWC94("SRL","ALL",10,1);
  cerca(w.sigmaTotal,.2844959736);
  assert.equal(w.incertidumbre,"Combinada");
  assert.equal(P.magnitudWC94("SRL","ALL",10).incertidumbre,"Solo regresión");
  assert.match(P.magnitudHB02(537,10).avisos.join(" "),/537/);
  assert.match(P.magnitudWC94("SRL","ALL",10,11).avisos.join(" "),/lineal/);
});
test("Una σ negativa invalida su cálculo",()=>{
  for(const r of [P.magnitudWC94("SRL","ALL",10,-1),P.magnitudL10("RA","DS",100,-1),
    P.magnitudHB02(100,-1),P.magnitudTMG17("RA","SS",500,-1),
    P.magnitudDesdeTrinchera(1,{...normal,sigmaD:-1}),P.momentoConIncertidumbre({L:10,W:10,D:1,mu:3e10,sD:-1})])
    assert.equal(r,null);
  assert.deepEqual(P.magnitudes({AD:{v:1,s:-1},SRL:10},"ALL",{origenAD:"superficie"}).map(r=>r.param),["SRL"]);
});
test("Rango totalmente externo y decisión explícita",()=>{
  const r=P.evaluarTrinchera(1,normal);
  assert.equal(r.masaFuera,1);
  assert.equal(r.resultado,null);
  const x=P.evaluarTrinchera(1,{...normal,extrapolar:true});
  assert.ok(x.resultado.mediana>7.4 && x.resultado.mediana<7.6);
  console.log({fuera:x.masaFuera,mw:x.resultado.mediana});
});
test("Masa de extrapolación y rango parcial",()=>{
  const op={...normal,Mmin:5.5,Mmax:8.2};
  const r=P.evaluarTrinchera(1,op), z=P.evaluarTrinchera(1,{...op,extrapolar:true});
  assert.ok(r.masaFuera>0 && r.masaFuera<1);
  cerca(r.masaFuera,z.masaFuera);
  const q=r.resultado;
  assert.ok(q.p025>=6 && q.p975<=7.3);
  const dentro=P.evaluarTrinchera(1,{...op,Mmin:6,Mmax:7.3});
  cerca(dentro.masaFuera,0);
  cerca(dentro.resultado.mediana,q.mediana);
  console.log({masa:r.masaFuera,limitada:q.mediana,completa:z.resultado.mediana});
});
test("Malla insuficiente, límites y normalización",()=>{
  for(const [a,b] of [[7,7.001],[7,7],[8,7],[5,1e8]]) assert.equal(P.magnitudDesdeTrinchera(1,{...normal,Mmin:a,Mmax:b}),null);
  for(const [a,b] of [[7,7.01],[6.001,6.257],[6,7.3]]){
    const r=P.magnitudDesdeTrinchera(1,{...normal,Mmin:a,Mmax:b});
    cerca(r.densidad.reduce((s,v)=>s+v*r.paso,0),1);
    assert.ok(a<=r.p025 && r.p025<=r.p16 && r.p16<=r.mediana && r.mediana<=r.p84 && r.p84<=r.p975 && r.p975<=b);
  }
});
test("Población inversa, componente y distribución gamma",()=>{
  const r=P.evaluarTrinchera(1,{tipo:"R",Mmin:5,Mmax:8});
  assert.deepEqual(r.rango,[4.7,8.02]);
  assert.equal(r.resultado.fuenteAD,"M22");
  assert.match(r.componente,/vertical/);
  const h=.001;
  let suma=0,media=0;
  for(let i=0;i<20000;i++){const z=(i+.5)*h,v=h*P.gammaPdf(z,2.54199,.393391); suma+=v; media+=v*z;}
  cerca(suma,1,1e-6);
  cerca(media,2.54199*.393391,1e-6);
});
test("Masa y mediana de referencia por integración independiente en r",()=>{
  // Normal, x/L=0.2, d=1 m, previa uniforme. La constante gamma se cancela.
  const a=Math.exp(-.193+1.628*.2), b=Math.exp(.009-.476*.2);
  let total=0, interior=0, pesos=[];
  for(let i=0;i<2700;i++){
    const M=5.5+(i+.5)/1000;
    let peso=0;
    for(let j=0;j<2000;j++){
      const r=(j+.5)*.01;
      const z=(Math.log10(r)-4.45+.63*M)/.33;
      peso+=Math.pow(r,a-1)*Math.exp(-r/b-.5*z*z);
    }
    peso/=1+Math.exp(12.51-2.053*M);
    total+=peso;
    if(i>=500 && i<1800){interior+=peso;pesos.push(peso);}
  }
  let acum=0;
  const mediana=6+(pesos.findIndex(x=>(acum+=x)>=interior*.5)+.5)/1000;
  const q=P.evaluarTrinchera(1,{tipo:"N",xL:.2});
  console.log({masaRef:1-interior/total,medianaRef:mediana});
  cerca(q.masaFuera,1-interior/total,.0003);
  cerca(q.resultado.mediana,mediana,.001);
});
test("Sin extrapolación involuntaria al cambiar el mecanismo",()=>{
  for(const tipo of ["N","SS","ALL","R"]){
    const q=P.evaluarTrinchera(1,{tipo,xL:.2,apriori:"gr"});
    assert.ok(q.resultado.p025>=q.rango[0] && q.resultado.p975<=q.rango[1]);
  }
  assert.equal(P.magnitudDesdeTrinchera(1,{tipo:"SZ"}),null);
  assert.equal(P.magnitudDesdeTrinchera(1,{tipo:"SS",xL:.51}),null);
});
