const meta = {
  name:'HydraShift',accent:'#733127',tint:'#f6e8de',icon:'M12 21v-9M4 4v4l8 6 8-6V4M12 4v5M1 7l3-3 3 3M9 7l3-3 3 3M17 7l3-3 3 3',
  field:'03   /   Shift resilience',
  headline:'Who can cover the shift together?',
  subtitle:'Give every simultaneous duty to a different person. Find the cheapest set of training courses that works across all the absences you listed.',
  hint:'List one seat per duty, repeating a skill for additional seats. Use one cost unit across all courses. Each outage is independent. Include correlated absences explicitly.'
};
let active;
function resetView(){ active=Math.max(0,report.baseline.findIndex(x=>!x.ok)); }
function view(d,r) {
  const bad = r.baseline.filter(x=>!x.ok).length;
  const a = r.baseline[active], b = r.after[active] || r.impossible.find(i=>i.name===a.name);
  function roster(result) {
    if (!result) return '<p>No common training plan. Inspect the unresolved scenarios above.</p>';
    if (result.ok) return result.assignment.map(x=>`<div class="row"><span>${x.seat} · ${esc(x.skill)}</span><b>${esc(x.person)}</b></div>`).join('');
    const {seats,qualified} = result.bottleneck;
    return `<p>${pill('Short by '+(seats.length-qualified.length)+' in this group',true)}</p>
      <p>${seats.length} duties compete for ${qualified.length} available people.</p><b>${seats.map(x=>esc(x.skill)).join(' + ')}</b><p>Qualified and present · ${qualified.map(esc).join(', ')||'Nobody'}</p>`;
  }
  return `<div class="split"><section class="pane hero">
    <span class="eyebrow">Minimum total training cost</span><strong class="big">${r.cost===null?'No plan':fmt(r.cost)}</strong>
    <p>${bad} of ${r.baseline.length} scenarios lack cover before training.</p>
    <small>${r.cost===null?'Still short after every course · '+r.impossible.map(x=>esc(x.name)).join(', '):'One training plan covers every listed scenario. People may switch roles between scenarios.'}</small>
    </section><section class="pane"><h2>Training plan</h2>
    ${r.plan.map(c=>`<div class="row"><span>${esc(c.person)} → ${esc(c.skill)}</span><b>${fmt(c.cost)}</b></div>`).join('') || (r.cost===0?'All scenarios already have cover.':'Expand the course list or add staff.')}
    <p>Costs use the units in your input. Confirm eligibility before assigning a duty.</p></section></div>
    <section class="pane" style="margin-top:18px"><label for="scenario"><b>Inspect a scenario </b></label><select id="scenario">
    ${r.baseline.map((x,i)=>`<option value="${i}" ${i===active?'selected':''}>${esc(x.name)}${x.ok?'':' · gap'}</option>`).join('')}</select>
    <p>Absent · ${active?d.outages[active-1].absent.map(esc).join(', '):'Nobody'}</p>
    <div class="split"><div><h2>Before</h2>${roster(a)}</div><div><h2>${r.cost===null?'With all courses if still short':'After training'}</h2>${roster(b)}</div></div></section>`;
}
function wire(d,r) {
  $('scenario').onchange = e=>{active=Number(e.target.value);paint();$('scenario').focus({preventScroll:true});};
}
