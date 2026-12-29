const test = require("node:test");
const assert = require("node:assert/strict");
const P = require(process.env.BASE_CALC || "../js/calc.js");
const fijo = valor => ({tipo:"fijo", valor});
const sim = (ev, opciones={}) => P.recurrenciaEdadesMonteCarlo(ev, {anioRef:2026, n:20000, semilla:1950, ...opciones});
const cerca = (x,y,e) => assert.ok(Math.abs(x-y)<e, x+" frente a "+y);
test("Orden observado frente al inferido", ()=>{
  const ev=[P.leerEdad("100-600"),fijo(300)];
  cerca(sim(ev,{orden:"lista"}).mu.mediana,100,2);
  cerca(sim(ev).mu.mediana,150,2);
  assert.equal(P.recurrenciaPorEventos([400,100],{orden:"lista"}), null);
});
test("Duplicados y entradas parciales", ()=>{
  for(const a of [[10,10,50],[10,NaN,50],[10,Infinity,40]]) assert.equal(P.recurrenciaPorEventos(a),null);
  assert.ok(sim([fijo(100),fijo(100),P.leerEdad("200-300")]).error);
});
test("AP firmado, año de referencia y fechas futuras", ()=>{
  const ev=["-76","0","100"].map(s=>P.leerEdad(s));
  assert.equal(sim(ev).te.media,0);
  assert.equal(P.recurrenciaPorEventos([-76,0,100],{anioRef:2026}).media,88);
  assert.equal(P.recurrenciaPorEventos([-77,100],{anioRef:2026}),null);
  assert.ok(sim([fijo(-77),fijo(100)]).error);
  assert.equal(sim([P.leerEdad("-50 ± 2"), fijo(100)]).n,20000);
  assert.ok(sim([P.leerEdad("-80--20"), fijo(100)]).error);
});
test("Curva de calendario con años posteriores a 1950", ()=>{
  const r=sim([P.leerCurva("1940 1\n2000 1","dc"),fijo(500)]);
  cerca(r.te.media,56,0.6);
  assert.equal(r.aceptacion,1);
  assert.ok(sim([P.leerCurva("2000 1\n2030 1","dc"),fijo(500)]).error);
});
for(const [nombre,txt,media] of [
  ["constante","100 1\n400 1",250],["creciente","100 0\n400 1",300],
  ["decreciente","100 1\n400 0",200],["malla irregular","100 0\n150 1\n500 0",250]
]) test("Densidad "+nombre,()=>{
  const curva=P.leerCurva(txt,"ap");
  cerca(sim([curva,fijo(1000)]).te.media,media+76,2);
  cerca(P.centroDist(curva),media,1e-9);
});
test("Validación estricta por línea", ()=>{
  for(const x of ["1m 2","3 xx","3 4 5","1 2","3 1e999","3 ,","3;4;"]) {
    const errs=[];
    assert.deepEqual(P.leerPerfil("1 2\n"+x,errs),[]);
    assert.match(errs[0],/2/);
  }
  for(const x of ["2 -1","1 2","3 xxx","2 3 4"]) assert.equal(P.leerCurva("1 1\n"+x+"\n5 1","ap"),null);
  assert.deepEqual(P.leerPerfil("2;1,5\n1;3,5"),[[1,3.5],[2,1.5]]);
  assert.deepEqual(P.leerPerfil("0, 1.2\n1, 1e-3"),[[0,1.2],[1,0.001]]);
});
test("Pares μ y te, BPT y Poisson contra cuadratura", ()=>{
  const m=sim([P.leerEdad("100-900"),fijo(1000)]);
  m.muestrasTe.forEach((t,i)=>cerca(m.muestrasMu[i]+t,1076,1e-9));
  const r=P.probabilidadMonteCarlo(null,fijo(.5),null,30,{pares:m,semilla:2026});
  let b=0,p=0;
  for(let j=0;j<100000;j++){
    const a=100+(j+.5)*.008;
    b+=P.probabilidadBPT(1000-a,.5,a+76,30);
    p+=1-Math.exp(-30/(1000-a));
  }
  console.log({bpt:r.bpt.media,poisson:r.poisson.media,bRef:b/1e5,pRef:p/1e5});
  cerca(r.bpt.media,b/1e5,.003);
  cerca(r.poisson.media,p/1e5,.003);
  assert.equal(P.probabilidadMonteCarlo(null,fijo(.5),null,30,{pares:{muestrasMu:[1],muestrasTe:[]}}),null);
});
test("Densidad invariante al factor de escala",()=>{
  for(const w of ["1e-210","1e210"]){
    const curva=P.leerCurva("100 0\n400 "+w,"ap");
    cerca(sim([curva,fijo(1000)]).te.media,376,2);
  }
});
test("Tiempo cero y escenario manual",()=>{
  const q=P.probabilidadMonteCarlo(fijo(100),fijo(.5),fijo(0),30,{n:100});
  cerca(q.bpt.media,P.probabilidadBPT(100,.5,0,30),1e-10);
});
test("miles, radiocarbono sin calibrar y «cal BP»", () => {
  for (const t of ["1.200", "1.200 ± 50", "1.200-1.350", "12.500", "1650 ± 30 BP", "1250 BP", "0 d.C.", "1.797 d.C."]) assert.equal(P.leerEdad(t), null, t);
  assert.deepEqual(P.leerEdad("1200-1350 cal BP"), { tipo: "uniforme", min: 1200, max: 1350 });
  assert.deepEqual(P.leerEdad("1250 cal. AP"), { tipo: "fijo", valor: 1250 });
  for (const [t, v] of [["1797 d.C.", 153], ["AD 1797", 153], ["2016 d.C.", -66], ["1 a.C.", 1950], ["500 BCE", 2449], ["0.8 ka", 800], ["1.2 cal ka BP", 1200]]) assert.deepEqual(P.leerEdad(t), { tipo: "fijo", valor: v }, t);
  assert.deepEqual(P.leerEdad("100 a.C. - 50 d.C."), { tipo: "uniforme", min: 1900, max: 2049 });
  assert.deepEqual(P.leerEdad("12.5"), { tipo: "fijo", valor: 12.5 });
  assert.deepEqual(P.leerEdad("\u221250"), { tipo: "fijo", valor: -50 });
});
