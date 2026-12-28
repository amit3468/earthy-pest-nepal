/* ==========================================================
   EARTHY PEST SERVICES NEPAL — SHARED APP SCRIPT
   Edit CONFIG below only.
   ========================================================== */
const CONFIG = {
  phoneDisplay: "+977-98XXXXXXXX",
  phoneTel: "+9779800000000",
  whatsappNumber: "9779800000000",
  viberNumber: "+9779800000000",
  email: "info@earthy-pest-nepal.com",
  formspreeEndpoint: "", // Optional: "https://formspree.io/f/xxxx"
  licenceTextEn: "Lumbini Province Pesticide Licence (Application / Registered Process)",
  licenceTextNe: "लुम्बिनी प्रदेश विषादी इजाजतपत्र (दर्ता / प्रक्रियामा)",
  googleReviewUrl: "https://g.page/r/YOUR_GOOGLE_REVIEW_LINK"
};

// ---------- Bilingual Engine ----------
function applyLang(lang){
  const l = lang === 'ne' ? 'ne' : 'en';
  localStorage.setItem('ep_lang', l);
  document.documentElement.lang = l === 'ne' ? 'ne' : 'en';

  document.querySelectorAll('[data-en],[data-ne]').forEach(el => {
    const val = el.getAttribute(l === 'ne' ? 'data-ne' : 'data-en');
    if(val !== null) el.innerHTML = val;
  });
  document.querySelectorAll('[data-en-ph],[data-ne-ph]').forEach(el => {
    el.setAttribute('placeholder', el.getAttribute(l === 'ne' ? 'data-ne-ph' : 'data-en-ph') || '');
  });
  document.querySelectorAll('[data-en-opt],[data-ne-opt]').forEach(el => {
    el.textContent = el.getAttribute(l === 'ne' ? 'data-ne-opt' : 'data-en-opt');
  });
  document.querySelectorAll('.lang-btn').forEach(b => {
    b.textContent = l === 'ne' ? '🇬🇧 EN' : '🇳🇵 नेपाली';
  });
  document.querySelectorAll('[data-licence]').forEach(el => {
    el.textContent = l === 'ne' ? CONFIG.licenceTextNe : CONFIG.licenceTextEn;
  });
  // Re-render dynamic panels
  if(typeof renderPest === 'function') renderPest(window.__activePest || 'termite');
  if(typeof computeEstimate === 'function') computeEstimate();
}

function initLang(){
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const cur = localStorage.getItem('ep_lang') || 'en';
      applyLang(cur === 'en' ? 'ne' : 'en');
    });
  });
  applyLang(localStorage.getItem('ep_lang') || 'en');
}

// ---------- Contact + Viber Binding ----------
function bindContacts(){
  document.querySelectorAll('[data-phone]').forEach(el => el.textContent = CONFIG.phoneDisplay);
  document.querySelectorAll('[data-tel]').forEach(el => el.setAttribute('href', 'tel:' + CONFIG.phoneTel));
  document.querySelectorAll('[data-email-text]').forEach(el => el.textContent = CONFIG.email);
  document.querySelectorAll('[data-email]').forEach(el => el.setAttribute('href', 'mailto:' + CONFIG.email));
  document.querySelectorAll('[data-wa]').forEach(el => {
    const msg = el.getAttribute('data-wa-msg') || 'Hello Earthy Pest Services Nepal, I would like to book a pest control inspection in Butwal.';
    el.setAttribute('href', `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(msg)}`);
    el.setAttribute('target', '_blank');
    el.setAttribute('rel', 'noopener');
  });
  document.querySelectorAll('[data-viber]').forEach(el => {
    el.setAttribute('href', 'viber://chat?number=' + encodeURIComponent(CONFIG.viberNumber));
  });
  document.querySelectorAll('[data-review-link]').forEach(el => el.setAttribute('href', CONFIG.googleReviewUrl));
  const yr = document.getElementById('year');
  if(yr) yr.textContent = new Date().getFullYear();
}

// ---------- Toast ----------
function showToast(msg){
  let t = document.getElementById('toast');
  if(!t){ t = document.createElement('div'); t.id='toast'; t.className='toast'; document.body.appendChild(t); }
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(()=>t.classList.remove('show'), 3800);
}

// ---------- Forms -> Formspree or WhatsApp Fallback ----------
function initForms(){
  document.querySelectorAll('.js-form').forEach(form => {
    // Set default min date to today
    const dateInput = form.querySelector('input[type="date"]');
    if(dateInput && !dateInput.value){
      const d = new Date();
      dateInput.min = d.toISOString().split('T')[0];
      dateInput.value = d.toISOString().split('T')[0];
    }

    form.addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(form);
      const data = Object.fromEntries(fd.entries());
      if(CONFIG.formspreeEndpoint && CONFIG.formspreeEndpoint.startsWith('http')){
        showToast('Sending enquiry…');
        fetch(CONFIG.formspreeEndpoint, {method:'POST', headers:{Accept:'application/json'}, body:fd})
          .then(r => { if(r.ok){ showToast('✅ Received! We will contact you shortly.'); form.reset(); } else openWa(data); })
          .catch(()=>openWa(data));
      } else {
        openWa(data);
      }
    });
  });
}

