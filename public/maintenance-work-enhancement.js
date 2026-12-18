(function(){
  async function enhance(){
    const list=document.querySelector('.department-work-list'); if(!list||list.dataset.enhanced)return;
    const data=await fetch('/api/data',{headers:{Authorization:sessionStorage.token||''}}).then(r=>r.json()),items=data.list||[];
    const officers=[...new Set(items.map(x=>x.assignedTo||x.assignedToName).filter(Boolean))];
    const filter=document.createElement('select'); filter.innerHTML='<option value="all">All assigned officers</option>'+officers.map(x=>`<option>${x}</option>`).join(''); list.before(filter);
    [...list.querySelectorAll('.department-work-card')].forEach((card,i)=>{
      const id=card.querySelector('button')?.getAttribute('onclick')?.match(/'([^']+)'/)?.[1],item=items.find(x=>String(x.id)===String(id))||items[i],name=item?.assignedTo||item?.assignedToName||'';
      if(!name){card.hidden=true;return;} card.dataset.officer=name;
      const ps=String(item.id||'').replace(/^CP-/,'PS-'),room=item.room&&item.room!=='General area'?(item.building==='Laboratory'?`Lab ${item.room}`:`Room ${item.room}`):'Location pending';
      card.innerHTML=`<details class="maintenance-complaint-detail"><summary><b>${ps}</b> · ${name} · ${item.title||item.category||'Campus complaint'} · ${item.building||'Campus'} · Floor ${item.floor||''} · ${room}</summary><div class="maintenance-detail-body"><h2>${item.title||item.category||'Campus complaint'}</h2><p><b>Assigned officer:</b> ${name}</p><p><b>Location:</b> ${item.building||'Campus'} · Floor ${item.floor||''} · ${room}</p>${item.photo?`<img class="complaint-evidence" src="${item.photo}" alt="Complaint evidence">`:''}<p>${item.aiStatement||item.problemStatement||item.text||'Problem statement not available.'}</p><p><b>Status:</b> ${item.status||'Assigned'}</p><div class="staff-actions"><button onclick="maintenanceResolve('${item.id}')">Mark resolved</button><input id="evidence-${item.id}" type="file" accept="image/*"><button class="secondary" onclick="maintenanceEvidence('${item.id}')">Send evidence</button><button class="primary" onclick="maintenanceEvidence('${item.id}')">Submit completion</button></div></div></details>`;
    });
    filter.onchange=()=>list.querySelectorAll('.department-work-card').forEach(card=>card.hidden=filter.value!=='all'&&card.dataset.officer!==filter.value); list.dataset.enhanced='1';
  }
  document.addEventListener('click',e=>{if(e.target.closest('.department-tile'))setTimeout(enhance,20);},true);
})();
