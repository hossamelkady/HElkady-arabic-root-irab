// Rule-based Arabic root extractor (approximate, no dictionary).
const DIAC=/[\u064B-\u0652\u0670\u0640]/g;
function norm(w){return w.replace(DIAC,'').replace(/[إأآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/[^\u0621-\u064A]/g,'');}
const PRE=['وبال','وكال','وفال','ولل','وال','بال','كال','فال','لل','ال','و','ف','ب','ك','ل','س'];
const SUF=['تموهما','كموها','هما','كما','تما','ونه','ونها','وها','ون','ين','ان','ات','تم','تن','وا','نا','ها','هم','هن','كم','كن','ني','ته','تي','ة','ه','ي','ك','ت','ا','ن'];
// patterns: [length, regex over letters as positions -> root indices]
const PAT4=[[0,'م'],[1,'ا'],[2,'ا'],[2,'ي'],[2,'و'],[0,'ا'],[0,'ت'],[0,'ي'],[0,'ن'],[1,'و']];
function strip(w){
  let best=[w];
  let cur=w;
  for(const p of PRE){ if(cur.startsWith(p)&&cur.length-p.length>=3){cur=cur.slice(p.length);break;} }
  let s=cur;
  for(let i=0;i<2;i++){ for(const x of SUF){ if(s.endsWith(x)&&s.length-x.length>=3){s=s.slice(0,-x.length);break;} } }
  return s;
}
function strip2(w){let s=w;for(let i=0;i<2;i++){for(const x of SUF){if(s.endsWith(x)&&s.length-x.length>=3){s=s.slice(0,-x.length);break;}}}return s;}
function fromStem(s){
  const notes=[];
  if(s.length>=6&&s.startsWith('است')){let t=s.slice(3);if(t.length===4&&t[2]==='ا')t=t.slice(0,2)+t[3];if(t.length===3)return {root:t,notes:['وزن استفعال/استفعل']};}
  if(s.length===3) return {root:s,notes};
  if(s.length===6){const m=[[/^مست/,x=>x.slice(3)],[/^ان..ا./,x=>x[2]+x[3]+x[5]],[/^ا.ت.ا./,x=>x[1]+x[3]+x[5]],[/^ت..ي../,x=>x[1]+x[2]+x[3]]];for(const [re,f] of m)if(re.test(s)){const r=f(s);if(r.length===3)return {root:r,notes:[]};}}
  if(s.length===5&&/^[يتنا]ت/.test(s)&&!/^تا/.test(s)){return {root:s.slice(2),notes:['مضارع من باب تفعّل/افتعل: الجذر تقريبي']};}
  if(s.length===5&&/^مست/.test(s)){return {root:s.slice(3),notes:[]};}
  if(s.length===4){
    // 4-letter: try removing a pattern letter
    if(s[0]==='ا'&&/^[اتم]/.test(s)&&false){}
    for(const [i,c] of PAT4){ if(s[i]===c){ const r=s.slice(0,i)+s.slice(i+1); if(r.length===3) return {root:r,notes:['الوزن المحتمل: حرف الزيادة «'+c+'»']}; } }
    return {root:s,notes:['رباعي: قد يكون جذراً رباعياً (مثل زلزل، ترجم) أو فيه حرف زائد']};
  }
  if(s.length===5){
    const t=[[0,2],[0,1],[0,3],[0,2],[1,3]]; // remove indices
    const tests=[
      ()=>/^است/.test(s)?s.slice(3):null,
      ()=>/^ات/.test(s)&&s[2]!=='ا'?s[0]===''?null:s.slice(0,0)+s[1]+s.slice(2):null,
      ()=>/^ان/.test(s)?s.slice(2):null,
      ()=>/^م.ا./.test(s)&&s[2]==='ا'?s[1]+s[3]+s[4]:null,
      ()=>/^م..و./.test(s)?s[1]+s[2]+s[4]:null,
      ()=>/^ت.ا./.test(s)?s[1]+s[3]+s[4]:null,
      ()=>/^ت..ي./.test(s)?s[1]+s[2]+s[4]:null,
      ()=>/^ا.ت../.test(s)?s[1]+s[3]+s[4]:null,
      ()=>/^.ا..ا?/.test(s)&&false?null:null,
      ()=>/^.و..ا/.test(s)?null:null
    ];
    for(const f of tests){const r=f(); if(r&&r.length===3) return {root:r,notes:['خُمّس الوزن (استفعل/افتعل/انفعل/تفاعل/تفعيل/مفعول/مفاعل)']};}
    return {root:s.slice(0,3),notes:['تخمين ضعيف']};
  }
  if(s.length===6&&s.startsWith('است')) return {root:s.slice(3),notes:['وزن استفعال']};
  if(s.length>=6){return {root:s.slice(0,3),notes:['تخمين ضعيف']};}
  return {root:s,notes:['كلمة قصيرة، قد تكون حرفاً أو أداة']};
}
function extractRoot(word){
  const w=norm(word);
  if(!w) return null;
  let stem=strip(w);
  let {root,notes}=fromStem(stem);
  // single-letter prefix ambiguity (كاتب، كتاب، بيت): also try without it
  if(/^[وفبكلس]/.test(w)&&!/^(ال|لل)/.test(w.slice(0)) ){
    const alt=fromStem(strip2(w));
    if(alt.root.length===3&&alt.notes.length&&/حرف الزيادة/.test(alt.notes[0])&&strip2(w).length===4){root=alt.root;notes=alt.notes;stem=w;}
  }
  if(root.length===3){
    if(root[1]==='ا'){notes.push('حرف العلة في الوسط: قد يكون و أو ي (مثل قال: قول، باع: بيع)');}
    if(root[2]==='ا'||root[2]==='ي'&&false){notes.push('قد يكون الحرف الأخير و أو ي');}
    if(root[0]==='ا'&&false){}
  }
  return {word:w,stem,root,notes};
}
if(typeof module!=='undefined') module.exports={extractRoot,norm};
