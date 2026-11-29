// Tiến độ ôn từ (tách từ BanTu của legacy). Hàm thuần.
export function btProg(p,t){
  if(!t)return 0;
  const v=p.vars.find(x=>x.s.startsWith(t));if(!v)return 0;
  let c=0;v.b.forEach(e=>{if(e[0]<=t.length)c+=e[1]});return c;
};

export const BT_MONO={};
"あa いi うu えe おo かka きki くku けke こko さsa しshi|si すsu せse そso たta ちchi|ti つtsu|tu てte とto なna にni ぬnu ねne のno はha ひhi ふfu|hu へhe ほho まma みmi むmu めme もmo やya ゆyu よyo らra りri るru れre ろro わwa をwo|o がga ぎgi ぐgu げge ごgo ざza じji|zi ずzu ぜze ぞzo だda ぢdi|ji づdu|zu でde どdo ばba びbi ぶbu べbe ぼbo ぱpa ぴpi ぷpu ぺpe ぽpo ゔvu ぁxa|la ぃxi|li ぅxu|lu ぇxe|le ぉxo|lo ゃxya|lya ゅxyu|lyu ょxyo|lyo ゎxwa|lwa".split(" ").forEach(t=>{BT_MONO[t[0]]=t.slice(1).split("|")});
export const BT_DI={};
"きゃkya きゅkyu きょkyo ぎゃgya ぎゅgyu ぎょgyo しゃsha|sya しゅshu|syu しょsho|syo しぇshe|sye じゃja|jya|zya じゅju|jyu|zyu じょjo|jyo|zyo じぇje|zye ちゃcha|tya|cya ちゅchu|tyu|cyu ちょcho|tyo|cyo ちぇche|tye ぢゃdya ぢゅdyu ぢょdyo にゃnya にゅnyu にょnyo ひゃhya ひゅhyu ひょhyo びゃbya びゅbyu びょbyo ぴゃpya ぴゅpyu ぴょpyo みゃmya みゅmyu みょmyo りゃrya りゅryu りょryo ふぁfa ふぃfi ふぇfe ふぉfo てぃthi でぃdhi とぅtwu どぅdwu うぃwi うぇwe うぉwo ゔぁva ゔぃvi ゔぇve ゔぉvo つぁtsa つぃtsi つぇtse つぉtso くゎkwa".split(" ").forEach(t=>{BT_DI[t.slice(0,2)]=t.slice(2).split("|")});

/* Tách cách đọc kana thành các "đơn vị" gõ, mỗi đơn vị có nhiều cách gõ romaji hợp lệ */
export const btUnits=src=>{
  const s=[...String(src)].map(c=>{const k=c.charCodeAt(0);return k>=0x30A1&&k<=0x30F6?String.fromCharCode(k-0x60):c}).join("");
  const out=[];let i=0;
  while(i<s.length){
    const c=s[i],two=s.slice(i,i+2);
    if(BT_DI[two]){out.push({n:2,alts:BT_DI[two]});i+=2;continue}
    if(c==="っ"){
      let nx=null;const t2=s.slice(i+1,i+3);
      if(BT_DI[t2])nx={n:2,alts:BT_DI[t2]};
      else if(BT_MONO[s[i+1]]&&s[i+1]!=="ん"&&s[i+1]!=="っ")nx={n:1,alts:BT_MONO[s[i+1]]};
      if(nx){
        const a=[];
        nx.alts.forEach(x=>{if(!/^[aiueo]/.test(x))a.push(x[0]+x);if(x.slice(0,2)==="ch")a.push("t"+x)});
        a.push("xtu"+nx.alts[0]);
        out.push({n:1+nx.n,alts:a});i+=1+nx.n;continue;
      }
      out.push({n:1,alts:["xtu","ltu"]});i++;continue;
    }
    if(c==="ん"){
      const nx=s[i+1],a=["nn","n'","xn"];
      if(nx&&!"あいうえおなにぬねのやゆよんー".includes(nx))a.push("n");
      out.push({n:1,alts:a});i++;continue;
    }
    if(c==="ー"){
      const p=out[out.length-1],v=p?p.alts[0].slice(-1):"";
      out.push({n:1,alts:/[aiueo]/.test(v)?["-",v]:["-"]});i++;continue;
    }
    if(BT_MONO[c]){out.push({n:1,alts:BT_MONO[c]});i++;continue}
    return null;
  }
  return out;
};
export const btVariants=units=>{
  const res=[];
  const rec=(i,s,b)=>{
    if(res.length>=300)return;
    if(i===units.length){res.push({s,b});return}
    units[i].alts.forEach(a=>rec(i+1,s+a,[...b,[s.length+a.length,units[i].n]]));
  };
  rec(0,"",[]);
  return res;
};
export const btPlay=r=>{
  r=String(r||"").split(/[、,;\/／]/)[0].replace(/[\s・･·]/g,"");
  if(!r||r.length>14)return null;
  const u=btUnits(r);if(!u||!u.length)return null;
  const seen=new Set();
  return{kana:r,units:u,vars:btVariants(u).filter(v=>!seen.has(v.s)&&seen.add(v.s))};
};
/* Từ tiếng Anh / pinyin (tiếng Trung): gõ đúng chữ cái, bỏ dấu và khoảng trắng */
export const btLatin=v=>{
  const word=String(v.word||""), reading=String(v.reading||"");
  const src=/^[A-Za-zÀ-ỹ][A-Za-zÀ-ỹ'\- ]*$/.test(word.trim())?word:reading;
  const t=src.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z]/g,"");
  if(!t||t.length>20)return null;
  return{kana:t,units:[],vars:[{s:t,b:[...t].map((_,k)=>[k+1,1])}]};
};
export const btOf=v=>{
  let p=btPlay(v.reading);
  if(!p&&/^[぀-ヿー]+$/.test(v.word||""))p=btPlay(v.word);
  return p||btLatin(v);
};
