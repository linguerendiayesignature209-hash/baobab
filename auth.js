// Baobab Élan : compte (téléphone + mot de passe), code à usage unique, code de récupération.
(()=>{
const URL_="https://hmfkhgpuvafssbztqrkn.supabase.co", KEY_="sb_publishable_oYtRRXXR3uyNT0E3-JCeKw_-RiWLvo_";
const SK="br27_sess", RK="br27_recup";
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}}, set=(k,v)=>{try{v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}};
let tok=null;
async function call(path,body,token,extra){
  let r;try{r=await fetch(URL_+path,{method:body?"POST":"GET",headers:Object.assign({apikey:KEY_,"Content-Type":"application/json"},token?{Authorization:"Bearer "+token}:{},extra||{}),body:body?JSON.stringify(body):undefined})}
  catch(e){throw Error("Pas de connexion internet. Réessaie avec le réseau.")}
  const d=await r.json().catch(()=>null);
  if(!r.ok){const m=(d&&(d.error_code||d.msg||d.message||d.error_description))||"";
    throw Error(/already|exists/i.test(m)?"Ce numéro a déjà un compte : touche « J’ai un compte ».":/invalid.*(credential|grant)/i.test(m)?"Numéro ou mot de passe incorrect.":/rate/i.test(m)?"Trop d’essais. Patiente quelques minutes.":"Le service n’a pas répondu correctement. Réessaie.")}
  return d;
}
function keep(d,phone){if(!tok)owner=null;tok=d.access_token;set(SK,JSON.stringify({r:d.refresh_token,p:phone}))}
async function token(){
  if(tok)return tok;const s=JSON.parse(get(SK)||"null");if(!s)throw Error("Reconnecte-toi.");
  const d=await call("/auth/v1/token?grant_type=refresh_token",{refresh_token:s.r});keep(d,s.p);return tok;
}
const rpc=async(f,a)=>call("/rest/v1/rpc/"+f,a||{},await token());
function phoneOf(v){let n=v.replace(/\D/g,"").replace(/^00/,"");if(n.length===9&&n[0]==="7")n="221"+n;if(n.length<10||n.length>15)throw Error("Numéro incomplet. Ex. : 77 123 45 67 (hors Sénégal, ajoute l’indicatif).");return n}
const email=p=>p+"@baobab-elan.app";
const WHY={invalide:"Ce code n’est pas reconnu. Vérifie-le.",utilise:"Ce code a déjà été utilisé sur un autre compte.",connexion:"Reconnecte-toi."};
async function redeem(code){const p=await rpc("redeem_code",{p_code:code});if(WHY[p])throw Error(WHY[p]);return p}
function grant(plan){PLAN=plan==="ess"?"ess":"pre";set("br27_plan",PLAN)}
function enter(){document.getElementById("tabs").style.display="";if(hasPin())lock();else render()}

const inp=(id,l,type,extra)=>'<label class="l" for="'+id+'">'+l+'</label><input type="'+type+'" id="'+id+'" '+(extra||"")+' style="width:100%;min-height:48px;font:inherit;border-radius:12px;border:1px solid var(--line);background:var(--bg);color:var(--ink);padding:0 12px">';
const PAYS=[["221","🇸🇳 Sénégal",9,"77 123 45 67"],["225","🇨🇮 Côte d’Ivoire",10,"07 12 34 56 78"],["223","🇲🇱 Mali",8],["224","🇬🇳 Guinée",9],["222","🇲🇷 Mauritanie",8],["220","🇬🇲 Gambie",7],["226","🇧🇫 Burkina Faso",8],["227","🇳🇪 Niger",8],["228","🇹🇬 Togo",8],["229","🇧🇯 Bénin",10],["237","🇨🇲 Cameroun",9],["241","🇬🇦 Gabon",8],["242","🇨🇬 Congo",9],["243","🇨🇩 RD Congo",9],["212","🇲🇦 Maroc",9],["33","🇫🇷 France",9],["32","🇧🇪 Belgique",9],["41","🇨🇭 Suisse",9],["39","🇮🇹 Italie",10],["34","🇪🇸 Espagne",9],["1","🇺🇸🇨🇦 USA / Canada",10],["","🌍 Autre pays",15,"+ indicatif et numéro"]];
const PH=()=>'<label class="l" for="a-cc">Ton pays</label><select id="a-cc" style="width:100%;min-height:48px;font:inherit;border-radius:12px;border:1px solid var(--line);background:var(--bg);color:var(--ink);padding:0 12px">'+PAYS.map(p=>'<option value="'+p[0]+'">'+p[1]+(p[0]?" (+"+p[0]+")":"")+'</option>').join("")+'</select>'+inp("a-tel","Numéro de téléphone","tel",'autocomplete="tel-national" inputmode="tel" placeholder="77 123 45 67"');
function phoneFrom(cc,v){
  let n=v.replace(/\D/g,"");const intl=/^\s*(\+|00)/.test(v);n=n.replace(/^00/,"");
  if(!cc){if(!intl||n.length<8||n.length>15)throw Error("Écris ton numéro avec + et l’indicatif du pays.");return n}
  const p=PAYS.find(x=>x[0]===cc), len=p[2];
  if(intl||n.length>len+1){if(!n.startsWith(cc))throw Error("Ce numéro ne correspond pas au pays choisi.");n=n.slice(cc.length)}
  if(["33","32","41"].includes(cc))n=n.replace(/^0/,"");
  const max=cc==="39"?[9,10]:cc==="241"?[8,9]:[len];
  if(!max.includes(n.length))throw Error("Le numéro doit avoir "+max.join(" ou ")+" chiffres.");
  if(cc==="221"&&!/^7[05678]/.test(n))throw Error("Un mobile sénégalais commence par 70, 75, 76, 77 ou 78.");
  if(/^(\d)\1+$/.test(n)||"01234567890".includes(n)||"9876543210".includes(n))throw Error("Ce numéro n’est pas valide. Écris ton vrai numéro.");
  return cc+n;
}
document.addEventListener("change",e=>{if(e.target.id!=="a-cc")return;const p=PAYS.find(x=>x[0]===e.target.value);document.getElementById("a-tel").placeholder=p[3]||(p[2]+" chiffres")});
const PW=l=>inp("a-pw",l,"password",'autocomplete="current-password"'), CODE=l=>inp("a-code",l,"text",'autocapitalize="characters" autocomplete="off"');
const link=(m,t)=>'<p style="text-align:center"><button class="btn ghost" data-am="'+m+'">'+t+'</button></p>';
const myPhone=()=>(JSON.parse(get(SK)||"{}")).p||"";
const plans=()=>'<p>Ton compte : <b>+'+myPhone()+'</b><br><span class="hint">Ton code sera envoyé sur WhatsApp à ce numéro uniquement.</span><br><span class="hint">Numéro faux ? Touche « Utiliser un autre numéro ».</span></p>'+[["Essentiel","3 000","Priorités, habitudes, journal, semaine et mois"],["Premium","5 000","Tout l’Essentiel + Vision Board, parcours, finances"]].map(p=>'<p style="border:2px solid var(--gold);border-radius:16px;padding:12px;text-align:center"><b>'+p[0]+' · '+p[1]+' FCFA</b><br><span class="hint">'+p[2]+'</span><br><a class="btn" style="display:inline-block;text-decoration:none;margin-top:8px" target="_blank" rel="noopener" href="https://wa.me/221752099636?text='+encodeURIComponent("Bonjour, je choisis la formule "+p[0]+" de Baobab Élan. Mon numéro de compte : +"+myPhone())+'">Choisir '+p[0]+'</a></p>').join("")+'<p class="hint" style="text-align:center">💙 Paiement par Wave. Paiement unique, accès jusqu’au 31 décembre 2027.</p>';
const VIEWS={
  new:['Créer mon compte',()=>PH()+PW("Mot de passe (8 caractères au moins)")+inp("a-pw2","Écris encore ton mot de passe","password",'autocomplete="new-password"'),"Créer mon compte",()=>link("in","J’ai un compte")],
  in:['Me connecter',()=>PH()+PW("Mot de passe"),"Me connecter",()=>link("new","Créer mon compte")+link("lost","Mot de passe oublié")],
  lost:['Nouveau mot de passe',()=>PH()+'<p class="hint">Code REC- perdu ? Écris-nous sur WhatsApp <b>depuis le numéro de ton compte</b> : nous t’envoyons un mot de passe provisoire.</p>'+CODE("Code de récupération")+PW("Nouveau mot de passe (8 caractères au moins)"),"Changer le mot de passe",()=>link("in","Retour")],
  code:['Choisis ta formule',()=>plans()+CODE("Tu as reçu ton code ? Écris-le ici"),"Activer mon accès",()=>link("in","Utiliser un autre numéro")]};
