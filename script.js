/* =====================================================================
   Kopano Cyberpath — script.js  (vanilla JS, no libraries)
   Modules: theme · loader · navigation · scroll effects · reveal · counters ·
            parallax & tilt · programme timeline · core-programs carousel ·
            curriculum levels · skills teams · forms · avatars
   Every module exits quietly if its markup is missing.
   ===================================================================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

/* ---------- Theme (light / dark) ---------- */
(function () {
  const root = document.documentElement, btn = $("#themeToggle"), KEY = "kopano-theme";
  function apply(t, save) {
    root.classList.add("theme-anim"); root.dataset.theme = t; setTimeout(() => root.classList.remove("theme-anim"), 420);
    if (save) { try { localStorage.setItem(KEY, t); } catch (e) {} }
    if (btn) { btn.setAttribute("aria-pressed", String(t === "light")); btn.setAttribute("aria-label", t === "light" ? "Switch to dark theme" : "Switch to light theme"); }
    const m = $('meta[name="theme-color"]'); if (m) m.content = t === "light" ? "#F6F9FD" : "#071226";
  }
  apply(root.dataset.theme || "dark", false);
  btn && btn.addEventListener("click", () => apply(root.dataset.theme === "light" ? "dark" : "light", true));
  matchMedia("(prefers-color-scheme: light)").addEventListener("change", (e) => { let s = null; try { s = localStorage.getItem(KEY); } catch (x) {} if (!s) apply(e.matches ? "light" : "dark", false); });
})();

/* ---------- Page loader ---------- */
(function () {
  const l = $("#loader"); if (!l) return;
  const done = () => { l.classList.add("done"); setTimeout(() => l.remove(), 700); };
  if (document.readyState === "complete") setTimeout(done, 250); else addEventListener("load", () => setTimeout(done, 250));
  setTimeout(done, 2200);
})();

/* ---------- Navigation: pill bar, hide on scroll down / show on scroll up, mobile panel, scroll-spy ---------- */
(function () {
  const nav = $("#nav"), burger = $("#burger"), links = $("#links");
  let lastY = scrollY;
  const setOpen = (o) => {
    links.classList.toggle("open", o); nav.classList.toggle("open", o); burger.setAttribute("aria-expanded", String(o));
    burger.setAttribute("aria-label", o ? "Close menu" : "Open menu"); document.body.style.overflow = o ? "hidden" : "";
  };
  burger.addEventListener("click", () => setOpen(!links.classList.contains("open")));
  $$("a", links).forEach((a) => a.addEventListener("click", () => setOpen(false)));
  addEventListener("keydown", (e) => { if (e.key === "Escape" && links.classList.contains("open")) { setOpen(false); burger.focus(); } });
  matchMedia("(min-width: 901px)").addEventListener("change", () => setOpen(false));
  addEventListener("scroll", () => {
    const y = scrollY; nav.classList.toggle("scrolled", y > 24);
    if (!links.classList.contains("open")) { if (y > 280 && y > lastY + 6) nav.classList.add("hide"); else if (y < lastY - 6 || y < 280) nav.classList.remove("hide"); }
    lastY = y;
  }, { passive: true });
  // keep the bar visible while keyboard focus is inside it
  nav.addEventListener("focusin", () => nav.classList.remove("hide"));
  const map = { mission: "mission", partners: "partners", programs: "programs", "curriculum-levels": "programs", "skills-teams": "programs", team: "team", contact: "contact" };
  const io = new IntersectionObserver((es) => es.forEach((en) => {
    if (!en.isIntersecting) return;
    $$("a[href^='#']", links).forEach((a) => a.toggleAttribute("aria-current", a.getAttribute("href") === "#" + map[en.target.id]));
  }), { rootMargin: "-45% 0px -50% 0px" });
  Object.keys(map).forEach((id) => { const el = document.getElementById(id); el && io.observe(el); });
})();

