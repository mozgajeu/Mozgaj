// Original demo: deterministic practice questions, not real market prices.
export const EDITIONS = Object.freeze({
 HR:{name:"Hrvatska",lang:"hr",locale:"hr-HR",currency:"EUR",symbol:"€",unit:1},
 SI:{name:"Slovenija",lang:"sl",locale:"sl-SI",currency:"EUR",symbol:"€",unit:1},
 BA:{name:"Bosna i Hercegovina",lang:"bs",locale:"bs-BA",currency:"BAM",symbol:"KM",unit:2},
 RS:{name:"Srbija",lang:"sr-Latn",locale:"sr-Latn-RS",currency:"RSD",symbol:"RSD",unit:100}
});
export const GAMES = Object.freeze(["price","year","liar","order"]);
export const ROUND_COUNT=5;
export const MAX_ROUND=100;
export const VERSION=1;
export const edition = code => Object.hasOwn(EDITIONS,code)?code:"HR";
export const day = (date=new Date()) => {
 const p=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Zagreb",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(date).map(x=>[x.type,x.value]));
 return p.year+"-"+p.month+"-"+p.day;
};
export function validDay(s){return typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+"T00:00:00Z"))&&new Date(s+"T00:00:00Z").toISOString().slice(0,10)===s;}
export function shiftDay(s,n){if(!validDay(s))throw Error("Invalid date");const d=new Date(s+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
export function rng(seed){let h=2166136261;for(const c of seed){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return ()=>{h=(h+0x6d2b79f5)|0;let t=Math.imul(h^(h>>>15),1|h);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296;};}
export function shuffle(items,r){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export function money(value,code){return new Intl.NumberFormat(EDITIONS[edition(code)].locale,{style:"currency",currency:EDITIONS[edition(code)].currency,maximumFractionDigits:2}).format(value);}
export function makeRounds(game,date,mode="daily",nonce=""){
 if(!GAMES.includes(game)||!validDay(date)||!["daily","practice"].includes(mode))throw Error("Invalid game");
 const r=rng(["mozgaj",VERSION,date,game,mode,mode==="practice"?nonce:""].join(":"));
 const rand=(min,max)=>min+Math.floor(r()*(max-min+1));
 return Array.from({length:ROUND_COUNT},(_,i)=>{
 const id=VERSION+":"+date+":"+game+":"+mode+":"+i+(mode==="practice"?":"+nonce:"");
 if(game==="price"){
  const qty=rand(2,9),unit=rand(3,30),discount=rand(1,4)*10;
  return {id,game,qty,unit,discount,answer:qty*unit*(100-discount)/100};
 }
 if(game==="year"){
  const start=rand(1750,2020),offset=rand(5,75),direction=r()<.5?1:-1;
  return {id,game,start,offset,direction,answer:start+direction*offset};
 }
 if(game==="liar"){
  const a=rand(3,22),b=rand(2,12),wrong=rand(1,5);
  const items=shuffle([{label:a+" × "+b+" = "+a*b,truth:true},{label:a+" + "+b+" = "+(a+b+wrong),truth:false},{label:(a+b)+" − "+b+" = "+a,truth:true}],r);
  return {id,game,items:items.map(x=>x.label),answer:items.findIndex(x=>!x.truth)};
 }
 const nums=new Set();while(nums.size<4)nums.add(rand(10,99));const items=shuffle([...nums],r).map((n,j)=>({id:String(j),label:n+" × 3",value:n*3}));
 return {id,game,items,answer:[...items].sort((a,b)=>a.value-b.value).map(x=>x.id)};
 });
}
export function scoreRound(q,a){
 if(q.game==="price"||q.game==="year"){
  if(typeof a!=="number"||!Number.isFinite(a)||a<0||(q.game==="year"&&!Number.isInteger(a)))throw Error("Invalid number");
  const error=Math.abs(a-q.answer);
  return q.game==="price"?Math.max(0,Math.round(100*(1-error/q.answer))):Math.max(0,100-10*error);
 }
 if(q.game==="liar"){if(!Number.isInteger(a)||a<0||a>2)throw Error("Invalid choice");return a===q.answer?100:0;}
 if(q.game==="order"){if(!Array.isArray(a)||a.length!==4||new Set(a).size!==4||!a.every(x=>q.answer.includes(x)))throw Error("Invalid order");return a.reduce((s,x,i)=>s+(x===q.answer[i]?25:0),0);}
 throw Error("Invalid game");
}
export function newAttempt(game,date,code,mode="daily",nonce=""){
 const rounds=makeRounds(game,date,mode,nonce);
 return {version:VERSION,game,date,edition:edition(code),mode,nonce:mode==="practice"?nonce:"",rounds,answers:[]};
}
export function recordAnswer(attempt,answer){
 if(!isAttempt(attempt)||attempt.answers.length>=ROUND_COUNT)throw Error("Attempt closed or invalid");
 const q=attempt.rounds[attempt.answers.length];
 const score=scoreRound(q,answer);
 return {...attempt,answers:[...attempt.answers,{roundId:q.id,answer,score}]};
}
export function isAttempt(a){
 try{
 if(!a||a.version!==VERSION||!GAMES.includes(a.game)||!validDay(a.date)||!Object.hasOwn(EDITIONS,a.edition)||!["daily","practice"].includes(a.mode)||typeof a.nonce!=="string"||!Array.isArray(a.rounds)||a.rounds.length!==ROUND_COUNT||!Array.isArray(a.answers)||a.answers.length>ROUND_COUNT)return false;
 const expected=makeRounds(a.game,a.date,a.mode,a.nonce);
 if(JSON.stringify(expected)!==JSON.stringify(a.rounds))return false;
 return a.answers.every((x,i)=>x.roundId===expected[i].id&&x.score===scoreRound(expected[i],x.answer));
 }catch{return false;}
}
export const completed = a => isAttempt(a)&&a.answers.length===ROUND_COUNT;
export const total = a => isAttempt(a)?a.answers.reduce((n,x)=>n+x.score,0):0;
export const keyFor=(game,date)=>date+":"+game;
export function readAttempts(storage){try{const raw=JSON.parse(storage.getItem("mozgaj-attempts-v1")||"{}");return Object.fromEntries(Object.entries(raw).filter(([k,a])=>isAttempt(a)&&a.mode==="daily"&&k===keyFor(a.game,a.date)));}catch{return {};}}
export function saveAttempt(storage,a){
 if(!isAttempt(a)||a.mode!=="daily")throw Error("Invalid daily attempt");
 const all=readAttempts(storage),key=keyFor(a.game,a.date),old=all[key];
 if(old&&(old.edition!==a.edition||old.answers.length>a.answers.length||JSON.stringify(a.answers.slice(0,old.answers.length))!==JSON.stringify(old.answers)))throw Error("Daily attempt already saved");
 all[key]=a;storage.setItem("mozgaj-attempts-v1",JSON.stringify(all));return a;
}
export function stats(attempts,today){
 const valid=Object.values(attempts).filter(a=>completed(a)&&a.mode==="daily"&&a.date<=today);
 const dates=[...new Set(valid.map(a=>a.date))].sort();
 const set=new Set(dates);let current=0;let cursor=set.has(today)?today:shiftDay(today,-1);
 while(set.has(cursor)){current++;cursor=shiftDay(cursor,-1);}
 let best=0,run=0,prev=null;for(const d of dates){run=prev&&shiftDay(prev,1)===d?run+1:1;best=Math.max(best,run);prev=d;}
 return {games:valid.length,points:valid.reduce((s,a)=>s+total(a),0),current,best,perfect:valid.filter(a=>total(a)===500).length};
}
export function share(a,title){if(!completed(a))throw Error("Finish first");return "MOZGAJ · "+title+" · "+a.date+"\n"+a.answers.map(x=>x.score>=90?"🟩":x.score>=60?"🟨":x.score>0?"🟧":"⬜").join("")+" "+total(a)+"/500";}
export function profile(name,avatar){const n=String(name).normalize("NFC").trim().replace(/\s+/gu," ");if(n.length<2||n.length>32||!/[\p{L}\p{N}]/u.test(n)||/[\p{Cc}\p{Cf}]/u.test(n))throw Error("Invalid nickname");return {name:n,avatar:["🧠","⚡","🦉","⭐","🚀","🎯"].includes(avatar)?avatar:"🧠"};}
