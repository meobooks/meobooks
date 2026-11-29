// Hai thẻ của màn Home theo bản mẫu: "Lịch trình hôm nay" và "Hôm nay hệ thống nhắc bạn làm gì".
// Chuyển nguyên từ file mẫu (index.html), chỉ thêm readJSON cục bộ và export.
import React from 'react';

const readJSON = (k, fb) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch (e) { return fb; } };

export function TodayPlan({theme:n}){
  const h=React.createElement;
  const k=new Date().toLocaleDateString("sv-SE");
  const tasks=(readJSON("meobooks_tasks_v1",{})[k])||[];
  return h("div",{style:{backgroundColor:n.card,borderColor:n.border},className:"p-5 rounded-3xl border"},
    h("h3",{className:"font-extrabold text-base mb-2"},"🗓️ Lịch trình hôm nay"),
    tasks.length===0
      ?h("p",{className:"text-sm opacity-70 py-2"},"Hôm nay chưa có lịch. Hệ thống sẽ nhắc bạn trong Sổ ghi chép.")
      :tasks.map((t,i)=>h("div",{key:t.id||i,className:"flex items-center gap-3 py-2.5 text-sm font-bold",style:{borderBottom:"1px dashed "+n.border}},
          h("span",{style:{width:16,height:16,borderRadius:5,border:"2px solid "+n.accent,background:t.done?n.accent:"transparent",display:"inline-block",flex:"none"}}),
          h("span",{style:{textDecoration:t.done?"line-through":"none"}},t.text))));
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
        return h("div",{key:i,style:{textAlign:"center",borderRadius:14,padding:"8px 0",backgroundColor:isT?n.accent:n.accentSoft,color:isT?"#fff":n.text}},
          h("div",{style:{fontSize:11,fontWeight:800,opacity:.8}},names[i]),
          h("div",{style:{fontSize:16,fontWeight:800}},d.getDate()));})),
    items.map((t,i)=>h("div",{key:i,className:"py-2.5 text-sm font-bold",style:{borderBottom:"1px dashed "+n.border}},"• "+t)));
}