/* ---------- Scroll progress bar ---------- */
(function () {
  const bar = $(".progress"); let t = false;
  const upd = () => { const h = document.documentElement.scrollHeight - innerHeight; bar.style.transform = "scaleX(" + (h > 0 ? clamp(scrollY / h, 0, 1) : 0) + ")"; t = false; };
  addEventListener("scroll", () => { if (!t) { t = true; requestAnimationFrame(upd); } }, { passive: true }); upd();
})();

/* ---------- Reveal on scroll (data-reveal="up|left|right|zoom") ---------- */
function initReveal() {
  const els = $$("[data-reveal]:not(.in)");
  if (reduce || !("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
  const io = new IntersectionObserver((es, o) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); o.unobserve(en.target); } }), { threshold: 0.14, rootMargin: "0px 0px -6% 0px" });
  els.forEach((e) => io.observe(e));
}

/* ---------- Count-up for the hero figures (keeps the original text, e.g. "12–25", "24mo") ---------- */
(function () {
  const els = $$("[data-count]"); if (!els.length || reduce) return;
  const run = (el) => {
    const final = el.dataset.count, parts = final.split(/(\d+)/), t0 = performance.now(), D = 1500;
    const tick = (now) => {
      const p = clamp((now - t0) / D, 0, 1), e = 1 - Math.pow(1 - p, 4);
      el.textContent = parts.map((s) => (/^\d+$/.test(s) ? Math.round(+s * e) : s)).join("");
      if (p < 1) requestAnimationFrame(tick); else el.textContent = final;
    };
    requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver((es, o) => es.forEach((en) => { if (en.isIntersecting) { run(en.target); o.unobserve(en.target); } }), { threshold: .6 });
  els.forEach((e) => { e.textContent = e.dataset.count.replace(/\d+/g, "0"); io.observe(e); });
})();

/* ---------- Parallax (hero) + 3D tilt on cards ---------- */
(function () {
  if (reduce) return;
  const art = $("[data-parallax-scene]"), blobs = $$(".blob");
  if (art) {
    const chips = $$(".chip", art);
    art.addEventListener("pointermove", (e) => {
      const r = art.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      chips.forEach((c) => { const d = +c.dataset.depth || 10; c.style.transform = `translate3d(${x * d}px, ${y * d}px, 0)`; });
      $(".scene", art).style.transform = `translate3d(${x * -8}px, ${y * -6}px, 0)`;
    });
    art.addEventListener("pointerleave", () => { chips.forEach((c) => (c.style.transform = "")); $(".scene", art).style.transform = ""; });
  }
  let t = false;
  addEventListener("scroll", () => { if (t) return; t = true; requestAnimationFrame(() => { const y = scrollY; if (y < innerHeight * 1.4) { if (art) art.style.translate = `0 ${y * -.05}px`; blobs.forEach((b, i) => (b.style.translate = `0 ${y * (i ? -.12 : .12)}px`)); } t = false; }); }, { passive: true });
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    $$("[data-tilt]").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        if (!el.classList.contains("in")) return;
        const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        el.style.transition = "transform .12s linear"; el.style.transform = `perspective(900px) rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg) translateY(-4px)`;
      });
      el.addEventListener("pointerleave", () => { el.style.transition = ""; el.style.transform = ""; });
    });
  }
})();

/* ---------- Programme timeline: the line fills as you scroll ---------- */
(function () {
  const path = $("#path"), fill = $("#pathFill"); if (!path || !fill) return; let t = false;
  const upd = () => { const r = path.getBoundingClientRect(), p = clamp((innerHeight * .62 - r.top) / r.height, 0, 1); fill.style.transform = `scaleY(${p})`; t = false; };
  addEventListener("scroll", () => { if (!t) { t = true; requestAnimationFrame(upd); } }, { passive: true }); addEventListener("resize", upd); upd();
})();

