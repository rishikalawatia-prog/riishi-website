/* Riishi's assistant – guided pre-call chat, quick answers, and optional AI answers (Cloudflare Workers AI) */
(function () {
  'use strict';

  var BOOKING_URL = 'https://calendly.com/riishi14-kalawatia/30min';
  var W3F_KEY = '167ec09e-cd87-49ad-bbb3-5afde9d04eed'; // Web3Forms (main)
  var SEND_ENDPOINT = 'https://formspree.io/f/mgakbyyb'; // Formspree (backup)
  var AI_ENDPOINT = 'https://riishi-assistant.riishi14-kalawatia.workers.dev'; // Cloudflare Worker URL (e.g. https://riishi-assistant.<name>.workers.dev). Empty = quick answers only.
  var AI_LIMIT = 8;     // questions per visit
  // Up-to-date site facts, sent with each AI question so answers stay current.
  var SITE_NOTES = { q: 'What should I know about the latest on Riishi\'s website?', a: 'Facts: Riishi Kalawatia is an operations and strategy consultant; his strength is operations control, finding problems and building cost-effective systems. He is not an export expert. DBBS Group: Founder & CEO since January 2022 (India and Jamaica). Aafina Technologies and Consulting Services: Director; its verticals include Aafina Global (aafinaglobal.com), which sources and exports products from India for importers in the UAE and the Gulf. The Operator\'s Toolkit (riishikalawatia.com/toolkit.html), sold by Aafina, has Excel control systems, SOP packs, playbooks, AI prompts and free tools. New export tools: free Export Readiness Check (playbook.html?item=f6); First Export Order Control Kit US$35 / Rs 1,999; Export Document Pack US$19 / Rs 999; Export Starter Bundle US$45 / Rs 2,499. Paid tools: choose Request to buy for a payment link. Export tools are general information, not legal, tax or customs advice; rules should be confirmed with a CHA, CA or bank. Never quote consulting fees; they are shared after a first call.' };

  var FAQ = [
    { q: 'What does Riishi do?', kw: 'what do does riishi who about work services help offer', a: 'Riishi turns operations into measurable growth. He has turned years of hands-on experience into expertise: identifying the real problem behind a business challenge and building the cost-effective solution it needs, across retail, food services, e-commerce, fulfillment, manufacturing and business services. He works on operations, supply chain, cash flow and business models, through <b>advisory</b>, <b>projects</b> and <b>fractional COO</b> roles.' },
    { q: 'Which industries?', kw: 'industry industries sector retail food qsr restaurant hotel hospitality ecommerce e-commerce manufacturing grocery cold chain education', a: 'Retail and food services, grocery and cold chain, e-commerce and fulfillment, hospitality purchasing, manufacturing and commercial operations, and business services. Many clients are founders preparing to scale.' },
    { q: 'Which countries?', kw: 'country countries india jamaica caribbean middle east uae dubai europe usa international abroad remote time zone timezone', a: 'Based in India (IST) with teams in the Caribbean (EST). DBBS Group operates across India and Jamaica. Most work is done remotely, with on-site visits where they add value, for clients in Asia, the Middle East, Europe and the Americas.' },
    { q: 'How can we work together?', kw: 'engagement engage work together model advise build run fractional coo project retainer health check', a: 'Three ways:<br><b>Advise</b>: an Operations Health Check or strategy session, with findings and a 90-day plan.<br><b>Build</b>: design and launch of a new model or process (fulfillment, distribution, cash flow, SOPs and controls).<br><b>Run</b>: ongoing leadership as a fractional COO, on agreed days each month.' },
    { q: 'What are the fees?', kw: 'fee fees price pricing cost charge rate how much budget quote payment', a: 'Fees are shared after a short first call, once the scope is clear. They depend on the type of engagement (advise, build or run) and its size.' },
    { q: 'What happens on the first call?', kw: 'first call meeting book booking calendly 30 minute start begin', a: 'A 30-minute conversation about where your business is today and what is holding it back. From there, the scope is agreed: a health check, a focused project or ongoing support. Choose <b>Prepare for a call</b> in the menu and Riishi will read your answers before you speak.' },
    { q: 'What is an Operations Health Check?', kw: 'health check checklist review audit diagnose diagnostic', a: 'A structured review of customers and revenue, processes and people, data and finance, and technology readiness. It gives you a clear list of what to fix before you grow. A free 10-question checklist is on the website.' },
    { q: 'What are the signature frameworks?', kw: 'framework frameworks method methodology approach control loop govern cash before cost', a: '<b>The Operations Control Loop</b>: standards, measures and corrective action for processes and controls.<br><b>Govern, Don’t Operate</b>: asset-light fulfillment, where the brand sets standards and partners run warehouses, couriers and returns.<br><b>Cash Before Cost</b>: business models designed to collect cash before costs are paid.' },
    { q: 'Is my information confidential?', kw: 'confidential confidentiality nda private privacy data secret client names', a: 'Yes. Client names are kept confidential on the website, and an NDA can be signed before detailed information is shared. Answers in this chat are sent only to Riishi, and only after you agree.' },
    { q: 'Can Riishi speak at our event?', kw: 'speak speaking speaker keynote talk event workshop panel podcast webinar college conference', a: 'Yes: keynotes, workshops and panels for founders, leadership teams, associations and colleges, in person or online. Topics include scaling operations, Cash Before Cost, asset-light fulfillment and human readiness in the AI era.' },
    { q: 'DBBS, Aafina or Garage?', kw: 'dbbs aafina garage futureyou skilligen company companies venture ventures ledgerpro ledger accounting erp book global', a: '<b>DBBS Group</b> (since January 2022): data processing, accounting, analytics and ERP/CRM services in India and Jamaica, including LedgerPro.<br><b>Aafina Technologies</b>: post-AI business models, FutureYou and Skilligen HDI, publishing, and <b>Aafina Global</b> (export sourcing from India).<br><b>Garage</b>: the white-label commerce platform where Riishi leads fulfillment.' },
    { q: 'What is The Operator\'s Toolkit?', kw: 'toolkit tool tools template templates excel dashboard sop playbook download buy product products shop store kit', a: 'Ready-to-use Excel control systems, SOP packs, playbooks and checklists, built from Riishi\'s operations work. Several tools are <b>free</b>. Paid tools show their price on the Toolkit page; choose <b>Request to buy</b> and you will get a payment link. The Toolkit is sold by Aafina Technologies and Consulting Services. <a href="toolkit.html">See the Toolkit</a>' },
    { q: 'Help with a first export order?', kw: 'export exports exporter exporting first order iec lut ad code icegate hs code fob cif incoterms letter credit lc ecgc shipment readiness overseas buyer', a: 'For Indian makers and traders preparing a first export order, the Toolkit has a free <b>Export Readiness Check</b> (25 questions, with your next three actions), the <b>First Export Order Control Kit</b> (price, payment risk, documents and profit) and the <b>Export Document Pack</b> (invoice, packing list, LC and buyer checks). They are general information, not legal, tax or customs advice: confirm rules with your CHA, CA or bank. <a href="playbook.html?item=f6">Get the free check</a>' },
    { q: 'Sourcing products from India?', kw: 'source sourcing import importer buy from india supplier suppliers uae gulf dubai middle east aafina global products catalogue', a: '<b>Aafina Global</b>, part of Aafina Technologies, sources and exports products from India for importers in the UAE and the Gulf. Send your requirement through <a href="https://aafinaglobal.com/?utm_source=riishikalawatia&amp;utm_medium=referral">aafinaglobal.com</a>, or choose <b>Prepare for a call</b> and pick "Exports & sourcing".' }
  ];

  var TOPICS = [
    { id: 'scale', label: 'Scaling a startup or SME' },
    { id: 'cash', label: 'Cash flow & business model' },
    { id: 'fulfil', label: 'E-commerce & fulfillment' },
    { id: 'ops', label: 'Operations, costs & controls' },
    { id: 'postai', label: 'Post-AI business model (Aafina)' },
    { id: 'dbbs', label: 'Accounting, data & ERP (DBBS)' },
    { id: 'hr', label: 'FutureYou & Skilligen HDI' },
    { id: 'export', label: 'Exports & sourcing (Aafina Global)' },
    { id: 'speak', label: 'Speaking or partnership' }
  ];

  // Topic-specific questions. type: one | many | text
  var Q = {
    scale: [
      { k: 'Team size', q: 'How many people work in the business today?', type: 'one', o: ['1–10', '11–50', '51–200', '200+'] },
      { k: 'What breaks first', q: 'As you grow, what is breaking first?', type: 'many', o: ['Orders & delivery', 'Cash', 'People & roles', 'Quality', 'Systems & data'] },
      { k: '12-month goal', q: 'Where do you want the business to be in 12 months?', type: 'text', ph: 'e.g. 3 new cities, double revenue, raise funding' }
    ],
    cash: [
      { k: 'Days to collect', q: 'Roughly how many days does it take to collect payment from customers?', type: 'one', o: ['Paid upfront', 'Under 15 days', '15–45 days', '45–90 days', '90+ days'] },
      { k: 'Stock held', q: 'How much stock do you usually hold?', type: 'one', o: ['No stock', 'Under 30 days', '30–60 days', '60+ days'] },
      { k: 'Sales channel', q: 'How do you sell today?', type: 'many', o: ['Distributors / dealers', 'Own stores', 'Online / D2C', 'B2B direct', 'Affiliates / agents'] }
    ],
    fulfil: [
      { k: 'Channels', q: 'Which channels do you ship for?', type: 'many', o: ['Own website (D2C)', 'Marketplaces', 'B2B', 'International'] },
      { k: 'Monthly orders', q: 'About how many orders a month?', type: 'one', o: ['Under 500', '500–5,000', '5,000–50,000', '50,000+'] },
      { k: 'Main pain', q: 'What hurts most today?', type: 'many', o: ['Late deliveries', 'Returns / RTO', 'Stock accuracy', 'Shipping cost', 'No warehouse yet'] }
    ],
    ops: [
      { k: 'Area', q: 'Which part of the business is affected?', type: 'many', o: ['Stores / outlets', 'Warehouse', 'Production', 'Purchasing', 'Back office'] },
      { k: 'Symptom', q: 'What are you seeing?', type: 'many', o: ['Costs rising', 'Delays', 'Errors / rework', 'Stock or cash losses', 'Unclear numbers'] },
      { k: 'How measured', q: 'How do you measure it today?', type: 'text', ph: 'e.g. monthly P&L, stock count, no measure yet' }
    ],
    postai: [
      { k: 'Current model', q: 'How does your business make money today?', type: 'one', o: ['Distribution / trading', 'Retail', 'D2C / online', 'Services', 'Manufacturing'] },
      { k: 'What to change', q: 'What do you want the new model to improve?', type: 'many', o: ['Reach / new markets', 'Margins', 'Cash flow', 'Use of AI', 'Direct / affiliate sales'] },
      { k: 'Markets', q: 'Which markets are you in, or targeting?', type: 'text', ph: 'e.g. India, UAE, Caribbean' }
    ],
    dbbs: [
      { k: 'Services', q: 'Which services do you need?', type: 'many', o: ['Accounting & bookkeeping', 'Data processing', 'ERP / CRM', 'Analytics & reports', 'Compliance documents'] },
      { k: 'Current system', q: 'What do you use today?', type: 'text', ph: 'e.g. Tally, QuickBooks, Excel, Zoho' },
      { k: 'Volume', q: 'Roughly how many transactions or documents a month?', type: 'one', o: ['Under 500', '500–5,000', '5,000+', 'Not sure'] }
    ],
    hr: [
      { k: 'You are', q: 'Which best describes you?', type: 'one', o: ['School / college', 'Training institute', 'Employer', 'Individual', 'Partner / distributor'] },
      { k: 'Interest', q: 'What are you interested in?', type: 'many', o: ['Human Readiness Assessment', 'Licensing / partnership', 'Decision governance (HDI)', 'Workshop or talk'] },
      { k: 'Group size', q: 'How many learners or people would this involve?', type: 'one', o: ['Under 50', '50–500', '500+', 'Just me'] }
    ],
    export: [
      { k: 'You are', q: 'Which best describes you?', type: 'one', o: ['Importer sourcing from India', 'Indian maker or trader, first export', 'Already exporting', 'Other'] },
      { k: 'Products', q: 'Which products are you looking at?', type: 'text', ph: 'e.g. cotton towels, kitchenware, spices' },
      { k: 'Market and quantity', q: 'Which country, and roughly what quantity?', type: 'text', ph: 'e.g. UAE, one container a quarter' }
    ],
    speak: [
      { k: 'Request type', q: 'What would you like Riishi to do?', type: 'one', o: ['Keynote', 'Workshop', 'Panel / fireside chat', 'Podcast / webinar', 'Partnership'] },
      { k: 'Event / audience', q: 'Tell me about the event or the partnership.', type: 'text', ph: 'Event name, audience, expected size' },
      { k: 'Date', q: 'When is it planned?', type: 'text', ph: 'e.g. February 2027, flexible' }
    ]
  };

  var COMMON = [
    { k: 'Since when', q: 'How long has this been going on?', type: 'one', o: ['Just started', 'A few months', 'Over a year', 'Planning ahead'], skip: ['speak'] },
    { k: 'Already tried', q: 'What have you already tried?', type: 'text', ph: 'A sentence is enough. Type "nothing yet" if new.', skip: ['speak', 'hr'] },
    { k: 'Impact', q: 'What is it costing you right now?', type: 'many', o: ['Money', 'Time', 'Customers', 'Team morale', 'Growth on hold'], skip: ['speak', 'hr', 'dbbs'] },
    { k: 'Data available', q: 'What data could you share on the call?', type: 'many', o: ['Sales reports', 'Stock data', 'Accounts / P&L', 'Customer data', 'Not much yet'], skip: ['speak', 'hr'] },
    { k: 'Urgency', q: 'How urgent is this?', type: 'one', o: ['This month', 'Next 3 months', 'This year', 'Exploring'] },
    { k: 'Decision maker', q: 'Who decides on this?', type: 'one', o: ['Me', 'Me with partners', 'Board / management', 'Someone else'] }
  ];

  // The Problem Solving Engine method: classify the problem, pick the framework, list the evidence to prepare
  var REFLECT = {
    scale: { type: 'Growth & process problem', fw: 'The Operations Control Loop', focus: 'which processes, roles and controls need to be in place before your next stage of growth', prep: ['Current org chart and who owns what', 'Top 3 things that went wrong last month', 'Monthly sales and order volumes'] },
    cash: { type: 'Financial / cash-flow problem', fw: 'Cash Before Cost', focus: 'your cash cycle (collection days, stock days, supplier terms) and which business model would release cash faster', prep: ['Receivables ageing or list of unpaid invoices', 'Stock value and how fast it moves', 'Supplier payment terms'] },
    fulfil: { type: 'Fulfillment & logistics problem', fw: 'Govern, Don’t Operate', focus: 'your order flow from supplier to customer, partner options and the KPIs to track (on-time delivery, returns, stock accuracy)', prep: ['Last 3 months of orders by channel', 'Return / RTO rate and main reasons', 'Current courier and warehouse set-up'] },
    ops: { type: 'Process & control problem', fw: 'The Operations Control Loop', focus: 'where the transactions break, which controls are missing, and what the data shows about the exceptions', prep: ['A sample of the transactions involved (orders, invoices, transfers)', 'Any audit or stock-count results', 'Who approves what today'] },
    postai: { type: 'Strategic / business-model problem', fw: 'Cash Before Cost', focus: 'how your current model makes and collects money, and how a post-AI distribution model could change reach, margin and cash flow', prep: ['How revenue splits by channel', 'Margins per channel', 'Markets you want to enter'] },
    dbbs: { type: 'Data & back-office problem', fw: 'The Operations Control Loop', focus: 'your back-office volumes, current systems, and what can be outsourced or automated', prep: ['Systems in use', 'Monthly transaction volume', 'Current reporting pain points'] },
    hr: { type: 'Human readiness / capability need', fw: 'FutureYou & Skilligen HDI', focus: 'your learners or teams, and which FutureYou or Skilligen HDI programme fits', prep: ['Number of learners or staff', 'Current training programmes', 'Timeline and budget cycle'] },
    speak: { type: 'Speaking or partnership request', fw: 'Speaking topics', focus: 'your audience, the topic that fits best, and the format and date', prep: ['Event agenda or partnership outline', 'Audience profile and size', 'Date, location or online'] }
  };

  var state = { step: 'intro', profile: {}, topic: null, answers: [], queue: [], started: false };

  // ---------- UI ----------
  var launcher, panel, log, area;

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function scroll() { log.scrollTop = log.scrollHeight; }
  function show(m) { log.appendChild(m); if (m.offsetHeight > log.clientHeight - 90) { var prev = m.previousElementSibling; log.scrollTop = (prev || m).offsetTop - 8; } else scroll(); }

  function bot(html, delay) {
    return new Promise(function (res) {
      var typing = el('div', 'rc-msg rc-bot rc-typing', '<span></span><span></span><span></span>');
      log.appendChild(typing); scroll();
      setTimeout(function () { typing.remove(); show(el('div', 'rc-msg rc-bot', html)); res(); }, delay == null ? 550 : delay);
    });
  }
  function me(text) { log.appendChild(el('div', 'rc-msg rc-me', esc(text))); scroll(); }
  function clearArea() { area.innerHTML = ''; }

  function chips(options, multi, onDone) {
    clearArea();
    var wrap = el('div', 'rc-chips'); var picked = [];
    options.forEach(function (o) {
      var b = el('button', 'rc-chip', esc(o)); b.type = 'button';
      b.onclick = function () {
        if (!multi) { onDone([o]); return; }
        var i = picked.indexOf(o);
        if (i > -1) { picked.splice(i, 1); b.classList.remove('on'); } else { picked.push(o); b.classList.add('on'); }
        go.disabled = !picked.length;
      };
      wrap.appendChild(b);
    });
    area.appendChild(wrap);
    if (multi) {
      var go = el('button', 'rc-send', 'Continue'); go.type = 'button'; go.disabled = true;
      go.onclick = function () { onDone(picked.slice()); };
      area.appendChild(el('div', 'rc-hint', 'Choose all that apply'));
      area.appendChild(go);
    }
  }

  function textInput(ph, onDone, optional) {
    clearArea();
    var f = el('form', 'rc-text');
    var i = el('input'); i.type = 'text'; i.placeholder = ph || 'Type your answer'; i.maxLength = 400; i.setAttribute('aria-label', 'Your answer');
    var b = el('button', 'rc-send', 'Send'); b.type = 'submit';
    f.appendChild(i); f.appendChild(b);
    f.onsubmit = function (e) { e.preventDefault(); var v = i.value.trim(); if (!v && !optional) { i.focus(); return; } onDone(v || 'Skipped'); };
    area.appendChild(f); setTimeout(function () { i.focus(); }, 50);
  }

  // ---------- Flow ----------
  function start() {
    if (state.started) return; state.started = true;
    bot('Hello, I’m <b>Riishi’s assistant</b>. I can answer quick questions, or help you prepare for a call with Riishi.', 300)
      .then(function () { return bot('<span class="rc-small">I’m an automated assistant, not Riishi himself.</span>', 400); })
      .then(menu);
  }

  function menu(msg) {
    var p = msg ? bot(msg) : Promise.resolve();
    p.then(function () {
      clearArea();
      var wrap = el('div', 'rc-chips rc-menu');
      [['Prepare for a call', function () { me('Prepare for a call'); state.mode = 'brief'; bot('Great. A few short questions about your business, so Riishi can prepare. It takes about 3 minutes.').then(consent); }],
       ['Quick answers', function () { me('Quick answers'); faqList(); }],
       ['Ask a question', function () { me('Ask a question'); askFree(true); }]].forEach(function (x) {
        var b = el('button', 'rc-chip', x[0]); b.type = 'button'; b.onclick = x[1]; wrap.appendChild(b);
      });
      area.appendChild(wrap);
    });
  }

  function afterAnswer(again) {
    clearArea();
    var row = el('div', 'rc-actions rc-after');
    var a = el('button', 'rc-chip', again === 'faq' ? 'Another question' : 'Ask another'); a.type = 'button';
    a.onclick = function () { again === 'faq' ? faqList() : askFree(false); };
    var c = el('button', 'rc-chip rc-chip-go', 'Prepare for a call'); c.type = 'button';
    c.onclick = function () { me('Prepare for a call'); state.mode = 'brief'; bot('Great. A few short questions about your business, so Riishi can prepare. It takes about 3 minutes.').then(consent); };
    var m = el('button', 'rc-link', 'Menu'); m.type = 'button'; m.onclick = function () { menu(); };
    row.appendChild(a); row.appendChild(c); row.appendChild(m);
    area.appendChild(row);
  }

  function faqList() {
    bot('Pick a question:').then(function () {
      chips(FAQ.map(function (f) { return f.q; }), false, function (v) {
        var f = FAQ.filter(function (x) { return x.q === v[0]; })[0];
        me(f.q); (state.questions = state.questions || []).push(f.q);
        if (window.gtag) gtag('event', 'assistant_faq', { question: f.q });
        bot(f.a, 650).then(function () { afterAnswer('faq'); });
      });
    });
  }

  var STOP = ' you your with work works what does the and for are can how who which this that have has from about there their will would could should riishi please tell know want need ';
  function bestFaq(text) {
    var words = text.toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter(function (w) { return w.length > 2 && STOP.indexOf(' ' + w + ' ') < 0; });
    var scored = FAQ.map(function (f) {
      var kws = f.kw.split(' '), sc = 0;
      words.forEach(function (w) { if (kws.some(function (k) { return k === w || (k.length > 3 && w.length > 3 && (w.indexOf(k) === 0 || k.indexOf(w) === 0)); })) sc++; });
      return { f: f, sc: sc };
    }).filter(function (x) { return x.sc > 0; }).sort(function (x, y) { return y.sc - x.sc; });
    return scored.slice(0, 2).map(function (x) { return x.f; });
  }

  function fmt(t) { return esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>'); }

  function localAnswer(text, why) {
    var fs = bestFaq(text), pre = why ? '<span class="rc-small">' + why + '</span><br>' : '';
    if (fs.length) return bot(pre + fs.map(function (f) { return '<b>' + esc(f.q) + '</b><br>' + f.a; }).join('<br><br>') + '<br><br><span class="rc-small">For anything more specific, choose <b>Prepare for a call</b>.</span>', 650);
    return bot(pre + 'That’s a good one for Riishi himself. Choose <b>Prepare for a call</b> and he’ll come ready to answer it.', 650);
  }

  function askFree(first) {
    var go = function () {
      clearArea();
      textInput('Type your question', function (v) {
        me(v); (state.questions = state.questions || []).push(v);
        state.asked = (state.asked || 0) + 1;
        state.qa = state.qa || [];
        if (window.gtag) gtag('event', 'assistant_question', { ai: AI_ENDPOINT ? 'yes' : 'no' });
        if (!AI_ENDPOINT) { localAnswer(v).then(function () { afterAnswer('ask'); }); return; }
        if (state.asked > AI_LIMIT) { localAnswer(v, 'You’ve reached the question limit for this visit.').then(function () { afterAnswer('ask'); }); return; }
        var typing = el('div', 'rc-msg rc-bot rc-typing', '<span></span><span></span><span></span>'); log.appendChild(typing); scroll();
        var ctl = window.AbortController ? new AbortController() : null; var tm = setTimeout(function () { if (ctl) ctl.abort(); }, 35000);
        fetch(AI_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: v, history: [SITE_NOTES].concat(state.qa.slice(-4)) }), signal: ctl ? ctl.signal : undefined })
          .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
          .then(function (d) {
            clearTimeout(tm); typing.remove();
            if (!d || !d.answer) throw new Error('empty');
            state.qa.push({ q: v, a: d.answer });
            show(el('div', 'rc-msg rc-bot', fmt(d.answer) + '<span class="rc-ai">AI answer · may contain mistakes</span>'));
            afterAnswer('ask');
          })
          .catch(function () { clearTimeout(tm); typing.remove(); localAnswer(v).then(function () { afterAnswer('ask'); }); });
      }, false);
    };
    if (first) bot(AI_ENDPOINT ? 'Ask me anything about Riishi’s work, experience or how engagements run.' : 'Ask me anything about Riishi’s work. I’ll find the closest answer.').then(go); else go();
  }

  function consent() {
    clearArea();
    var lab = el('label', 'rc-consent');
    var c = el('input'); c.type = 'checkbox';
    lab.appendChild(c);
    lab.appendChild(document.createTextNode(' I agree that my answers are sent to Riishi to prepare for our call. '));
    var a = el('a', null, 'Privacy'); a.href = 'privacy.html'; a.target = '_blank'; lab.appendChild(a);
    var b = el('button', 'rc-send', 'Start'); b.type = 'button'; b.disabled = true;
    c.onchange = function () { b.disabled = !c.checked; };
    b.onclick = function () { me('Let’s start'); state.profile.consent = 'Yes, ' + new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC'; askProfile(); };
    area.appendChild(lab); area.appendChild(b);
  }

  function askProfile() {
    bot('First, a few details about you.').then(function () {
      clearArea();
      var f = el('form', 'rc-form');
      var fields = [['name', 'Your name', 'text', true], ['email', 'Email', 'email', true], ['company', 'Company or organisation', 'text', false], ['country', 'Country', 'text', true], ['phone', 'Phone / WhatsApp (optional)', 'tel', false]];
      fields.forEach(function (x) {
        var i = el('input'); i.name = x[0]; i.type = x[2]; i.placeholder = x[1]; i.required = x[3]; i.setAttribute('aria-label', x[1]);
        f.appendChild(i);
      });
      var b = el('button', 'rc-send', 'Continue'); b.type = 'submit'; f.appendChild(b);
      f.onsubmit = function (e) {
        e.preventDefault();
        if (!f.checkValidity()) { f.reportValidity(); return; }
        ['name', 'email', 'company', 'country', 'phone'].forEach(function (k) { state.profile[k] = f.querySelector('[name="' + k + '"]').value.trim(); });
        me(state.profile.name + (state.profile.company ? ', ' + state.profile.company : '') + ' · ' + state.profile.country);
        askTopic();
      };
      area.appendChild(f);
    });
  }

  function askTopic(pre) {
    var first = state.profile.name.split(' ')[0];
    bot('Thanks, ' + esc(first) + '. What would you like to discuss with Riishi?').then(function () {
      chips(TOPICS.map(function (t) { return t.label; }), false, function (v) {
        me(v[0]);
        var t = TOPICS.filter(function (x) { return x.label === v[0]; })[0];
        state.topic = t;
        state.queue = Q[t.id].concat(COMMON.filter(function (c) { return !(c.skip || []).includes(t.id); }));
        next();
      });
    });
  }

  function next() {
    var q = state.queue.shift();
    if (!q) { reflect(); return; }
    bot(esc(q.q)).then(function () {
      var done = function (v) {
        var ans = Array.isArray(v) ? v.join(', ') : v;
        me(ans); state.answers.push({ k: q.k, q: q.q, a: ans }); next();
      };
      if (q.type === 'text') textInput(q.ph, done, false); else chips(q.o, q.type === 'many', done);
    });
  }

  function reflect() {
    var r = REFLECT[state.topic.id];
    bot('Thank you, that’s very helpful. Here is how I’d summarise it:')
      .then(function () { return bot('<div class="rc-card"><span>Problem type</span><b>' + esc(r.type) + '</b><span>Framework Riishi will likely use</span><b>' + esc(r.fw) + '</b><span>On the call</span><p>Riishi will likely look at ' + esc(r.focus) + '.</p></div>', 700); })
      .then(function () { return bot('If you have them handy, these will make the call more useful:<ul class="rc-prep">' + r.prep.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>', 600); })
      .then(function () { return bot('Anything else Riishi should know before the call?'); })
      .then(function () {
        textInput('Optional. Press Send to skip.', function (v) {
          me(v); state.answers.push({ k: 'Anything else', q: 'Anything else', a: v }); finish();
        }, true);
      });
  }


  // Private call plan for Riishi (never shown to the visitor): diagnose, show direction, hold back the full solution, close on a scoped proposal.
  var PLAN = {
    scale: { goal: 'Agree a paid Operations Health Check that maps what must change before the next growth stage.',
      ask: ['Walk me through what happened the last time something broke as you grew. Who noticed, and how was it fixed?', 'Which decisions still need the founder every day?', 'Which numbers do you look at weekly, and which ones do you not trust?', 'What has to be true in 12 months for this year to count as a success?'],
      explore: ['Stage gaps: which roles, processes and controls are missing for the next stage (1-10, 10-100, 100+)', 'Founder dependency: where decisions bottleneck, and what can be delegated with controls', 'Operating rhythm: the 5-7 KPIs and review cadence the business is missing'],
      hold: ['The full org design and role charts', 'SOP and KPI templates', 'The step-by-step scaling roadmap'],
      offer: 'Advise: Operations Health Check (2-4 weeks) with findings and a 90-day action plan; option to continue as Run (fractional COO).' },
    cash: { goal: 'Agree a paid Cash Flow Business Model Review.',
      ask: ['How many days from paying a supplier to collecting from the customer, roughly?', 'Which customers or channels pay slowest, and why do you keep them?', 'Where is cash stuck today: stock, receivables or advances?', 'If cash was not a constraint, what would you do in the next 6 months?'],
      explore: ['Cash cycle: collection days + stock days - supplier days, and which lever moves fastest', 'Channel economics: which channels consume cash and which release it', 'Model shift: where a Cash Before Cost model (advance, subscription, direct or affiliate) could fit'],
      hold: ['The redesigned business model itself', 'Specific credit terms and pricing changes', 'The cash flow model and calculations'],
      offer: 'Advise: Cash Flow Business Model Review (cash cycle diagnosis + post-AI redesign options); then Build: roll-out of the chosen model.' },
    fulfil: { goal: 'Agree a paid fulfillment diagnostic or a network design project.',
      ask: ['Walk me through one order from payment to delivery. Where does it wait?', 'What is your RTO and return rate by channel and by courier?', 'Who owns delivery performance today, and how is it reviewed?', 'What are you paying per order, all in?'],
      explore: ['Order flow leakage: where delays and RTO are created (address quality, COD, courier allocation, packing)', 'Govern, Don’t Operate: which steps the brand should keep and which partners should run against SLAs', 'KPI and SLA set: on-time delivery, RTO, stock accuracy, cost per order'],
      hold: ['The full network and partner design', 'Partner and courier recommendations by name', 'SLA documents and the KPI dashboard'],
      offer: 'Advise: Fulfillment Health Check; then Build: Govern, Don’t Operate network design (blueprint, partners, SLAs, launch plan).' },
    ops: { goal: 'Agree a paid Operations Health Check or a focused controls project.',
      ask: ['When did you first notice the problem, and what changed around then?', 'Show me one transaction where it goes wrong. Where does it break?', 'Who approves what today, and where are approvals skipped?', 'How much do you think this is costing per month?'],
      explore: ['Control points: where standards, checks and approvals are missing', 'Exceptions: what the data shows about where losses or delays concentrate', 'Operations Control Loop: standard, measure, exception, correction'],
      hold: ['The full SOP and control design', 'Audit scorecards and checklists', 'The root-cause analysis itself'],
      offer: 'Advise: Operations Health Check focused on the affected area; then Build: SOPs, controls and KPI roll-out.' },
    postai: { goal: 'Agree a paid business model strategy session or redesign project (Aafina).',
      ask: ['How does a customer find you today, and what does it cost to win one?', 'Which channel makes the best margin, and which the most volume?', 'Which markets do you want to be in within 2 years?', 'What have you tried with AI or direct/affiliate selling so far?'],
      explore: ['Current model: how revenue is created, collected and shared across channels', 'Post-AI distribution: where direct, affiliate or network models could widen reach and improve cash', 'Market entry: which markets fit, and the partner model to enter them'],
      hold: ['The new business model design', 'Commission and partner structures', 'The market entry plan'],
      offer: 'Advise: strategy session with a model options paper; then Build (through Aafina): model design and launch.' },
    dbbs: { goal: 'Agree a DBBS service scope (pilot or monthly service).',
      ask: ['Which reports do you need every month, and how long do they take today?', 'What breaks at month-end or year-end?', 'How many transactions or documents per month, and in how many systems?', 'Who in your team handles this today?'],
      explore: ['Volume and systems: what can be outsourced or automated', 'Reporting: the 3-5 reports management actually needs', 'Compliance documents: where LedgerPro fits'],
      hold: ['The full process redesign', 'System configuration details', 'Pricing until scope is confirmed'],
      offer: 'Build/Run through DBBS: a 1-month pilot, then a monthly service with agreed volumes and reports.' },
    hr: { goal: 'Agree a FutureYou / Skilligen HDI pilot or partnership discussion.',
      ask: ['Who are the learners or teams, and what decisions or skills worry you most?', 'What training do they get today, and how is it measured?', 'What would success look like after one term or quarter?', 'Who else needs to approve a pilot?'],
      explore: ['Readiness gaps: which human readiness areas matter most for this group', 'Programme fit: assessment, licensing or decision governance (HDI)', 'Pilot design: group size, timeline and success measures'],
      hold: ['The full programme design', 'Licensing terms', 'Assessment content'],
      offer: 'Pilot with a defined group and success measures; then licensing or partnership terms.' },
    speak: { goal: 'Confirm the talk, format and terms.',
      ask: ['Who is in the audience, and what should they do differently after the session?', 'How long is the slot, and is there Q&A?', 'Who else is speaking, and what is the event theme?', 'Is this paid, and is travel covered?'],
      explore: ['Topic fit: which of the four talks fits the audience best', 'Format: keynote, workshop or panel', 'Follow-on: workshop or advisory for attendees'],
      hold: ['The full talk content before confirmation'],
      offer: 'Confirm the talk, then send speaking terms; offer a follow-on workshop.' }
  };

  function callPlan() {
    var t = state.topic.id, P = PLAN[t], L = [];
    var get = function (k) { return (state.answers.filter(function (x) { return x.k === k; })[0] || {}).a || ''; };
    L.push('CALL PLAN FOR RIISHI (private, not shown to the visitor)');
    L.push('Goal of the call: ' + P.goal);
    L.push('');
    L.push('1. Open (2 min)');
    L.push('- Thank them, confirm 30 minutes, and play back the brief: "' + state.topic.label + '"' + (get('Since when') ? ', going on: ' + get('Since when') : '') + (get('Impact') ? ', costing: ' + get('Impact') : '') + '.');
    L.push('');
    L.push('2. Diagnose (12 min): let them talk');
    P.ask.forEach(function (x) { L.push('- ' + x); });
    if (get('Already tried')) L.push('- Ask why "' + get('Already tried') + '" did not solve it.');
    L.push('');
    L.push('3. Show direction, not the solution (8 min)');
    L.push('- Areas to explore with them:');
    P.explore.forEach(function (x) { L.push('  - ' + x); });
    L.push('- Share one or two observations from similar engagements (no client names).');
    L.push('- Hold back for the paid engagement:');
    P.hold.forEach(function (x) { L.push('  - ' + x); });
    L.push('');
    L.push('4. Close (5 min)');
    L.push('- Recommended engagement: ' + P.offer);
    L.push('- Next step: "I will send a short proposal with scope, timeline and fees within 48 hours."');
    L.push('- Ask for the data to review in the proposal stage.');
    L.push('');
    L.push('5. Qualification');
    L.push('- Urgency: ' + (get('Urgency') || 'ask'));
    L.push('- Decision maker: ' + (get('Decision maker') || 'ask'));
    L.push('- Budget: ask "Have you set aside a budget for this?"');
    L.push('- Fees: to be finalised by Riishi after the call.');
    return L.join('\n');
  }

  function brief() {
    var p = state.profile, r = REFLECT[state.topic.id], L = [];
    L.push('PRE-CALL BRIEF – riishikalawatia.com assistant');
    L.push('');
    L.push('Name: ' + p.name); L.push('Email: ' + p.email);
    if (p.company) L.push('Company: ' + p.company);
    L.push('Country: ' + p.country);
    if (p.phone) L.push('Phone: ' + p.phone);
    L.push('Topic: ' + state.topic.label);
    L.push('');
    L.push('Problem type: ' + r.type);
    L.push('Suggested framework: ' + r.fw);
    L.push('');
    L.push('ANSWERS');
    state.answers.forEach(function (x) { L.push('- ' + x.k + ': ' + x.a); });
    L.push('');
    L.push('PREPARE FOR THE CALL');
    L.push('- Focus: ' + r.focus);
    r.prep.forEach(function (x) { L.push('- Ask for: ' + x); });
    var urg = (state.answers.filter(function (x) { return x.k === 'Urgency'; })[0] || {}).a;
    if (urg) L.push('- Urgency: ' + urg);
    if (state.questions && state.questions.length) { L.push(''); L.push('QUESTIONS ASKED IN THE CHAT'); state.questions.forEach(function (x) { L.push('- ' + x); }); }
    L.push('');
    L.push('Consent: ' + p.consent);
    return L.join('\n');
  }

  function finish() {
    var text = brief();
    state.briefText = text;
    if (window.gtag) gtag('event', 'generate_lead', { method: 'pre_call_assistant', topic: state.topic.label });
    var send = function (subject, message) {
      if (!SEND_ENDPOINT) return;
      var d = new FormData(); d.append('email', state.profile.email); d.append('name', state.profile.name); d.append('_subject', subject); d.append('message', message);
      var w = new FormData(); w.append('access_key', W3F_KEY); w.append('email', state.profile.email); w.append('name', state.profile.name); w.append('subject', subject); w.append('from_name', 'riishikalawatia.com'); w.append('message', message);
      fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Accept': 'application/json' }, body: w, keepalive: true })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.success) throw 0; }); })
        .catch(function () { fetch(SEND_ENDPOINT, { method: 'POST', headers: { 'Accept': 'application/json' }, body: d, keepalive: true }).catch(function () {}); });
    };
    send('Pre-call brief: ' + state.profile.name + ' – ' + state.topic.label, text + '\n\n' + callPlan());
    if (AI_ENDPOINT) {
      // Tailored talk track from the AI. Only the topic and answers are sent (no name, email or phone).
      fetch(AI_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
        body: JSON.stringify({ mode: 'callplan', topic: state.topic.label, problem: REFLECT[state.topic.id].type, framework: REFLECT[state.topic.id].fw, country: state.profile.country, answers: state.answers.map(function (x) { return x.k + ': ' + x.a; }), questions: state.questions || [] }) })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) { if (d && d.answer) send('Call plan (AI): ' + state.profile.name + ' – ' + state.topic.label, 'TAILORED CALL PLAN – suggested by AI, review before the call\n\n' + d.answer + '\n\n---\nBrief summary\n' + text); })
        .catch(function () {});
    }
    bot('All done. Riishi will read this before your call.').then(function () {
      clearArea();
      var row = el('div', 'rc-actions');
      var book = el('a', 'rc-send', 'Book a call with Riishi');
      if (BOOKING_URL) { book.href = BOOKING_URL + '?name=' + encodeURIComponent(state.profile.name) + '&email=' + encodeURIComponent(state.profile.email) + '&a1=' + encodeURIComponent('Topic: ' + state.topic.label + ' (pre-call chat completed)'); book.target = '_blank'; book.rel = 'noopener'; }
      else { book.href = '#enquiry'; book.onclick = function () { close(); }; }
      var wa = el('a', 'rc-ghost', 'Continue on WhatsApp');
      wa.href = 'https://wa.me/918951409744?text=' + encodeURIComponent('Hi Riishi, I just completed the pre-call chat on your website (' + state.topic.label + '). ' + state.profile.name);
      wa.target = '_blank'; wa.rel = 'noopener';
      var see = el('button', 'rc-link', 'See your summary'); see.type = 'button';
      see.onclick = function () { log.appendChild(el('pre', 'rc-brief', esc(text))); scroll(); see.remove(); };
      row.appendChild(book); row.appendChild(wa); row.appendChild(see);
      area.appendChild(row);
    });
  }

  // ---------- Build ----------
  function open() { panel.classList.add('open'); launcher.setAttribute('aria-expanded', 'true'); start(); }
  function close() { panel.classList.remove('open'); launcher.setAttribute('aria-expanded', 'false'); }

  function build() {
    launcher = el('button', 'rc-launch', '<span class="rc-av">R</span><span class="rc-lt"><b>Ask Riishi’s assistant</b><small>Prepare for a call</small></span>');
    launcher.type = 'button'; launcher.setAttribute('aria-expanded', 'false'); launcher.setAttribute('aria-controls', 'rc-panel');
    launcher.onclick = function () { panel.classList.contains('open') ? close() : open(); };

    panel = el('section', 'rc-panel'); panel.id = 'rc-panel'; panel.setAttribute('aria-label', 'Riishi’s assistant');
    var head = el('div', 'rc-head', '<span class="rc-av">R</span><div><b>Riishi’s assistant</b><small>Automated · Riishi reads every chat</small></div>');
    var x = el('button', 'rc-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Close chat'); x.onclick = close; head.appendChild(x);
    log = el('div', 'rc-log'); log.setAttribute('aria-live', 'polite');
    area = el('div', 'rc-area');
    panel.appendChild(head); panel.appendChild(log); panel.appendChild(area);
    document.body.appendChild(panel); document.body.appendChild(launcher);

    document.querySelectorAll('[data-open-chat]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); open(); }); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
  window.RiishiChat = { open: open, state: state };
})();
