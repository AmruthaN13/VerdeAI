/* --- VERDEAI INTERACTIVE CORE --- */

document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  initEstimator();
  initDashboard();
  initAssistant();
  initAmbientFeatures();
});

/* ==========================================
   1. NAVIGATION & LAYOUT ROUTING
   ========================================== */
function initNavigation() {
  const navLinks = document.querySelectorAll('.nav-link, .brand, .footer-link a, .feature-card, .btn, .nav-action-btn');
  
  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      const targetId = link.getAttribute('data-target');
      if (targetId) {
        e.preventDefault();
        switchSection(targetId);
      }
    });
  });

  // Shrink navbar on scroll
  const navbar = document.querySelector('.navbar');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  });
}

function switchSection(sectionId) {
  const sections = document.querySelectorAll('.section-view');
  const navLinks = document.querySelectorAll('.nav-link');
  
  // Transition out active sections
  sections.forEach(sec => {
    if (sec.classList.contains('active')) {
      sec.style.opacity = '0';
      sec.style.transform = 'translateY(15px)';
      setTimeout(() => {
        sec.classList.remove('active');
        
        // Activate target section
        const targetSec = document.getElementById(sectionId);
        targetSec.classList.add('active');
        // Force reflow
        targetSec.offsetHeight;
        targetSec.style.opacity = '1';
        targetSec.style.transform = 'translateY(0)';
      }, 300);
    }
  });

  // Update navbar links active status
  navLinks.forEach(link => {
    if (link.getAttribute('data-target') === sectionId) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });

  // Scroll to top
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // Special hooks on section activate
  if (sectionId === 'dashboard-section') {
    // Redraw the projection graph inside dashboard to animate properly
    setTimeout(drawProjectionChart, 400);
  } else if (sectionId === 'climatetwin-section') {
    setTimeout(updateClimateTwin, 200);
  }
}


/* ==========================================
   2. CARBON FOOTPRINT ESTIMATOR WIZARD
   ========================================== */
let estimatorStep = 1;
const totalEstimatorSteps = 3;

// Inputs State
const inputsState = {
  commuteDist: 20, // miles/week
  transportType: 'gas',
  homeSize: 1200, // sqft
  energyType: 'coal',
  shoppingVolume: 3, // 1 to 5 index
  dietType: 'omnivore'
};

function initEstimator() {
  const rangeCommute = document.getElementById('input-commute-dist');
  const txtCommute = document.getElementById('commute-value-txt');
  
  const rangeHome = document.getElementById('input-homesize');
  const txtHome = document.getElementById('homesize-value-txt');
  
  const rangeShopping = document.getElementById('input-shopping');
  const txtShopping = document.getElementById('shopping-value-txt');

  const btnPrev = document.getElementById('btn-wizard-prev');
  const btnNext = document.getElementById('btn-wizard-next');

  // Input Listeners
  if (rangeCommute) {
    rangeCommute.addEventListener('input', (e) => {
      inputsState.commuteDist = parseInt(e.target.value);
      txtCommute.textContent = `${inputsState.commuteDist} miles/week`;
      calculateCarbon();
    });
  }

  if (rangeHome) {
    rangeHome.addEventListener('input', (e) => {
      inputsState.homeSize = parseInt(e.target.value);
      txtHome.textContent = `${inputsState.homeSize.toLocaleString()} sq ft`;
      calculateCarbon();
    });
  }

  const shoppingLabels = [
    "Ultra-minimalist (Virtually no new purchases)",
    "Light (Essential items, secondhand first)",
    "Moderate (Normal clothing & electronics)",
    "Frequent (Frequent upgrades, new items)",
    "Heavy Consumer (Highest purchasing percentile)"
  ];
  if (rangeShopping) {
    rangeShopping.addEventListener('input', (e) => {
      inputsState.shoppingVolume = parseInt(e.target.value);
      txtShopping.textContent = shoppingLabels[inputsState.shoppingVolume - 1];
      calculateCarbon();
    });
  }

  // Buttons Nav
  if (btnPrev && btnNext) {
    btnPrev.addEventListener('click', () => {
      if (estimatorStep > 1) {
        changeWizardStep(estimatorStep - 1);
      }
    });

    btnNext.addEventListener('click', () => {
      if (estimatorStep < totalEstimatorSteps) {
        changeWizardStep(estimatorStep + 1);
      } else {
        // Switch to dashboard as completed action
        switchSection('dashboard-section');
      }
    });
  }

  // Initial Calculation
  calculateCarbon();
}