/* ---------- Core programs carousel: buttons, drag, progress ---------- */
(function () {
  const track = $("#coreTrack"); if (!track) return;
  const prev = $("#corePrev"), next = $("#coreNext"), bar = $("#coreBar");
  const step = () => (track.firstElementChild ? track.firstElementChild.getBoundingClientRect().width + 20 : 300);
  prev.addEventListener("click", () => track.scrollBy({ left: -step(), behavior: reduce ? "auto" : "smooth" }));
  next.addEventListener("click", () => track.scrollBy({ left: step(), behavior: reduce ? "auto" : "smooth" }));
  const upd = () => { const m = track.scrollWidth - track.clientWidth, p = m > 0 ? track.scrollLeft / m : 0; bar.style.transform = `translateX(${p * 400}%)`; prev.disabled = p < .01; next.disabled = p > .99; prev.style.opacity = prev.disabled ? .4 : 1; next.style.opacity = next.disabled ? .4 : 1; };
  track.addEventListener("scroll", upd, { passive: true }); addEventListener("resize", upd); upd();
  let down = false, sx = 0, sl = 0, moved = false;
  track.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") return; down = true; moved = false; sx = e.clientX; sl = track.scrollLeft; });
  addEventListener("pointermove", (e) => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) { moved = true; track.classList.add("drag"); } track.scrollLeft = sl - dx; });
  addEventListener("pointerup", () => { if (!down) return; down = false; track.classList.remove("drag"); });
})();

