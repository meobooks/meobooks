// Hai thẻ của màn Home theo bản mẫu: "Lịch trình hôm nay" và "Hôm nay hệ thống nhắc bạn làm gì".
// Chuyển nguyên từ file mẫu (index.html), chỉ thêm readJSON cục bộ và export.
import React from 'react';

// Chữ trên nền accent của theme: chọn tối hoặc trắng theo độ sáng của accent để đủ tương phản
// (chữ trắng trên accent sáng như hồng pastel chỉ đạt ~2.5:1).
export function onAccentText(hex){
  const lin=(v)=>{ const c=v/255; return c<=0.03928?c/12.92:Math.pow((c+0.055)/1.055,2.4); };
  const m=/^#?([0-9a-f]{6})$/i.exec(hex||"");
  if(!m) return "#ffffff";
  const n=parseInt(m[1],16);
  const lum=0.2126*lin((n>>16)&255)+0.7152*lin((n>>8)&255)+0.0722*lin(n&255);
  return lum>0.18?"#2b2233":"#ffffff";
}

// Lịch trình hôm nay: thói quen hằng ngày và các mục trong tab Mục tiêu có hạn là hôm nay.
// Thói quen hiện như mục todo thường; tick lưu theo ngày trong prefs.dailyDone.
export function TodayPlan({theme:n, tasks=[], onToggle, routines=[], dailyDone={}, onToggleRoutine}){
  const h=React.createElement;
  const k=new Date().toLocaleDateString("sv-SE");
  const today=tasks.filter(t=>t.deadline===k);
  const doneToday=dailyDone[k]||{};
  const row=(key,title,done,onClick)=>h("div",{key,role:"checkbox","aria-checked":!!done,tabIndex:0,
      onClick,
      onKeyDown:e=>{ if(e.key===" "||e.key==="Enter"){ e.preventDefault(); onClick(); } },
      className:"flex items-center gap-3 py-2.5 text-sm font-bold cursor-pointer select-none",
      style:{borderBottom:"1px dashed "+n.border}},
      h("span",{style:{width:16,height:16,borderRadius:5,border:"2px solid "+n.accent,background:done?n.accent:"transparent",display:"inline-block",flex:"none"}}),
      h("span",{style:{textDecoration:done?"line-through":"none",opacity:done?.5:1}},title));
  const items=[
    ...routines.map(r=>row("r"+r.id,r.title,!!doneToday[r.id],()=>{ if(onToggleRoutine) onToggleRoutine(r.id,k); })),
    ...today.map(t=>row("t"+t.id,t.title,t.completed,()=>{ if(onToggle) onToggle(t.id); })),
  ];
  return h("div",{style:{backgroundColor:n.card,borderColor:n.border},className:"p-5 rounded-3xl border"},
    h("h3",{className:"font-extrabold text-base mb-2"},"🗓️ Lịch trình hôm nay"),
    items.length===0
      ?h("p",{className:"text-sm opacity-70 py-2"},"Hôm nay chưa có lịch. Hệ thống sẽ nhắc bạn trong Sổ ghi chép.")
      :items);
}

export function TodaySystem({theme:n,Q}){
  const h=React.createElement;
  const now=new Date();
  const names=["CN","T2","T3","T4","T5","T6","T7"];
  const start=new Date(now); start.setDate(now.getDate()-now.getDay());
  const days=[0,1,2,3,4,5,6].map(i=>{const d=new Date(start);d.setDate(start.getDate()+i);return d;});
  const q=Q||{};
  const items=[];
  if(q.due>0)items.push("Ôn "+q.due+" từ vựng đến hạn");
  if(q.overdue>0)items.push("Ôn bù "+q.overdue+" từ đã quá hạn");
  if(q.suggest)items.push("Học khoảng "+q.suggest+" từ mới để kịp mục tiêu");
  if(!items.length)items.push("Hôm nay bạn đã hoàn thành các nhắc nhở. Nghỉ ngơi hoặc khám phá thêm nhé 🐾");
  return h("div",{style:{backgroundColor:n.card,borderColor:n.border},className:"p-5 rounded-3xl border"},
    h("h3",{className:"font-extrabold text-base mb-3"},"📅 Hôm nay hệ thống nhắc bạn làm gì"),
    h("div",{style:{display:"grid",gridTemplateColumns:"repeat(7,minmax(0,1fr))",gap:6,marginBottom:12}},
      days.map((d,i)=>{const isT=d.toDateString()===now.toDateString();
        return h("div",{key:i,style:{textAlign:"center",borderRadius:14,padding:"8px 0",backgroundColor:isT?n.accent:n.accentSoft,color:isT?onAccentText(n.accent):n.text}},
          h("div",{style:{fontSize:11,fontWeight:800,opacity:.8}},names[i]),
          h("div",{style:{fontSize:16,fontWeight:800}},d.getDate()));})),
    items.map((t,i)=>h("div",{key:i,className:"py-2.5 text-sm font-bold",style:{borderBottom:"1px dashed "+n.border}},"• "+t)));
}