// Custom handler for selecting customized radio components
window.selectRadio = function(cardElement, name) {
  const parent = cardElement.parentNode;
  parent.querySelectorAll('.radio-card').forEach(c => c.classList.remove('selected'));
  cardElement.classList.add('selected');

  const radio = cardElement.querySelector(`input[name="${name}"]`);
  radio.checked = true;

  const val = radio.value;
  if (name === 'transport-type') inputsState.transportType = val;
  if (name === 'energy-type') inputsState.energyType = val;
  if (name === 'diet-type') inputsState.dietType = val;

  calculateCarbon();
};

function changeWizardStep(newStep) {
  const steps = document.querySelectorAll('.step-container');
  const title = document.getElementById('estimator-title-step');
  const progress = document.getElementById('estimator-progress-bar');
  const btnPrev = document.getElementById('btn-wizard-prev');
  const btnNext = document.getElementById('btn-wizard-next');

  steps.forEach(s => s.classList.remove('active'));
  document.getElementById(`step-${newStep}`).classList.add('active');

  estimatorStep = newStep;

  // Title update
  const stepTitles = [
    "Step 1 of 3: Transportation Emissions",
    "Step 2 of 3: Household Energy Footprint",
    "Step 3 of 3: Diet & Lifestyle Impact"
  ];
  title.textContent = stepTitles[newStep - 1];

  // Progress update
  const percent = (newStep / totalEstimatorSteps) * 100;
  progress.style.width = `${percent}%`;

  // Buttons toggle
  btnPrev.disabled = (newStep === 1);
  if (newStep === totalEstimatorSteps) {
    btnNext.textContent = "Finish & See Hub";
  } else {
    btnNext.textContent = "Next Step";
  }
}

function calculateCarbon() {
  // Math Calculations (Tons of CO2 per year)
  
  // 1. Transportation
  let transportCoeff = 0.0004; // Gas (combustion)
  if (inputsState.transportType === 'ev') transportCoeff = 0.0001;
  else if (inputsState.transportType === 'public') transportCoeff = 0.00007;
  else if (inputsState.transportType === 'active') transportCoeff = 0.0;
  
  const transportScore = inputsState.commuteDist * 52 * transportCoeff; // annual mileage factor

  // 2. Household energy
  let energyCoeff = 0.0022; // standard coal
  if (inputsState.energyType === 'green-grid') energyCoeff = 0.0011;
  else if (inputsState.energyType === 'solar') energyCoeff = 0.0001;
  else if (inputsState.energyType === 'nuclear') energyCoeff = 0.00045;

  const energyScore = inputsState.homeSize * energyCoeff;

  // 3. Diet
  let dietScore = 2.5; // omnivore
  if (inputsState.dietType === 'low-carbon') dietScore = 1.6;
  else if (inputsState.dietType === 'vegetarian') dietScore = 1.1;
  else if (inputsState.dietType === 'vegan') dietScore = 0.6;

  // 4. Shopping Lifestyle
  const shoppingScore = inputsState.shoppingVolume * 0.45;

  // Total
  const grandTotal = transportScore + energyScore + dietScore + shoppingScore;
  const roundedTotal = grandTotal.toFixed(1);

  // Update DOM Results
  const calculatedScore = document.getElementById('calculated-co2-val');
  const calculatedVerdict = document.getElementById('calculated-verdict');
  const chartCenterVal = document.getElementById('chart-center-val');
  
  if (calculatedScore) calculatedScore.textContent = roundedTotal;
  if (chartCenterVal) chartCenterVal.textContent = roundedTotal;

  // Update verdict text
  if (grandTotal < 2.5) {
    calculatedVerdict.textContent = "Low Carbon Footprint (Eco Champion)";
    calculatedVerdict.style.background = "rgba(16, 185, 129, 0.08)";
    calculatedVerdict.style.color = "var(--emerald-hover)";
  } else if (grandTotal < 6.5) {
    calculatedVerdict.textContent = "Moderate Footprint (Optimal Tech Target)";
    calculatedVerdict.style.background = "rgba(230, 223, 213, 0.08)";
    calculatedVerdict.style.color = "var(--earth-beige)";
  } else {
    calculatedVerdict.textContent = "High Footprint (Urgent Mitigation Recommended)";
    calculatedVerdict.style.background = "rgba(223, 186, 107, 0.1)";
    calculatedVerdict.style.color = "var(--gold)";
  }

  // Update Pie Chart slices (SVGs circle offsets)
  updatePieChart(transportScore, energyScore, dietScore, shoppingScore, grandTotal);

  // Sync to dashboard annual footprint card
  const dashScore = document.getElementById('dash-score-val');
  if (dashScore) dashScore.textContent = roundedTotal;

  // Generate dynamic Recommendations
  generateAiRecommendations(transportScore, energyScore, dietScore, shoppingScore);

  // Update premium climate twin calculations
  updateClimateTwin();
}