/* ================= Curriculum data (unchanged from the original site) ================= */
const levels=[
{id:'entry',tag:'THE CURRICULUM · ENTRY LEVEL',title:'Four phases. One path from first login to first job.',blurb:'For learners with no prior experience. Delivered in person at orphanages and community centres, hybrid where connectivity allows, and via mobile labs in remote areas.',phases:[
['Digital Literacy & Basic Tech','Computers, internet, safe browsing, file management built on Khan Academy, Code.org, and Scratch.','Build confidence and foundational skills.',['Networking','Cisco','Linux','Web Design','IoT']],
['Cybersecurity 101','Phishing, passwords, malware, digital footprints, and privacy taught through simulations, games, and real-world scenarios using NIST and OWASP awareness modules.','Recognise and resist real threats.',['Network Security','Firewalls','Policies']],
['Coding & Tech Skills','Python, HTML/CSS, and core logic in VS Code, GitHub, and Jupyter applied to personal websites, games, and mini apps.','Ship a first real project.',['Python','OOP','Git / GitHub','Web Dev']],
['Career & Digital Citizenship','Resume writing, presentation skills, ethical tech, and mentorship with optional internships alongside university partners.','Walk out with a next step.',['Project Management','Data Analysis']]],ai:[
['Data Basics & Spreadsheets','Collect, clean and chart simple data in spreadsheets, and learn what data is and why it matters.','Make sense of numbers.',['Data Analysis','Databases']],
['Meet AI','What AI is, how machines learn, and hands-on demos with beginner-friendly tools, including bias and ethics.','Understand how machines learn.',['AI / ML']],
['Python for Data','Python basics, lists and loops, then charts from a real dataset in Jupyter.','Analyse your first dataset.',['Python','Data Science']],
['Your First Mini Model','Train a tiny classifier (KNN) on a simple dataset and present the results to your group.','Teach a computer something.',['KNN','Project Management']]],
web:[
['How the Web Works','Browsers, servers, links and URLs, with a first page built in HTML.','Build your first web page.',['Web Design','Networking']],
['HTML & CSS Styling','Layouts, colours, fonts and responsive design for phones and desktops.','Make it look good.',['Web Design','Web Dev']],
['Logic & Git','Variables, conditions and loops in Python, and saving work with Git and GitHub.','Think like a programmer.',['Python','OOP','Git / GitHub']],
['Launch a Personal Site','Publish a personal website or mini app and present it to peers.','Ship it online.',['Web Dev','Git / GitHub']]]},
{id:'intermediate',tag:'THE CURRICULUM · INTERMEDIATE',title:'Four phases. From curious user to capable builder.',blurb:'For learners who finished the entry track or already know the basics. Hands-on labs and guided practice, with real tools in safe, isolated environments.',phases:[
['Networks & Systems Fundamentals','How data moves: IP addressing, DNS, ports, and protocols. Learn the Linux command line and inspect real traffic with Wireshark. Get started with cloud on Azure.','Understand how the internet really works.',['Network Infrastructure','Linux','Cloud','Azure']],
['Python for Security','Automate everyday tasks with scripts, parse logs, work with APIs, and learn the OWASP Top 10 through small secure-coding exercises. Train simple models (SVM, KNN, Naive Bayes) to flag phishing.','Write tools that save time.',['Python','Bash','Flask','FastAPI','AI / ML','SVM','KNN','Naive Bayes']],
['Defensive Security','Log analysis, SIEM basics, vulnerability scanning, system hardening, and a step-by-step incident response playbook.','Spot, triage, and respond to incidents.',['Vulnerability Assessment','SOC Operations','Incident Response','Active Directory & IAM']],
['CTFs & Portfolio','Weekly capture-the-flag challenges, a home lab build, a public portfolio of web and Android projects, and CompTIA Security+ exam preparation.','Prove your skills in public.',['Next.js','PHP & MySQL','Databases','MySQL','Java','Android']]],ai:[
['Statistics & Data Analysis','Pandas, visualisation and statistics to explore real datasets and find patterns.','Find the story in data.',['Data Analysis','Python']],
['Machine Learning Foundations','Classic algorithms with scikit-learn: SVM, KNN and Naive Bayes, plus model evaluation.','Build and test models.',['AI / ML','SVM','KNN','Naive Bayes']],
['Databases & SQL','Design schemas and write queries on MySQL and PostgreSQL, then connect them to Python.','Store and query data.',['Databases','MySQL','PostgreSQL']],
['Applied Data Project','Clean data, train a model and present findings in a notebook-based portfolio project.','Publish a data project.',['Data Science','Git / GitHub']]],
web:[
['Front-End Foundations','Responsive layouts, JavaScript basics and building interfaces with Next.js.','Build interactive pages.',['Web Dev','Next.js','Web Design']],
['Back-End with Python','Build APIs and server logic with Flask and FastAPI, backed by a database.','Power a site with an API.',['Python','Flask','FastAPI','MySQL']],
['Mobile & Java','Object-oriented programming in Java and a first Android app.','Build your first app.',['Java','OOP','Android']],
['Full-Stack Project','Plan, build and ship a web or mobile project with PHP & MySQL or Python, using Git workflows.','Ship a team project.',['PHP & MySQL','Git / GitHub','Software Engineering']]]},
{id:'advanced',tag:'THE CURRICULUM · ADVANCED',title:'Four phases. From builder to industry professional.',blurb:'For learners ready for industry-level work. Specialist tracks, real client scenarios, and direct mentorship from partner professionals and university faculty.',phases:[
['Ethical Hacking & Pen Testing','Penetration testing methodology, reconnaissance, web and network exploitation in legal labs (including AWS), reporting findings, and responsible disclosure.','Think like an attacker, act with ethics.',['Ethical Hacking','Penetration Testing','AWS Offensive Security']],
['Cloud & Application Security','Identity and access management, container security, infrastructure as code, threat modelling, and security built into CI/CD pipelines, plus MLOps, distributed systems and databases.','Secure systems before they ship.',['Zero Trust Architecture','MLOps','Software Engineering','Threads / JVM','Distributed Systems','PostgreSQL','Oracle']],
['Threat Hunting & Forensics','Run SOC operations, map attacks with MITRE ATT&CK, collect digital evidence, and analyse malware safely inside sandboxes, and use deep learning for intrusion detection.','Find threats others miss.',['Malware Analysis','ML for Intrusion Detection','AI Security','Deep Learning','Data Science','Data Mining']],
['Capstone & Career Launch','A real capstone, with a risk and compliance review, for a partner organisation, paid internship placements, CySA+ or equivalent certification, and mentoring younger learners.','Start your career and lead others.',['Risk','Compliance','Policies']]],ai:[
['Deep Learning','Neural networks, CNNs and sequence models, trained and tuned on real data.','Train neural networks.',['Deep Learning','AI / ML']],
['Large-Scale Data & Systems','Distributed data processing, advanced PostgreSQL and Oracle, and designing data pipelines.','Handle data at scale.',['Distributed Systems','Oracle','PostgreSQL','Data Mining']],
['MLOps & Cloud AI','Deploy, monitor and retrain models on Azure with automated pipelines.','Run models in production.',['MLOps','Azure','Cloud']],
['AI Capstone & Career','A real data or AI capstone for a partner organisation, plus internships and mentoring.','Launch your AI career.',['Data Science','Project Management']]],
web:[
['Software Architecture','Design patterns, clean architecture, concurrency and threads on the JVM.','Design systems that last.',['Software Engineering','Threads / JVM','Java']],
['Advanced Web & APIs','Production Next.js, FastAPI services, authentication and performance.','Build production-grade apps.',['Next.js','FastAPI','Web Dev']],
['Mobile, Cloud & DevOps','Ship Android apps and deploy services to the cloud with CI/CD pipelines and solid network infrastructure.','Deploy and scale.',['Android','Cloud','Network Infrastructure']],
['Capstone & Career Launch','A real build for a partner organisation, plus internships and mentoring younger learners.','Start your career and lead others.',['Project Management','Software Engineering']]]}
];
const shared=['Networking','Linux','Python','Cloud','Databases','AI / ML'];
const teams=[
{n:'Cybersecurity Team',b:'Strongest cluster',d:'Offence, defence, governance and AI security, all taught from hands-on lab work.',l:'Cybersecurity 101, Defensive Security, Ethical Hacking',g:[
['Offensive',['Ethical Hacking','Penetration Testing','Vulnerability Assessment','AWS Offensive Security']],
['Defensive',['SOC Operations','Incident Response','Firewalls','Malware Analysis']],
['Identity & Architecture',['Active Directory & IAM','Zero Trust Architecture','Network Security']],
['GRC',['Risk','Compliance','Policies']],
['AI Security',['ML for Intrusion Detection','AI Security','MLOps']],
['Scripting',['Bash']]]},
{n:'AI, Data & ML Team',d:'Turns data into models and keeps the systems underneath them reliable.',l:'Python, data and AI projects',g:[
['Machine Learning',['Deep Learning','SVM','KNN','Naive Bayes','Data Science','Data Analysis']],
['Databases',['Oracle','MySQL','PostgreSQL']],
['Infrastructure',['Azure','Cisco','IoT','Distributed Systems']],
['Engineering',['OOP','Software Engineering','Project Management','Web Dev']]]},
{n:'Software Engineering & Web Team',d:'Builds the sites, apps and tools learners ship in their first real projects.',l:'Coding & Tech Skills',g:[
['Web',['Web Design','Next.js','Flask','FastAPI','PHP & MySQL']],
['Mobile',['Android','Java']],
['Core Engineering',['Software Engineering','Threads / JVM','Git / GitHub']],
['Data & Infra',['Data Mining','Network Infrastructure']]]}
];