let box=null;
// Masque la vente : partout après l'activation, et sur les écrans des personnes déjà inscrites
const sales=all=>{const m=box.dataset.mode;for(const el of box.parentNode.children)if(el!==box)el.hidden=all||((m==="in"||m==="lost"||m==="code")&&(el.matches(".pres")||/FCFA/.test(el.textContent)))};
function show(mode,msg){
  const v=VIEWS[mode];box.dataset.mode=mode;
  box.innerHTML='<h2>'+v[0]+'</h2>'+v[1]()+'<p style="margin:14px 0 0;text-align:center"><button class="btn" id="a-go">'+v[2]+'</button></p><p class="hint" id="a-msg" role="alert">'+(msg||"")+'</p>'+v[3]()+'<p style="text-align:center"><a href="'+HELP+'" target="_blank" rel="noopener">Besoin d’aide ? WhatsApp</a></p>';
  if(!box.parentNode.querySelector("nav.pres"))sales(false);
}
function recovery(code){
  sales(true);window.scrollTo(0,0);
  box.innerHTML='<h2>Note ce code maintenant</h2><p class="hint">C’est le seul moyen de retrouver ton compte si tu oublies ton mot de passe. Fais une capture d’écran.</p><p style="font:700 20px monospace;text-align:center;overflow-wrap:anywhere">'+esc(code)+'</p><p style="text-align:center"><button class="btn" id="a-ok">Je l’ai noté</button></p>';
  box.querySelector("#a-ok").onclick=()=>{set(RK,null);enter()};
}
async function finish(){
  const ph=(JSON.parse(get(SK)||"{}")).p, st=get("br27_c_"+ph);
  if(st){const d=JSON.parse(st);for(const k in d)set(k,d[k]);if(d.bigreset2027)S=JSON.parse(d.bigreset2027);set("br27_c_"+ph,null)}
  else if(!Object.keys(S.days||{}).length){
    try{const old=await last();
      if(old&&confirm("Une sauvegarde en ligne existe ("+day(old.updated_at)+"). La récupérer sur cet appareil ?")){const d=JSON.parse(old.data);S=JSON.parse(d.carnet);set("bigreset2027",d.carnet);if(d.vision)set(VK,d.vision)}}catch(e){}
  }
  const c=await rpc("ensure_recovery");if(c)set(RK,c);
  const pending=get(RK);if(pending)recovery(pending);else enter();
}
async function submit(){
  const val=id=>(box.querySelector("#"+id)||{}).value||"", mode=box.dataset.mode, b=box.querySelector("#a-go"), m=box.querySelector("#a-msg");
  b.disabled=true;m.textContent="Un instant…";
  try{
    if(mode==="code"){grant(await redeem(val("a-code")));return await finish()}
    const phone=phoneFrom(val("a-cc"),val("a-tel")), pw=val("a-pw");
    if(mode!=="in"&&pw.length<8)throw Error("Mot de passe trop court : 8 caractères au moins.");
    if(mode==="lost"){
      if(!await call("/rest/v1/rpc/reset_password",{p_phone:phone,p_code:val("a-code"),p_new:pw}))throw Error("Numéro ou code de récupération incorrect.");
      set(RK,null);return show("in","Mot de passe changé. Connecte-toi.");
    }
    if(mode==="new"){
      if(val("a-pw2")!==pw)throw Error("Les deux mots de passe sont différents.");
      const d=await call("/auth/v1/signup",{email:email(phone),password:pw});keep(d,phone);set(RK,null);
      return show("code","Compte créé ✓ Choisis ta formule.");
    }else{
      keep(await call("/auth/v1/token?grant_type=password",{email:email(phone),password:pw}),phone);set(RK,null);
      const rows=await call("/rest/v1/profiles?select=plan",null,tok);
      if(!rows.length)return show("code","Ton compte attend son code d’activation.");
      grant(rows[0].plan);
    }
    await finish();
  }catch(e){m.textContent=e.message;b.disabled=false}
}
const FAQ=[["Faut-il internet ?","Oui pour créer le compte et sauvegarder en ligne. Le carnet est prévu pour fonctionner ensuite sans connexion."],["C’est pour qui ?","Pour les femmes et les hommes qui veulent avancer par petits pas."],["Et si je change de téléphone ?","Sauvegarde ton carnet en ligne avant, puis récupère-le avec ton compte."],["Puis-je partager mon code ?","Non : un code active un seul compte."],["Jusqu’à quand ?","L’accès est valable jusqu’au 31 décembre 2027."],["Est-ce une thérapie ?","Non. Baobab Élan ne remplace pas un professionnel de santé."]];
const faqHtml=()=>FAQ.map(q=>'<details><summary style="text-transform:none;letter-spacing:0">'+q[0]+'</summary><p>'+q[1]+'</p></details>').join("");
const HELP="https://wa.me/221752099636?text="+encodeURIComponent("Bonjour, j’ai besoin d’aide avec Baobab Élan.");
function presentation(){
  const root=box.parentNode, price=[...root.children].find(el=>el!==box&&/FCFA/.test(el.textContent)); if(!price)return;
  price.id="s-tarifs";
  price.querySelector("h2").insertAdjacentHTML("afterend",'<p><b>💙 Paiement par Wave</b></p>');
  const card=(id,t,c)=>'<div class="card pres" id="'+id+'"><h2>'+t+'</h2>'+c+'</div>';
  price.insertAdjacentHTML("beforebegin",
    card("s-apercu","Aperçu",'<p>Ton baobab grandit avec tes journées actives.</p><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;text-align:center;font-size:12px">'+["Jeune pousse","Petit arbre","Grand baobab","Ma forêt"].map((n,i)=>'<div><img src="etape'+(i+1)+'.jpg" alt="" style="width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:12px"><br>'+n+'</div>').join("")+'</div>')+
    card("s-fonctions","Fonctionnalités",'<p>☀️ 3 priorités et une mission chaque jour<br>🔁 Habitudes, semaine et mois<br>📓 Journal et lettre à ton futur toi<br>🌟 Premium : Vision Board, parcours guidés, finances, bilans</p>'));
  box.insertAdjacentHTML("beforebegin",card("s-faq","Questions fréquentes",faqHtml()));
  box.insertAdjacentHTML("beforebegin",'<div class="card pres" id="s-avis">'+avis()+'</div><div class="pres" id="s-contact">'+contact()+'</div>');
  root.children[0].insertAdjacentHTML("afterend",'<p class="pres" style="text-align:center"><button class="btn" data-porte="new" style="width:100%;min-height:56px">Je n’ai pas de compte</button><br><br><button class="btn ghost" data-porte="in" style="width:100%;min-height:56px">J’ai un compte</button></p>');
  box.id="s-compte";
  price.parentNode.querySelector("#s-apercu").insertAdjacentHTML("beforebegin",'<nav class="pres" aria-label="Menu" style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px;padding:8px 0">'+[["accueil","Accueil"],["apercu","Aperçu"],["fonctions","Fonctions"],["tarifs","Tarifs"],["faq","FAQ"],["avis","Avis"],["contact","Contact"],["compte","Mon compte"]].map(x=>'<button class="btn ghost" data-aller="s-'+x[0]+'" style="flex:none">'+x[1]+'</button>').join("")+'</nav>');
}
function page(id){
  const root=box.parentNode, nav=root.querySelector("nav.pres"), all=[...root.children];
  all.forEach((el,i)=>{if(el===nav)return;
    el.hidden=id==="s-accueil"?!(i<all.indexOf(nav)):!(el.id===id||i===0)});
  nav.querySelectorAll("button[data-aller]").forEach(b=>{const on=b.dataset.aller===id;b.classList.toggle("ghost",!on);b.setAttribute("aria-current",on?"page":"false")});
  if(id==="s-accueil"){const t=document.getElementById("s-compte");t.hidden=true}
  window.scrollTo(0,0);
}
document.addEventListener("click",e=>{const b=e.target.closest("[data-aller]");if(b)page(b.dataset.aller)});
function screen_(){
  gate();                       // garde l'écran de vente (prix, boutons WhatsApp)
  box=document.getElementById("kc").closest(".card");
  const had=get("br27_plan");PLAN=null;
  box.onclick=e=>{const t=e.target.closest("[data-am]");if(t)show(t.dataset.am);else if(e.target.id==="a-go")submit()};
  box.onkeydown=e=>{if(e.key==="Enter"&&e.target.tagName==="INPUT")submit()};
  presentation();
  const wait=get(SK)&&!had;
  show(wait?"code":"new",had?"Ton carnet est toujours là. Crée ton compte.":"");
  if(box.parentNode.querySelector("nav.pres"))page(had||wait?"s-compte":"s-accueil");const lp=get("br27_last");if(lp&&!get(SK)){setTimeout(()=>{page("s-compte");show("in");const c=PAYS.find(p=>p[0]&&lp.startsWith(p[0]));if(c){document.getElementById("a-cc").value=c[0];document.getElementById("a-tel").value=lp.slice(c[0].length)}},30)}setTimeout(()=>{welcome();page(had||wait?"s-compte":"s-accueil")},0);
}
window.baBoot=()=>{
  const ok=get("br27_plan")&&(get(SK)&&!get(RK)||!navigator.onLine);
  if(!CFG.accessRequired||ok){if(hasPin())lock();else render()}else screen_();
};
// Passage à Premium : le code est vérifié par le serveur
document.addEventListener("click",async e=>{
  if(!e.target.closest("[data-up]"))return;e.stopImmediatePropagation();
  const m=document.getElementById("um");m.textContent="Un instant…";
  try{const p=await redeem(document.getElementById("uc").value);if(p==="ess")throw Error("Ce code correspond à la formule Essentiel.");grant(p);stamp();render()}
  catch(x){m.textContent=x.message;if(/Reconnecte/.test(x.message))screen_()}
},true);

