// Lộ trình N2 (Lantern Lane), chuyển từ public/legacy/index.html (tách giao diện bước 7).
// supabase, RM_LV_BY_LANG, RmLesson và meoFeat vẫn nằm trong app cũ nên được truyền vào (dependency injection).
import React from 'react';
import { makeGrammarLesson } from './grammar-lesson.js';
import { EXERCISES_N2 } from '../data/grammar-exercises-n2.js';
import { EXERCISES_N1 } from '../data/grammar-exercises-n1.js';
import { itemsForBook, isGrammarLesson } from '../features/grammar-page.js';
import { StoryLibrary } from './story-library.js';
import { StoryDetail } from './story-detail.js';
import { StoryReader } from './story-reader.js';
import { toStorySeries } from '../features/story-data.js';
import { buildInventory } from '../features/story-grammar.js';

// Khóa bài tập đã tách theo id (n2-shinkanzen-NN, n1-shiori-NN) nên gộp một bảng là đủ.
const EXERCISES_ALL = { ...EXERCISES_N2, ...EXERCISES_N1 };

// Biểu tượng của 3 khu vực Lantern Lane tiếng Nhật (chỉ để hiển thị).
const AREA_JA = { n2: { icon: '🌸' }, n1: { icon: '🌙' }, story: { icon: '📖' } };

// Trang chi tiết truyện nằm trên URL #/roadmap/story/<slug>. Hàm này đọc slug từ hash (null nếu không có).
const STORY_HASH_RE = /^#\/roadmap\/story\/([^/?#]+)/;
const storySlugFromHash = () => {
  const m = STORY_HASH_RE.exec(location.hash || '');
  if (!m) return null;
  try { return decodeURIComponent(m[1]); } catch (e) { return null; }
};

