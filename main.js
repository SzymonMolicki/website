"use strict";

const $ = query => document.querySelector(query);
const $$ = query => document.querySelectorAll(query);
const root = document.documentElement;
const dialog = $("dialog");
const rail = $(".rail");
const copy = $("#copy"), action = $("#action");
const storageKey = "orbita.v2.language";
function initialLanguage() {
  const preferred = (navigator.language || navigator.languages?.[0] || "en").toLowerCase().split(/[-_]/)[0];
  try {
    const chosen = localStorage.getItem(storageKey);
    if (["pl","es","en"].includes(chosen)) return chosen;
  } catch {}
  return ["pl","es"].includes(preferred) ? preferred : "en";
}
let current=0, lang=initialLanguage(), expanded=false;
root.lang=lang;
const scenes = [
  {
    key:"start", color:"#ff6a36", title:["Szymon","Molicki"],
    en:["Hi, I’m","I study Informatics at the Silesian University of Technology.","Home"],
    pl:["Cześć, tu","Studiuję informatykę na Politechnice Śląskiej.","Start"],
    es:["Hola, soy","Estudio Informática en la Universidad Tecnológica de Silesia.","Inicio"]
  },
  {
    key:"discerne", color:"#47bcff", title:["Discerne"], repo:"https://github.com/SzymonMolicki/discerne", play:"https://discerne.molicki.eu",
    en:["Language quiz","Eight short texts a day. Can you pick the right language from five possible answers?"],
    pl:["Quiz językowy","Osiem tekstów dziennie. Czy rozpoznasz język, mając do wyboru pięć odpowiedzi?"],
    es:["Juego de idiomas","Ocho textos breves al día. ¿Puedes reconocer el idioma de cada uno entre cinco opciones?"]
  },
  {
    key:"satellite", color:"#bf98ff",
    title:{
      en:["Satellite data","analysis using","artificial intelligence"],
      pl:["Analiza danych","satelitarnych","z wykorzystaniem","sztucznej inteligencji"],
      es:["Análisis de datos","satelitales mediante","inteligencia artificial"]
    },
    en:["Engineering project","Informatics · Silesian University of Technology","Satellite"],
    pl:["Projekt inżynierski","Informatyka · Politechnika Śląska","Satelita"],
    es:["Proyecto de ingeniería","Informática · Universidad Tecnológica de Silesia","Satélite"]
  },
  {
    key:"metrocars", color:"#ffdb32", title:["Metrocars"], repo:"https://github.com/SzymonMolicki/Car-Rental-Platform",
    en:["Web application","An online car rental service. Customers book cars while the team manages the fleet, rentals and payments."],
    pl:["Aplikacja webowa","Wypożyczalnia samochodów online. Klienci rezerwują auta, a zespół zarządza flotą, wynajmem i płatnościami."],
    es:["Aplicación web","Los clientes reservan coches en línea y el equipo gestiona la flota, los alquileres y los pagos."]
  },
  {
    key:"emendator", color:"#4aefb3", title:["Emendator"], repo:"https://github.com/SzymonMolicki/emendator-code-refinement",
    en:["Code refactoring","Local AI models make Python, JavaScript and TypeScript easier to read. Emendator checks every change before saving it."],
    pl:["Refaktoryzacja kodu","Lokalne modele AI poprawiają czytelność kodu w Pythonie, JavaScripcie i TypeScripcie. Emendator sprawdza każdą zmianę przed zapisem."],
    es:["Refactorización de código","Modelos locales de IA mejoran la legibilidad del código en Python, JavaScript y TypeScript. Emendator verifica cada cambio antes de guardarlo."]
  },
  {
    key:"high-seas-havoc", color:"#48e8f4", title:["High Seas","Havoc"], repo:"https://github.com/SzymonMolicki/High_Seas_Havoc_Game",
    en:["Arcade game","I built this 2D naval battle game in Python.","High Seas"],
    pl:["Gra zręcznościowa","W tej grze 2D, którą napisałem w Pythonie, stajesz do bitwy na morzu.","High Seas"],
    es:["Juego arcade","Un juego de batallas navales en 2D desarrollado en Python.","High Seas"]
  },
  {
    key:"spam-detection", color:"#ff739b", title:["Spam Detection","Web App"], repo:"https://github.com/c0pson/Spam-Detection-Web-App",
    en:["Message filtering","A web app that checks whether a message is likely to be spam.","Spam Detection"],
    pl:["Filtrowanie wiadomości","Aplikacja internetowa, która ocenia, czy wiadomość może być spamem.","Spam Detection"],
    es:["Filtrado de mensajes","Una aplicación web que evalúa si un mensaje puede ser spam.","Spam Detection"]
  }
];
const labels={
  en:{previous:"Previous projects",next:"More projects",explore:"Explore projects",code:"Code on GitHub",short:"Code",play:"Play now",pause:"Pause animation",resume:"Resume animation",hide:"Hide text",show:"Show text",scatter:"Scatter particles",rotate:"Rotate object",drag:"Drag to rotate",close:"Close",projects:"Projects",scroll:"Scroll"},
  pl:{previous:"Poprzednie projekty",next:"Więcej projektów",explore:"Zobacz projekty",code:"Kod na GitHubie",short:"Kod",play:"Zagraj",pause:"Wstrzymaj animację",resume:"Wznów animację",hide:"Ukryj tekst",show:"Pokaż tekst",scatter:"Rozprosz cząstki",rotate:"Obróć obiekt",drag:"Przeciągnij, by obrócić",close:"Zamknij",projects:"Projekty",scroll:"Przewiń"},
  es:{previous:"Proyectos anteriores",next:"Más proyectos",explore:"Ver proyectos",code:"Código en GitHub",short:"Código",play:"Jugar",pause:"Pausar animación",resume:"Reanudar animación",hide:"Ocultar texto",show:"Mostrar texto",scatter:"Dispersar partículas",rotate:"Girar objeto",drag:"Arrastra para girar",close:"Cerrar",projects:"Proyectos",scroll:"Desplázate"}
};
const space=spaceRenderer($("#space"));
function hint(element,text) {
  element.setAttribute("aria-label",text);
  if(element.id!=="sculpture")element.title=text;
}
function setControls(){
  const l=labels[lang];
  hint($("#pause"),space.paused?l.resume:l.pause);
  hint($("#expand"),expanded?l.show:l.hide);
  hint($("#sculpture"),space.paused?l.rotate:l.scatter);
  $("#hint span").textContent=space.paused?l.drag:$("#hint span").dataset[lang];
  hint($(".dismiss"),l.close);
  rail.setAttribute("aria-label",l.projects);
  hint($("#backward"),l.previous);hint($("#forward"),l.next);
  root.classList.toggle("paused",space.paused);
}
const titleFor=item=>item.title[lang] || item.title;
function setActions(item){
  const l=labels[lang], source=$("#source");
  const href=item.play || item.repo || (item.key==="start" ? "#discerne" : null);
  action.hidden=!href;
  source.hidden=!(item.play && item.repo);
  if(!href) {
    action.removeAttribute("href");
    return;
  }
  const mode=item.play?"play":item.repo?"code":"explore";
  action.dataset.mode=mode;
  $("#action span").textContent=l[mode];
  if(!source.hidden) {
    source.href=item.repo;hint(source,l.code);
    $("#source span").textContent=l.short;
  }
  action.href=href;
  if(mode!=="explore") {
    action.target="_blank";action.rel="noopener noreferrer";
  } else {
    action.removeAttribute("target");action.removeAttribute("rel");
  }
}
let visibleTabs = scenes.length;
function railEdges() {
  $("#backward").hidden=rail.scrollLeft<2;
  $("#forward").hidden=rail.scrollWidth-rail.clientWidth-rail.scrollLeft<2;
}
rail.addEventListener("scroll",railEdges,{passive:true});
function showTabs(first,animate) {
  const offset=Math.max(0,Math.min(first,scenes.length-visibleTabs));
  rail.scrollTo({left:rail.clientWidth*offset/visibleTabs,behavior:animate&&!space.paused?"smooth":"instant"});
  railEdges();
}
for (const [id,direction] of [["#backward",-1],["#forward",1]]) {
  $(id).addEventListener("click",()=>{
    const first=Math.round(rail.scrollLeft*visibleTabs/rail.clientWidth);
    showTabs(first+direction*(visibleTabs-1),true);
  });
}
function centerTab(animate) {
  const menu=rail.parentElement,width=menu.clientWidth;
  const compact=width < 95*scenes.length;
  menu.classList.toggle("compact",compact);
  visibleTabs=compact ? Math.max(3,Math.floor((width-44)/94)) : scenes.length;
  rail.style.setProperty("--visible",visibleTabs);
  showTabs(current-Math.floor(visibleTabs/2),animate);
}
function display(reveal) {
  const item=scenes[current], title=titleFor(item);
  copy.classList.remove("reveal");
  root.style.setProperty("--accent",item.color);
  root.style.setProperty("--index",current);
  root.classList.toggle("project",current>0);
  root.dataset.scene=item.key;
  $("#label").textContent=item[lang][0];
  const heading=$("h1");
  heading.replaceChildren();
  heading.setAttribute("aria-label",title.join(" "));
  title.forEach((text,i)=>{
    const line=document.createElement("span"),inner=document.createElement("b");
    inner.textContent=text;
    if(text==="Szymon")inner.innerHTML="S<span class='kern'>z</span>ymon";
    if(text==="Molicki")inner.innerHTML="Molic<span class='kern'>k</span>i";
    if(i===title.length-1)inner.append(document.createElement("i"));
    line.append(inner);heading.append(line);
  });
  document.title=(current?title.join(" ")+" · ":"")+"Szymon Molicki — molicki.eu";
  $("#description").textContent=item[lang][1];
  $('meta[name="description"]').content=title.join(" ")+". "+item[lang][1];
  setActions(item);
  $$(".rail button").forEach((el,i)=>{
    const name=titleFor(scenes[i]).join(" "), short=scenes[i][lang][2] || name;
    el.querySelector("span").textContent=short;
    hint(el,i?name:short);
    if(i===current)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');
  });
  centerTab(reveal);
  setControls();
  if(reveal&&!space.paused){void copy.offsetWidth;copy.classList.add("reveal")}
}
window.addEventListener("resize",()=>centerTab(false));
function go(n,first=false) {
  if(n<0||n>=scenes.length||(!first&&current===n))return;
  current=n;display(true);space.select(current,first);
}
function route(){
  const n=scenes.findIndex(item=>location.hash==="#"+item.key);
  return n<0?0:n;
}
function jump(n){
  if(current===n)return;
  location.hash=scenes[n].key;
  go(n);
}
function step(n) {jump((current+n+scenes.length)%scenes.length)}
window.addEventListener("hashchange",()=>go(route()));
$$("[data-to]").forEach(el=>el.addEventListener("click",event=>{
  event.preventDefault();jump(Number(el.dataset.to));
}));
action.addEventListener("click",event=>{
  if(!current){event.preventDefault();jump(1)}
});
function language(next) {
  lang=next;root.lang=lang;
  $(".tools").dataset.wheel=labels[lang].scroll;
  $$("[data-pl]").forEach(el=>el.textContent=el.dataset[lang]);
  $$(".langs button").forEach(el=>el.setAttribute("aria-pressed",String(el.lang===lang)));
}
$$(".langs button").forEach(el=>el.addEventListener("click",()=>{
  language(el.lang);display(false);
  try{localStorage.setItem(storageKey,lang)}catch{}
}));
function toggleView(){
  expanded=!expanded;root.classList.toggle("immersive",expanded);
  space.expand(expanded);setControls();
}
$("#expand").addEventListener("click",toggleView);
$("#pause").addEventListener("click",()=>{space.pause(!space.paused);setControls()});
$("#bio").addEventListener("click",()=>dialog.showModal());
$(".dismiss").addEventListener("click",()=>dialog.close());
dialog.addEventListener("click",event=>{if(event.target===dialog)dialog.close()});
window.addEventListener("keydown",event=>{
  if(dialog.open||event.ctrlKey||event.metaKey||event.altKey)return;
  if(event.key==="Escape"&&expanded)toggleView();
  if(["ArrowDown","ArrowRight","ArrowUp","ArrowLeft"].includes(event.key)){
    event.preventDefault();if(event.repeat)return;
    step(["ArrowDown","ArrowRight"].includes(event.key)?1:-1);
  }
  if(event.key==="Home")jump(0);
  if(event.key==="End")jump(scenes.length-1);
});
let sum=0, lastWheel=-1000, lastChange=-1000;
window.addEventListener("wheel",event=>{
  if(dialog.open||event.ctrlKey||event.metaKey||document.body.scrollHeight>innerHeight+2)return;
  if(rail.contains(event.target)&&rail.scrollWidth>rail.clientWidth&&Math.abs(event.deltaX)>Math.abs(event.deltaY))return;
  event.preventDefault();
  const t=performance.now();
  if(t-lastWheel>150)sum=0;
  lastWheel=t;
  if(t-lastChange<1050)return;
  const delta=Math.abs(event.deltaX)>Math.abs(event.deltaY)?event.deltaX:event.deltaY;
  sum+=delta*(event.deltaMode===1?32:event.deltaMode===2?innerHeight:1);
  if(Math.abs(sum)>48) {step(Math.sign(sum));sum=0;lastChange=t}
},{passive:false});
let swipe;
$(".page").addEventListener("touchstart",e=>{
  swipe=e.touches.length===1 && !e.target.closest("button,a,dialog") ? e.touches[0] : null;
},{passive:true});
$(".page").addEventListener("touchend",e=>{
  if(!swipe)return;
  const dx=e.changedTouches[0].clientX-swipe.clientX,dy=e.changedTouches[0].clientY-swipe.clientY;
  if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.6)step(-Math.sign(dx));
  swipe=null;
},{passive:true});
language(lang);go(route(),true);
