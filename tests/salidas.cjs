const assert = require("node:assert/strict");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium,webkit}=require(process.env.PW_CORE || "playwright-core");
(async()=>{
  const wk=process.argv.includes("--webkit");
  const b=await (wk?webkit:chromium).launch(wk?{executablePath:process.env.WEBKIT_BIN}:{});
  try{
    const p=await b.newPage(), errores=[];
    console.log(b.version());
    p.on("pageerror",e=>errores.push(e.message));
    p.on("request",r=>{if(/^https?:/.test(r.url()))errores.push("Solicitud externa");});
    await p.context().setOffline(true);
    await p.addInitScript(()=>{
      Object.defineProperty(navigator,"clipboard",{value:{writeText:async s=>{window.copia=s;}}});
      const url=URL.createObjectURL;
      URL.createObjectURL=blob=>{window.csv=blob.text();return url.call(URL,blob);};
      document.addEventListener("click",e=>{if(e.target.download)e.preventDefault();},true);
    });
    await p.goto(pathToFileURL(path.resolve(process.env.BASE_WEB || path.join(__dirname,".."),"index.html")).href);
    const set=async d=>p.evaluate(obj=>{
      for(const [id,v] of Object.entries(obj)){
        const e=document.getElementById(id);
        if(!e)continue;
        if(typeof v==="boolean")e.checked=v;else e.value=v;
        e.dispatchEvent(new Event("input",{bubbles:true}));
      }
    },d);
    const txt=id=>p.textContent("#"+id);
    const check=(s,ok)=>{console.log(s,ok?"OK":"FALLO");if(!ok)errores.push(s);};
    await set({"m-tipo":"R","m-AD":1});
    check("AD sin clasificar",await p.isHidden("#m-salida"));
    await set({"m-origen":"puntual"});
    check("Medida local",await p.isHidden("#m-salida") && /trinchera/i.test(await txt("m-alerta")));
    await set({"m-origen":"superficie"});
    check("Inversa no significativa",/significativa/.test(await txt("m-tabla")) && !/6.64/.test(await txt("m-resumen")));
    await set({"m-origen":"plano"});
    check("Plano de falla",/Thingbaijam/.test(await txt("m-tabla")) && !/Wells/.test(await txt("m-tabla")));
    await set({"m-tipo":"SS","m-origen":"superficie","m-AD":8.6,"m-RA":100,"m-RA-s":.5});
    check("Pallatanga excluida",/Extrapolación/.test(await txt("m-tabla")) && !/7.87/.test(await txt("m-resumen")));
    await p.evaluate(()=>document.querySelector("[data-panel=magnitud]").click());
    await p.click("#m-copiar");
    const copia=await p.evaluate(()=>window.copia);
    check("Texto con avisos",/Extrapolación/.test(copia) && /Solo entrada/.test(copia) && /superfic/i.test(copia));
    await p.click("#m-csv");
    const csv=await p.evaluate(()=>window.csv);
    check("CSV con dominio",/Extrapolación/.test(csv) && /superfic/i.test(csv) && /Solo entrada/.test(csv));
    const hb=csv.split("\n").find(l=>l.includes("Bakun"));
    check("Precisión CSV",/0\.00217/.test(hb) && /0\.00217\d*,,/.test(hb));
    await p.emulateMedia({media:"print"});
    await p.evaluate(()=>window.dispatchEvent(new Event("beforeprint")));
    check("Informe conserva avisos",await p.isVisible("#m-tabla") && /Extrapolación/.test(await txt("m-tabla")) && /Solo entrada/.test(await txt("m-tabla")));
    if (!wk && process.env.PRUEBA_PDF) {
      await p.pdf({path:process.env.PRUEBA_PDF,format:"A4",printBackground:true,margin:{top:"12mm",bottom:"12mm",left:"12mm",right:"12mm"}});
    }
    await p.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
    await p.emulateMedia({media:"screen"});
    await set({"m-RA":537,"m-RA-s":10});
    check("Cambio bilineal",/537/.test(await txt("m-tabla")));
    await set({"m-RA-s":-1});
    check("Sin resultado afectado",!/Bakun/.test(await txt("m-tabla")) && /RA/.test(await txt("m-alerta")));
    await p.click('[data-panel=trinchera]');
    const tr=async d=>{
      await set(d);
      await p.waitForTimeout(420);
      console.log((await txt("k-res")).slice(0,160));
    };
    await tr({"k-tipo":"N","k-xl":.2,"k-mmin":7.4,"k-mmax":7.6,"k-d":1});
    check("Fuera del dominio",/100/.test(await txt("k-res")) && !/mediana/.test(await txt("k-res")) && !(await txt("k-comp")));
    await tr({"k-extrapolar":true});
    check("Extrapolación voluntaria",/Extrapolación/.test(await txt("k-res")) && /mediana/.test(await txt("k-res")));
    await tr({"k-extrapolar":false,"k-mmin":5.5,"k-mmax":8.2});
    check("Intersección normal",/6–7.3/.test(await txt("k-res")) && /masa/i.test(await txt("k-res")));
    await tr({"k-tipo":"R"});
    check("Componente inversa",/vertical/i.test(await txt("k-res")) && !/Tomando d/.test(await txt("k-comp")));
    await tr({"k-mmin":7,"k-mmax":7.001});
    check("Malla insuficiente",/0[.,]01/.test(await txt("k-res")) && !(await txt("k-comp")) && !(await txt("k-graf")));
    await tr({"k-mmax":7.5,"k-d-s":-1});
    check("Error de trinchera",!/mediana/.test(await txt("k-res")) && !(await txt("k-comp")));
    check("Carga local",!errores.includes("Solicitud externa") && !await p.locator(".katex-error").count());
    assert.deepEqual(errores,[]);
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
