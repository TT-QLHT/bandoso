// Mục "Nguyên văn nghị định" – trang Tính xử phạt quy tắc phường (01/12/2026)
// Dữ liệu van_ban.json: chữ nhận dạng (OCR) từ bản ký số NĐ 339/2026, NĐ 123/2024, NĐ 281/2026 do anh Minh cung cấp.
{
const e=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const slot=document.getElementById("vbSlot");
if(slot){
slot.outerHTML=`<section class="band vbband" id="nguyen-van" aria-label="Nguyên văn nghị định"><div class="wrap">
<h3>Nguyên văn nghị định</h3>
<p class="hint" style="margin:0 0 10px">Toàn văn ba nghị định, chữ nhận dạng từ bản ký số (bản scan) nên có thể sai dấu, sai số hiệu điểm ở vài chỗ. Mức phạt ở phần tính đã đối chiếu khớp với bản này. Trước khi ký biên bản, quyết định: đối chiếu bản gốc.</p>
<div class="seg" id="vbDoc" role="group" aria-label="Chọn nghị định"></div>
<p class="vbsub" id="vbSub"></p>
<div class="tools"><input id="vbQ" type="search" placeholder="Tìm trong nghị định: cơi nới, che chắn, hành lang, 0,02 héc ta…" aria-label="Tìm trong nghị định">
<label class="chk" style="margin:0"><input type="checkbox" id="vbAll"> Tìm cả 3 nghị định</label>
<label class="chk" style="margin:0"><input type="checkbox" id="vbHay" checked> Chỉ điều hay dùng ở phường</label></div>
<div class="vbgrid">
<details class="vbtoc" id="vbTocBox" open><summary>Mục lục điều</summary><nav id="vbToc" aria-label="Mục lục điều"></nav></details>
<article class="panel vbread" id="vbRead" aria-live="polite"><p class="hint">Đang tải văn bản…</p></article>
</div></div></section>`;
const st=document.createElement("style");st.textContent=`.vbband{background:var(--soft)}
.vbsub{margin:8px 0 0;color:var(--mute);font-size:14px}
.vbband .tools label{flex:none;white-space:nowrap;font-size:15px}
.vbgrid{display:grid;grid-template-columns:minmax(0,20em) minmax(0,1fr);gap:20px;align-items:start}
@media(max-width:900px){.vbgrid{grid-template-columns:minmax(0,1fr)}}
.vbtoc{border:1px solid var(--line);border-radius:14px;background:var(--bg);padding:4px 0}
.vbtoc summary{cursor:pointer;min-height:44px;display:flex;align-items:center;padding:0 16px;font-weight:700}
@media(min-width:901px){.vbtoc{position:sticky;top:12px}.vbtoc nav{max-height:70vh;overflow:auto}}
@media(max-width:900px){.vbtoc nav{max-height:50vh;overflow:auto}}
.vbtoc h6{margin:10px 16px 4px;font-size:12px;color:var(--mute);font-weight:500;line-height:1.35}
.vbtoc a{display:block;padding:7px 16px;color:var(--ink);text-decoration:none;font-size:14px;line-height:1.35;border-left:3px solid transparent}
.vbtoc a:hover{background:var(--soft)}.vbtoc a[aria-current=true]{border-left-color:var(--red);background:var(--red2);font-weight:500}
.vbtoc a b{color:var(--red);font-weight:700;margin-right:4px}
.vbread h4{margin:0 0 4px;font-size:clamp(19px,2.2vw,23px);line-height:1.25}
.vbread .ch{color:var(--mute);font-size:13px;margin:0 0 12px}
.vbread p.vp{margin:0 0 10px;font-size:16px;line-height:1.6;max-width:72ch}
.vbread p.vk{font-weight:500}.vbread p.vpt{padding-left:1.4em}
.vbread p.on{background:light-dark(#fff3c4,#3a3112);border-radius:6px;box-shadow:0 0 0 6px light-dark(#fff3c4,#3a3112)}
.vbread mark,.vbres mark{background:light-dark(#ffe27a,#6b5512);color:inherit;border-radius:3px}
.vbnote{padding:10px 12px;border-radius:10px;background:var(--red2);font-size:14px;margin:0 0 14px}
.vbnav{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px;border-top:1px solid var(--line);padding-top:14px}
.vbres{list-style:none;margin:0;padding:0}.vbres li{border-bottom:1px solid var(--line)}
.vbres button{all:unset;box-sizing:border-box;display:block;width:100%;padding:10px 4px;cursor:pointer;font-size:15px;line-height:1.5}
.vbres button:hover,.vbres button:focus-visible{background:var(--soft);outline:2px solid var(--red)}
.vbres small{display:block;color:var(--mute);font-size:13px}`;document.head.appendChild(st);

let V=null,doc="339",cur=null,tgt=null;
const $=s=>document.querySelector(s);
const NAMES={"339":"NĐ 339/2026","123":"NĐ 123/2024","281":"NĐ 281/2026"};
$("#vbDoc").innerHTML=[["339",NAMES["339"]],["123",NAMES["123"]],["281",NAMES["281"]]].map(([k,v])=>`<button type="button" data-v="${k}" aria-pressed="${k===doc}">${v}</button>`).join("");
const D=()=>V.docs.find(d=>d.id===doc);
function seg(){for(const b of document.querySelectorAll("#vbDoc button"))b.setAttribute("aria-pressed",b.dataset.v===doc)}
function toc(){const d=D(),hay=$("#vbHay").checked&&doc!=="281";let last="",h="";
  for(const a of d.a){if(hay&&!a.h)continue;if(a.c&&a.c!==last){h+=`<h6>${e(a.c)}</h6>`;last=a.c}
    h+=`<a href="#vb-${doc}-${e(a.n)}" data-n="${e(a.n)}"${cur===a.n?' aria-current="true"':""}><b>Điều ${e(a.n)}.</b>${e(a.t)}</a>`}
  $("#vbToc").innerHTML=h||'<p class="hint" style="padding:0 16px">Không có điều nào.</p>';
  $("#vbSub").textContent=`${d.name} ${d.sub}. ${d.eff}.`}
function hl(t,q){const s=e(t);if(!q)return s;const re=new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"gi");return s.replace(re,m=>`<mark>${m}</mark>`)}
function show(n,k,p,q){const d=D(),i=d.a.findIndex(a=>a.n===n);if(i<0)return;const a=d.a[i];cur=n;tgt=k?{k,p}:null;
  const amend=doc==="123"&&a.s?`<p class="vbnote">Đã được sửa đổi: ${e(a.s)} <button type="button" class="btn ghost" style="min-height:36px;padding:4px 10px;margin-left:6px" data-go="281">Xem NĐ 281</button></p>`:"";
  const rows=a.p.map(([kk,pp,t],j)=>{const on=k&&kk===k&&(p?pp===p:!pp);return `<p class="vp${pp?" vpt":kk?" vk":""}${on?" on":""}" id="vbp-${j}">${hl(t,q)}</p>`}).join("");
  const prev=d.a[i-1],next=d.a[i+1];
  $("#vbRead").innerHTML=`<h4>Điều ${e(a.n)}. ${e(a.t)}</h4><p class="ch">${e(d.name)}${a.c?" · "+e(a.c):""}</p>${amend}${rows}
  <div class="vbnav">${prev?`<button class="btn ghost" type="button" data-n="${e(prev.n)}">← Điều ${e(prev.n)}</button>`:""}${next?`<button class="btn ghost" type="button" data-n="${e(next.n)}">Điều ${e(next.n)} →</button>`:""}<button class="btn ghost" type="button" id="vbCopy">Sao chép điều này</button></div><p class="hint" id="vbMsg" role="status"></p>`;
  toc();const on=$("#vbRead p.on");if(on)on.scrollIntoView({behavior:"smooth",block:"center"})}
function search(){const q=$("#vbQ").value.trim();if(q.length<2){show(cur||D().a[0].n);return}
  const docs=$("#vbAll").checked?V.docs:[D()],ql=q.toLowerCase(),res=[];
  for(const d of docs)for(const a of d.a)a.p.forEach(([k,p,t])=>{if(t.toLowerCase().includes(ql))res.push({d:d.id,n:a.n,k,p,t,at:a.t})});
  const cut=res.slice(0,120);
  $("#vbRead").innerHTML=`<h4>Kết quả tìm “${e(q)}”</h4><p class="ch">${res.length} đoạn${res.length>120?" – hiện 120 đoạn đầu, gõ cụ thể hơn":""}</p>${cut.length?`<ul class="vbres">${cut.map(r=>{const i=r.t.toLowerCase().indexOf(ql),s=Math.max(0,i-90);const sn=(s?"… ":"")+r.t.slice(s,i+q.length+160)+(i+q.length+160<r.t.length?" …":"");
    return `<li><button type="button" data-d="${r.d}" data-n="${e(r.n)}" data-k="${e(r.k)}" data-p="${e(r.p)}"><small>${e(NAMES[r.d])} · Điều ${e(r.n)}${r.k?" · khoản "+e(r.k):""}${r.p?" · điểm "+e(r.p):""} – ${e(r.at.slice(0,70))}</small>${hl(sn,q)}</button></li>`}).join("")}</ul>`:'<p>Không thấy. Thử từ khác hoặc bật “Tìm cả 3 nghị định”.</p>'}`}
// Mở từ mã hành vi của phần tính phạt (vd 25-7, 43-1a, 26d-1)
window.VB_open=function(id){const m=/^(\d+)(d?)-(\d+)([a-z]?)$/.exec(id||"");if(!m)return;
  const n=m[1],dat=m[2]==="d"||["8","10","12","13","14","15","16"].includes(n);doc=dat?"123":"339";seg();$("#vbQ").value="";
  if(!V){pending=[n,m[3],m[4]||null];$("#nguyen-van").scrollIntoView({behavior:"smooth"});return}
  $("#nguyen-van").scrollIntoView({behavior:"smooth",block:"start"});setTimeout(()=>show(n,m[3],m[4]||null),300)};
let pending=null;
function fromHash(){const m=/^#vb-(339|123|281)-(\d+[a-z]?)$/.exec(location.hash);if(m&&V){doc=m[1];seg();show(m[2])}}
$("#vbDoc").addEventListener("click",ev=>{const b=ev.target.closest("button");if(!b||!V)return;doc=b.dataset.v;seg();cur=null;$("#vbQ").value?search():show(D().a.find(a=>a.h||doc==="281").n)});
$("#vbToc").addEventListener("click",ev=>{const a=ev.target.closest("a[data-n]");if(!a)return;ev.preventDefault();$("#vbQ").value="";show(a.dataset.n);if(innerWidth<=900)$("#vbRead").scrollIntoView({behavior:"smooth",block:"start"})});
$("#vbRead").addEventListener("click",async ev=>{const t=ev.target;
  const r=t.closest("button[data-d]");if(r){doc=r.dataset.d;seg();show(r.dataset.n,r.dataset.k||null,r.dataset.p||null,$("#vbQ").value.trim());return}
  const g=t.closest("[data-go]");if(g){doc=g.dataset.go;seg();show("1");return}
  const n=t.closest("button[data-n]");if(n){show(n.dataset.n);$("#vbRead").scrollIntoView({behavior:"smooth",block:"start"});return}
  if(t.id==="vbCopy"){const a=D().a.find(x=>x.n===cur);const txt=`${D().name} – Điều ${a.n}. ${a.t}\n`+a.p.map(x=>x[2]).join("\n")+"\n(Chữ nhận dạng từ bản scan – đối chiếu bản gốc.)";
    try{await navigator.clipboard.writeText(txt);$("#vbMsg").textContent="Đã sao chép."}catch(err){$("#vbMsg").textContent="Trình duyệt chặn sao chép – bôi đen để chép."}}});
let tm=0;$("#vbQ").addEventListener("input",()=>{clearTimeout(tm);tm=setTimeout(()=>V&&search(),200)});
$("#vbAll").addEventListener("change",()=>V&&search());$("#vbHay").addEventListener("change",()=>V&&toc());
addEventListener("hashchange",fromHash);

// Nút mở nguyên văn ở phần tính phạt và ở mục Nội dung hành vi
const acts=document.querySelector(".res .actions");
if(acts){const b=document.createElement("button");b.type="button";b.className="btn ghost";b.textContent="Nguyên văn điều khoản";acts.appendChild(b);b.addEventListener("click",()=>window.QTP&&VB_open(QTP.S.hv))}
const nd=document.getElementById("ndList");
if(nd){const add=()=>{for(const c of nd.querySelectorAll("details.ndc .actions"))if(!c.querySelector("[data-vb]")){const id=c.querySelector("[data-ndpick]")?.dataset.ndpick;if(!id)continue;const b=document.createElement("button");b.type="button";b.className="btn ghost";b.dataset.vb=id;b.textContent="Xem nguyên văn";c.appendChild(b)}};
  add();new MutationObserver(add).observe(nd,{childList:true});nd.addEventListener("click",ev=>{const b=ev.target.closest("[data-vb]");if(b)VB_open(b.dataset.vb)})}

fetch("quy_tac/van_ban.json").then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>{V=j;toc();
  if(pending){const [n,k,p]=pending;pending=null;show(n,k,p)}else if(/^#vb-/.test(location.hash))fromHash();else show("25")})
  .catch(()=>{$("#vbRead").innerHTML='<p class="warn">Không tải được văn bản. Tải lại trang để thử lần nữa.</p>'});
}
}
