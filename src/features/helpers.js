// Hàm tiện ích thuần dùng chung (làm sạch chuỗi, lấy mặt chữ của từ, xáo trộn, kiểm tra chế độ trắc nghiệm), chuyển từ public/legacy/index.html.
// Không đụng tới DOM hay dữ liệu app. App gốc nhận qua window.meobooksFeatures.helpers.
export const cleanT=s=>String(s||"").replace(/[\u{1F000}-\u{1FAFF}\u{FE0F}\u{2B50}\u{2600}-\u{26FF}]/gu,"").trim();
export const front=o=>o.kanji||o.word;
export const shuffle=o=>{const a=[...o];for(let c=a.length-1;c>0;c--){const b=Math.floor(Math.random()*(c+1));[a[c],a[b]]=[a[b],a[c]]}return a};
export const isMC=o=>o==="jp_to_vi"||o==="vi_to_jp";