// ===== Espace propriétaire (le serveur vérifie les droits à chaque action) =====
let owner=null, asking=false;
let app=null;
const field='style="width:100%;min-height:48px;font:inherit;border-radius:12px;border:1px solid var(--line);background:var(--bg);color:var(--ink);padding:0 12px"';
async function addButton(){
  if(!app.querySelector(".mgrid")||app.querySelector("#own-btn")||!get(SK))return;
  if(owner===null){
    if(asking||!navigator.onLine)return;asking=true;
    try{owner=await rpc("is_owner")===true}catch(e){}
    asking=false;
  }
  if(owner&&app.querySelector(".mgrid")&&!app.querySelector("#own-btn"))
    app.insertAdjacentHTML("afterbegin",'<p><button class="btn" id="own-btn" style="width:100%">👑 Espace propriétaire</button></p>');
}
function panel(){
  app.innerHTML='<p><button class="btn ghost" id="own-back">‹ Retour</button></p><div class="card"><h2>🔐 Mon audit de vie 2027</h2><details><summary>Ouvrir mon audit</summary><textarea id="aud-txt" rows="22" aria-label="Mon audit de vie" placeholder="Colle ici ton audit de vie" '+field+'>'+esc(S.ui.audit||"")+'</textarea><p><button class="btn" id="aud-save">Enregistrer</button></p><p class="hint" id="aud-msg" role="status">Reste sur cet appareil, et dans ta sauvegarde en ligne si tu en fais une.</p></details></div><div class="card"><h2>Créer un code</h2><label class="l">Formule</label><select id="own-plan" '+field+'><option value="ess">Essentiel · 3 000 FCFA</option><option value="pre">Premium · 5 000 FCFA</option></select><label class="l">Nom de la cliente</label><input type="text" id="own-name" '+field+'><label class="l">Son numéro WhatsApp</label><input type="tel" id="own-tel" '+field+'><p><button class="btn" id="own-new">Créer le code</button></p><p class="hint" id="own-msg" role="alert"></p><div id="own-out"></div></div><div class="card"><h2>Codes pour Chariow</h2><p class="hint">50 codes de la formule choisie en haut. Copie-les tout de suite : ils ne seront plus affichés.</p><p><button class="btn" id="own-lot">Créer 50 codes</button></p><p class="hint" id="lot-msg" role="alert"></p><div id="lot-out"></div></div><div class="card"><h2>Fichier pour Chariow</h2><p class="hint">Colle ta note avec les codes d’une seule formule. Rien n’est envoyé sur internet.</p><textarea id="txt-in" rows="6" '+field+'></textarea><p><button class="btn" id="txt-go">Télécharger le fichier .txt</button></p><p class="hint" id="txt-msg" role="alert"></p></div><div class="card"><h2>Mot de passe oublié d’une cliente</h2><p class="hint">Seulement si elle t’écrit depuis le numéro de son compte.</p><label class="l" for="rs-tel">Son numéro</label><input type="tel" id="rs-tel" '+field+'><p><button class="btn" id="rs-go">Créer un mot de passe provisoire</button></p><p class="hint" id="rs-msg" role="alert"></p></div><div class="card"><h2>Suivi des codes</h2><div id="own-list"><p class="hint">Chargement…</p></div></div>';
  window.scrollTo(0,0);list();
}
async function list(){
  const el=document.getElementById("own-list");
  try{
    const rows=await rpc("owner_list_codes"), used=rows.filter(r=>r.used_at), shown=rows.filter(r=>r.used_at||r.label!=="v1");
    el.innerHTML='<p><b>'+used.length+' utilisé(s)</b> · '+(rows.length-used.length)+' libre(s)</p>'+shown.map(r=>'<p style="border-top:1px solid var(--line);padding-top:8px;overflow-wrap:anywhere"><b>'+esc(r.label||"Sans nom")+'</b> · '+(r.plan==="pre"?"Premium":r.plan==="ess"?"Essentiel":"Propriétaire")+'<br><span class="hint">'+(r.used_at?"Utilisé le "+new Date(r.used_at).toLocaleDateString("fr-FR")+" par "+esc(r.identifiant||"compte supprimé"):"Pas encore utilisé")+'</span></p>').join("");
  }catch(e){el.innerHTML='<p class="hint">'+esc(e.message)+'</p>'}
}
async function create(btn){
  const v=id=>document.getElementById(id).value.trim(), m=document.getElementById("own-msg"), plan=v("own-plan"), name=v("own-name");
  if(!name){m.textContent="Écris le nom de la cliente.";return}
  let tel="";try{if(v("own-tel"))tel=phoneOf(v("own-tel"))}catch(e){m.textContent=e.message;return}
  btn.disabled=true;m.textContent="Un instant…";
  try{
    const code=(await rpc("owner_create_codes",{p_plan:plan,p_n:1,p_label:name}))[0];
    const text="Bonjour "+name+", voici ton code Baobab Élan "+(plan==="pre"?"Premium":"Essentiel")+" : "+code+"\nOuvre "+location.href.split(/[?#]/)[0]+" puis touche « Créer mon compte ». Ce code sert pour un seul compte.";
    m.textContent="Envoie ce code maintenant : il ne sera plus affiché.";
    document.getElementById("own-out").insertAdjacentHTML("afterbegin",'<p style="font:700 18px monospace;overflow-wrap:anywhere;user-select:all">'+esc(code)+'</p><p><a class="btn" style="display:inline-block;text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/'+tel+'?text='+encodeURIComponent(text)+'">Envoyer par WhatsApp</a></p>');
    list();
  }catch(e){m.textContent=e.message}
  btn.disabled=false;
}
async function lot(btn){
  const m=document.getElementById("lot-msg"), plan=document.getElementById("own-plan").value, nom=plan==="pre"?"Premium":"Essentiel";
  if(!confirm("Créer 50 codes "+nom+" ?"))return;
  btn.disabled=true;m.textContent="Un instant…";
  try{
    const codes=(await rpc("owner_create_codes",{p_plan:plan,p_n:50,p_label:"Chariow "+nom})).join("\n");
    document.getElementById("lot-out").insertAdjacentHTML("afterbegin",'<p><b>'+nom+'</b></p><textarea readonly rows="8" '+field+'>'+esc(codes)+'</textarea><p><button class="btn" id="lot-copy">Copier les 50 codes</button></p>');
    m.textContent="50 codes "+nom+" créés.";list();
  }catch(x){m.textContent=x.message}
  btn.disabled=false;
}
document.addEventListener("click",e=>{
  const b=e.target.closest("#lot-copy");if(!b)return;
  const t=b.parentNode.previousElementSibling;
  navigator.clipboard.writeText(t.value).then(()=>b.textContent="Copié ✓",()=>{t.select();b.textContent="Appuie longuement sur les codes pour copier"});
});
document.addEventListener("click",e=>{
  if(e.target.id!=="txt-go")return;
  const m=document.getElementById("txt-msg"), found=document.getElementById("txt-in").value.toUpperCase().match(/\b(ESS|PRE)(-[0-9A-F]{4}){3}\b/g)||[], codes=[...new Set(found)];
  if(!codes.length){m.textContent="Aucun code trouvé. Colle toute ta note.";return}
  const ess=codes.filter(c=>c.startsWith("ESS")).length;
  if(ess&&ess<codes.length){m.textContent="Il y a des codes Essentiel ET Premium. Colle une seule formule.";return}
  const nom=ess?"essentiel":"premium", a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([codes.join("\n")],{type:"text/plain"}));a.download="codes-"+nom+".txt";a.click();
  m.textContent=codes.length+" codes "+nom+" dans le fichier codes-"+nom+".txt (Téléchargements).";
});
document.addEventListener("click",e=>{
  if(e.target.id==="own-lot")lot(e.target);
  const id=(e.target.closest("button")||{}).id;
  if(id==="own-btn")panel();else if(id==="own-back")render();else if(id==="own-new")create(e.target.closest("button"));
});
document.addEventListener("DOMContentLoaded",()=>{app=document.getElementById("app");new MutationObserver(addButton).observe(app,{childList:true});addButton()});

// ===== Sauvegarde en ligne, uniquement quand la personne touche le bouton =====
const VK="baobab_elan_vision_board_2027";
const last=async()=>(await call("/rest/v1/backups?select=data,updated_at",null,await token()))[0];
const day=d=>new Date(d).toLocaleString("fr-FR",{dateStyle:"long",timeStyle:"short"});
function addBackup(){
  if(!app.querySelector(".mgrid")||app.querySelector("#bk-card")||!get(SK))return;
  app.insertAdjacentHTML("beforeend",'<div class="card" id="bk-card"><h2>☁️ Sauvegarde en ligne</h2><p class="hint">Pour retrouver ton carnet sur un autre téléphone. Rien n’est envoyé sans ton geste.</p><p><button class="btn" id="bk-save">Sauvegarder maintenant</button></p><p><button class="btn ghost" id="bk-load">Récupérer ma sauvegarde</button></p><p class="hint" id="bk-msg" role="alert"></p></div>');
}
async function backup(btn,save){
  const m=document.getElementById("bk-msg");btn.disabled=true;m.textContent="Un instant…";
  try{
    const old=await last();
    if(save){
      if(old&&!confirm("Remplacer ta sauvegarde du "+day(old.updated_at)+" ?")){m.textContent="Rien n’a changé.";return}
      const data=JSON.stringify({carnet:JSON.stringify(S),vision:get(VK)});
      if(new TextEncoder().encode(data).length>=3000000)throw Error("Sauvegarde trop lourde : retire quelques images du Vision Board.");
      const s=JSON.parse(get(SK)), me=await call("/auth/v1/user",null,await token());
      await call("/rest/v1/backups",{user_id:me.id,data:data,updated_at:new Date().toISOString()},await token(),{Prefer:"resolution=merge-duplicates,return=minimal"});
      m.textContent="Sauvegardé ✓ le "+day(Date.now());
    }else{
      if(!old){m.textContent="Aucune sauvegarde en ligne pour ce compte.";return}
      if(!confirm("Récupérer la sauvegarde du "+day(old.updated_at)+" ? Elle remplacera le carnet de ce téléphone.")){m.textContent="Rien n’a changé.";return}
      const d=JSON.parse(old.data);S=JSON.parse(d.carnet);
      localStorage.setItem("bigreset2027",d.carnet);if(d.vision)localStorage.setItem(VK,d.vision);
      location.reload();
    }
  }catch(e){m.textContent=e.message}
  finally{btn.disabled=false}
}
document.addEventListener("click",e=>{const b=e.target.closest("#bk-save,#bk-load");if(b)backup(b,b.id==="bk-save")});
document.addEventListener("DOMContentLoaded",()=>{new MutationObserver(addBackup).observe(app,{childList:true});addBackup()});

const MOM=[["🌅","Matin"],["☀️","Midi"],["🌤️","Après-midi"],["🌙","Soir"]];
const today=()=>new Date().toLocaleDateString("sv-SE");
function moments(){
  const v=((S.ui.mom||{})[today()])||[];
  return '<h2>Mes moments · aujourd’hui</h2><div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px">'+MOM.map((m,i)=>'<button class="btn'+(v[i]?'':' ghost')+'" data-mom="'+i+'" aria-pressed="'+!!v[i]+'" style="min-height:64px">'+m[0]+' '+m[1]+(v[i]?' ✓':'')+'</button>').join("")+'</div><p class="hint">Touche un moment, puis note en une ligne ce que tu as fait.</p>'+MOM.map((m,i)=>v[i]?'<label class="l">'+m[1]+'</label><input type="text" data-momn="'+i+'" value="'+esc((((S.ui.momN||{})[today()])||[])[i]||"")+'" placeholder="'+["Ex. : prière et un verre d’eau","Ex. : repas sans téléphone","Ex. : 10 minutes de marche","Ex. : merci pour cette journée"][i]+'">':"").join("");
}
function extras(){
  const pri=[...app.children].find(el=>/Mes 3 priorités/.test((el.querySelector("h2")||{}).textContent||""));
  if(pri&&!app.querySelector("#mom-card"))pri.insertAdjacentHTML("beforebegin",'<div class="card" id="mom-card">'+moments()+'</div>');
  const title=app.querySelector("[data-back]+b");
  if(title&&title.textContent==="Aide"&&!app.querySelector("#help-card"))app.insertAdjacentHTML("beforeend",'<div id="help-card"><div class="card"><h2>Questions fréquentes</h2>'+faqHtml()+'</div>'+contact()+'</div>');
}
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-mom]");if(!b)return;
  const d=today();S.ui.mom=S.ui.mom||{};const v=S.ui.mom[d]||[0,0,0,0];v[b.dataset.mom]=v[b.dataset.mom]?0:1;S.ui.mom[d]=v;
  try{localStorage.setItem("bigreset2027",JSON.stringify(S))}catch(x){}
  document.getElementById("mom-card").innerHTML=moments();
});
document.addEventListener("DOMContentLoaded",()=>{new MutationObserver(extras).observe(app,{childList:true});extras()});

