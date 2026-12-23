// Prueba local de navegador. Requiere Playwright Core solo para desarrollo.
const { chromium, webkit } = require(process.env.PW_CORE || "playwright-core");
const assert = require("node:assert/strict");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const url = pathToFileURL(path.resolve(process.env.BASE_WEB || path.join(__dirname,".."),"index.html")).href;
(async()=>{
  const wk=process.argv.includes("--webkit");
  const browser=await (wk ? webkit : chromium).launch(wk ? {executablePath:process.env.WEBKIT_BIN} : {});
  try {
    console.log("Motor",browser.version());
    const errores=[];
    const abrir=async (destino,anio)=>{
      const p=await browser.newPage();
      p.setDefaultTimeout(12000);
      p.on("pageerror",e=>errores.push(e.message));
      await p.addInitScript(y=>{
        Date.prototype.getFullYear=()=>y;
        Object.defineProperty(navigator,"clipboard",{value:{writeText:async s=>{window.enlace=s;}}});
      },anio);
      await p.goto(destino);
      await p.evaluate(()=>document.querySelector('[data-panel="recurrencia"]').click());
      return p;
    };
    const p=await abrir(url,2026);
    // La probabilidad tiene sección propia: «Usar» lleva allá y aquí se vuelve a la de edades,
    // para que «oculto» signifique que el botón no se ofrece y no que la sección está cerrada.
    const volver=()=>p.evaluate(()=>document.querySelector('[data-panel="recurrencia"]').click());
    const elegir=async(id,v)=>{
      await volver();
      await p.evaluate(([id,v])=>{
        const e=document.getElementById(id);
        e.value=v;
        e.dispatchEvent(new Event(e.tagName==="SELECT"?"change":"input",{bubbles:true}));
      },[id,v]);
      await p.waitForTimeout(580);
    };
    const pulsar=async id=>{
      await volver();
      if(id==="e-usar") await p.locator("#e-usar").waitFor({state:"visible"});
      await p.evaluate(id=>document.getElementById(id).click(),id);
      if(id==="e-usar"){
        const donde=await p.evaluate(()=>document.querySelector(".panel.activo").id);
        if(donde!=="probabilidad") errores.push("«Usar» no abre la probabilidad: "+donde);
        await volver();
      }
    };
    const estado=q=>q.evaluate(()=>["p-mu","p-mu-s","p-te","p-te-s","p-mc","p-res"].map(id=>{
      const e=document.getElementById(id);
      return e.value??e.textContent;
    }));
    function comprobar(nombre,condicion){
      console.log(nombre,condicion?"OK":"FALLO");
      if(!condicion) errores.push(nombre);
    }
    const serie="100-900\n1000";
    await elegir("p-dt",30);
    await elegir("e-edades",serie);
    await pulsar("e-usar");
    await p.waitForTimeout(650);
    const inicial=await estado(p);
    console.log("Inicial",inicial.slice(0,5));
    comprobar("BPT conjunta",/1[34][.,]\d %/.test(inicial[4]) && Math.abs(Number(inicial[4].match(/\d+[.,]\d/)[0].replace(",","."))-13.97)<.3);
    await pulsar("i-enlace");
    const enlace=await p.evaluate(()=>window.enlace);
    const q=await abrir(enlace,2027);
    await q.waitForTimeout(800);
    comprobar("Enlace en otro año",JSON.stringify(await estado(q))===JSON.stringify(inicial));
    comprobar("Año fijado",await q.inputValue("#e-anio")==="2026");
    await q.close();
    const viejo={v:1,p:"recurrencia",d:{"e-edades":serie,"p-mu":"502","p-mu-s":"272","p-te":"574"},te:1};
    const antiguo=await abrir(url+"#d="+Buffer.from(JSON.stringify(viejo)).toString("base64url"),2026);
    await antiguo.waitForTimeout(600);
    comprobar("Revisar transferencia antigua",!(await estado(antiguo))[5] && (await antiguo.textContent("#p-origen")).includes("anterior"));
    await antiguo.close();
    await p.reload();
    await p.waitForTimeout(850);
    await volver();
    comprobar("Restaurar vínculo",JSON.stringify(await estado(p))===JSON.stringify(inicial));
    await elegir("e-edades","100\n1000");
    const cambio=await estado(p);
    comprobar("Invalidar al editar",!cambio[4]&&!cambio[5]);
    await p.reload();
    await p.waitForTimeout(850);
    await volver();
    comprobar("Recargar tras editar",JSON.stringify(await estado(p))===JSON.stringify(cambio));
    await elegir("e-edades",serie);
    await pulsar("e-usar");
    await elegir("e-edades","100\n1000");
    await pulsar("e-usar");
    const f=await estado(p);
    comprobar("Serie fija limpia",f[0]==="900"&&f[1]===""&&f[2]==="100"&&f[3]===""&&!f[4].includes("promedio"));
    for(const texto of ["100\n100\n1000","100\nxxx\n1000","-77\n100\n1000"]){
      await elegir("e-edades",texto);
      comprobar("Rechazar "+texto.replaceAll("\n","/"),await p.isHidden("#e-usar"));
    }
    if(await p.locator("#e-orden").count()){
      await elegir("e-edades","100,5\n1000");
      comprobar("Coma ambigua",await p.isHidden("#e-usar"));
      await elegir("e-edades","100, 500, 1000");
      comprobar("Lista histórica",!(await p.isHidden("#e-usar")));
      await elegir("e-edades",serie);
      await pulsar("e-usar");
      await p.reload();
      await p.waitForTimeout(800);
    await volver();
      comprobar("Recarga inmediata",JSON.stringify(await estado(p))===JSON.stringify(inicial));
      await p.evaluate(()=>document.querySelector("#e-oxcal").open=true);
      comprobar("Ocultar posición inferida",await p.isHidden("#e-pos"));
      await elegir("e-orden","lista");
      await elegir("e-edades","100-600\n300");
      await pulsar("e-usar");
      const muLista=Number((await estado(p))[0]);
      console.log("Mediana declarada",muLista,await p.inputValue("#e-orden"),await p.textContent("#e-res"));
      comprobar("Orden explícito",Math.abs(muLista-100)<2);
      await elegir("e-edades","0\n500");
      await elegir("e-escala","ap");
      await elegir("e-pos","2");
      await elegir("e-curva","150 1\n250 1");
      comprobar("Posición curva",!(await p.isHidden("#e-usar")) && (await p.locator("#e-tabla tbody tr").nth(1).textContent()).includes("curva"));
      await elegir("e-curva","150 1\n200 -2\n250 1");
      comprobar("Curva inválida bloquea todo",await p.isHidden("#e-usar"));
      await elegir("e-curva","");
      await elegir("e-edades",serie);
      await pulsar("e-usar");
      await elegir("p-mu",800);
      comprobar("Modo manual",!(await p.textContent("#p-mc")).includes("promedio") && (await estado(p))[0]==="800");
    }
    await elegir("e-edades","-50\n1000");
    await pulsar("e-usar");
    comprobar("AP firmado en probabilidad",(await estado(p))[5].includes("26 y 56"));
    await elegir("e-anio",1990);
    comprobar("Año incompatible",await p.isHidden("#e-usar") && !(await estado(p))[5]);
    await elegir("s-perfil","1 2\n2m 3\n3 4\n4 5");
    comprobar("Perfil inválido", (await p.textContent("#s-res")).includes("Línea 2"));
    assert.deepEqual(errores,[]);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