function updatePieChart(t, e, d, s, total) {
  const pctT = total > 0 ? (t / total) * 100 : 0;
  const pctE = total > 0 ? (e / total) * 100 : 0;
  const pctD = total > 0 ? (d / total) * 100 : 0;
  const pctS = total > 0 ? (s / total) * 100 : 0;

  // Text values
  document.getElementById('pct-transport').textContent = `${Math.round(pctT)}%`;
  document.getElementById('pct-energy').textContent = `${Math.round(pctE)}%`;
  document.getElementById('pct-diet').textContent = `${Math.round(pctD)}%`;
  document.getElementById('pct-shopping').textContent = `${Math.round(pctS)}%`;

  // Circumference of radius 35 circle is 2 * PI * r = 219.9
  const circ = 219.9;
  
  const sliceT = document.querySelector('.slice-transport');
  const sliceE = document.querySelector('.slice-energy');
  const sliceD = document.querySelector('.slice-diet');
  const sliceS = document.querySelector('.slice-shopping');

  // Transportation slice
  const lenT = (pctT / 100) * circ;
  sliceT.style.strokeDasharray = `${lenT} ${circ}`;
  sliceT.style.strokeDashoffset = `0`;

  // Energy slice
  const lenE = (pctE / 100) * circ;
  sliceE.style.strokeDasharray = `${lenE} ${circ}`;
  sliceE.style.strokeDashoffset = `-${lenT}`;

  // Diet slice
  const lenD = (pctD / 100) * circ;
  sliceD.style.strokeDasharray = `${lenD} ${circ}`;
  sliceD.style.strokeDashoffset = `-${lenT + lenE}`;

  // Shopping slice
  const lenS = (pctS / 100) * circ;
  sliceS.style.strokeDasharray = `${lenS} ${circ}`;
  sliceS.style.strokeDashoffset = `-${lenT + lenE + lenD}`;
}

function generateAiRecommendations(t, e, d, s) {
  const container = document.getElementById('ai-recs-container');
  if (!container) return;

  container.innerHTML = ''; // clear

  const recs = [];

  // Transport checks
  if (inputsState.transportType === 'gas') {
    const savings = (t * 0.75).toFixed(1);
    recs.push(`Swap gas vehicle usage. Subbing transit or switching to an EV cuts transport emission by **${savings} tons CO₂e** yearly.`);
  } else if (inputsState.commuteDist > 40 && inputsState.transportType !== 'active') {
    recs.push("Long distance commute detected. Telecommuting just two days a week will trim your travel carbon index by 40%.");
  }

  // Energy checks
  if (inputsState.energyType === 'coal') {
    const savings = (e * 0.9).toFixed(1);
    recs.push(`Transition your electrical utility. Sourcing green renewable power or home solar cuts home grid load by **${savings} tons CO₂e**.`);
  } else if (inputsState.homeSize > 2000) {
    recs.push("Large residence square footage. Installing a heat pump and smart thermostats will prevent HVAC energy spikes.");
  }

  // Diet checks
  if (inputsState.dietType === 'omnivore') {
    recs.push("Heavy meat consumption. Cutting beef/lamb consumption down to chicken or fish will reduce dietary emissions by **0.9 tons CO₂e**.");
  } else if (inputsState.dietType === 'vegetarian') {
    recs.push("Vegetarian profile. Swapping cheese and milk for plant-based oat/almond options shaves off another 0.5 tons CO₂e.");
  }

  // Shopping lifestyle checks
  if (inputsState.shoppingVolume >= 4) {
    recs.push("High consumer purchasing pattern. Engaging in circular economy practices (secondhand electronics, thrift apparel) offsets lifestyle impact by 30%.");
  }

  // Add default encouragement if clean profile
  if (recs.length === 0) {
    recs.push("Sensational carbon footprint score! Maintain your current habits and engage with community offset carbon groups.");
  }

  // Render to DOM
  recs.slice(0, 3).forEach(rec => {
    const item = document.createElement('div');
    item.className = 'rec-item';
    item.innerHTML = `
      <span class="rec-item-bullet">•</span>
      <p>${rec}</p>
    `;
    container.appendChild(item);
  });
}