const MAIL="linguerendiayesignature209@gmail.com";
const AVIS=[]; // Ajouter uniquement de vrais avis, avec accord : ["Prénom","Son message"]
const avis=()=>'<h2>Avis</h2>'+(AVIS.length?AVIS.map(a=>'<p>« '+esc(a[1])+' »<br><b>'+esc(a[0])+'</b></p>').join(""):'<p>Les premiers avis arrivent bientôt. Tu as essayé Baobab Élan ? Raconte-nous.</p>')+'<p><a class="btn ghost" style="display:inline-block;text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/221752099636?text='+encodeURIComponent("Bonjour, voici mon avis sur Baobab Élan : ")+'">Donner mon avis</a></p>';
const contact=()=>'<div class="card"><h2>Écris-nous</h2><label class="l" for="ct-nom">Ton prénom</label><input type="text" id="ct-nom"><label class="l" for="ct-msg">Ta question</label><textarea id="ct-msg" rows="4"></textarea><p><button class="btn" data-ct="wa">Envoyer par WhatsApp</button> <button class="btn ghost" data-ct="mail">Envoyer par e-mail</button></p><p class="hint" id="ct-info" role="alert">Ou écris à '+MAIL+'</p></div>';
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-ct]");if(!b)return;
  const n=document.getElementById("ct-nom").value.trim(), m=document.getElementById("ct-msg").value.trim();
  if(!m){document.getElementById("ct-info").textContent="Écris d’abord ta question.";return}
  const t="Bonjour, "+(n?"je suis "+n+". ":"")+m;
  if(b.dataset.ct==="wa")window.open("https://wa.me/221752099636?text="+encodeURIComponent(t),"_blank","noopener");
  else location.href="mailto:"+MAIL+"?subject="+encodeURIComponent("Question Baobab Élan")+"&body="+encodeURIComponent(t);
});
const keepState=()=>{try{localStorage.setItem("bigreset2027",JSON.stringify(S))}catch(x){}};
function polish(){
  app.querySelectorAll("select").forEach(sel=>{
    if(sel.dataset.scale||![...sel.options].some(o=>/Pas du tout/.test(o.text)))return;
    sel.dataset.scale=1;sel.hidden=true;sel.style.display="none";
    const box_=document.createElement("div");box_.style.cssText="display:grid;grid-template-columns:repeat(6,1fr);gap:6px";
    [...sel.options].filter(o=>/^\d/.test(o.text)).forEach(o=>{const b=document.createElement("button");b.type="button";b.textContent=parseInt(o.text,10);b.className="btn"+(sel.value===o.value?"":" ghost");b.style.cssText="padding:0;min-height:44px";
      b.onclick=()=>{sel.value=o.value;[...box_.children].forEach(c=>c.classList.toggle("ghost",c!==b));sel.dispatchEvent(new Event("input",{bubbles:true}));sel.dispatchEvent(new Event("change",{bubbles:true}))};box_.appendChild(b)});
    const h=document.createElement("p");h.className="hint";h.textContent="0 = pas du tout · 5 = moyennement · 10 = tout le temps";
    sel.after(box_,h);
  });
  app.querySelectorAll("label").forEach(l=>{if(!l.dataset.ex&&/bienveillance une fois/.test(l.textContent)){l.dataset.ex=1;l.insertAdjacentHTML("afterend",'<p class="hint">Exemple : « J’ai fait de mon mieux aujourd’hui, et c’est déjà bien. »</p>')}});
  if(!app.querySelector("#sp-card")&&app.querySelector("#mom-card")&&S.ui.sp!==0)
    app.querySelector("#mom-card").insertAdjacentHTML("afterend",'<div class="card" id="sp-card"><h2>Ma prière du jour</h2><p>« Mon Dieu, merci pour ce jour. Guide mes pas, donne-moi la patience et ouvre-moi le bien. »</p></div>');
}
document.addEventListener("input",e=>{const i=e.target.dataset.momn;if(i===undefined)return;S.ui.momN=S.ui.momN||{};const d=today();(S.ui.momN[d]=S.ui.momN[d]||["","","",""])[i]=e.target.value;keepState()});
document.addEventListener("DOMContentLoaded",()=>{new MutationObserver(polish).observe(app,{childList:true});polish()});