export function makeN2Roadmap({ supabase, RM_LV_BY_LANG, RmLesson, meoFeat }) {
  // Mẫu ngữ pháp (có trường fields) mở bằng giao diện Card + tab; bài từ vựng vẫn dùng RmLesson.
  const GrammarLesson=makeGrammarLesson();
  return function N2Roadmap({theme:a,done,onDone,subject,khoAdd,khoRemove,notebooks,onOpen}){
    const E=React.createElement;
    const[lv,setLv]=React.useState(()=>storySlugFromHash()?"story":"n2");const lg=subject==="Chinese"?"zh":subject==="English"?"en":"ja";
    const[books,setBooks]=React.useState([]);
    const[lessons,setLessons]=React.useState([]);
    const[loading,setLoading]=React.useState(true);
    const[err,setErr]=React.useState("");
    const[open,setOpen]=React.useState(null);
    const[hideDone,setHideDone]=React.useState(false);
    const[openBook,setOpenBook]=React.useState(null);
    // Story (tiếng Nhật): danh sách series/chương từ Supabase, chương đang đọc, và bảng tra ngữ pháp dựng từ roadmap
    const[storyData,setStoryData]=React.useState({series:[],chapters:[],completed:new Set(),user:false});
    const[storyLoaded,setStoryLoaded]=React.useState(false);
    const[storyLoading,setStoryLoading]=React.useState(false);
    const[storyErr,setStoryErr]=React.useState("");
    const[reading,setReading]=React.useState(null);
    // Trang chi tiết truyện: slug đồng bộ với URL #/roadmap/story/<slug>, nên tải lại trang và nút Back của trình duyệt vẫn đúng.
    const[detailSlug,setDetailSlug]=React.useState(storySlugFromHash);
    React.useEffect(()=>{const onHash=()=>setDetailSlug(storySlugFromHash());window.addEventListener("hashchange",onHash);return()=>window.removeEventListener("hashchange",onHash)},[]);
    const openStoryDetail=s=>{setReading(null);const h="#/roadmap/story/"+encodeURIComponent(s.slug);if(location.hash!==h)location.hash=h;setDetailSlug(s.slug)};
    // Quay về danh sách: thay URL bằng #/roadmap (không thêm lịch sử), rồi bỏ slug khỏi state.
    const closeStoryDetail=()=>{setReading(null);if(storySlugFromHash()!==null)history.replaceState(null,"",location.pathname+location.search+"#/roadmap");setDetailSlug(null)};
    const inventory=React.useMemo(()=>buildInventory(lessons,books),[lessons,books]);
    const storySeries=React.useMemo(()=>toStorySeries(storyData.series,storyData.chapters,storyData.completed,p=>supabase.storage.from("story-covers").getPublicUrl(p).data.publicUrl),[storyData,supabase]);
    // Tiến độ chỉ lưu khi đã đăng nhập. Mở chương ghi last_read_at (không đụng completed_at).
    const touchStory=async(chapterId)=>{
      if(!supabase||!storyData.user)return;
      await supabase.from("story_progress").upsert({chapter_id:chapterId,last_read_at:new Date().toISOString()},{onConflict:"user_id,chapter_id"});
    };
    const markStoryRead=async(chapterId)=>{
      if(!supabase||!storyData.user)return;
      const now=new Date().toISOString();
      const r=await supabase.from("story_progress").upsert({chapter_id:chapterId,last_read_at:now,completed_at:now},{onConflict:"user_id,chapter_id"});
      if(r.error)return;
      setStoryData(d=>({...d,completed:new Set([...d.completed,chapterId])}));
    };
    const openStoryChapter=(s,c)=>{setReading({seriesId:s.id,chapterId:c.id});touchStory(c.id)};
    // Đổi khu vực thì đóng hết thẻ để mỗi tab luôn mở ra ở trạng thái gọn.
    const pickLv=id=>{setLv(id);setOpenBook(null);closeStoryDetail()};
    React.useEffect(()=>{
      let alive=true;
      (async()=>{
        if(!supabase){if(alive){setErr("Chiếc đèn lồng đang được thắp, bạn quay lại sau nhé 🏮");setLoading(false)}return}
        const[b,l]=await Promise.all([
          supabase.from("roadmap_books").select("*").order("sort",{ascending:true}),
          supabase.from("roadmap_lessons").select("*").order("sort",{ascending:true})]);
        if(!alive)return;
        if(b.error||l.error)setErr("Chiếc đèn lồng đang được thắp, bạn quay lại sau nhé 🏮");
        setBooks(b.data||[]);setLessons(l.data||[]);setLoading(false);
        // Grammar Review có thể yêu cầu mở thẳng một bài gốc
        try{const want=window.__meoOpenLesson;if(want){window.__meoOpenLesson=null;const t=(l.data||[]).find(x=>x.id===want);if(t)setOpen(t)}}catch(e){}
      })();
      return()=>{alive=false};
    },[]);
    // Đổi khu vực thì thoát chế độ đọc chương
    React.useEffect(()=>{setReading(null)},[lv]);
    // Story: chỉ tải khi đang mở khu vực Story tiếng Nhật, và chỉ tải một lần (RLS chỉ trả bản published)
    const storyActive=lg==="ja"&&meoFeat.roadmap.resolveLevel(RM_LV_BY_LANG[lg],lv)==="story";
    React.useEffect(()=>{
      if(!storyActive||storyLoaded)return;
      let alive=true;
      (async()=>{
        if(!supabase){if(alive)setStoryErr("Chiếc đèn lồng đang được thắp, bạn quay lại sau nhé 🏮");return}
        setStoryLoading(true);
        const[s,c,u]=await Promise.all([
          supabase.from("story_series").select("id,slug,title_ja,title_vi,genre,level,sort,status,cover_path").eq("status","published").order("sort",{ascending:true}),
          supabase.from("story_chapters").select("*").eq("status","published").order("chapter_number",{ascending:true}),supabase.auth.getUser()]);
        if(!alive)return;
        if(s.error||c.error)setStoryErr("Chiếc đèn lồng đang được thắp, bạn quay lại sau nhé 🏮");
        else{
          const user=(u&&u.data&&u.data.user)||null;
          let completed=new Set();
          if(user){const p=await supabase.from("story_progress").select("chapter_id").not("completed_at","is",null);if(!p.error)completed=new Set((p.data||[]).map(x=>x.chapter_id))}
          if(!alive)return;
          setStoryData({series:s.data||[],chapters:c.data||[],completed,user:!!user});
          setStoryLoaded(true);
        }
        setStoryLoading(false);
      })();
      return()=>{alive=false};
    },[storyActive,storyLoaded,supabase]);
    // Ghi nhớ bài vừa mở để Dashboard có nút "Tiếp tục" cho bài đang học dở
    React.useEffect(()=>{if(open&&onOpen)onOpen(open,isGrammarLesson(open))},[open&&open.id]);
    if(open&&isGrammarLesson(open)){
      // Giữ đúng hành vi của RmLesson: đánh dấu đã đọc sẽ tạo task ôn và đưa mẫu vào kho Grammar Review
      const finishG=keys=>{onDone(keys);const l=lessons.find(x=>x.id===keys[0])||open;if(!(done&&done[l.id]))window.dispatchEvent(new CustomEvent("meo:lesson-done",{detail:{id:l.id,title:l.title||""}}));window.dispatchEvent(new CustomEvent("meo:grammar-lesson-done",{detail:{lesson:l}}))};
      const addToBankG=()=>window.dispatchEvent(new CustomEvent("meo:grammar-lesson-done",{detail:{lesson:open}}));
      return E(GrammarLesson,{items:itemsForBook(lessons,open.book_id,EXERCISES_ALL),startId:open.id,theme:a,done:done||{},onDone:finishG,onAddToBank:addToBankG,onBack:()=>setOpen(null)});
    }
    if(open)return E(RmLesson,{lesson:open,lang:lg,theme:a,done:!!(done&&done[open.id]),doneMap:done||{},onDone:onDone,onBack:()=>setOpen(null),khoAdd:khoAdd,khoRemove:khoRemove,notebooks:notebooks});
    const lvE=meoFeat.roadmap.resolveLevel(RM_LV_BY_LANG[lg],lv);const lb=meoFeat.roadmap.booksFor(books,lvE,lg);
    const readingSeries=reading?storySeries.find(x=>x.id===reading.seriesId):null;
    const detailSeries=detailSlug?storySeries.find(x=>x.slug===detailSlug)||null:null;
    const card={backgroundColor:a.card,borderColor:a.border,color:a.text};
    // Tab Story dùng khung rộng hơn để lưới thẻ có nhiều cột trên desktop; các tab N2/N1 giữ max-w-3xl.
    return E("div",{className:(lg==="ja"&&lvE==="story"?"max-w-6xl":"max-w-3xl")+" mx-auto space-y-6"},
      E("h2",{className:"text-2xl font-extrabold"},"Lantern Lane"),
      lg==="ja"?E("div",{className:"grid grid-cols-3 gap-2",role:"tablist","aria-label":"Khu vực Lantern Lane"},(RM_LV_BY_LANG[lg]||[]).map(x=>{const on=x.id===lvE;const ar=AREA_JA[x.id]||{};return E("button",{key:x.id,role:"tab","aria-selected":on,onClick:()=>pickLv(x.id),className:"tap-fx rounded-2xl border-2 px-2 h-[54px] flex flex-row items-center justify-center gap-2",style:{backgroundColor:on?a.accentSoft:a.card,borderColor:on?a.accent:a.border,color:a.text}},E("span",{className:"text-xl leading-none","aria-hidden":true},ar.icon||"🏮"),E("span",{className:"text-sm font-extrabold"},x.title))})):
      E("div",{className:"flex flex-wrap gap-2"},(RM_LV_BY_LANG[lg]||[]).map(x=>E("button",{key:x.id,onClick:()=>pickLv(x.id),className:"tap-fx px-4 py-2 rounded-xl text-xs font-extrabold",style:{backgroundColor:x.id===lvE?a.accent:a.accentSoft,color:x.id===lvE?"#fff":a.text}},x.title))),
      lvE!=="story"&&E("div",{className:"flex justify-end"},E("button",{onClick:()=>setHideDone(!hideDone),className:"tap-fx px-3 py-1.5 rounded-xl text-xs font-extrabold",style:{backgroundColor:a.accentSoft,color:a.text}},hideDone?"Hiện tất cả":"Ẩn bài đã học")),
      lg==="ja"&&lvE==="story"?(storyErr?E("p",{className:"text-sm text-rose-600 font-bold"},storyErr):storyLoading&&!storyLoaded?E("p",{className:"text-sm opacity-70"},"Đang tải truyện…"):readingSeries?E(StoryReader,{series:readingSeries,chapterId:reading.chapterId,inventory:inventory,theme:a,completed:storyData.completed.has(reading.chapterId),canTrack:storyData.user,onMarkRead:()=>markStoryRead(reading.chapterId),onBack:()=>setReading(null),onOpenChapter:openStoryChapter}):detailSlug?(detailSeries?E(StoryDetail,{theme:a,series:detailSeries,onBack:closeStoryDetail,onOpenChapter:openStoryChapter}):storyLoaded?E("div",{style:card,className:"p-6 rounded-3xl border text-center space-y-3"},E("p",{className:"text-sm font-bold opacity-80"},"Không tìm thấy truyện này."),E("button",{type:"button",onClick:closeStoryDetail,className:"tap-fx px-4 py-2 rounded-xl text-xs font-extrabold",style:{backgroundColor:a.accent,color:"#fff"}},"← Quay lại Story Library")):null):E(StoryLibrary,{theme:a,series:storySeries,onOpenStory:openStoryDetail,onOpenChapter:openStoryChapter})):
      loading?E("p",{className:"text-sm opacity-70"},"Đang tải lộ trình…"):
      err?E("p",{className:"text-sm text-rose-600 font-bold"},err):
      lb.length===0?E("div",{style:card,className:"p-8 rounded-3xl border text-center"},E("p",{className:"text-sm font-bold opacity-80"},"Chiếc đèn lồng đang được thắp, bạn quay lại sau nhé 🏮")):
      lb.map(b=>{const all=lessons.filter(x=>x.book_id===b.id);const doneN=all.filter(x=>done&&done[x.id]).length;const isClosed=openBook!==b.id;const ordered=all.slice().sort((p,q)=>(p.note||"").localeCompare(q.note||"")||(p.sort||0)-(q.sort||0));const next=ordered.find(x=>!(done&&done[x.id]));const shown=hideDone?all.filter(x=>!(done&&done[x.id])):all;
        return E("div",{key:b.id,style:card,className:"p-4 sm:p-5 rounded-3xl border space-y-3"},
          E("button",{onClick:()=>setOpenBook(isClosed?b.id:null),"aria-expanded":!isClosed,className:"w-full flex items-center justify-between gap-2 text-left"},
            E("h3",{className:"font-extrabold text-base"},b.title),
            E("span",{className:"text-xs font-extrabold flex items-center gap-1.5 shrink-0"},E("span",null,all.length&&doneN===all.length?"✓ Hoàn thành":doneN+"/"+all.length+" bài"),E("span",{"aria-hidden":true,className:"inline-block transition-transform duration-200",style:{transform:isClosed?"rotate(0deg)":"rotate(90deg)"}},"▸"))),(()=>{const pct=all.length?Math.round(doneN*100/all.length):0;return E("div",{key:"bar",className:"space-y-1"},E("div",{className:"w-full h-2.5 rounded-full overflow-hidden",style:{backgroundColor:a.accentSoft}},E("div",{className:"h-full rounded-full transition-all duration-500",style:{width:pct+"%",backgroundColor:a.accent}})),E("p",{className:"text-[11px] font-extrabold opacity-80 text-right"},pct+"%"))})(),
          !isClosed&&E("div",{className:"space-y-3"},all.length>1&&next&&E("button",{onClick:()=>setOpen(next),className:"tap-fx w-full px-4 py-2.5 rounded-xl text-xs font-extrabold",style:{backgroundColor:a.accent,color:"#fff"}},"Tiếp tục bài kế tiếp ▶"),E("div",{className:"max-h-80 overflow-y-auto pr-1"},shown.slice().sort((p,q)=>(p.note||"").localeCompare(q.note||"")||(p.sort||0)-(q.sort||0)).reduce((acc,x)=>{if(x.note&&x.note!==acc.last){acc.last=x.note;(()=>{const chAll=all.filter(y=>y.note===x.note);const chDone=chAll.filter(y=>done&&done[y.id]).length;const pct=chAll.length?Math.round(chDone*100/chAll.length):0;return acc.out.push(E("div",{key:"ch-"+x.id,className:"space-y-1 mt-3"},E("div",{className:"flex items-center justify-between gap-2 text-xs font-extrabold",style:{color:a.accent}},E("span",null,x.note),E("span",null,chDone+"/"+chAll.length+" · "+pct+"%")),E("div",{className:"w-full h-2 rounded-full overflow-hidden",style:{backgroundColor:a.accentSoft}},E("div",{className:"h-full rounded-full transition-all duration-500",style:{width:pct+"%",backgroundColor:a.accent}}))))})()}const d=!!(done&&done[x.id]);acc.out.push(E("button",{key:x.id,onClick:()=>setOpen(x),className:"tap-fx w-full text-left rounded-2xl px-4 py-3 flex items-center justify-between gap-2",style:{backgroundColor:a.accentSoft,color:a.text}},E("span",{className:"font-bold text-sm"},x.title),E("span",{className:"text-xs font-extrabold"},d?"✓ Xong":"Học ▶")));return acc},{last:null,out:[]}).out),hideDone&&shown.length===0&&E("p",{className:"text-xs opacity-70"},"Đã học hết các bài trong quyển này.")));
      }));
  };
}
