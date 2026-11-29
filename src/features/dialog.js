// Hộp xác nhận riêng của app (thay cho confirm() của trình duyệt), chuyển từ public/legacy/index.html.
// Chỉ đụng document khi được gọi.
export const mochiConfirm=msg=>new Promise(res=>{
  const d=document.createElement("div");
  d.style.cssText="position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;padding:16px";
  const box=document.createElement("div");
  box.style.cssText="background:#fff;color:#3b3340;border-radius:20px;padding:20px;max-width:360px;width:100%;box-shadow:0 10px 30px rgba(0,0,0,.25);font-family:inherit";
  const p=document.createElement("p");p.textContent=msg;p.style.cssText="font-size:14px;font-weight:700;line-height:1.5;margin:0 0 16px";
  const row=document.createElement("div");row.style.cssText="display:flex;gap:8px;justify-content:flex-end";
  const mk=(t,v,bg,col)=>{const b=document.createElement("button");b.textContent=t;b.style.cssText="border-radius:12px;padding:8px 18px;font-size:13px;font-weight:800;background:"+bg+";color:"+col;b.onclick=()=>{d.remove();res(v)};return b};
  row.append(mk("Hủy",false,"#EEE8F4","#3b3340"),mk("Đồng ý",true,"#E88BAE","#fff"));
  box.append(p,row);d.append(box);d.onclick=e=>{if(e.target===d){d.remove();res(false)}};
  document.body.append(d);
});