const big=()=>{document.documentElement.style.zoom=localStorage.getItem("br27_aa")?"1.18":""};
function toast(t){const d=document.createElement("div");d.setAttribute("role","status");d.textContent=t;d.style.cssText="position:fixed;left:16px;right:16px;bottom:110px;z-index:99;background:#3B1470;color:#FFF8E7;border:2px solid #C9A227;border-radius:16px;padding:14px;text-align:center;font-weight:700";document.body.appendChild(d);setTimeout(()=>d.remove(),4000)}
const STAGES=["Jeune pousse","Petit arbre","Grand baobab","Ma propre forêt"];
function comfort(){
  const title=app.querySelector("[data-back]+b");
  if(title&&title.textContent==="Mon profil"&&!app.querySelector("#aa-card"))app.querySelector(".card").insertAdjacentHTML("beforebegin",'<div class="card" id="aa-card"><h2>Lecture</h2><button class="btn" id="aa-btn">Aa · Police plus grande / normale</button></div>');
  const en=[...app.querySelectorAll("label,.l")].find(l=>/mon énergie/i.test(l.textContent));
  if(en&&!app.querySelector("#en-help"))en.insertAdjacentHTML("afterend",'<p class="hint" id="en-help">1 = très basse · 5 = pleine d’énergie</p>');
  const card=[...app.querySelectorAll(".card")].find(c=>/mon baobab/i.test((c.querySelector("h2")||{}).textContent||""));
  if(card){const n=STAGES.findIndex(x=>card.textContent.includes(x)), old=localStorage.getItem("br27_stage");
    if(n>=0){if(old!==null&&n>+old)toast("Waaw ! Ton baobab a grandi : "+STAGES[n]+" 🌱");localStorage.setItem("br27_stage",n)}}
}
document.addEventListener("click",e=>{
  if(e.target.id==="aa-btn"){localStorage.getItem("br27_aa")?localStorage.removeItem("br27_aa"):localStorage.setItem("br27_aa","1");big();return}
  const h=[...app.querySelectorAll("h2")].find(x=>/Mes 3 priorités/.test(x.textContent));
  if(h&&h.closest(".card").contains(e.target))setTimeout(()=>{const t=[...app.querySelectorAll("h2")].find(x=>/Mes 3 priorités/.test(x.textContent));
    if(t&&/3\/3/.test(t.textContent)&&localStorage.getItem("br27_bravo")!==today()){localStorage.setItem("br27_bravo",today());toast("Bravo ! Tes 3 priorités sont faites 🌟")}},200);
});
document.addEventListener("change",e=>{
  const i=e.target, l=i.previousElementSibling;
  if(!l||!/numéro de téléphone/i.test(l.textContent)||!app.contains(i)||!i.value.trim())return;
  const n=i.value.replace(/\D/g,""), ok=/^(221)?7\d{8}$/.test(n)||(i.value.trim()[0]==="+"&&!n.startsWith("221")&&n.length>=10&&n.length<=15);
  i.setCustomValidity(ok?"":"Numéro incomplet. Ex. : 77 123 45 67");if(!ok)i.reportValidity();
});
document.addEventListener("DOMContentLoaded",()=>{big();document.head.insertAdjacentHTML("beforeend",'<style>summary{font-size:17px!important;letter-spacing:.02em!important;padding:10px 0}</style>');new MutationObserver(comfort).observe(app,{childList:true});comfort()});

const card=(id,h)=>'<div class="card" id="'+id+'">'+h+'</div>';
function ics(name,events){
  const body=events.map((e,i)=>["BEGIN:VEVENT","UID:be-"+Date.now()+"-"+i+"@baobab","DTSTAMP:"+new Date().toISOString().replace(/[-:]|\.\d+/g,""),"DTSTART:"+e.start,"DURATION:PT10M","SUMMARY:"+e.title.replace(/[\\;,]/g,"\\$&").replace(/\n/g," "),e.daily?"RRULE:FREQ=DAILY;COUNT=30":null,"BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:Rappel","TRIGGER:-PT"+(e.before||0)+"M","END:VALARM","END:VEVENT"].filter(Boolean).join("\r\n"));
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Baobab Elan//FR",...body,"END:VCALENDAR"].join("\r\n")],{type:"text/calendar"}));a.download=name+".ics";a.click();
}
const stamp=(d,t)=>d.replace(/-/g,"")+"T"+t.replace(":","")+"00";
const evs=()=>(S.ui.ev=S.ui.ev||[]);
const evHtml=()=>'<h2>📅 Mes dates et rendez-vous</h2>'+(evs().map((e,i)=>({e,i})).filter(x=>x.e.d>=today()).sort((a,b)=>(a.e.d+a.e.t).localeCompare(b.e.d+b.e.t)).map(({e,i})=>'<p style="border-bottom:1px solid var(--line);padding-bottom:8px"><b>'+new Date(e.d+"T12:00").toLocaleDateString("fr-FR",{weekday:"short",day:"numeric",month:"long"})+(e.t?" · "+esc(e.t):"")+'</b><br>'+esc(e.n)+'<br><button class="btn ghost" data-evics="'+i+'">🔔 Rappel agenda</button> <button class="btn ghost" data-evdel="'+i+'">Supprimer</button></p>').join("")||'<p class="hint">Aucune date à venir.</p>')+'<details><summary>＋ Ajouter</summary><label class="l">Quoi ?</label><input type="text" id="ev-n" placeholder="Ex. : rendez-vous médecin, anniversaire, réunion"><label class="l">Date</label><input type="date" id="ev-d"><label class="l">Heure (facultatif)</label><input type="time" id="ev-t"><p><button class="btn" data-evadd>Enregistrer</button></p><p class="hint" id="ev-m" role="alert"></p></details>';
const water=()=>((S.ui.eau||{})[today()])||0;
const waterHtml=()=>'<h2>💧 Mon eau aujourd’hui · '+water()+' verre(s)</h2><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">'+Array.from({length:8},(_,i)=>'<button class="btn'+(i<water()?'':' ghost')+'" data-eau="'+(i+1)+'" aria-label="Verre '+(i+1)+'" style="padding:0;min-height:48px">🥛</button>').join("")+'</div><p class="hint">Bois par petites prises, selon tes besoins et l’avis de ton médecin.</p><p><button class="btn ghost" data-eaurap="1">🔔 Rappel chaque heure</button> <button class="btn ghost" data-eaurap="2">Toutes les 2 h</button></p><p class="hint">Ouvre le fichier téléchargé pour l’ajouter à ton agenda (30 jours, de 8 h à 20 h).</p>';
const HOW='<details><summary>Comment utiliser ce carnet ?</summary><p><b>Matin :</b> choisis 3 priorités et ton intention.<br><b>Journée :</b> coche tes moments, ton eau et tes habitudes.<br><b>Soir :</b> écris ta leçon et une gratitude.<br><b>Chaque semaine :</b> fais le point dans « Semaine ».<br>Un jour manqué n’est pas grave : reprends simplement.</p></details>';
const EXEMPLES=[[/n[’']accepte plus/i,"Ex. : « Je n’accepte plus qu’on me parle avec mépris. » « Je n’accepte plus de dire oui quand je pense non. »"],[/m[’']autorise/i,"Ex. : « Je m’autorise à me reposer. » « Je m’autorise à demander de l’aide. »"],[/mes limites|ma limite/i,"Ex. : « Après 21 h, je ne réponds plus aux messages de travail. » « Je prends le temps de réfléchir avant d’accepter. »"]];
function friends(){
  const find=re=>[...app.children].find(el=>re.test((el.querySelector("h2")||{}).textContent||""));
  const pri=find(/Mes 3 priorités/);
  if(pri&&!app.querySelector("#ev-card")){
    pri.insertAdjacentHTML("afterend",card("eau-card",waterHtml())+card("ev-card",evHtml()));
    app.querySelector("#mom-card").insertAdjacentHTML("beforebegin",card("how-card",HOW));
  }
  const row=[...app.querySelectorAll("span,div,p,label")].find(x=>!x.children.length&&/^J[’']écris 3 choses/.test(x.textContent.trim()));
  if(row&&!app.querySelector("[data-c3]"))row.parentNode.insertAdjacentHTML("afterend",(S.ui.c3||["","",""]).map((x,i)=>'<input type="text" data-c3="'+i+'" value="'+esc(x)+'" placeholder="'+(i?'Réussite '+(i+1):'Ex. : j’ai terminé un travail')+'" style="margin-bottom:6px">').join(""));
  app.querySelectorAll("label,h2,.l").forEach(l=>{
    if(l.dataset.ex2||l.closest("#help-card,#how-card"))return;l.dataset.ex2=1;
    const ex=EXEMPLES.find(e=>e[0].test(l.textContent));
    if(ex&&!(l.parentNode.dataset.exm||"").includes(ex[1].slice(0,20))){l.parentNode.dataset.exm=(l.parentNode.dataset.exm||"")+ex[1];l.insertAdjacentHTML("afterend",'<p class="hint">'+ex[1]+'</p>')}
  });
}
document.addEventListener("input",e=>{const i=e.target.dataset.c3;if(i===undefined)return;(S.ui.c3=S.ui.c3||["","",""])[i]=e.target.value;keepState()});
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-eau],[data-eaurap],[data-evadd],[data-evdel],[data-evics]");if(!b)return;
  const d=b.dataset;
  if(d.eau){S.ui.eau=S.ui.eau||{};S.ui.eau[today()]=water()===+d.eau?+d.eau-1:+d.eau;keepState();document.getElementById("eau-card").innerHTML=waterHtml();return}
  if(d.eaurap){const list=[];for(let h=8;h<=20;h+=+d.eaurap)list.push({start:stamp(today(),String(h).padStart(2,"0")+":00"),title:"Boire un verre d’eau 💧",daily:true});return ics("rappels-eau",list)}
  if(d.evics!==undefined){const v=evs()[d.evics];return ics("rendez-vous",[{start:stamp(v.d,v.t||"09:00"),title:v.n,before:60}])}
  if(d.evadd!==undefined){const n=document.getElementById("ev-n").value.trim(),dd=document.getElementById("ev-d").value;
    if(!n||!dd){document.getElementById("ev-m").textContent="Écris le nom et choisis la date.";return}
    evs().push({n:n,d:dd,t:document.getElementById("ev-t").value})}
  else evs().splice(+d.evdel,1);
  keepState();document.getElementById("ev-card").innerHTML=evHtml();
});
document.addEventListener("DOMContentLoaded",()=>{new MutationObserver(friends).observe(app,{childList:true});friends()});

