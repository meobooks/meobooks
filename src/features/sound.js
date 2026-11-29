// Âm thanh nhỏ nhẹ của Nối Từ (Web Audio, không cần file), chuyển từ public/legacy/index.html.
// AudioContext chỉ được tạo khi phát âm lần đầu; bật/tắt theo cài đặt bt_snd.
export const ntSnd=(()=>{
  let ctx=null;
  const beep=(f,d,type,vol,delay)=>{
    try{
      if(window.meobooksServices.localStore.getRaw("bt_snd")==="0")return;
      ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();
      if(ctx.state==="suspended")ctx.resume();
      const t=ctx.currentTime+(delay||0),o=ctx.createOscillator(),g=ctx.createGain();
      o.type=type||"sine";o.frequency.value=f;
      g.gain.setValueAtTime(vol||.05,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);
      o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+d);
    }catch(e){}
  };
  return{
    tap:()=>beep(560,.06,"triangle",.04),
    ok:()=>{beep(660,.1,"sine",.06);beep(880,.14,"sine",.06,.09)},
    bad:()=>{beep(200,.16,"sawtooth",.035);beep(150,.2,"sawtooth",.035,.1)},
    batch:()=>{beep(660,.1,"sine",.06);beep(880,.1,"sine",.06,.1);beep(1175,.18,"sine",.06,.2)},
    end:()=>{beep(784,.14,"triangle",.07);beep(988,.14,"triangle",.07,.14);beep(1319,.3,"triangle",.07,.28)}
  };
})();