/* ---------- Curriculum levels: 3 levels x 3 tracks x 4 expandable phases ---------- */
(function () {
  const trackNames = ["Cybersecurity", "AI \u00b7 Data \u00b7 ML", "Software & Web"];
  const root = $("#curriculumLevelsRoot");
  if (root) {
    root.innerHTML = levels.map((l) => `
      <article class="lvl" id="${l.id}" data-reveal="up">
        <p class="eyebrow">${esc(l.tag.split("\u00b7 ")[1])}</p>
        <h3>${esc(l.title)}</h3>
        <p class="blurb">${esc(l.blurb)}</p>
        <div class="tabs" role="tablist" aria-label="Tracks">${trackNames.map((t, k) => `<button type="button" role="tab" id="${l.id}-t${k}" aria-controls="${l.id}-p${k}" aria-selected="${k === 0}" tabindex="${k ? -1 : 0}" class="tab" data-k="${k}">${esc(t)}</button>`).join("")}</div>
        ${[l.phases, l.ai, l.web].map((arr, k) => `
          <div class="panel" role="tabpanel" id="${l.id}-p${k}" aria-labelledby="${l.id}-t${k}"${k ? " hidden" : ""}>
            ${arr.map((p, i) => `
              <details class="phase"${i === 0 ? " open" : ""}>
                <summary><span class="ph-n">0${i + 1}</span><div><h4>${esc(p[0])}</h4><div class="goal2">\u2192 ${esc(p[2])}</div></div></summary>
                <div class="ph-body"><p>${esc(p[1])}</p><div class="lbl">Working skills</div><div class="tools">${p[3].map((t) => `<span>${esc(t)}</span>`).join("")}</div></div>
              </details>`).join("")}
          </div>`).join("")}
      </article>`).join("");
    $$(".lvl", root).forEach((col) => {
      const tabs = $$(".tab", col), panels = $$(".panel", col);
      const pick = (b, focus) => { tabs.forEach((x) => { const on = x === b; x.setAttribute("aria-selected", String(on)); x.tabIndex = on ? 0 : -1; }); panels.forEach((p, i) => (p.hidden = String(i) !== b.dataset.k)); focus && b.focus(); };
      tabs.forEach((b, i) => {
        b.addEventListener("click", () => pick(b, false));
        b.addEventListener("keydown", (e) => { let n = null; if (e.key === "ArrowRight") n = tabs[(i + 1) % tabs.length]; if (e.key === "ArrowLeft") n = tabs[(i - 1 + tabs.length) % tabs.length]; if (n) { e.preventDefault(); pick(n, true); } });
      });
    });
  }
  const tr = $("#skillsTeamsRoot");
  if (tr) {
    tr.innerHTML = `
      <div class="shared" data-reveal="up"><span class="lbl">\u2192 Shared by all teams</span><div class="tools">${shared.map((s) => `<span>${esc(s)}</span>`).join("")}</div></div>
      ${teams.map((t) => `
        <article class="cluster" data-reveal="up">
          <div>${t.b ? `<span class="badge">${esc(t.b)}</span>` : ""}<h3>${esc(t.n)}</h3><p class="pw">${esc(t.d)}</p><div class="leads">\u2192 Leads: ${esc(t.l)}</div></div>
          <div>${t.g.map((g) => `<div class="grp"><h4>${esc(g[0])}</h4><div class="tools">${g[1].map((s) => `<span>${esc(s)}</span>`).join("")}</div></div>`).join("")}</div>
        </article>`).join("")}`;
  }
})();