function account(){
  const t=app.querySelector("[data-back]+b");
  if(!t||t.textContent!=="Mon profil"||app.querySelector("#acc-card")||!get(SK))return;
  app.querySelector(".card").insertAdjacentHTML("beforebegin",'<div class="card" id="acc-card"><h2>Mon compte · '+esc(JSON.parse(get(SK)).p)+'</h2><label class="l" for="acc-pw">Nouveau mot de passe (8 caractères au moins)</label><input type="password" id="acc-pw" autocomplete="new-password"><p><button class="btn" id="acc-save">Changer mon mot de passe</button></p><p><button class="btn ghost" id="acc-rec">Obtenir un nouveau code de récupération</button></p><p><button class="btn ghost" id="acc-out">Changer de compte</button></p><p class="hint" id="acc-msg" role="alert"></p></div>');
}
document.addEventListener("click",async e=>{
  const id=(e.target.closest("button")||{}).id;if(!/^(acc-|rs-go)/.test(id||""))return;
  const m=document.getElementById(id==="rs-go"?"rs-msg":"acc-msg");
  try{
    if(id==="acc-save"){
      const pw=document.getElementById("acc-pw").value;if(pw.length<8){m.textContent="8 caractères au moins.";return}
      const r=await fetch(URL_+"/auth/v1/user",{method:"PUT",headers:{apikey:KEY_,"Content-Type":"application/json",Authorization:"Bearer "+await token()},body:JSON.stringify({password:pw})});
      m.textContent=r.ok?"Mot de passe changé ✓":"Le changement n’a pas réussi. Choisis un autre mot de passe.";
    }else if(id==="acc-rec"){
      const c=await rpc("new_recovery");m.innerHTML='Note ce code, l’ancien ne marche plus :<br><b style="font:700 18px monospace;user-select:all">'+esc(c)+'</b>';
    }else if(id==="acc-out"){
      if(!confirm("Changer de compte ? Pour retrouver ton carnet sur un autre appareil, sauvegarde-le en ligne avant (page Plus)."))return;
      const ph=JSON.parse(get(SK)).p; set("br27_last",ph); const keys=["bigreset2027",VK,"br27_pin","br27_stage"], d={};
      set("bigreset2027",JSON.stringify(S));keys.forEach(k=>{if(get(k)!==null)d[k]=get(k)});
      localStorage.setItem("br27_c_"+ph,JSON.stringify(d));
      clearTimeout(timer);keys.concat([SK,RK,"br27_plan","br27_owner"]).forEach(k=>set(k,null));location.reload();
    }else{
      const ph=phoneOf(document.getElementById("rs-tel").value), tmp=await rpc("owner_reset_password",{p_phone:ph});
      if(!tmp){m.textContent="Aucun compte avec ce numéro.";return}
      const text="Baobab Élan : ton mot de passe provisoire est "+tmp+"\nConnecte-toi, puis change-le dans Plus > Mon profil.";
      m.innerHTML='Envoie-le <b>uniquement</b> à ce numéro :<br><a class="btn" style="display:inline-block;text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/'+ph+'?text='+encodeURIComponent(text)+'">Envoyer par WhatsApp</a>';
    }
  }catch(x){m.textContent=x.message}
});
document.addEventListener("DOMContentLoaded",()=>{document.head.insertAdjacentHTML("beforeend",'<style>#app input,#app textarea,#app select{box-sizing:border-box!important;max-width:100%!important}</style>');new MutationObserver(account).observe(app,{childList:true});account()});
document.addEventListener("click",e=>{const b=e.target.closest("[data-porte]");if(!b)return;page("s-compte");show(b.dataset.porte)});

const AFF={"Gratitude":["Je remercie Dieu pour tout ce que j’ai dans ma vie.","Je vois la beauté autour de moi et en moi."],"Confiance":["Je fais de mon mieux, et c’est déjà beaucoup.","Je parle avec confiance et calmement.","Je m’accepte comme je suis, et je grandis chaque jour."],"Réussite":["J’avance même doucement, sans abandonner.","Je suis engagé(e) à réussir dans chaque domaine de ma vie."],"Entreprise":["Mon travail grandit pas à pas, avec honnêteté.","Je prends de bonnes décisions pour faire grandir mon activité."],"Abondance":["J’accueille les bonnes occasions avec reconnaissance.","Je gère ce que je reçois avec sagesse et je sais partager."],"Santé":["Je prends soin de mon corps chaque jour.","Je me repose sans culpabiliser."],"Famille":["Je protège la paix dans ma famille.","Je suis présent(e) pour les personnes que j’aime."],"Décisions":["Je réfléchis calmement avant de décider.","Je sais dire non quand il le faut."]};
const MIS=[["but","Mon but","La vie que je veux construire","#F9DCD3"],["vision","Ma vision","Moi, ma famille et mon travail dans quelques années","#D6E8FA"],["obj","Mes objectifs","Mes objectifs avec une date","#FBEBC2"]];
let cat="Gratitude", editing=null, run=0;
const big_='style="width:100%;min-height:56px"';
const head=t=>'<p><button class="btn ghost" data-mw="hub">‹ Retour</button> <b>'+t+'</b></p>';
const hubHtml=()=>'<div class="card" id="mo-hub"><h2>✨ Mes souhaits et ma vision</h2><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'+[["vbopen","🌅","Mon vision board",1],["mission","🧭","Ma mission de vie",1],["aff","💬","Mes affirmations"],["calm","🌿","Moment de calme"]].map(c=>'<button class="btn ghost" '+(c[0]==="vbopen"?'id="vbopen"':'data-mw="'+c[0]+'"')+' style="min-height:96px;border-radius:18px"><span style="font-size:28px">'+c[1]+'</span><br>'+c[2]+(c[3]&&PLAN==="ess"?' 🔒':'')+'</button>').join("")+'</div></div>';
const show_=(h)=>{run++;app.innerHTML=h;window.scrollTo(0,0)};
const mis=()=>(S.ui.mission=S.ui.mission||{but:"",vision:"",obj:""});
function mission(){
  show_(head("Ma mission de vie")+MIS.map(m=>'<div class="card" style="background:'+m[3]+';color:#241040"><h2 style="color:#241040">'+m[1]+' <button class="btn ghost" data-mw="edit" data-mk="'+m[0]+'" aria-label="Modifier '+m[1]+'" style="float:right;background:#fff">✏️</button></h2><p><i>'+m[2]+'</i></p>'+(editing===m[0]?'<textarea id="mo-txt" rows="5" style="width:100%" placeholder="'+(m[0]==="obj"?"Ex. : ouvrir ma boutique avant le 30 juin 2027":"Écris avec tes mots")+'">'+esc(mis()[m[0]])+'</textarea>'+(m[0]==="obj"?'<label class="l">Ajouter une date</label><input type="date" id="mo-date">':'')+'<p><button class="btn" data-mw="save">Enregistrer</button></p>':'<p style="white-space:pre-wrap">'+esc(mis()[m[0]]||"Touche le crayon pour écrire.")+'</p>')+'</div>').join(""));
}
const mine=()=>(S.ui.affs=S.ui.affs||[]);
function affirm(){
  const own=mine().map((x,i)=>({x,i})).filter(o=>o.x.c===cat), e=editing!==null&&editing!==undefined&&typeof editing==="number"?mine()[editing]:null;
  show_(head("Mes affirmations")+'<div style="display:flex;gap:8px;overflow-x:auto;padding:4px 0 12px">'+Object.keys(AFF).map(c=>'<button class="btn'+(c===cat?'':' ghost')+'" data-mw="cat" data-mk="'+c+'" style="flex:none">'+c+'</button>').join("")+'</div>'+AFF[cat].map(t=>'<div class="card"><p>'+t+'</p></div>').join("")+own.map(o=>'<div class="card"><p>'+esc(o.x.t)+'</p><button class="btn ghost" data-mw="affedit" data-mk="'+o.i+'">✏️ Modifier</button> <button class="btn ghost" data-mw="affdel" data-mk="'+o.i+'">Supprimer</button></div>').join("")+(editing!==null?'<div class="card"><label class="l">Mon affirmation</label><textarea id="mo-txt" rows="3" style="width:100%">'+esc(e?e.t:"")+'</textarea><label class="l">Catégorie</label><select id="mo-cat">'+Object.keys(AFF).map(c=>'<option'+(c===(e?e.c:cat)?' selected':'')+'>'+c+'</option>').join("")+'</select><p><button class="btn" data-mw="affsave">Enregistrer</button></p></div>':'')+'<p><button class="btn" data-mw="affnew" '+big_+'>+ Ajouter la mienne</button></p>');
}
function calm(){
  show_(head("Moment de calme")+'<div class="card" style="text-align:center"><div style="height:240px;display:grid;place-items:center"><div id="mo-circle" style="width:200px;height:200px;border-radius:50%;background:radial-gradient(#C9A227,#3B1470);transform:scale(.5)"></div></div><h2 id="mo-word" aria-live="polite">Choisis une durée</h2><p id="mo-left" class="hint"></p><div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px">'+[1,3,5,10].map(n=>'<button class="btn ghost" data-mw="go" data-mk="'+n+'">'+n+' minute'+(n>1?'s':'')+'</button>').join("")+'</div><p><label><input type="checkbox" id="mo-hold" checked> Avec « retiens »</label></p><button class="btn" data-mw="calm">Arrêter</button><p class="hint">Respire sans forcer. Arrête si tu ne te sens pas bien.</p></div>');
}
function breathe(min){
  const id=++run, end=Date.now()+min*60000, q=s=>document.getElementById(s);let i=0;
  (function step(){
    if(id!==run||!q("mo-circle"))return;
    const left=Math.max(0,Math.round((end-Date.now())/1000));
    if(!left){q("mo-word").textContent="C’est terminé. Bravo 🌿";q("mo-left").textContent="";return}
    const ph=[["Inspire",4,1],["Retiens",4,1],["Expire",6,.5]].filter(p=>p[0]!=="Retiens"||q("mo-hold").checked), p=ph[i++%ph.length];
    q("mo-word").textContent=p[0];q("mo-left").textContent=Math.floor(left/60)+":"+String(left%60).padStart(2,"0");
    q("mo-circle").style.transition="transform "+p[1]+"s ease-in-out";q("mo-circle").style.transform="scale("+p[2]+")";
    setTimeout(step,p[1]*1000);
  })();
}
document.addEventListener("click",e=>{
  if(PLAN==="ess"&&e.target.closest("#vbopen,[data-mw=mission]")){e.preventDefault();e.stopImmediatePropagation();alert("Réservé à la formule Premium.");return}
},true);
document.addEventListener("click",e=>{
  if(e.target.closest("#mo-go")){show_(hubHtml()+'<p><button class="btn ghost" data-mw="back">‹ Retour</button></p>');return}
  const b=e.target.closest("[data-mw]");if(!b)return;const a=b.dataset.mw,k=b.dataset.mk,val=id=>document.getElementById(id).value.trim();
  if(a==="back")return render();
  if(a==="hub"){editing=null;show_(hubHtml()+'<p><button class="btn ghost" data-mw="back">‹ Retour</button></p>')}
  else if(a==="mission"){editing=null;mission()}
  else if(a==="edit"){editing=k;mission()}
  else if(a==="save"){const d=document.getElementById("mo-date");mis()[editing]=val("mo-txt")+(d&&d.value?" · avant le "+new Date(d.value+"T12:00").toLocaleDateString("fr-FR"):"");editing=null;keepState();mission()}
  else if(a==="aff"){editing=null;affirm()}
  else if(a==="cat"){cat=k;editing=null;affirm()}
  else if(a==="affnew"){editing="new";affirm()}
  else if(a==="affedit"){editing=+k;affirm()}
  else if(a==="affdel"){if(confirm("Supprimer cette affirmation ?")){mine().splice(+k,1);editing=null;keepState();affirm()}}
  else if(a==="affsave"){const t=val("mo-txt");if(!t)return;const o={c:val("mo-cat"),t};typeof editing==="number"?mine()[editing]=o:mine().push(o);cat=o.c;editing=null;keepState();affirm()}
  else if(a==="calm")calm();
  else if(a==="go")breathe(+k);
});
function hub(){
  if(app.querySelector("#mo-hub,#mo-go"))return;
  const t=app.querySelector("[data-back]+b");
  if(app.querySelector(".mgrid"))app.insertAdjacentHTML("afterbegin",'<p id="mo-go"><button class="btn" '+big_+'>✨ Mes souhaits et ma vision</button></p>');
  else if(t&&/souhaits/i.test(t.textContent))t.parentNode.insertAdjacentHTML("afterend",hubHtml());
}
document.addEventListener("DOMContentLoaded",()=>{new MutationObserver(hub).observe(app,{childList:true});hub()});