/* ==========================================
   3. CARBON HUB / DASHBOARD SYSTEM
   ========================================== */
let dashboardXP = 450;
let dashboardOffsetAmt = 14.50;

function initDashboard() {
  // Line chart rendering setup
  drawProjectionChart();
}

window.toggleDashboardTask = function(checkbox, taskId) {
  const taskElement = document.getElementById(taskId);
  const xpBadge = parseInt(taskElement.getAttribute('data-xp'));
  const carbonBadge = parseFloat(taskElement.getAttribute('data-carbon'));

  const scoreEl = document.getElementById('dash-score-val');
  const xpEl = document.getElementById('dash-xp-display');
  const offsetEl = document.getElementById('dash-offset-credits');
  const progressMeter = document.getElementById('dash-xp-progress');

  let currentScore = parseFloat(scoreEl.textContent);

  if (checkbox.checked) {
    taskElement.classList.add('completed');
    
    // Add XP
    dashboardXP += xpBadge;
    // Lower carbon score slightly
    currentScore = Math.max(0, currentScore - carbonBadge);
    // Add offset budget contribution
    dashboardOffsetAmt += (xpBadge / 100);
  } else {
    taskElement.classList.remove('completed');
    
    // Deduct XP
    dashboardXP -= xpBadge;
    // Restore carbon score
    currentScore += carbonBadge;
    // Deduct offset budget
    dashboardOffsetAmt -= (xpBadge / 100);
  }

  // Re-write outputs
  scoreEl.textContent = currentScore.toFixed(1);
  document.getElementById('calculated-co2-val').textContent = currentScore.toFixed(1);
  document.getElementById('chart-center-val').textContent = currentScore.toFixed(1);
  
  // Calculate Level based on XP (500 XP per level)
  const currentLvl = Math.floor(dashboardXP / 500) + 1;
  const levelXP = dashboardXP % 500;
  const levelPercent = (levelXP / 500) * 100;

  xpEl.innerHTML = `LVL ${currentLvl} <span>(${dashboardXP} XP)</span>`;
  progressMeter.style.width = `${levelPercent}%`;

  offsetEl.innerHTML = `$${dashboardOffsetAmt.toFixed(2)} <span>USD</span>`;

  // Draw chart reflecting task reductions
  drawProjectionChart(currentScore);

  // Update premium climate twin calculations
  updateClimateTwin();
};