/* Kopano Cyberpath: skills-team cards.
   Runs after script.js has drawn #skillsTeamsRoot. It (1) tags each card with data-team so
   team-clusters.css can give it its photo, and (2) puts a small icon beside each group title.
   It reads the card headings, so it does not depend on card order, and it ignores anything
   it has already done, so it is safe to run again. No change to script.js is needed. */
(function () {
  var root = document.getElementById('skillsTeamsRoot');
  if (!root) return;

  var TEAMS = [
    ['cyber', /cyber/i],
    ['software', /software|web/i],
    ['ai', /\bai\b|data|\bml\b|machine/i]
  ];

  var A = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  var ICONS = {
    'offensive': A + '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>',
    'defensive': A + '<path d="M12 3 4 6.5v5.2c0 4.6 3.2 8 8 9.3 4.8-1.3 8-4.7 8-9.3V6.5L12 3Z"/><path d="m9 12 2.2 2.2L15.5 10"/></svg>',
    'identity & architecture': A + '<circle cx="8" cy="15" r="4"/><path d="m11 12 8-8M16 7l3 3M14 9l2 2"/></svg>',
    'grc': A + '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 13l2 2 4-4"/></svg>',
    'ai security': A + '<rect x="6" y="6" width="12" height="12" rx="2.5"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/></svg>',
    'scripting': A + '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="m7 9 3 3-3 3M13 15h4"/></svg>',
    'machine learning': A + '<circle cx="6" cy="7" r="2"/><circle cx="6" cy="17" r="2"/><circle cx="18" cy="12" r="2.4"/><path d="M8 7l8 4.2M8 17l8-4.2M8 7v10"/></svg>',
    'databases': A + '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/></svg>',
    'infrastructure': A + '<rect x="3" y="4" width="18" height="6" rx="2"/><rect x="3" y="14" width="18" height="6" rx="2"/><path d="M7 7h.01M7 17h.01"/></svg>',
    'engineering': A + '<path d="M12 3 3 8l9 5 9-5-9-5Z"/><path d="m3 13 9 5 9-5M3 17.5l9 5 9-5"/></svg>',
    'web': A + '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z"/></svg>',
    'mobile': A + '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/></svg>',
    'core engineering': A + '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/></svg>',
    'data & infra': A + '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/></svg>'
  };
  var FALLBACK = A + '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/></svg>';

  function decorate() {
    var cards = root.querySelectorAll('.cluster');
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];

      if (!card.getAttribute('data-team')) {
        var heading = card.querySelector('h3');
        var text = heading ? heading.textContent : '';
        for (var j = 0; j < TEAMS.length; j++) {
          if (TEAMS[j][1].test(text)) { card.setAttribute('data-team', TEAMS[j][0]); break; }
        }
      }

      var titles = card.querySelectorAll('.grp h4');
      for (var k = 0; k < titles.length; k++) {
        var h4 = titles[k];
        if (h4.querySelector('.g-ico')) continue;
        var key = h4.textContent.trim().toLowerCase();
        h4.insertAdjacentHTML('afterbegin', '<span class="g-ico" aria-hidden="true">' + (ICONS[key] || FALLBACK) + '</span>');
      }
    }
  }

  decorate();
  if ('MutationObserver' in window) {
    new MutationObserver(decorate).observe(root, { childList: true, subtree: true });
  }
})();