// ===== Premier écran clair et petites victoires =====
function welcome(){
  if(!app)return;
  const nav=app.querySelector("nav.pres");if(!nav||app.querySelector("#w-title"))return;
  app.children[0].insertAdjacentHTML("afterend",'<div class="pres" id="w-title" style="text-align:center;margin:8px 4px 20px"><p style="font-size:27px;line-height:1.3;font-weight:700;margin:0 0 10px">Tes objectifs 2027,<br>un petit pas par jour.</p><p style="margin:0;line-height:1.6">Tu démarres avec motivation, puis le quotidien prend le dessus ? Baobab Élan t’aide à rester régulier(ère).</p></div>');
  const img=[...app.querySelectorAll("img")].find(x=>/baobab-hero/.test(x.src)&&!x.closest("header"));
  if(img){const box_=img.parentNode===app?img:img.parentNode;box_.style.cssText+=";max-height:190px;overflow:hidden;margin:20px 0";img.style.cssText+=";max-height:190px;object-fit:cover"}
  nav.insertAdjacentHTML("beforebegin",'<div class="card pres" id="w-demo" style="text-align:center;margin:24px 0"><h2>Essaie : ton petit pas d’aujourd’hui</h2><div style="display:grid;gap:12px">'+["💧 Boire un verre d’eau","🙏 Dire merci pour une chose","✍️ Choisir ma priorité"].map(t=>'<button class="btn ghost" data-win>'+t+'</button>').join("")+'</div><p id="w-ok" role="status" style="line-height:1.6"></p></div>');
}
document.addEventListener("click",e=>{
  const d=e.target.closest("[data-win]");
  if(d){d.classList.remove("ghost");document.getElementById("w-ok").innerHTML='<b>Bravo 🌱 Première petite victoire !</b><br>Fais-le maintenant, puis garde le rythme avec ton carnet.<br><button class="btn" data-porte="new" style="margin-top:12px">Créer mon compte</button>';return}
  const b=e.target.closest("[data-mom],[data-eau],[data-p30],.chk");
  if(b)setTimeout(()=>{const x=b.isConnected?b:null;if(!x||/✓/.test(x.textContent)||x.classList.contains("on")||x.dataset.eau)toast(["Bravo, un pas de plus 🌱","Bien joué ! Ton élan grandit.","Petite victoire, grande régularité ✨"][Math.floor(Date.now()/1000)%3])},150);
});
document.addEventListener("DOMContentLoaded",()=>{document.head.insertAdjacentHTML("beforeend",'<style>.btn[data-porte="new"]{background:#E5B72E!important;border-color:#E5B72E!important;color:#1D0B38!important;font-size:18px;font-weight:700;box-shadow:0 6px 18px #3B147040}.btn[data-porte="in"]{border-width:2px}#app .card{margin-bottom:20px;line-height:1.6}</style>');const run_=()=>{if(app.querySelector("nav.pres"))welcome()};new MutationObserver(run_).observe(app,{childList:true,subtree:true});setTimeout(run_,0)});
document.addEventListener("click",e=>{if(e.target.id!=="aud-save")return;S.ui.audit=document.getElementById("aud-txt").value;keepState();document.getElementById("aud-msg").textContent="Enregistré ✓"});

const ETAPES=[[0,"Jeune pousse"],[7,"Petit arbre"],[30,"Grand baobab"],[90,"Ma propre forêt"]];
function stepsHtml(){
  const n=Object.values(S.days||{}).filter(isActive).length;let c=0;while(c<3&&n>=ETAPES[c+1][0])c++;
  const nx=ETAPES[c+1];
  return '<p style="text-align:center;margin:0 0 10px"><b>Tu es ici : '+(c+1)+'/4 · '+ETAPES[c][1]+'</b><br>'+DESC[c]+'<br>'+(nx?'Encore <b>'+(nx[0]-n)+' journée'+(nx[0]-n>1?'s':'')+'</b> pour : '+nx[1]:'Tu as atteint la dernière étape 🌳')+'</p><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;text-align:center;font-size:12px;line-height:1.3">'+ETAPES.map((e,i)=>'<div style="opacity:'+(i>c?.55:1)+'"><img src="etape'+(i+1)+'.jpg" alt="" style="width:100%;height:auto;aspect-ratio:3/4;object-fit:cover;border-radius:12px;border:3px solid '+(i===c?'var(--gold)':'transparent')+'"><b>'+(i<c?'✓ ':(i+1)+'. ')+e[1]+'</b><br><span class="hint" style="font-size:11px">'+(e[0]?e[0]+' jours':'départ')+'</span></div>').join("")+'</div><p class="hint" style="text-align:center">Une journée compte dès que tu écris ou coches quelque chose. Un jour manqué n’efface rien.</p>';
}
function tidy(){
  const tree=app.querySelector(".card.tree");
  if(tree&&!app.querySelector("#steps-card"))tree.insertAdjacentHTML("afterend",'<div class="card" id="steps-card"><h2>Les 4 étapes de mon baobab</h2>'+stepsHtml()+'</div>');
  const t=app.querySelector("[data-back]+b");
  if(t&&/progression/i.test(t.textContent)&&!app.querySelector("#steps-card"))t.parentNode.insertAdjacentHTML("afterend",'<div class="card" id="steps-card"><h2>Les 4 étapes de mon baobab</h2>'+stepsHtml()+'</div>');
  app.querySelectorAll("#app > h3.mh").forEach((h,i)=>{
    const g=h.nextElementSibling;if(!g||!g.classList.contains("mgrid"))return;
    const d=document.createElement("details");d.className="grp";d.open=localStorage.getItem("br27_grp")===h.textContent;
    d.innerHTML='<summary>'+esc(h.textContent)+' <span class="hint">('+g.children.length+')</span></summary>';
    d.addEventListener("toggle",()=>{if(d.open)localStorage.setItem("br27_grp",h.textContent)});
    h.replaceWith(d);d.appendChild(g);
  });
}
document.addEventListener("DOMContentLoaded",()=>{document.head.insertAdjacentHTML("beforeend",'<style>header{padding-top:20px}.grp{background:var(--card);border:1px solid var(--line);border-radius:18px;margin:12px 0;padding:6px 14px}.grp summary{font-weight:700;min-height:44px;display:flex;align-items:center;gap:8px;cursor:pointer}.grp summary::after{content:"▾";margin-left:auto}.grp[open] summary::after{content:"▴"}#acc-pw{width:100%;min-height:52px;font:inherit;font-size:18px;border-radius:12px;border:1px solid var(--line);padding:0 12px;background:var(--bg);color:var(--ink)}</style>');new MutationObserver(tidy).observe(app,{childList:true});tidy()});

