// Tải và điều khiển trình phát YouTube (YouTube iframe API và iframe nhúng dự phòng), chuyển từ public/legacy/index.html.
// Các hàm chỉ đụng window/document khi được gọi; trạng thái tải API nằm trong module.
let _ytApiP=null;
export const ytApi=()=>{
  if(window.YT&&window.YT.Player)return Promise.resolve();
  if(_ytApiP)return _ytApiP;
  _ytApiP=new Promise((res,rej)=>{
    const prev=window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady=()=>{try{prev&&prev()}catch(e){}res()};
    const s=document.createElement("script");s.src="https://www.youtube.com/iframe_api";
    s.onerror=()=>{_ytApiP=null;rej(new Error("Không tải được YouTube Player (đang offline hoặc bị chặn)."))};
    document.head.appendChild(s);
  });
  return _ytApiP;
};

export const ytFallback=(host,v,onErr)=>{
  const f=document.createElement("iframe");
  f.src="https://www.youtube.com/embed/"+v+"?enablejsapi=1&rel=0&playsinline=1&hl=ja"+(/^https?:$/.test(location.protocol)?"&origin="+encodeURIComponent(location.origin):"");
  f.style.cssText="width:100%;height:100%;border:0";f.allow="autoplay; encrypted-media; picture-in-picture; fullscreen";f.allowFullscreen=true;f.title="YouTube video";f.referrerPolicy="strict-origin-when-cross-origin";
  let ct=0,iv=null;
  const post=o=>{try{f.contentWindow.postMessage(JSON.stringify(o),"*")}catch(e){}};
  const cmd=(func,args)=>post({event:"command",func,args:args||[]});
  const listen=()=>post({event:"listening",id:1,channel:"widget"});
  const on=e=>{
    if(e.source!==f.contentWindow)return;let d=e.data;
    try{if(typeof d==="string")d=JSON.parse(d)}catch(x){return}
    if(d&&d.info&&typeof d.info.currentTime==="number")ct=d.info.currentTime;
    if(d&&d.event==="onError")onErr(d.info);
  };
  window.addEventListener("message",on);
  f.addEventListener("load",()=>{let n=0;listen();iv=setInterval(()=>{listen();if(++n>5){clearInterval(iv);iv=null}},800)});
  host.appendChild(f);
  return{iframe:f,ctl:{
    seekTo:t=>{ct=t;cmd("seekTo",[t,true])},playVideo:()=>cmd("playVideo"),pauseVideo:()=>cmd("pauseVideo"),
    getCurrentTime:()=>ct,setPlaybackRate:r=>cmd("setPlaybackRate",[r]),
    destroy:()=>{window.removeEventListener("message",on);if(iv)clearInterval(iv)}
  }};
};
