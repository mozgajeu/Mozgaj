import test from "node:test";
import assert from "node:assert/strict";
import {day,validDay,shiftDay,makeRounds,scoreRound,newAttempt,recordAnswer,isAttempt,completed,total,readAttempts,saveAttempt,stats,share,profile,edition,GAMES} from "../src/core.js";
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}};
const D="2026-12-03";
function finish(a){while(!completed(a)){a=recordAnswer(a,a.rounds[a.answers.length].answer);}return a;}
test("Zagreb midnight in winter and summer",()=>{assert.equal(day(new Date("2026-12-03T23:00:00Z")),"2026-12-04");assert.equal(day(new Date("2026-07-01T22:00:00Z")),"2026-07-02");});
test("date validation and leap day",()=>{assert.equal(validDay("2026-02-29"),false);assert.equal(shiftDay("2028-03-01",-1),"2028-02-29");});
test("safe default edition",()=>assert.equal(edition("__proto__"),"HR"));
for(const game of GAMES){
 test(game+" deterministic unique rounds and perfect score",()=>{const r=makeRounds(game,D);assert.equal(r.length,5);assert.equal(new Set(r.map(x=>x.id)).size,5);assert.deepEqual(r,makeRounds(game,D));assert.equal(total(finish(newAttempt(game,D,"HR"))),500);});
}
test("practice seed separate",()=>assert.notDeepEqual(makeRounds("price",D,"practice","a"),makeRounds("price",D,"practice","b")));
test("number rejects NaN and strings",()=>{const q=makeRounds("price",D)[0];assert.throws(()=>scoreRound(q,NaN));assert.throws(()=>scoreRound(q,"10"));});
test("order rejects duplicates",()=>{const q=makeRounds("order",D)[0];assert.throws(()=>scoreRound(q,["0","0","0","0"]));});
test("daily save, resume, prevent reset and edition change",()=>{const s=storage();let a=newAttempt("price",D,"HR");saveAttempt(s,a);a=recordAnswer(a,a.rounds[0].answer);saveAttempt(s,a);assert.equal(readAttempts(s)[D+":price"].answers.length,1);assert.throws(()=>saveAttempt(s,newAttempt("price",D,"SI")));assert.throws(()=>saveAttempt(s,newAttempt("price",D,"HR")));});
test("completed attempt cannot be answered",()=>{const a=finish(newAttempt("year",D,"HR"));assert.throws(()=>recordAnswer(a,2000));assert.ok(share(a,"Godina").includes("500/500"));});
test("tampered score rejected",()=>{const a=finish(newAttempt("liar",D,"HR"));a.answers[0].score=123;assert.equal(isAttempt(a),false);});
test("practice excluded from saved daily results",()=>assert.throws(()=>saveAttempt(storage(),newAttempt("year",D,"HR","practice","x"))));
test("streak counts each day once and ignores practice",()=>{const s=storage();for(const [g,d] of [["year","2026-12-02"],["price",D],["liar",D]])saveAttempt(s,finish(newAttempt(g,d,"HR")));assert.deepEqual(stats(readAttempts(s),D),{games:3,points:1500,current:2,best:2,perfect:3});});
test("nickname validation",()=>{assert.equal(profile("  Ana  123 ","⚡").name,"Ana 123");assert.throws(()=>profile(" ","🧠"));assert.throws(()=>profile("a\u202Eb","🧠"));});
