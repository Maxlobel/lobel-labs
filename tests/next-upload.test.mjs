import test from "node:test";
import assert from "node:assert/strict";
import { parseCSV, compare, result, targets } from "../public/next-upload/metrics.js";
import { ideas, sample, prompt } from "../public/next-upload/plan.js";

test("plans are deterministic and keep distinct starter ideas", () => {
  for (const channel of [sample, {topic:"Golf equipment",subjects:"used golf balls, drivers, putters",format:"Both",pace:6}]) {
    const plan=ideas(channel);
    assert.equal(new Set(plan.map(k=>k.title)).size,100);
    assert.deepEqual(plan,ideas(channel));
    for (const v of plan) assert.ok(!prompt(channel,v).includes("undefined"));
    if (!channel.demo) assert.equal(new Set(plan.slice(0,4).map(v=>v.kind)).size,4);
  }
});

test("English Studio export excludes totals, missing values and unrelated formats from comparisons", () => {
  const csv='Video title,Views,Impressions click-through rate (%),Average percentage viewed (%),Subscribers gained\r\nTotal,1000,,,\r\n"A, B",400,6,66,5\r\nC,200,8,42,3\r\nD,400,9,71,';
  const group=parseCSV(csv).map((x,i)=>result(x,"Long form","7",i));
  assert.equal(group[0].title,"A, B");
  assert.equal(group.length,3);
  const row=result({views:1000,apv:50,ctr:5},"Long form","7",9);
  assert.deepEqual(compare(row,[...group,row]).values.map(v=>v[2]),[8,66,null]);
  assert.equal(compare({...row,format:"Short"},group).n,0);
  assert.equal(compare({...row,days:"28"},group).n,0);
  assert.throws(()=>parseCSV('Video title,Views\nTest,-1'));
});

test("each monetization tier accepts either path and enforces its own prerequisites", () => {
  assert.equal(targets({subs:500,shorts:3000000,uploads:2},true).met,false);
  assert.equal(targets({subs:500,shorts:3000000,uploads:3},true).met,true);
  assert.equal(targets({subs:500,hours:3000,uploads:3},true).met,true);
  assert.equal(targets({subs:1000,hours:4000},false).met,true);
  assert.equal(targets({subs:1000,shorts:10000000},false).met,true);
  assert.equal(targets({subs:1000,hours:3999,shorts:9999999},false).met,false);
});
