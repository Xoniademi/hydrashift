'use strict';

function check(ok, message) {
  if (!ok) throw new Error(message);
}
function shape(value, fields) {
  check(value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).sort().join(' ') === fields.split(' ').sort().join(' ') &&
    fields.split(' ').every(k => Object.hasOwn(value, k)), 'Expected fields: ' + fields);
}
function list(items, max, min = 1) {
  check(Array.isArray(items) && items.length >= min && items.length <= max,
    'Expected an array with ' + min + ' to ' + max + ' entries');
  return items;
}
function label(x) {
  check(typeof x === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9 ._:/-]{0,63}$/.test(x)
    && x.trim() === x, 'Expected a short printable identifier');
  return x;
}
function unique(values) {
  check(new Set(values).size === values.length, 'Duplicate identifier or record');
  return values;
}
function qty(x, min = 0) {
  check(Number.isSafeInteger(x) && x >= min && x <= 1e9, 'Invalid integer quantity or cost');
  return x;
}
function parse(text) {
  check(typeof text === 'string' && text.length <= 4000000, 'Input too large');
  let data;
  try { data = JSON.parse(text); } catch { throw new Error('Invalid JSON'); }
  return data;
}

// Each seat needs a distinct person. Reassign earlier choices along
// alternating paths before concluding that a shift cannot be covered.
function staff(seats, people, absent, courses) {
  const skills = people.map(p => new Set(p.skills));
  for (const c of courses) skills[c.index].add(c.skill);
  const used = new Map();
  for (let seat=0; seat<seats.length; seat++) {
    const seen = new Set(), visited = new Set();
    function place(s) {
      visited.add(s);
      for (let i=0; i<people.length; i++) {
        if (absent.has(people[i].name) || seen.has(i) || !skills[i].has(seats[s])) continue;
        seen.add(i);
        if (!used.has(i) || place(used.get(i))) {
          used.set(i,s);
          return true;
        }
      }
      return false;
    }
    if (!place(seat)) return {ok:false, bottleneck:{
      seats:[...visited].map(k=>({seat:k+1,skill:seats[k]})),
      qualified:[...seen].map(i=>people[i].name)}};
  }
  const assignment = seats.map((skill,k)=>({seat:k+1,skill}));
  for (const [i,k] of used) assignment[k].person = people[i].name;
  return {ok:true,assignment};
}
function solve(input) {
  shape(input, 'seats people outages courses');
  const seats = list(input.seats,16).map(label);
  const people = list(input.people,40);
  const names = unique(people.map(p => {
    shape(p, 'name skills');
    unique(list(p.skills,32,0).map(label));
    return label(p.name);
  }));
  const scenarios = [{name:'Normal', absent:new Set()}];
  for (const row of list(input.outages,24,0)) {
    shape(row, 'name absent');
    const absent = new Set(unique(list(row.absent,40).map(label)));
    for (const id of absent) check(names.includes(id), 'Unknown absent person');
    scenarios.push({name:label(row.name), absent});
  }
  unique(scenarios.map(x=>x.name));
  const courses = list(input.courses,14,0).map(c => {
    shape(c, 'person skill cost');
    const index = names.indexOf(label(c.person));
    check(index >= 0 && seats.includes(label(c.skill)), 'Unknown course person or skill');
    check(!people[index].skills.includes(c.skill), 'Skill already held');
    qty(c.cost,1);
    return {...c,index};
  });
  unique(courses.map(c=>JSON.stringify([c.person,c.skill])));
  const run = (s,training) => staff(seats,people,s.absent,training);
  const baseline = scenarios.map(s=>({name:s.name,...run(s,[])}));
  const failed = scenarios.filter((s,i)=>!baseline[i].ok);
  const impossible = failed.map(s=>({name:s.name,...run(s,courses)})).filter(x=>!x.ok);
  const base = {schema:1,baseline,impossible};
  if (impossible.length) return {...base,status:'infeasible',cost:null,plan:[],after:[]};

  // Branch on a deficient set. Every feasible extension must add an
  // eligible person outside its current neighbourhood to one of its seats.
  let best = Infinity, winner = [];
  const seen = new Set();
  function search(mask, chosen, cost) {
    if (cost >= best || seen.has(mask)) return;
    seen.add(mask);
    for (const scenario of failed) {
      const test = run(scenario,chosen);
      if (test.ok) continue;
      const {seats:short, qualified} = test.bottleneck;
      const ids = courses.map((_,i)=>i).filter(i=>{
        const c = courses[i];
        return !(mask & (1<<i)) && !scenario.absent.has(c.person) &&
          !qualified.includes(c.person) && short.some(slot=>slot.skill===c.skill);
      });
      ids.sort((i,j)=>courses[i].cost-courses[j].cost);
      for (const i of ids) search(mask | (1<<i), [...chosen,courses[i]], cost+courses[i].cost);
      return;
    }
    best = cost;
    winner = chosen;
  }
  search(0,[],0);
  check(Number.isFinite(best),'Search invariant failed');
  const after = scenarios.map(s=>({name:s.name,...run(s,winner)}));
  check(after.every(x=>x.ok),'Assignment invariant failed');
  return {...base,status:best ? 'training' : 'covered', cost:best,
    plan:winner.map(({person,skill,cost})=>({person,skill,cost})), after};
}
if (typeof module !== 'undefined') module.exports = {solve,parse,staff};