function openWa(data){
  const lang = localStorage.getItem('ep_lang') || 'en';
  const header = lang === 'ne'
    ? '*नयाँ पेस्ट कन्ट्रोल सोधपुछ — Earthy Pest Services Nepal*'
    : '*New Pest Control Enquiry — Earthy Pest Services Nepal*';
  const lines = [
    header,
    `Name / नाम: ${data.name || '-'}`,
    `Phone / फोन: ${data.phone || '-'}`,
    `Service / सेवा: ${data.service || '-'}`,
    `Area / ठेगाना: ${data.address || data.area || '-'}`,
    data.preferredDate ? `Preferred Date: ${data.preferredDate}` : '',
    data.preferredTime ? `Preferred Time: ${data.preferredTime}` : '',
    data.message ? `Details: ${data.message}` : ''
  ].filter(Boolean).join('\n');
  showToast(lang === 'ne' ? 'ह्वाट्सएप खोल्दैछौं…' : 'Opening WhatsApp with your details…');
  setTimeout(()=>window.open(`https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(lines)}`, '_blank'), 350);
}

// ---------- Instant Price Estimator ----------
function computeEstimate(){
  const form = document.getElementById('estForm');
  if(!form) return;

  const prop = parseFloat(form.prop.value || 1);
  const size = parseFloat(form.size.value || 3200);
  const service = form.service.value;
  const plan = parseFloat(form.plan.value || 1);

  const base = prop * size;
  const svcRate = {
    termite: 1.6,
    cockroach: 0.75,
    mosquito: 0.6,
    rodent: 0.7,
    bedbug: 1.15,
    fullhome: 1.35
  }[service] || 1;

  let low = Math.round((base * svcRate * plan) / 100) * 100;
  let high = Math.round((low * 1.42) / 100) * 100;
  if(low < 1500){ low = 1500; high = 2400; }

  const fmt = n => 'NPR ' + n.toLocaleString('en-IN');
  const priceEl = document.getElementById('estPrice');
  if(priceEl) priceEl.textContent = `${fmt(low)} – ${fmt(high)}`;

  const propLabel = form.prop.options[form.prop.selectedIndex].text;
  const sizeLabel = form.size.options[form.size.selectedIndex].text;
  const svcLabel = form.service.options[form.service.selectedIndex].text;
  const planLabel = form.plan.options[form.plan.selectedIndex].text;

  const bd = document.getElementById('estBreakdown');
  if(bd){
    const lang = localStorage.getItem('ep_lang') || 'en';
    const labels = lang === 'ne'
      ? ['सम्पत्ति','आकार','सेवा','योजना']
      : ['Property','Size / Scope','Service','Plan'];
    bd.innerHTML = `
      <li><span>${labels[0]}</span><strong>${propLabel}</strong></li>
      <li><span>${labels[1]}</span><strong>${sizeLabel}</strong></li>
      <li><span>${labels[2]}</span><strong>${svcLabel}</strong></li>
      <li><span>${labels[3]}</span><strong>${planLabel}</strong></li>
    `;
  }

  const waBtn = document.getElementById('estWaBtn');
  if(waBtn){
    const msg = `Hello Earthy Pest Services Nepal, I used your estimator:\n- Property: ${propLabel}\n- Size: ${sizeLabel}\n- Service: ${svcLabel}\n- Plan: ${planLabel}\n- Estimate shown: ${fmt(low)} – ${fmt(high)}\nPlease confirm after free inspection.`;
    waBtn.href = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(msg)}`;
  }
}

function initEstimator(){
  const form = document.getElementById('estForm');
  if(!form) return;
  form.addEventListener('input', computeEstimate);
  form.addEventListener('submit', e => { e.preventDefault(); computeEstimate(); });
  computeEstimate();
}

// ---------- Pest Explorer ----------
const PEST_DATA = {
  termite: {
    en:{ title:"Termite Control & Anti-Termite Barrier", sub:"Subterranean termites & wood borers", risk:"Structural Risk", desc:"We locate active mud tubes and apply drilling-injection or soil barrier treatment.", metrics:[["Method","Drill + Soil Barrier"],["Re-entry","2–4 hrs"],["Protection","Long-term"]], steps:["Inspect floor-wall joints & woodwork","Drill small injection points","Apply termiticide barrier","Seal holes neatly + advice"] },
    ne:{ title:"उदमुसा (Termite) नियन्त्रण तथा एन्टी-टर्माइट ब्यारियर", sub:"घर तथा फर्निचरमा लाग्ने उदमुसा र काठ खाने किरा", risk:"संरचनामा उच्च जोखिम", desc:"हामी उदमुसाको सक्रिय बाटो पत्ता लगाई ड्रिलिङ इन्जेक्सन वा माटोको ब्यारियर उपचार गर्छौं।", metrics:[["विधि","ड्रिलिङ + माटो ब्यारियर"],["प्रवेश समय","२–४ घण्टा"],["सुरक्षा","दीर्घकालीन"]], steps:["भुइँ-भित्ता जोड्ने ठाउँ र काठको जाँच","साना प्वालबाट इन्जेक्सन","टर्माइटिसाइड ब्यारियर लगाउने","प्वाल बन्द गरी सल्लाह दिने"] }
  },
  cockroach: {
    en:{ title:"Cockroach Gel Baiting & Residual Control", sub:"Kitchens, drains & cabinets", risk:"Food Hygiene", desc:"Odourless gel baiting plus safe crack-and-crevice treatment without heavy kitchen spray.", metrics:[["Method","Gel + Crevice Spray"],["Kitchen Safe","Yes"],["Protection","3–6 months"]], steps:["Find harbourage points","Apply dosed gel bait","Low-odour residual spray","Drain & storage advisory"] },
    ne:{ title:"साँझ-बिहान (Cockroach) जेल बेट तथा नियन्त्रण", sub:"भान्सा, ड्रेन र क्याबिनेट", risk:"खाद्य स्वच्छता", desc:"भान्सामा भारी स्प्रे नगरी गन्धरहित जेल बेट र सुरक्षित क्र्याक-एन्ड-क्रिभिस उपचार गरिन्छ।", metrics:[["विधि","जेल + क्रिभिस स्प्रे"],["भान्सामा सुरक्षित","हो"],["अवधि","३–६ महिना"]], steps:["लुक्ने स्थान पहिचान","निर्धारित मात्रामा जेल बेट","कम गन्धको स्प्रे","ड्रेन सफाई सल्लाह"] }
  },
  mosquito: {
    en:{ title:"Mosquito Fogging & Larvicidal Control", sub:"Dengue & malaria prevention", risk:"Monsoon Outbreak", desc:"Thermal fogging for adult mosquitoes + larvicide treatment of stagnant water.", metrics:[["Method","Fogging + Larvicide"],["Best Time","Morning / Evening"],["Coverage","Home / Hotel / Lawn"]], steps:["Inspect rooftop & drain water","Apply larvicide","Thermal fogging","Source-reduction checklist"] },
    ne:{ title:"लामखुट्टे फगिङ तथा लार्भिसाइड नियन्त्रण", sub:"डेंगु तथा मलेरिया रोकथाम", risk:"मनसुन जोखिम", desc:"वयस्क लामखुट्टेका लागि थर्मल फगिङ र जमेको पानीमा लार्भिसाइड उपचार गरिन्छ।", metrics:[["विधि","फगिङ + लार्भिसाइड"],["उपयुक्त समय","बिहान / साँझ"],["क्षेत्र","घर / होटल / बगैंचा"]], steps:["छत र ड्रेनको पानी जाँच","लार्भिसाइड प्रयोग","थर्मल फगिङ","पानी जम्न नदिने सल्लाह"] }
  },
  rodent: {
    en:{ title:"Rodent Control & Entry Proofing", sub:"Rats & mice in homes & godowns", risk:"Wiring Damage", desc:"Tamper-resistant bait stations, traps and entry-gap sealing.", metrics:[["Method","Stations + Traps"],["Safe Placement","Locked boxes"],["Follow-up","Checked & refreshed"]], steps:["Inspect gnaw marks & gaps","Place locked bait stations","Mechanical traps in food zones","Seal entry points"] },
    ne:{ title:"मुसा (Rodent) नियन्त्रण तथा प्रवेश रोकथाम", sub:"घर, होटल र गोदाममा मुसा", risk:"तार काट्ने जोखिम", desc:"सुरक्षित बेट स्टेशन, पासो र प्रवेश प्वाल बन्द गरी मुसा नियन्त्रण गरिन्छ।", metrics:[["विधि","बेट स्टेशन + पासो"],["सुरक्षित राख्ने","लक बक्स"],["फलोअप","जाँच र नवीकरण"]], steps:["मुसाको लक्षण र प्वाल जाँच","सुरक्षित बेट स्टेशन राख्ने","खाद्य क्षेत्रमा पासो","प्वाल बन्द गर्ने"] }
  },
  bedbug: {
    en:{ title:"Bed Bug Deep Treatment", sub:"Mattresses, frames & sofas", risk:"Bites & Rapid Spread", desc:"Crevice and seam treatment targeting all life stages.", metrics:[["Method","Crevice + Residual"],["Follow-up","10–14 days"],["Discreet","Unmarked option"]], steps:["Inspect seams & joints","Targeted residual spray","Hot-wash bedding advice","Follow-up verification"] },
    ne:{ title:"खटमल / डाँस (Bed Bug) गहिरो उपचार", sub:"डसना, फ्रेम र सोफा", risk:"टोकाइ र छिटो फैलावट", desc:"डसनाको सिलाई, जोड र दरारमा लक्षित उपचार गरी सबै चरणका खटमल नष्ट गरिन्छ।", metrics:[["विधि","क्रिभिस + रेसिडुअल"],["फलोअप","१०–१४ दिन"],["गोपनीयता","आवश्यक अनुसार"]], steps:["सिलाई र जोड जाँच","लक्षित स्प्रे","ओछ्यान तातोपानीमा धुने सल्लाह","फलोअप जाँच"] }
  },
  fumigation: {
    en:{ title:"Warehouse & Grain Fumigation", sub:"Godowns & storage pests", risk:"Commercial Compliance", desc:"Sealed fumigation with warning signage and treatment report.", metrics:[["Method","Sealed Fumigation"],["Safety","Evacuation + Signage"],["Report","Written record"]], steps:["Pre-survey & sealing","Warning notices","Trained application","Aeration & report"] },
    ne:{ title:"गोदाम तथा अन्न भण्डारण फ्युमिगेसन", sub:"गोदाम र भण्डारण कीरा", risk:"व्यावसायिक अनुपालन", desc:"सुरक्षा सूचना र प्रतिवेदन सहित सिल गरिएको फ्युमिगेसन गरिन्छ।", metrics:[["विधि","सिल फ्युमिगेसन"],["सुरक्षा","खाली गरी सूचना"],["प्रतिवेदन","लिखित रेकर्ड"]], steps:["पूर्व-सर्वेक्षण र सिलिङ","चेतावनी साइनबोर्ड","तालिमप्राप्त प्रयोग","हावा चलाएर प्रतिवेदन"] }
  }
};

function renderPest(key){
  const panel = document.getElementById('pestPanel');
  if(!panel) return;
  window.__activePest = key;
  const lang = localStorage.getItem('ep_lang') || 'en';
  const d = PEST_DATA[key][lang];
  const btnText = lang === 'ne' ? 'उपचार बुक गर्नुहोस्' : 'Book Treatment';
  const waText = lang === 'ne' ? 'ह्वाट्सएपमा सोध्नुहोस्' : 'Ask on WhatsApp';
  panel.innerHTML = `
    <h3>${d.title}</h3>
    <p style="font-size:.86rem;color:var(--muted);margin:4px 0 12px">${d.sub}</p>
    <span style="display:inline-block;font-size:.72rem;font-weight:800;padding:4px 11px;border-radius:99px;background:#FFF2E5;color:#B85B00;margin-bottom:14px">${d.risk}</span>
    <p style="font-size:.93rem;margin-bottom:16px">${d.desc}</p>
    <div class="pest-metrics">${d.metrics.map(m=>`<div class="pm-box"><span>${m[0]}</span><strong>${m[1]}</strong></div>`).join('')}</div>
    <ul class="pest-steps">${d.steps.map(s=>`<li>${s}</li>`).join('')}</ul>
    <div style="display:flex;gap:10px;flex-wrap:wrap">
      <a href="/contact/" class="btn btn-primary btn-sm">${btnText}</a>
      <a href="https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent('Hello Earthy Pest Services Nepal, I need help with: ' + d.title)}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">${waText}</a>
    </div>`;
}

function initPestExplorer(){
  if(!document.getElementById('pestPanel')) return;
  document.querySelectorAll('.pest-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.pest-tab').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      renderPest(btn.dataset.pest);
    });
  });
  renderPest('termite');
}

// ---------- UI Init ----------
document.addEventListener('DOMContentLoaded', () => {
  initLang();
  bindContacts();
  initForms();
  initEstimator();
  initPestExplorer();

  const burger = document.getElementById('burger');
  const navLinks = document.getElementById('navLinks');
  if(burger && navLinks){
    burger.addEventListener('click', () => {
      burger.classList.toggle('open');
      navLinks.classList.toggle('mobile');
    });
  }
  document.querySelectorAll('.faq-q').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.parentElement;
      document.querySelectorAll('.faq-item').forEach(i => { if(i!==item) i.classList.remove('open'); });
      item.classList.toggle('open');
    });
  });
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => { if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } });
  }, {threshold:0.1});
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));
});