function drawProjectionChart(activeScore = null) {
  const canvas = document.getElementById('projection-chart');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  
  // Clear canvas
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Dimensions
  const w = canvas.width;
  const h = canvas.height;
  const padding = 40;
  const graphWidth = w - padding * 2;
  const graphHeight = h - padding * 2;

  // Render Grid Line Guides
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.08)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = padding + (graphHeight / 4) * i;
    ctx.beginPath();
    ctx.moveTo(padding, y);
    ctx.lineTo(w - padding, y);
    ctx.stroke();
  }

  // Draw months markers
  const months = ['Jun', 'Aug', 'Oct', 'Dec', 'Feb', 'Apr', 'Jun'];
  ctx.fillStyle = 'rgba(230, 223, 213, 0.4)';
  ctx.font = '11px Plus Jakarta Sans, sans-serif';
  ctx.textAlign = 'center';
  for (let i = 0; i < months.length; i++) {
    const x = padding + (graphWidth / (months.length - 1)) * i;
    ctx.fillText(months[i], x, h - 15);
  }

  // Fetch score from state
  const baseEmissions = activeScore || parseFloat(document.getElementById('dash-score-val').textContent) || 4.8;
  
  // Graph projection trends
  const pointsBaseline = [];
  const pointsAI = [];
  const totalPoints = 7;

  for (let i = 0; i < totalPoints; i++) {
    const x = padding + (graphWidth / (totalPoints - 1)) * i;
    
    // Baseline points (slowly increases or stays flat)
    const yBaseVal = baseEmissions * (1 + (i * 0.02));
    const yBase = h - padding - (yBaseVal / 12) * graphHeight; // scales up to 12 tons max grid

    // AI strategy points (steep decline)
    const reductionFactor = Math.pow(0.85, i); // exponential decay
    const yAiVal = baseEmissions * reductionFactor;
    const yAi = h - padding - (yAiVal / 12) * graphHeight;

    pointsBaseline.push({x, y: yBase});
    pointsAI.push({x, y: yAi});
  }

  // Draw Baseline Curve (Standard emissions track)
  ctx.strokeStyle = 'rgba(230, 223, 213, 0.2)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([5, 5]); // dashed
  ctx.beginPath();
  ctx.moveTo(pointsBaseline[0].x, pointsBaseline[0].y);
  for (let i = 1; i < pointsBaseline.length; i++) {
    ctx.lineTo(pointsBaseline[i].x, pointsBaseline[i].y);
  }
  ctx.stroke();
  ctx.setLineDash([]); // Reset line dashes

  // Draw AI Strategy Curve (Clean green track)
  ctx.strokeStyle = '#10b981'; // emerald-green
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(pointsAI[0].x, pointsAI[0].y);
  for (let i = 1; i < pointsAI.length; i++) {
    // Bezier curve approximation
    const xc = (pointsAI[i-1].x + pointsAI[i].x) / 2;
    const yc = (pointsAI[i-1].y + pointsAI[i].y) / 2;
    ctx.quadraticCurveTo(pointsAI[i-1].x, pointsAI[i-1].y, xc, yc);
  }
  ctx.lineTo(pointsAI[pointsAI.length - 1].x, pointsAI[pointsAI.length - 1].y);
  ctx.stroke();

  // Draw ambient gradient fill under the AI curve
  const fillGrad = ctx.createLinearGradient(0, 0, 0, h);
  fillGrad.addColorStop(0, 'rgba(16, 185, 129, 0.16)');
  fillGrad.addColorStop(1, 'rgba(3, 8, 5, 0.0)');
  ctx.fillStyle = fillGrad;
  ctx.beginPath();
  ctx.moveTo(pointsAI[0].x, pointsAI[0].y);
  for (let i = 1; i < pointsAI.length; i++) {
    const xc = (pointsAI[i-1].x + pointsAI[i].x) / 2;
    const yc = (pointsAI[i-1].y + pointsAI[i].y) / 2;
    ctx.quadraticCurveTo(pointsAI[i-1].x, pointsAI[i-1].y, xc, yc);
  }
  ctx.lineTo(pointsAI[pointsAI.length - 1].x, pointsAI[pointsAI.length - 1].y);
  ctx.lineTo(pointsAI[pointsAI.length - 1].x, h - padding);
  ctx.lineTo(pointsAI[0].x, h - padding);
  ctx.closePath();
  ctx.fill();

  // Draw points circles on the AI active line
  ctx.fillStyle = '#dfba6b'; // gold dots
  ctx.strokeStyle = '#07170c'; // forest-deep outline
  ctx.lineWidth = 2;
  pointsAI.forEach((pt, idx) => {
    if (idx === 0 || idx === pointsAI.length - 1) {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  });
}


/* ==========================================
   4. SUSTAINABILITY AI ASSISTANT CHATBOT
   ========================================== */
const aiQAResponses = {
  "how do i reduce commute emissions?": "To reduce commute emissions: swap drive times for electric rail or hybrid vehicles. Telecommuting 2 days a week cuts transport footprints by 40%. Carpooling, biking, or walking also eliminate vehicle fuel burning.",
  "are residential solar panels worth it?": "Yes, depending on local net metering laws. Most rooftop installations pay off in 6 to 9 years, completely clearing utility carbon scales and yielding up to $1,200 annual power invoice savings.",
  "what is a carbon offset badge?": "VerdeAI badges represent carbon credits retired on your behalf. We route micro-contributions to certified organic projects, carbon capture plants, and rainforest reforestation partners to offset unavoidable emissions.",
  "how does meat impact carbon score?": "Meat production, particularly beef and lamb, requires intensive land clearing, grain feeding, and generates high methane output. A simple shift to a vegetarian or plant-based diet reduces dietary carbon impact by 50-70%."
};

function initAssistant() {
  const form = document.getElementById('chat-input-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      handleSendText();
    });
  }
}

window.sendQuickPrompt = function(questionText) {
  const field = document.getElementById('chat-text-field');
  if (field) {
    field.value = questionText;
    handleSendText();
  }
};