const DESC=["Clarifier ta vision et poser tes premiers objectifs.","Installer des routines, organiser ton temps, mesurer tes progrès.","Évaluer, corriger ta stratégie, développer tes projets.","Faire le bilan, célébrer, transmettre et préparer 2028."];
const PQ=["Quel est mon principal objectif cette année ?","Quels domaines de ma vie réclament mon attention ?","Combien de temps par semaine puis-je y consacrer ?","Quel obstacle risque de me ralentir ?","Ma première action cette semaine"];
const BQ=["Qu’est-ce que j’avais prévu ?","Qu’est-ce que j’ai réellement accompli ?","Qu’est-ce qui m’a aidé ?","Qu’est-ce qui m’a freiné ?","Quelle est ma prochaine décision ?"];
let tri=Math.floor(new Date().getMonth()/3);
const P=()=>(S.ui.plan=S.ui.plan||{q:[],b:[{},{},{},{}]});
const ta=(id,l,v)=>'<label class="l" for="'+id+'">'+l+'</label><textarea id="'+id+'" data-pl="'+id+'" rows="2" style="width:100%">'+esc(v||"")+'</textarea>';
function planPage(){
  let goals=[];try{goals=JSON.parse(get(VK)).goals||[]}catch(e){}
  const st=goals.flatMap(g=>g.steps||[]);
  const nums=[["Objectifs définis",goals.length],["Objectifs en cours",goals.filter(g=>!(g.steps||[]).length||g.steps.some(x=>!x.completed)).length],["Actions réalisées",st.filter(x=>x.completed).length],["Habitudes suivies",(S.habits||[]).length],["Bilans effectués",P().b.filter(b=>b&&Object.values(b).some(v=>v)).length],["Journées actives",Object.values(S.days||{}).filter(isActive).length]];
  app.innerHTML='<p><button class="btn ghost" id="pl-back">‹ Retour</button></p><div class="card"><h2>📊 Mon tableau de bord</h2><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;text-align:center">'+nums.map(n=>'<div style="border:1px solid var(--line);border-radius:14px;padding:8px"><b style="font-size:26px">'+n[1]+'</b><br><span class="hint">'+n[0]+'</span></div>').join("")+'</div></div><div class="card"><h2>🎯 Mon plan d’action</h2>'+PQ.map((q,i)=>ta("q"+i,q,P().q[i])).join("")+'<p class="hint">Enregistré pendant que tu écris. Ajuste-le quand tu veux.</p></div><div class="card"><h2>🧾 Mon bilan trimestriel</h2><div style="display:flex;gap:6px">'+[0,1,2,3].map(i=>'<button class="btn'+(i===tri?'':' ghost')+'" data-tri="'+i+'" style="flex:1;padding:0">T'+(i+1)+'</button>').join("")+'</div>'+BQ.map((q,i)=>ta("b"+i,q,(P().b[tri]||{})[i])).join("")+'</div>';
}
function accountBox(){
  const d=document.createElement("dialog");d.style.cssText="border:0;border-radius:20px;padding:20px;width:min(340px,90vw);background:var(--card);color:var(--ink)";
  d.innerHTML='<h2>👤 Mon compte</h2><p><b>+'+esc(JSON.parse(get(SK)).p)+'</b></p><p><button class="btn" id="acc-out" style="width:100%">Se déconnecter</button></p><p class="hint">Ton carnet est conservé. Reconnecte-toi avec ton mot de passe.</p><p><button class="btn ghost" id="ab-x" style="width:100%">Fermer</button></p>';
  document.body.appendChild(d);d.showModal();d.querySelector("#ab-x").onclick=()=>d.remove();d.addEventListener("close",()=>d.remove());
}
function last_(){
  const h=document.querySelector("header");
  if(get(SK)&&get("br27_plan")&&h&&!document.getElementById("ab-btn"))h.insertAdjacentHTML("beforeend",'<button id="ab-btn" aria-label="Mon compte" title="Mon compte" style="position:absolute;top:8px;right:8px;width:44px;height:44px;padding:0;border-radius:50%;border:1px solid var(--line);background:var(--card);font-size:20px">👤</button>');h.style.position="relative";
  const pri=[...app.children].find(el=>/Mes 3 priorités/.test((el.querySelector("h2")||{}).textContent||""));
  if(pri&&!app.querySelector("#pl-card"))app.insertAdjacentHTML("afterbegin",'<p id="pl-card"><button class="btn" data-plan style="width:100%;min-height:56px">'+((P().q[0])?"🎯 Mon plan et mes bilans":"🎯 Commence ici : mon plan 2027")+'</button></p>');
  if(app.querySelector(".mgrid")&&!app.querySelector("[data-plan]"))app.insertAdjacentHTML("afterbegin",'<p><button class="btn ghost" data-plan style="width:100%">🎯 Mon plan et mes bilans</button></p>');
  app.querySelectorAll(".card").forEach(c=>{const t=(c.querySelector("h2")||{}).textContent||"";if(/^Me déconnecter/i.test(t))c.hidden=true;if(/Se déconnecter pour protéger/i.test(t))c.querySelector("h2").textContent="Mes temps sans écran"});
}
document.addEventListener("click",e=>{
  if(e.target.id==="ab-btn")return accountBox();
  if(e.target.id==="pl-back")return render();
  if(e.target.closest("[data-plan]")){planPage();window.scrollTo(0,0);return}
  const t=e.target.closest("[data-tri]");if(t){tri=+t.dataset.tri;planPage()}
});
document.addEventListener("input",e=>{const k=e.target.dataset.pl;if(!k)return;const i=+k.slice(1);if(k[0]==="q")P().q[i]=e.target.value;else (P().b[tri]=P().b[tri]||{})[i]=e.target.value;keepState()});
document.addEventListener("DOMContentLoaded",()=>{
  document.head.insertAdjacentHTML("beforeend",'<style>body{padding-bottom:calc(110px + env(safe-area-inset-bottom))!important}#saved{position:fixed!important;top:auto!important;bottom:calc(92px + env(safe-area-inset-bottom))!important;right:12px!important;pointer-events:none;animation:sv 2.5s forwards}@keyframes sv{70%{opacity:1}100%{opacity:0}}#app svg{overflow:visible}</style>');
  const sv=document.getElementById("saved");if(sv)new MutationObserver(()=>{sv.style.animation="none";sv.offsetWidth;sv.style.animation=""}).observe(sv,{childList:true,characterData:true,subtree:true});
  new MutationObserver(last_).observe(app,{childList:true});last_();
  const ds=Object.keys(S.days||{}).filter(k=>isActive(S.days[k])).sort().pop();
  if(ds&&get("br27_plan")&&(Date.now()-new Date(ds))/864e5>3)toast("Heureux de te revoir 🌱 Reprends par un seul petit pas.");
});
function signature(){
  const h=document.querySelector("header");
  if(h)h.querySelectorAll("*").forEach(el=>{if(!el.children.length&&/^\s*Linguère Ndiaye Signature\s*$/i.test(el.textContent))el.hidden=true});
  const link=[...document.querySelectorAll('a[href*="confidentialite"]')].filter(x=>!x.closest("#app")).pop();
  if(link&&!document.getElementById("sig"))(link.parentNode===document.body?link:link.parentNode).insertAdjacentHTML("afterend",'<p id="sig" style="text-align:center;font-size:13px;opacity:.85;margin:6px 0 0">Développé par <b>Linguère Ndiaye Signature</b></p>');
}
document.addEventListener("DOMContentLoaded",()=>{signature();new MutationObserver(signature).observe(document.body,{childList:true,subtree:true})});
})();
