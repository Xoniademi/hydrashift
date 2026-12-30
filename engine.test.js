'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {solve,parse} = require('./engine');
const demo = require('./examples/demo.json');
const {spawnSync} = require('node:child_process');
const fs = require('node:fs');
const vm = require('node:vm');
let seed = 82731;
function rnd(n) {
  seed = (Math.imul(seed,1664525)+1013904223)>>>0;
  return Math.floor(seed / 2**32 * n);
}
test('input contract rejects invalid files and extra fields',()=>{
  assert.throws(()=>parse('!'));
  assert.throws(()=>solve({...demo,debug:1}));
  assert.throws(()=>solve({}));
  assert.throws(()=>solve(null));
});
test('CLI supports stdin and valid JSON output',()=>{
  const run = input => spawnSync(process.execPath,['cli.js','-'],{input,encoding:'utf8',cwd:__dirname});
  const r = run(JSON.stringify(demo));
  assert.equal(r.status,0);
  assert.deepEqual(JSON.parse(r.stdout),solve(demo));
  const bad = run('{"private_name":42}');
  assert.equal(bad.status,2);
  assert.equal(bad.stdout,'');
  assert.ok(!bad.stderr.includes('private_name'));
});
test('self-contained script runs with stub DOM, refreshes and clears stale results',async()=>{
  const html = fs.readFileSync(__dirname+'/index.html','utf8');
  const elements = new Map();
  const get = id => {
    if (!elements.has(id)) elements.set(id,{style:{},replaceChildren(){this.innerHTML='';},
      focus(){},scrollIntoView(){},click(){},dataset:{i:'1'}});
    return elements.get(id);
  };
  const document = {documentElement:{style:{setProperty(){}}},getElementById:get,
    querySelectorAll:()=>[get('check')],querySelector:()=>get('check'),createElement:get};
  const ctx = vm.createContext({document,TextDecoder,Blob,URL,setTimeout:fn=>fn()});
  vm.runInContext(html.split('<script>')[1].split('</script>')[0],ctx);
  const initial = get('report').innerHTML;
  assert.ok(initial.length>250);
  if (demo.moves) {
    get('maximum').onclick();
    get('check').onchange();
  } else {
    get(demo.orders?'order':'scenario').onchange({target:{value:'2'}});
  }
  assert.notEqual(get('report').innerHTML,initial);
  get('export').onclick();
  get('editor').value = '{}';
  get('editor').oninput();
  get('apply').onclick();
  assert.equal(get('report').innerHTML,'');
  assert.equal(get('export').disabled,true);
  get('file').files=[new Blob([JSON.stringify(demo)])];
  await get('file').onchange();
  assert.equal(get('report').innerHTML,initial);
  get('reset').onclick();
  assert.equal(get('export').disabled,false);
});
test('one plan across outages',()=>{
  const r=solve(demo);
  assert.equal(r.cost,9);
  assert.equal(r.baseline.filter(x=>!x.ok).length,3);
  assert.equal(r.after.length,4);
});
test('impossible when only one person can fill two seats',()=>{
  const r=solve({seats:['A','A'],people:[{name:'p',skills:['A']}],outages:[],courses:[]});
  assert.equal(r.cost,null);
  assert.equal(r.impossible[0].bottleneck.qualified.length,1);
});
test('duplicate courses or people, invalid costs and unknown absences',()=>{
  assert.throws(()=>solve({...demo,people:demo.people.concat(demo.people[0])}));
  assert.throws(()=>solve({...demo,courses:demo.courses.concat(demo.courses[0])}));
  assert.throws(()=>solve({...demo,courses:[{...demo.courses[0],cost:-1}]}));
  assert.throws(()=>solve({...demo,outages:[{name:'off',absent:['who']}]}));
});
test('500 rosters against exhaustive course subsets and assignment permutations',()=>{
  for (let count=0;count<500;count++) {
    const seats=['a','b','c'];
    const people=['p','q','r','s','t'].map(name=>({name,skills:seats.filter(()=>rnd(2))}));
    const courses=people.flatMap(p=>seats.filter(s=>!p.skills.includes(s) && rnd(3))
      .map(skill=>({person:p.name,skill,cost:1+rnd(10)}))).slice(0,7);
    const outages=[{name:'one',absent:['p','q']},{name:'two',absent:['r','s']}];
    function possible(absent,plan) {
      function assign(i,used) {
        if (i===3) return true;
        return people.some(p=>!used.includes(p.name) && (p.skills.includes(seats[i]) ||
          plan.some(c=>c.person===p.name&&c.skill===seats[i])) && assign(i+1,used.concat(p.name)));
      }
      return assign(0,absent);
    }
    let best=null;
    for (let mask=0;mask<2**courses.length;mask++) {
      const plan=courses.filter((_,j)=>mask & (1<<j));
      if (outages.every(o=>possible(o.absent,plan))) {
        best=Math.min(best??Infinity,plan.reduce((a,c)=>a+c.cost,0));
      }
    }
    const r=solve({seats,people,courses,outages});
    assert.equal(r.cost,best);
    for (const [i,s] of r.after.entries()) {
      assert.equal(new Set(s.assignment.map(x=>x.person)).size,3);
      for (const a of s.assignment) {
        assert.ok(!i || !outages[i-1].absent.includes(a.person));
        assert.ok(people.find(p=>p.name===a.person).skills.includes(a.skill) ||
          r.plan.some(c=>c.person===a.person && c.skill===a.skill));
      }
    }
  }
});
