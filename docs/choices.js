"use strict";
/* v0.7.3 — presentation of the existing upgrade rolls and permanent decisions.
   No new rolls, prerequisites, rewards or combat modifiers. */
const CHOICE_FAMILY={chain:"arcane",stormcrown:"arcane",stake:"salt",thornfort:"salt",vow:"steel",revenge:"gold",blade:"steel",tempo:"steel",reach:"steel",heavy:"steel",bolt:"frost",crit:"frost",swift:"frost",magnet:"arcane",ward:"salt",rune:"arcane",ember:"fire",venom:"venom",regen:"venom",vigor:"blood",potion:"blood",ascension:"gold",solar:"fire",saltcrown:"salt",harpoon:"frost",cauldron:"venom",rift:"arcane",silverstorm:"salt",sanctuary:"salt",voidseal:"arcane"};
const CHOICE_COLORS={steel:"#d5c5a0",frost:"#9acbdc",arcane:"#c6a8f6",salt:"#cfe4d1",fire:"#ffae73",venom:"#a5d685",blood:"#e8a292",gold:"#e7c47b"};
const CHOICE_STATS={damage:"Dano",interval:"Intervalo de ataque",range:"Alcance do corte",maxhp:"Vida máxima",hp:"Vida atual",speed:"Velocidade",magnet:"Alcance de coleta",runePower:"Poder rúnico",crit:"Crítico",heal:"Regeneração/s",heavyMax:"Recarga do golpe",heavyPower:"Multiplicador do golpe",potions:"Elixires"};
function choiceValue(k,v){if(k==="crit")return (v*100).toLocaleString("pt-BR",{maximumFractionDigits:1})+"%";if(k==="heavyPower")return v.toLocaleString("pt-BR",{maximumFractionDigits:2})+"×";return v.toLocaleString("pt-BR",{maximumFractionDigits:2})+(["interval","heavyMax"].includes(k)?" s":"")}
function choicePreview(d,r){
 const p=r.player,next={...p};d.apply(next);const out=[];
 for(const [k,label] of Object.entries(CHOICE_STATS))if(Number.isFinite(p[k])&&Number.isFinite(next[k])&&Math.abs(p[k]-next[k])>.00001)out.push({label,before:choiceValue(k,p[k]),after:choiceValue(k,next[k])});
 const l=r.up[d.id]||0,n=l+1;
 const formulas={chain:[["Dano base do primeiro salto",v=>(15+v*11)*(r.up.stormcrown?1.35:1)],["Alvos máximos",v=>1+v+(r.up.stormcrown?2:0)],["Recarga",v=>4-v*.36," s"]],stake:[["Dano base do pulso",v=>(8+v*6)*(r.up.thornfort?1.25:1)],["Raio",v=>50+v*7+(r.up.thornfort?24:0)]],vow:[["Dano base da onda",v=>(16+v*10)*(r.up.revenge?1.4:1)],["Raio",v=>72+v*10+(r.up.revenge?30:0)]],bolt:[["Dano base do virote",v=>r.up.harpoon?27+v*13:18+v*10],["Intervalo do virote",v=>Math.max(.28,1.38-v*.17)," s"]],ward:[["Dano base do cristal",v=>(6+v*4.8)*(r.up.saltcrown?1.38:1)],["Raio orbital",v=>63+v*9+(r.up.saltcrown?22:0)]],ember:[["Dano base da brasa",v=>22+v*13],["Raio da brasa",v=>62+v*9]],venom:[["Dano base do ácido",v=>21+v*12],["Raio do ácido",v=>70+v*6+(r.up.cauldron?29:0)]]};
 // Show base weapon figures only; evolutions and equipment may add modifiers.
 if(formulas[d.id])for(const [label,fn,suffix=""] of formulas[d.id])out.push({label,before:l?choiceValue("",fn(l))+suffix:"—",after:choiceValue("",fn(n))+suffix});
 return out.slice(0,3)
}
function choicePips(current,max){if(!Number.isFinite(max))return '<span class="rank-infinite">Nível '+current+' → '+(current+1)+' · sem limite</span>';return '<span class="rank-pips" aria-hidden="true">'+Array.from({length:max},(_,i)=>'<i class="'+(i<current?"owned":i===current?"next":"")+'"></i>').join("")+'</span>'}
function choiceRank(d,r){const lv=r.up[d.id]||0;if(d.req)return '<span class="choice-rank evo-rank">DESBLOQUEADA NESTA CAÇADA</span>';return '<span class="choice-rank"><span>'+(lv?"Nível "+lv+" → "+(lv+1):"Nova melhoria · nível 1")+(Number.isFinite(d.max)?" / "+d.max:" · sem limite")+'</span>'+choicePips(lv,d.max)+'</span>'}
function choiceRequirements(d,r){
 if(d.req)return '<span class="choice-req"><span class="req-heading">Requisitos cumpridos</span>'+Object.entries(d.req).map(([id,n])=>'<span class="req-line"><span>'+UPG.find(u=>u.id===id).name+'</span><b>✓ '+Math.min(r.up[id]||0,n)+'/'+n+'</b></span>').join("")+'</span>';
 const paths=EVOLUTIONS.filter(e=>e.req[d.id]&&!r.up[e.id]&&(r.up[d.id]||0)<e.req[d.id]);if(!paths.length)return "";
 const best=paths.map(e=>({e,current:Object.entries(e.req).reduce((a,[k,n])=>a+Math.min(n,(r.up[k]||0)+(k===d.id?1:0)),0),total:Object.values(e.req).reduce((a,b)=>a+b,0)})).sort((a,b)=>b.current/b.total-a.current/a.total)[0];
 const {e,current,total}=best;
 return '<span class="choice-path"><span>Caminho de evolução'+(paths.length>1?' · +'+(paths.length-1)+' caminho(s)':'')+'</span><b>'+e.name+'</b><span class="evo-progress"><i style="width:'+Math.round(100*current/total)+'%"></i></span><small>'+current+'/'+total+' requisitos após escolher</small></span>'
}
function choiceInputHints(){const input=activeInput==="gamepad"?"gamepad":currentInput(),p=padLabels();$("choiceFooter").textContent=input==="gamepad"?"Direcional / analógico · escolher   •   "+p.dash+" confirmar":input==="touch"?(typeof mobileChoiceEnabled==="function"&&mobileChoiceEnabled()?"Consulta uma ficha e confirma a melhoria.":"Toca na melhoria para escolher"):"1 / 2 / 3 · escolher   •   mouse ou Tab + Enter";$("storyHint").textContent=input==="gamepad"?"Direcional · escolher   •   "+p.dash+" selecionar / confirmar   •   "+p.back+" voltar":input==="touch"?"Toca para selecionar e confirma com outro toque.":"1 / 2 ou clique · selecionar e confirmar. Esc · voltar"}
function choiceHeader(r){
 const ch=CHARACTERS[r.charId];$("choiceSubtitle").textContent=ch.name+" · "+r.contract.name;
 $("choiceLevel").textContent="NÍVEL "+r.level;$("choiceCount").textContent=r.pending>1?r.pending+" melhorias pendentes":"1 melhoria disponível";$("choiceHero").dataset.art=r.charId;
 $("choiceStats").innerHTML='<span><small>VIDA</small><b>'+Math.max(0,Math.ceil(r.player.hp))+' / '+r.player.maxhp+'</b></span><span><small>DANO</small><b>'+choiceValue("damage",r.player.damage)+'</b></span><span><small>CRÍTICO</small><b>'+choiceValue("crit",r.player.crit)+'</b></span>';
 const owned=UPG.filter(d=>r.up[d.id]);$("choiceBuild").innerHTML=owned.length?owned.map(d=>'<span class="choice-build-item" title="'+d.name+' · nível '+r.up[d.id]+'">'+artIcon("power",d.id,d.icon)+'<b>'+r.up[d.id]+'</b></span>').join(""):'<span class="choice-empty">Primeira melhoria da caçada</span>';choiceInputHints()
}
function renderUpgradeCard(d,index,r){
 const b=document.createElement("button");b.type="button";b.className="choice"+(d.req?" evo":"");b.dataset.family=d.req?"gold":CHOICE_FAMILY[d.id]||"steel";b.dataset.upgrade=d.id;b.style.animationDelay=(index*65)+"ms";
 const preview=choicePreview(d,r);const stats=preview.length?'<span class="choice-changes">'+preview.map(o=>'<span class="choice-stat"><small>'+o.label+'</small><span>'+o.before+' <i>→</i> <strong>'+o.after+'</strong></span></span>').join("")+'</span>':"";
 b.innerHTML='<span class="card-illustration">'+artIcon("power",d.id,d.icon,"choice-painted")+'<kbd class="choice-key">'+(index+1)+'</kbd><span class="choice-tag">'+(d.req?"EVOLUÇÃO":(r.up[d.id]?"APRIMORAR":"NOVA MELHORIA"))+'</span></span><span class="choice-content"><span class="ctype">'+d.type+'</span><b class="choice-name">'+d.name+'</b>'+choiceRank(d,r)+'<span class="desc">'+d.desc+'</span>'+stats+choiceRequirements(d,r)+'<span class="choice-confirm">'+(d.req?"Despertar evolução":"Escolher melhoria")+'</span></span>';
 // Atlas is displayed by CSS; the fallback glyph remains in the DOM.
 return b
}
function drawChoiceArt(can,id,glyph,evo=false){
 const c=can.getContext?.("2d");if(!c?.beginPath)return;const w=can.width,h=can.height,col=CHOICE_COLORS[CHOICE_FAMILY[id]]||CHOICE_COLORS.gold;
 c.clearRect(0,0,w,h);c.save();c.translate(w/2,h/2);const g=c.createRadialGradient(0,0,2,0,0,82);g.addColorStop(0,col+"41");g.addColorStop(.55,col+"15");g.addColorStop(1,col+"00");c.fillStyle=g;c.fillRect(-100,-61,200,122);
 c.strokeStyle=col+"57";c.lineWidth=1;c.beginPath();c.arc(0,0,48,0,Math.PI*2);c.stroke();c.beginPath();c.arc(0,0,43,0,Math.PI*2);c.stroke();
 for(let j=0;j<12;j++){const a=j*Math.PI/6,rad=46;c.beginPath();c.moveTo(Math.cos(a)*rad,Math.sin(a)*rad);c.lineTo(Math.cos(a)*51,Math.sin(a)*51);c.stroke()}
 // Engraved, class-coloured sigil. The same icon is used by the existing build strip.
 c.textAlign="center";c.textBaseline="middle";c.font="60px Georgia, serif";c.shadowBlur=16;c.shadowColor=col;c.fillStyle=col;c.fillText(glyph.replace(/\uFE0F/g,"")+"\uFE0E",0,1);c.shadowBlur=0;c.font="58px Georgia, serif";c.fillStyle="#f3e6c6";c.globalAlpha=.4;c.fillText(glyph.replace(/\uFE0F/g,"")+"\uFE0E",0,0);c.globalAlpha=1;
 if(evo){c.strokeStyle="#e7c47b";c.lineWidth=2;c.beginPath();for(let j=0;j<4;j++){let a=j*Math.PI/2;c.moveTo(Math.cos(a)*53,Math.sin(a)*53);c.lineTo(Math.cos(a+.15)*59,Math.sin(a+.15)*59)}c.stroke()}
 c.restore()
}
const STORY_TONES={pilgrim:"gold",bellstory:"frost",burial:"arcane",forgepromise:"fire"};
const STORY_EMBLEMS={pilgrim:["✚","⚔"],bellstory:["❧","✧"],burial:["◈","✶"],forgepromise:["◇","♨"]};
function renderStoryOptions(s,selectedId=null){
 const d=STORIES[s.storyId];$("storyCards").replaceChildren();$("storyScreen").dataset.family=STORY_TONES[s.storyId]||"gold";$("storySelection").textContent=selectedId?"Confirma a opção marcada para gravar a decisão.":"Escolhe um caminho. Nenhuma decisão é gravada antes da confirmação.";
 d.choices.forEach((v,i)=>{
 const selected=v.id===selectedId,b=document.createElement("button");b.type="button";b.className="story-choice"+(selected?" chosen":"");b.dataset.decision=v.id;b.setAttribute("aria-pressed",String(selected));
 b.innerHTML='<span class="story-option-art">'+artIcon("power",({pilgrim:["vigor","blade"],bellstory:["regen","ward"],burial:["voidseal","rune"],forgepromise:["ward","ember"]}[s.storyId]||["compass","ascension"])[i],STORY_EMBLEMS[s.storyId][i],"story-painted")+'</span><span class="story-option-body"><b class="story-option-title">'+v.title+'</b><span class="story-description">'+v.text+'</span><span class="story-reward"><small>EFEITO PERMANENTE</small><strong>'+v.effect+'</strong></span><span class="story-confirm">'+(selected?"Confirmar decisão permanente":"Selecionar caminho")+'</span></span>';
 b.onclick=()=>{if(mode!=="story"||run.storyPending!==s)return;if(run.storySelection===v.id){resolveStory(v.id);return}run.storySelection=v.id;renderStoryOptions(s,v.id);requestAnimationFrame(()=>{if(mode!=="story")return;const target=$("storyCards").querySelector('[data-decision="'+v.id+'"]');if(activeInput==="gamepad")focusPad(target);else target?.focus({preventScroll:true})})};$("storyCards").append(b)
 });choiceInputHints()
}