/* ---------- Team photos: fall back to initials if an image is missing ---------- */
$$(".avatar img").forEach((img) => {
  const bad = () => { img.parentElement.classList.add("no-img"); img.remove(); };
  img.addEventListener("error", bad); if (img.complete && img.naturalWidth === 0) bad();
});

/* ---------- Forms ----------
   NOTE: both forms keep their ORIGINAL behaviour: they validate and show a message but do not send
   or store anything yet. Backend wiring is planned for later. */
(function () {
  const cf = $("#contactForm");
  cf && cf.addEventListener("submit", (e) => {
    e.preventDefault(); const fb = $("#formFeedback");
    if (!cf.checkValidity()) { cf.reportValidity(); return; }
    fb.style.display = "block"; fb.textContent = `Thank you, ${$("#name").value.trim()}! Your enquiry has been noted \u2014 we'll reply soon.`;
    cf.reset(); setTimeout(() => (fb.style.display = "none"), 6000);
  });
  const nf = $("#newsletterForm");
  nf && nf.addEventListener("submit", (e) => { e.preventDefault(); const i = $("input", nf); if (!i.checkValidity()) { i.reportValidity(); return; } i.value = ""; i.placeholder = "Thanks \u2014 you're on the list!"; });
  const y = $("#year"); y && (y.textContent = new Date().getFullYear());
})();

/* ---------- Go ---------- */
initReveal();