function handleSendText() {
  const textField = document.getElementById('chat-text-field');
  const scroller = document.getElementById('chat-scroller');
  const query = textField.value.trim();

  if (!query) return;

  // Append user message
  const userMsg = document.createElement('div');
  userMsg.className = 'message-bubble outgoing';
  userMsg.textContent = query;
  scroller.appendChild(userMsg);

  textField.value = ''; // Reset input
  scroller.scrollTop = scroller.scrollHeight; // Scroll down

  // Trigger typing simulation
  showChatTyping();
}

function showChatTyping() {
  const scroller = document.getElementById('chat-scroller');
  
  // Create typing bubble
  const typingBubble = document.createElement('div');
  typingBubble.className = 'message-bubble incoming typing';
  typingBubble.id = 'chat-typing-bubbles';
  typingBubble.innerHTML = `
    <span class="typing-dot"></span>
    <span class="typing-dot"></span>
    <span class="typing-dot"></span>
  `;
  scroller.appendChild(typingBubble);
  scroller.scrollTop = scroller.scrollHeight;

  // Simulated AI delay
  setTimeout(() => {
    // Remove typing bubble
    const bubble = document.getElementById('chat-typing-bubbles');
    if (bubble) bubble.remove();

    // Answer response logic
    const queryNormalized = userLastQueryText();
    let replyText = "I've analyzed your query against VerdeAI models. Installing home insulation, upgrading to double-paned windows, and switching to certified green electricity suppliers represent the highest leverage points for residential mitigation.";
    
    for (const key in aiQAResponses) {
      if (queryNormalized.includes(key) || key.includes(queryNormalized)) {
        replyText = aiQAResponses[key];
        break;
      }
    }

    // Append AI reply
    const aiMsg = document.createElement('div');
    aiMsg.className = 'message-bubble incoming';
    aiMsg.textContent = replyText;
    scroller.appendChild(aiMsg);
    scroller.scrollTop = scroller.scrollHeight;

  }, 1200);
}

function userLastQueryText() {
  const outgoingBubbles = document.querySelectorAll('.message-bubble.outgoing');
  if (outgoingBubbles.length > 0) {
    return outgoingBubbles[outgoingBubbles.length - 1].textContent.toLowerCase();
  }
  return '';
}


/* ==========================================
   5. AMBIENT INTERACTIVE GRAPHICS & SIMULATION
   ========================================== */
function initAmbientFeatures() {
  // Rotate through floating card eco insights
  const insights = [
    { val: "-2.4kg CO₂", desc: "Saved today by commuting via electric rail instead of gas vehicle." },
    { val: "Rooftop Solar", desc: "Reduces household emissions utility impact by 85%." },
    { val: "-1.8t CO₂", desc: "Shaved off by shifting to a red-meat reduction/vegetarian diet." },
    { val: "Smart Thermostat", desc: "Trims seasonal heating HVAC emissions output by 18%." }
  ];

  let currentInsightIdx = 0;
  const valEl = document.getElementById('eco-insight-val');
  const descEl = document.getElementById('eco-insight-desc');

  setInterval(() => {
    if (valEl && descEl) {
      currentInsightIdx = (currentInsightIdx + 1) % insights.length;
      
      // Animate card change
      valEl.style.opacity = '0';
      descEl.style.opacity = '0';
      
      setTimeout(() => {
        valEl.textContent = insights[currentInsightIdx].val;
        descEl.textContent = insights[currentInsightIdx].desc;
        valEl.style.opacity = '1';
        descEl.style.opacity = '1';
      }, 300);
    }
  }, 6000);
}

/* ==========================================
   6. AI CLIMATE TWIN MODULE
   ========================================== */
