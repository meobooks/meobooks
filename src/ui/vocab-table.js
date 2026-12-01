// Bảng từ vựng (có tick thêm vào kho), chuyển từ public/legacy/index.html (tách giao diện bước 10).
// Dùng cho bài không phải tiếng Trung. Logic kho nằm trong kho-tick.js (dùng chung với VocabFlip).
// Không phụ thuộc biến nào của app cũ: chỉ dùng React và window.meobooksServices.
import React from 'react';
import { useKho, KhoPicker, KhoMsg } from './kho-tick.js';

export function VocabTable({rows,lessonId,theme:a,khoAdd,khoRemove,notebooks}){
  const E=React.createElement;
  const kho=useKho({rows,lessonId,khoAdd,khoRemove,notebooks});
  const th="p-2 border-b text-left font-extrabold whitespace-nowrap";
  return E("div",{className:"space-y-2"},
    E(KhoPicker,{kho,theme:a}),
    E(KhoMsg,{kho}),
    E("div",{className:"overflow-x-auto rounded-2xl border",style:{borderColor:a.border,backgroundColor:a.card}},
      E("table",{className:"w-full text-xs border-collapse"},
        E("thead",null,E("tr",{style:{backgroundColor:a.accentSoft}},["STT","Từ vựng","Pinyin","Nghĩa","Câu ví dụ","Pinyin ví dụ","Dịch nghĩa","Kho từ"].map(h=>E("th",{key:h,className:th},h)))),
        E("tbody",null,rows.map(r=>E("tr",{key:r.stt,className:"border-b"},
          E("td",{className:"p-2 font-bold"},r.stt),
          E("td",{className:"p-2 text-base font-bold whitespace-nowrap"},r.word),
          E("td",{className:"p-2 whitespace-nowrap"},r.pinyin),
          E("td",{className:"p-2"},r.meaning),
          E("td",{className:"p-2"},r.example),
          E("td",{className:"p-2 whitespace-nowrap"},r.examplePinyin),
          E("td",{className:"p-2"},r.exampleMeaning),
          E("td",{className:"p-2 text-center"},E("input",{type:"checkbox",checked:!!kho.map[r.stt],disabled:kho.busy,onChange:()=>kho.onTick(r.stt)})))))))
  );
}
