// script.js - features: emoji UI, color-coded results, quick activity buttons,
// icon-based tips, simple weekly report, simple labels.
// Voice output intentionally omitted.

console.log('Carbon tracker (no-voice) loaded');

try {
  // --- Element references (defensive) ---
  const electricityInput = document.getElementById("electricity");
  const travelInput = document.getElementById("travel");
  const wasteInput = document.getElementById("waste");
  const foodInput = document.getElementById("food");
  const calculateBtn = document.getElementById("calculateBtn");
  const result = document.getElementById("result");
  const breakdown = document.getElementById("breakdown");
  const logList = document.getElementById("logList");
  const clearBtn = document.getElementById("clearBtn");
  const exportBtn = document.getElementById("exportBtn");
  const suggestionsDiv = document.getElementById("suggestions");
  const chartCanvas = document.getElementById("chart");
  const presetCommute = document.getElementById("presetCommute");
  const presetFlight = document.getElementById("presetFlight");
  const goalInput = document.getElementById("goalInput");
  const setGoalBtn = document.getElementById("setGoalBtn");
  const summaryP = document.getElementById("summary");

  const required = [
    ["electricity", electricityInput],
    ["travel", travelInput],
    ["waste", wasteInput],
    ["food", foodInput],
    ["calculateBtn", calculateBtn],
    ["result", result],
    ["breakdown", breakdown],
    ["logList", logList],
    ["clearBtn", clearBtn],
    ["exportBtn", exportBtn],
    ["chart", chartCanvas],
    ["suggestions", suggestionsDiv],
    ["presetCommute", presetCommute],
    ["presetFlight", presetFlight],
    ["goalInput", goalInput],
    ["setGoalBtn", setGoalBtn],
    ["summary", summaryP]
  ];

  const missing = required.filter(([,el]) => !el).map(([id]) => id);
  if(missing.length){
    console.error("Missing DOM elements:", missing);
    alert("UI initialization error — check console.");
    throw new Error("Missing DOM elements: " + missing.join(', '));
  }

  // --- emission factors ---
  const elecFactor = 0.85;
  const travelFactor = 0.21;
  const wasteFactor = 0.45;
  const foodFactor = 2.5;

  // --- state ---
  let logs = JSON.parse(localStorage.getItem("carbonLogs")) || [];
  let monthlyGoal = parseFloat(localStorage.getItem("monthlyGoal")) || null;
  let meta = JSON.parse(localStorage.getItem('carbonMeta')) || {streak:0, bestStreak:0};

  // --- helpers ---
  const fmt = n => Number(n).toFixed(2);
  const nowStr = () => new Date().toLocaleString();

  // --- inject quick big-icon buttons for low-literacy users ---
  const quickContainer = document.createElement('div');
  quickContainer.className = 'quick-container';
  quickContainer.innerHTML = `
    <button class="quick-btn" id="quickWalk" title="Short Walk">🚶 Walk</button>
    <button class="quick-btn" id="quickBike" title="Bike Ride">🚲 Bike</button>
    <button class="quick-btn" id="quickBus" title="Bus Trip">🚌 Bus</button>
    <button class="quick-btn" id="quickMeat" title="Meat Meal">🍗 Meal</button>
    <button class="quick-btn" id="quickVeg" title="Veg Meal">🍚 Veg</button>
  `;
  // place quick buttons below calculate button
  calculateBtn.parentNode.insertBefore(quickContainer, calculateBtn.nextSibling);

  // quick-button behaviors: fill inputs (simple, one-press)
  document.getElementById('quickWalk').onclick = () => { travelInput.value = 1; };
  document.getElementById('quickBike').onclick = () => { travelInput.value = 2; };
  document.getElementById('quickBus').onclick = () => { travelInput.value = 6; };
  document.getElementById('quickMeat').onclick = () => { foodInput.value = 1; };
  document.getElementById('quickVeg').onclick = () => { foodInput.value = 0; };

  // --- color band helper (visual only) ---
  function resultBand(total){
    // Green: <3, Yellow: 3-7, Red: >7 (adjust thresholds as desired)
    if(total < 3) return {label:'🟢 Low', style:'result-low'};
    if(total < 7) return {label:'🟡 Medium', style:'result-medium'};
    return {label:'🔴 High', style:'result-high'};
  }

  // --- icon-based tips ---
  function iconTip(key){
    const tips = {
      Electricity: '💡 Use LED bulbs • Turn off unused devices',
      Travel: '🚌 Use bus / carpool • Combine errands',
      Waste: '♻️ Reuse & recycle • Compost food scraps',
      Food: '🍃 Try one vegetarian meal today'
    };
    return tips[key] || '🌱 Good job — keep it up!';
  }

  // --- core calculate handler (no voice) ---
  calculateBtn.addEventListener('click', ()=>{
    const electricity = parseFloat(electricityInput.value) || 0;
    const travel = parseFloat(travelInput.value) || 0;
    const waste = parseFloat(wasteInput.value) || 0;
    const food = parseFloat(foodInput.value) || 0;

    if(electricity===0 && travel===0 && waste===0 && food===0){
      alert('Enter at least one activity (or use quick buttons).');
      return;
    }

    const elecC = electricity * elecFactor;
    const travelC = travel * travelFactor;
    const wasteC = waste * wasteFactor;
    const foodC = food * foodFactor;
    const total = elecC + travelC + wasteC + foodC;

    // show colored result + emoji label for easy understanding
    const band = resultBand(total);
    result.innerHTML = `<div class="result-box ${band.style}">${band.label} • Total: <strong>${fmt(total)} kg CO₂</strong></div>`;

    // breakdown using icons and small labels
    breakdown.innerHTML = `
      <div class="break-elem">⚡ ${fmt(elecC)} (Electricity)</div>
      <div class="break-elem">🚗 ${fmt(travelC)} (Travel)</div>
      <div class="break-elem">🗑 ${fmt(wasteC)} (Waste)</div>
      <div class="break-elem">🍗 ${fmt(foodC)} (Food)</div>
    `;

    // top contributor and icon tip (very short)
    const parts = [
      {k:'Electricity', v:elecC},
      {k:'Travel', v:travelC},
      {k:'Waste', v:wasteC},
      {k:'Food', v:foodC}
    ].sort((a,b)=>b.v-a.v);

    const top = parts[0].k;
    suggestionsDiv.innerHTML = `<div class="tip-emoji">🔎 Top: ${top}</div><div class="tip-text">${iconTip(top)}</div>`;

    // store log
    logs.unshift({date: nowStr(), electricity, travel, waste, food, total: fmt(total)});
    if(logs.length > 200) logs.pop();
    localStorage.setItem('carbonLogs', JSON.stringify(logs));

    // reset inputs for simplicity
    electricityInput.value = travelInput.value = wasteInput.value = foodInput.value = '';

    // refresh UI pieces
    updateLog();
    renderChart();
    updateWidgets();
  });

  // --- Quick presets (existing buttons from HTML) ---
  presetCommute.addEventListener('click', ()=>{
    electricityInput.value = '';
    travelInput.value = 30;
    wasteInput.value = '';
    foodInput.value = '';
  });
  presetFlight.addEventListener('click', ()=>{
    electricityInput.value = '';
    travelInput.value = 800;
    wasteInput.value = '';
    foodInput.value = '';
  });

  // --- log UI update ---
  function updateLog(){
    logList.innerHTML = '';
    logs.forEach((l, i) => {
      const li = document.createElement('li');
      li.className = 'log-item';
      li.innerHTML = `
        <div class="li-left">${l.date}</div>
        <div class="li-right">${fmt(l.total)} kg</div>
      `;
      // add small delete button
      const del = document.createElement('button');
      del.textContent = 'Delete';
      del.className = 'small-del';
      del.addEventListener('click', () => {
        if(confirm('Delete this entry?')){ logs.splice(i,1); localStorage.setItem('carbonLogs', JSON.stringify(logs)); updateLog(); renderChart(); updateWidgets(); }
      });
      li.appendChild(del);
      logList.appendChild(li);
    });
    renderSummary();    
  }

  // --- simple weekly summary (icons only / short) ---
  function weeklySimple(){
    const slice = logs.slice(0,7);
    if(slice.length === 0) return 'No data yet';
    const totals = slice.map(s => Number(s.total));
    const total = totals.reduce((a,b)=>a+b,0);
    const avg = total / slice.length;
    const best = slice.reduce((a,b)=> Number(a.total) <= Number(b.total) ? a : b);
    const worst = slice.reduce((a,b)=> Number(a.total) >= Number(b.total) ? a : b);

    // return a compact icon-based summary (multi-line)
    return `📊 Week (${slice.length} days)
⭐ Total: ${fmt(total)} kg
📉 Avg/day: ${fmt(avg)} kg
🏆 Best: ${best.date.split(',')[0]} • ${fmt(best.total)} kg
😕 Worst: ${worst.date.split(',')[0]} • ${fmt(worst.total)} kg`;
  }

  // insert a simple weekly box under the summary (if not present)
  let weeklyBox = document.getElementById('weeklyBox');
  if(!weeklyBox){
    weeklyBox = document.createElement('pre');
    weeklyBox.id = 'weeklyBox';
    weeklyBox.className = 'weekly-box';
    summaryP.parentNode.insertBefore(weeklyBox, summaryP.nextSibling);
  }

  // keep weekly box updated
  function renderSummary(){
    const totalAll = logs.reduce((s,l)=> s + Number(l.total), 0);
    const avgAll = logs.length ? (totalAll / logs.length) : 0;
    summaryP.textContent = `Entries: ${logs.length} • Total: ${fmt(totalAll)} kg • Avg per entry: ${fmt(avgAll)} kg`;
    if(monthlyGoal){
      const remain = monthlyGoal - totalAll;
      summaryP.textContent += ` • Goal: ${fmt(monthlyGoal)} kg (${remain>=0? fmt(remain)+' kg left' : fmt(Math.abs(remain))+' kg over'})`;
    }
    weeklyBox.textContent = weeklySimple();
  }

  // --- small chart (sparkline) ---
  function renderChart(){
    if(!chartCanvas) return;
    const ctx = chartCanvas.getContext('2d');
    const width = chartCanvas.clientWidth || 300;
    const height = chartCanvas.height || 100;
    chartCanvas.width = width;
    chartCanvas.height = height;
    ctx.clearRect(0,0,width,height);
    if(!logs.length) return;
    const recent = logs.slice(0,10).map(l=>Number(l.total)).reverse();
    const max = Math.max(...recent);
    const min = Math.min(...recent);
    ctx.beginPath();
    recent.forEach((v, i) => {
      const x = (i/(recent.length-1))*(width-20)+10;
      const y = height - ((v - min)/((max - min) || 1))*(height-20)-10;
      if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    });
    ctx.strokeStyle = '#2c7a7b';
    ctx.lineWidth = 2;
    ctx.stroke();
    recent.forEach((v,i) => {
      const x = (i/(recent.length-1))*(width-20)+10;
      const y = height - ((v - min)/((max - min) || 1))*(height-20)-10;
      ctx.beginPath(); ctx.arc(x,y,2,0,Math.PI*2); ctx.fill();
    });
  }

  // --- streak & simple prediction (AI-lite) ---
  function updateWidgets(){
    // streak: consecutive days <= threshold (threshold = avg of last 7 or 6.5)
    const threshold = logs.length >= 7 ? logs.slice(0,7).reduce((s,l)=>s+Number(l.total),0)/7 : 6.5;
    let streak = 0;
    for(let i=0;i<logs.length;i++){
      if(Number(logs[i].total) <= threshold) streak++; else break;
    }
    meta.streak = streak;
    meta.bestStreak = Math.max(meta.bestStreak||0, streak);
    localStorage.setItem('carbonMeta', JSON.stringify(meta));

    // prediction: average of last 7 (or fewer)
    const n = Math.min(7, logs.length);
    const avg7 = n ? logs.slice(0,n).reduce((s,l)=>s+Number(l.total),0)/n : 0;

    // show small widgets inside summary area (simple, text+emoji)
    let widgetText = `🔥 Streak: ${meta.streak} (best ${meta.bestStreak}) • 🔮 Predicted tomorrow: ${n?fmt(avg7):'N/A'} kg`;
    // append widget text after summary (non-intrusive)
    if(summaryP) summaryP.textContent += ' • ' + widgetText;
  }

  // --- export CSV (simple) ---
  exportBtn.addEventListener('click', ()=>{
    if(!logs.length){ alert('No logs to export'); return; }
    let csv = 'date,electricity_kWh,travel_km,waste_kg,food_servings,total_kgCO2\n';
    logs.slice().reverse().forEach(l=>{
      const date = '"' + String(l.date).replace(/"/g,'""') + '"';
      csv += `${date},${l.electricity},${l.travel},${l.waste},${l.food},${l.total}\n`;
    });
    const blob = new Blob([csv], {type:'text/csv'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'carbon_logs.csv'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  });

  // --- clear logs ---
  clearBtn.addEventListener('click', ()=>{
    if(!logs.length){ alert('No history'); return; }
    if(confirm('Clear all logs?')){
      logs = []; localStorage.setItem('carbonLogs', JSON.stringify(logs)); updateLog(); renderChart(); updateWidgets();
      result.textContent = ''; breakdown.textContent = ''; suggestionsDiv.textContent = ''; weeklyBox.textContent = '';
    }
  });

  // --- set monthly goal ---
  setGoalBtn.addEventListener('click', ()=>{
    const v = parseFloat(goalInput.value);
    if(isNaN(v) || v<=0){ alert('Enter a valid goal'); return; }
    monthlyGoal = v; localStorage.setItem('monthlyGoal', monthlyGoal); renderSummary(); updateWidgets(); alert('Goal saved');
  });

  // --- init UI render ---
  updateLog();
  renderChart();
  updateWidgets();

} catch(err){
  console.error('Script init error:', err);
}