function updateClimateTwin() {
  // Fetch calculations directly
  const tType = inputsState.transportType;
  const commuteVal = inputsState.commuteDist;
  
  const eType = inputsState.energyType;
  const homeSize = inputsState.homeSize;
  
  const dType = inputsState.dietType;
  const sVol = inputsState.shoppingVolume;
  
  // 1. Calculate individual category weights (Tons/yr)
  let transportCoeff = 0.0004;
  if (tType === 'ev') transportCoeff = 0.0001;
  else if (tType === 'public') transportCoeff = 0.00007;
  else if (tType === 'active') transportCoeff = 0.0;
  const tScore = commuteVal * 52 * transportCoeff;
  
  let energyCoeff = 0.0022;
  if (eType === 'green-grid') energyCoeff = 0.0011;
  else if (eType === 'solar') energyCoeff = 0.0001;
  else if (eType === 'nuclear') energyCoeff = 0.00045;
  const eScore = homeSize * energyCoeff;
  
  let dScore = 2.5;
  if (dType === 'low-carbon') dScore = 1.6;
  else if (dType === 'vegetarian') dScore = 1.1;
  else if (dType === 'vegan') dScore = 0.6;
  
  const sScore = sVol * 0.45;
  
  // Adjust if dashboard tasks are checked
  let finalT = tScore;
  let finalE = eScore;
  let finalD = dScore;
  let finalS = sScore;
  
  const checkMeatless = document.querySelector('#task-meatless input[type="checkbox"]');
  const checkCommute = document.querySelector('#task-commute input[type="checkbox"]');
  const checkLaundry = document.querySelector('#task-laundry input[type="checkbox"]');
  const checkStandby = document.querySelector('#task-standby input[type="checkbox"]');
  
  if (checkMeatless && checkMeatless.checked) finalD = Math.max(0.2, finalD - 0.05);
  if (checkCommute && checkCommute.checked) finalT = Math.max(0, finalT - 0.12);
  if (checkLaundry && checkLaundry.checked) finalE = Math.max(0, finalE - 0.03);
  if (checkStandby && checkStandby.checked) finalE = Math.max(0, finalE - 0.08);
  
  const grandTotal = finalT + finalE + finalD + finalS;
  
  // 2. Set Sub-Twin Text descriptions and variables
  
  // Transport Signatures
  const transSignText = document.getElementById('twin-transport-sign');
  const transCommuteText = document.getElementById('twin-transport-commute');
  const transValText = document.getElementById('twin-transport-val');
  const transProgress = document.getElementById('twin-transport-progress');
  
  if (transCommuteText) transCommuteText.textContent = `${commuteVal} mi/wk`;
  if (transValText) transValText.textContent = `${finalT.toFixed(1)} t/yr`;
  
  let tPercent = 100 - (finalT * 12); // standard transport limit
  tPercent = Math.max(10, Math.min(99, tPercent));
  if (transProgress) transProgress.style.width = `${tPercent}%`;
  
  if (transSignText) {
    if (tType === 'ev') transSignText.textContent = "EV Pilot";
    else if (tType === 'public') transSignText.textContent = "Transit Rider";
    else if (tType === 'active') transSignText.textContent = "Zero-Emission walker";
    else transSignText.textContent = "ICE Combustion Driver";
  }
  
  // Energy Signatures
  const energySignText = document.getElementById('twin-energy-sign');
  const energySizeText = document.getElementById('twin-energy-size');
  const energyValText = document.getElementById('twin-energy-val');
  const energyProgress = document.getElementById('twin-energy-progress');
  
  if (energySizeText) energySizeText.textContent = `${homeSize.toLocaleString()} sq ft`;
  if (energyValText) energyValText.textContent = `${finalE.toFixed(1)} t/yr`;
  
  let ePercent = 100 - (finalE * 8);
  ePercent = Math.max(10, Math.min(99, ePercent));
  if (energyProgress) energyProgress.style.width = `${ePercent}%`;
  
  if (energySignText) {
    if (eType === 'solar') energySignText.textContent = "Solar Self-Sufficient";
    else if (eType === 'green-grid') energySignText.textContent = "Mixed Grid Clean";
    else if (eType === 'nuclear') energySignText.textContent = "Low Carbon Nuclear";
    else energySignText.textContent = "Fossil Dependent Grid";
  }
  
  // Diet Signatures
  const dietSignText = document.getElementById('twin-diet-sign');
  const dietNameText = document.getElementById('twin-diet-name');
  const dietValText = document.getElementById('twin-diet-val');
  const dietProgress = document.getElementById('twin-diet-progress');
  
  if (dietValText) dietValText.textContent = `${finalD.toFixed(1)} t/yr`;
  if (dietNameText) {
    const dietNamesMap = {
      'omnivore': 'Omnivore Diet',
      'low-carbon': 'Red Meat Reduced',
      'vegetarian': 'Vegetarian',
      'vegan': 'Vegan Base'
    };
    dietNameText.textContent = dietNamesMap[dType] || dType;
  }
  
  let dPercent = 100 - (finalD * 25);
  dPercent = Math.max(10, Math.min(99, dPercent));
  if (dietProgress) dietProgress.style.width = `${dPercent}%`;
  
  if (dietSignText) {
    if (dType === 'vegan') dietSignText.textContent = "Organic Plant-Based";
    else if (dType === 'vegetarian') dietSignText.textContent = "Lacto-Ovo Vegetarian";
    else if (dType === 'low-carbon') dietSignText.textContent = "Conscious Low-Beef";
    else dietSignText.textContent = "High Carbon Omnivore";
  }
  
  // Lifestyle Score Detail
  const lifeSignText = document.getElementById('twin-life-sign');
  const shoppingVolText = document.getElementById('twin-shopping-vol');
  const shoppingValText = document.getElementById('twin-shopping-val');
  const shoppingProgress = document.getElementById('twin-shopping-progress');
  
  if (shoppingValText) shoppingValText.textContent = `${finalS.toFixed(1)} t/yr`;
  if (shoppingVolText) {
    const vols = ["Minimalist", "Light", "Moderate", "Frequent", "Heavy Consumer"];
    shoppingVolText.textContent = vols[sVol - 1] || "Moderate";
  }
  
  let sPercent = 100 - (finalS * 35);
  sPercent = Math.max(10, Math.min(99, sPercent));
  if (shoppingProgress) shoppingProgress.style.width = `${sPercent}%`;
  
  if (lifeSignText) {
    if (sVol <= 2 && dType === 'vegan') lifeSignText.textContent = "Eco Champion";
    else if (sVol <= 3) lifeSignText.textContent = "Green Consumer";
    else lifeSignText.textContent = "Linear Consumer";
  }
  
  // 3. Compute Climate Twin Index Score (out of 100)
  const totalDeductions = (finalT * 6) + (finalE * 4) + (finalD * 10) + (finalS * 6);
  let alignmentIndex = Math.round(100 - totalDeductions);
  alignmentIndex = Math.max(15, Math.min(99, alignmentIndex));
  
  const indexScoreTxt = document.getElementById('twin-alignment-score-txt');
  const circleProgress = document.getElementById('twin-circle-progress');
  
  if (indexScoreTxt) indexScoreTxt.textContent = alignmentIndex;
  if (circleProgress) {
    circleProgress.style.strokeDasharray = `${alignmentIndex}, 100`;
    
    // color indicator
    if (alignmentIndex > 75) circleProgress.setAttribute('stroke', 'var(--emerald)');
    else if (alignmentIndex > 45) circleProgress.setAttribute('stroke', 'var(--gold)');
    else circleProgress.setAttribute('stroke', '#ff5a5a');
  }
  
  // 4. Stature Verdict & Avatar Pulse changes
  const statureVerdict = document.getElementById('twin-stature-verdict');
  const hologramSvg = document.getElementById('twin-hologram-svg');
  
  if (statureVerdict) {
    if (alignmentIndex > 80) {
      statureVerdict.textContent = "Eco-Stature: High Alignment";
      statureVerdict.style.color = "var(--emerald-hover)";
      statureVerdict.style.borderColor = "var(--emerald)";
      statureVerdict.style.background = "rgba(16, 185, 129, 0.08)";
    } else if (alignmentIndex > 50) {
      statureVerdict.textContent = "Eco-Stature: Balanced Profile";
      statureVerdict.style.color = "var(--gold)";
      statureVerdict.style.borderColor = "var(--gold)";
      statureVerdict.style.background = "rgba(223, 186, 107, 0.08)";
    } else {
      statureVerdict.textContent = "Eco-Stature: Carbon Vulnerable";
      statureVerdict.style.color = "#ff5a5a";
      statureVerdict.style.borderColor = "#ff5a5a";
      statureVerdict.style.background = "rgba(255, 90, 90, 0.08)";
    }
  }
  
  if (hologramSvg) {
    if (alignmentIndex > 65) {
      hologramSvg.className.baseVal = "twin-hologram pulse-emerald";
    } else {
      hologramSvg.className.baseVal = "twin-hologram pulse-gold";
    }
  }
  
  // 5. Timeline Cumulative projections
  const txt10Yr = document.getElementById('twin-predict-10yr');
  const txtAge50 = document.getElementById('twin-predict-age50');
  const txtAge75 = document.getElementById('twin-predict-age75');
  
  if (txt10Yr) txt10Yr.textContent = `${(grandTotal * 10).toFixed(1)} t CO₂e`;
  if (txtAge50) txtAge50.textContent = `${(grandTotal * 25).toFixed(1)} t CO₂e`;
  if (txtAge75) txtAge75.textContent = `${(grandTotal * 50).toFixed(1)} t CO₂e`;
}

