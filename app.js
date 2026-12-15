"use strict";
(function () {
  const P = window.PROFILE;
  if (!P) return;
  const LANGS = ["th", "zh", "en"];
  const HTML_LANG = { th: "th", zh: "zh-Hans", en: "en" };
  const MONTHS = {
    th: ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."],
    en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
  };
  let lang = "th";
  let li = 0;

  /* ---------- helpers ---------- */
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const L = (v) => (Array.isArray(v) ? (v[li] != null ? v[li] : v[0]) : v);
  const T = (v) => esc(L(v));
  const ui = (k) => L(P.ui[k]);
  const pageIndex = {};
  P.pages.forEach((p, i) => { pageIndex[p.id] = i + 1; });
  const total = P.pages.length;

  function fmtDate(iso) {
    if (!iso) return "";
    const [y, m, d] = iso.split("-").map(Number);
    if (lang === "zh") return y + " 年" + (m ? " " + m + " 月" : "") + (d ? " " + d + " 日" : "");
    if (lang === "th") return (d ? d + " " : "") + (m ? MONTHS.th[m - 1] + " " : "") + (y + 543);
    return (d ? d + " " : "") + (m ? MONTHS.en[m - 1] + " " : "") + y;
  }
  function money(v) {
    if (lang === "th") return esc(v) + " บาท";
    if (lang === "zh") return esc(v) + " 泰铢";
    return "THB " + esc(v);
  }
  function pageRef(id) {
    const n = pageIndex[id];
    if (!n) return "";
    return `<a class="ref" href="#${id}" data-goto="${id}">${esc(ui("seePage"))} ${n}${esc(ui("seePageSuffix"))}</a>`;
  }
  function person(id) { return P.people[id]; }
  function img(src, w, h, alt, cls) {
    return `<img src="${esc(src)}" width="${w || ""}" height="${h || ""}" alt="${esc(alt || "")}" decoding="async"${cls ? ` class="${cls}"` : ""}>`;
  }
  function dims(src) { const d = (window.IMG_SIZES || {})[src]; return d ? { w: d[0], h: d[1] } : { w: 4, h: 3 }; }
  /* opts.max / opts.min clamp the shown height:width ratio; the image is cropped to fit (documents use contain) */
  function fig(ph, cls, opts) {
    if (!ph) return "";
    const o = opts || {};
    const cap = L(ph.cap) || "";
    const d = dims(ph.src);
    let r = d.h / d.w;
    if (o.max) r = Math.min(r, o.max);
    if (o.min) r = Math.max(r, o.min);
    const style = o.fixed ? "" : ` style="aspect-ratio:${d.w} / ${Math.round(d.w * r)}"`;
    return `<figure class="fig ${cls || ""}"><button type="button" class="zoom" data-zoom="${esc(ph.src)}" data-cap="${esc(cap)}" aria-label="${esc(ui("enlarge"))}${cap ? ": " + esc(cap) : ""}"${style}>${img(ph.src, d.w, d.h, cap)}</button>${cap && !o.nocap ? `<figcaption>${esc(cap)}</figcaption>` : ""}</figure>`;
  }
  function nameHtml(v) {
    const n = L(v); const i = n.lastIndexOf(" ");
    if (i < 1 || /[（(]/.test(n)) return esc(n);
    return `<span class="nw">${esc(n.slice(0, i))}</span> <span class="nw">${esc(n.slice(i + 1))}</span>`;
  }
  function ladder(steps) {
    return `<ol class="ladder" aria-label="${esc(ui("status"))}">${steps.map((s) => `<li class="${s[1] ? "done" : "open"}"><span class="sr">${s[1] ? "✓ " : ""}</span>${T(s[0])}</li>`).join("")}</ol>`;
  }
  function timeline(items) {
    return `<ol class="log">${items.map((it) => {
      const when = it.when ? T(it.when) : (it.date ? esc(fmtDate(it.date)) : "–");
      const where = it.place ? `<span class="where">${T(it.place)}</span>` : "";
      return `<li><span class="when">${when}</span><span class="what">${where}${T(it.text)}</span></li>`;
    }).join("")}</ol>`;
  }
  function amounts(list) {
    if (!list || !list.length) return "";
    return `<div class="amounts"><p class="label">${esc(ui("amounts"))}</p><dl>${list.map((a) => {
      const val = a.text ? `<dd class="text">${T(a.text)}</dd>` : `<dd>${a.unit ? esc(a.value) + " " + T(a.unit) : money(a.value)}</dd>`;
      return `<div class="${a.strong ? "strong" : ""}" style="display:contents"><dt class="${a.strong ? "s" : ""}">${T(a.label)}${a.note ? `<small>${T(a.note)}</small>` : ""}</dt>${val}</div>`;
    }).join("")}</dl></div>`;
  }
  function chips(list) {
    if (!list) return "";
    return `<div class="chips">${list.map((s) => `<a class="chip" href="#services" data-goto="services">${T(s)}</a>`).join("")}</div>`;
  }
  function prepBox(pr) {
    if (!pr) return "";
    return `<div class="prepbox"><p class="label">${T(pr.h)}</p><ul>${pr.items.map((x) => `<li>${T(x)}</li>`).join("")}</ul></div>`;
  }
  function evidence(v) { return v ? `<p class="evidence"><b>${esc(ui("evidence"))}:</b> ${T(v)}</p>` : ""; }
  function teamLine(v) { return v ? `<p class="meta"><span>${esc(ui("team"))}: <b>${v.map(T).join("; ")}</b></span></p>` : ""; }
  function caseStory(items) { return `<dl class="case-story">${items.map((text,i)=>`<div><dt>${esc(ui(['storyProblem','storyAction','storyResult'][i]))}</dt><dd>${T(text)}</dd></div>`).join('')}</dl>`; }
  function selectedWork(items) { return `<div class="selected-work">${items.map(x=>`<section><h3>${T(x.h)}</h3><p>${T(x.body)}</p></section>`).join('')}</div>`; }

  /* ---------- page shell ---------- */
  function shell(p, inner) {
    const n = pageIndex[p.id];
    const sec = L(P.ui.sections[p.section]);
    return `<section class="sheet k-${p.kind}" id="${p.id}" data-page="${n}" aria-label="${esc(L(p.nav))}">
      <header class="sheet-head"><img src="assets/brand/logo-160.png" width="26" height="26" alt=""><span class="h-firm">${T(P.firm.legal)}</span><span class="h-sec">${esc(sec)}</span></header>
      <div class="sheet-body">${inner}</div>
      <footer class="sheet-foot"><span>${T(P.firm.name)}</span><span class="pg">${esc(ui("page"))} ${n}${esc(ui("pageSuffix"))} ${esc(ui("of"))} ${total}</span></footer>
      <div class="tab tab-${p.section}" aria-hidden="true"><span>${esc(sec)}</span></div>
    </section>`;
  }

  /* ---------- page templates ---------- */
  const R = {};

  R.cover = (p) => {
    const f = P.firm;
    const ppl = p.lawyers.map((id) => {
      const pe = person(id);
      const target = id === "sarocha" || id === "sornsakda" ? id : "lawyers";
      return `<a class="cv-person" href="#${target}" data-goto="${target}"><span class="ph">${img(pe.photo, 600, 755, L(pe.name))}</span><span class="nm">${nameHtml(pe.name)}</span><span class="rl">${esc(ui("lawyerRole"))}</span></a>`;
    }).join("");
    const paths = p.paths.map((x) => `<a href="#${x.target}" data-goto="${x.target}"><b>${T(x.label)}</b><span>${T(x.text)}</span></a>`).join("");
    return `<div class="cv-top"><img src="assets/brand/logo-512.png" width="512" height="512" alt="Thai Chinese Law Firm"><div class="cv-names"><div class="n1">${T(f.name)}</div><div class="n2">${lang === "en" ? "บริษัท ไทย จีน ลอว์ เฟิร์ม จำกัด" : "THAI CHINESE LAW FIRM CO., LTD."}</div></div></div>
      <p class="cv-kicker">${T(p.kicker)}</p>
      <h1 class="cv-title">${T(p.title)}</h1>
      <p class="cv-lede">${T(p.lede)}</p>
      <div class="cv-row">${ppl}</div>
      <nav class="cv-paths" aria-label="${esc(ui("contents"))}">${paths}</nav>
      ${p.strip ? `<div class="cv-strip">${p.strip.map((ph) => fig(ph, "", { max: 0.8, min: 0.8 })).join("")}</div>` : ""}
      <div class="cv-band">
        <div><b>${T(p.langs)}</b><br>${T(f.address)}</div>
        <div><b>${lang === "zh" ? "电话" : lang === "en" ? "Phone" : "โทร"}</b> <a href="tel:${f.phoneIntl}">${f.phone}</a><br><b>LINE</b> <a href="${f.lineUrl}" target="_blank" rel="noopener noreferrer">${f.line}</a><br><b>${lang === "zh" ? "邮箱" : lang === "en" ? "Email" : "อีเมล"}</b> <a href="mailto:${f.email}">${f.email}</a><br><b>${lang === "zh" ? "网站" : lang === "en" ? "Web" : "เว็บไซต์"}</b> <a href="${f.webUrl}" target="_blank" rel="noopener noreferrer">${f.web}</a></div>
      </div>`;
  };

  R.about = (p) => {
    const toc = [];
    let lastSec = -1;
    P.pages.forEach((pg, i) => {
      if (pg.section !== lastSec) { toc.push(`<li class="sec">${T(P.ui.sections[pg.section])}</li>`); lastSec = pg.section; }
      toc.push(`<li><a href="#${pg.id}" data-goto="${pg.id}">${T(pg.nav)}</a><span class="pn">${i + 1}</span></li>`);
    });
    return `<h1 class="h1">${T(p.title)}</h1>
      <div class="ab-grid">
        <div>
          <p class="p">${T(p.body)}</p>
          <p class="p">${T(p.method)}</p>
          <ul class="client-benefits">${p.fields.map((f) => `<li>${T(f)}</li>`).join("")}</ul>
        </div>
        <div class="ab-photo">${fig(p.photo, "", { max: 0.78 })}</div>
      </div>
      <h2 class="h3">${esc(ui("statusLegendTitle"))}</h2>
      <p class="p small">${T(p.legend)}</p>
      <p class="privacy">${T(p.privacy)}</p>
      <h2 class="h3" style="margin-top:var(--sp-2)">${esc(ui("contents"))}</h2>
      <ol class="toc-print">${toc.join("")}</ol>`;
  };

  R.team = (p) => {
    const cards = p.cards.map((c) => {
      const pe = person(c.id);
      return `<a class="tm-card" href="#${c.target}" data-goto="${c.target}"><span class="ph" style="display:block">${img(pe.photo, 600, 755, L(pe.name))}</span><b>${nameHtml(pe.name)}</b><span>${T(c.focus)}</span></a>`;
    }).join("");
    const head = p.cols.map((id) => `<th scope="col">${T(person(id).short)}</th>`).join("");
    const rows = p.rows.map((r) => `<tr><th scope="row">${T(r[0])}</th>${r[1].map((v) => `<td>${v ? `<span class="dot d${v}" role="img" aria-label="${esc(L(p.key.find((k) => k[0] === v)[1]))}"></span>` : ""}</td>`).join("")}</tr>`).join("");
    const key = p.key.map((k) => `<span><i class="dot d${k[0]}"></i>${T(k[1])}</span>`).join("");
    return `<h1 class="h1">${T(p.title)}</h1><p class="lede">${T(p.lede)}</p>
      <div class="tm-cards">${cards}</div>
      <h2 class="h3">${T(p.matrixTitle)}</h2>
      <table class="matrix"><thead><tr><th></th>${head}</tr></thead><tbody>${rows}</tbody></table>
      <div class="mkey">${key}</div>`;
  };

  function atLabel(at) {
    const m = {
      claimed: ["ยอดเรียกร้อง", "主张金额", "Amount claimed"],
      claimedOther: ["ยอดที่อีกฝ่ายเรียกร้อง", "对方主张金额", "Amount claimed by the other side"],
      loss: ["มูลค่าความเสียหายตามเรื่อง", "所涉损失金额", "Loss involved"]
    };
    return L(m[at] || m.claimed);
  }

  R.lawyer = (p) => {
    const pe = person(p.person);
    const groups = p.records.map((g) => `<div class="rec-group"><p class="label">${T(g.group)}</p>${g.items.map((it) => `<div class="rec"><div class="rt">${T(it.t)}</div><div class="rd">${T(it.d)}</div>${it.amt ? `<span class="ra">${esc(atLabel(it.at))} ${money(it.amt)}</span>` : ""}</div>`).join("")}</div>`).join("");
    const cred = p.credential ? `<div class="cred">${p.credential.imgs.map((c) => fig({ src: c.src, cap: p.credential.cap }, "contain doc", { nocap: true, max: 1.12, min: 1.12 })).join("")}<p>${T(p.credential.cap)}</p></div>` : "";
    return `<div class="lw-grid">
      <aside class="lw-side">
        <div class="portrait">${img(pe.photo, 600, 755, L(pe.name))}</div>
        <h1 class="lw-name">${nameHtml(pe.name)}</h1>
        <div class="lw-role">${esc(ui("lawyerRole"))}</div>
        <dl class="lw-dl"><dt>${esc(ui("published"))}</dt><dd>${T(p.focus)}</dd>${p.languages ? `<dt>${esc(ui("languages"))}</dt><dd>${T(p.languages)}</dd>` : ""}</dl>
        ${fig(p.photo, "", { max: 0.95 })}
      </aside>
      <div class="lw-main">
        ${p.help ? `<section class="lawyer-help"><h2 class="h3">${esc(ui('howHelp'))}</h2><p>${T(p.help)}</p></section>` : ''}
        <h2 class="h3">${esc(ui("portfolio"))}</h2>
        ${groups}
        <h2 class="h3" style="margin-top:var(--sp-2)">${esc(ui("recent"))}</h2>
        ${p.clientWork ? selectedWork(p.clientWork) : timeline(p.recent)}
        ${cred}
      </div>
    </div>`;
  };

  R.trio = (p) => {
    const rows = p.people.map((x) => {
      const pe = person(x.id);
      return `<div class="trio-row"><div class="portrait">${img(pe.photo, 600, 755, L(pe.name))}</div><div>
        <h2 class="lw-name">${nameHtml(pe.name)}</h2><div class="lw-role">${esc(ui("lawyerRole"))}</div>
        <p class="focus client-focus">${T(x.help || x.focus)}</p>
        ${x.examples && x.examples.length ? `<p class="label">${esc(ui('recent'))}</p><ul class="lawyer-examples">${x.examples.map(v=>`<li>${T(v)}</li>`).join('')}</ul>` : ''}
      </div></div>`;
    }).join("");
    return `<h1 class="h1">${T(p.title)}</h1><div class="trio">${rows}</div><a class="discuss-link" href="#start" data-goto="start">${esc(ui('discuss'))}</a>`;
  };

  function caseHead(c) {
    return `<div class="casehead"><span class="case-no">${lang === "zh" ? "案例 " + c.no : lang === "en" ? "Case " + c.no : "งานที่ " + c.no}</span><span class="case-type">${T(c.type)}</span></div>`;
  }

  R.case = (p) => {
    const photos = p.photos.map((ph) => fig(ph, ph.doc ? "contain doc" : "", { max: ph.max || 1.05 })).join("");
    return `${caseHead(p)}
      <h1 class="h1">${T(p.title)}</h1>
      <p class="meta"><span>${esc(ui("client"))}: <b>${T(p.client)}</b></span></p>
      ${teamLine(p.team)}
      <div class="cs-cols">
        <div class="cs-text">
          ${p.story ? caseStory(p.story) : `<p class="p">${T(p.summary)}</p>${timeline(p.timeline)}`}
          ${p.statusNote && !p.story ? `<p class="status-note">${T(p.statusNote)}</p>` : ""}
          ${p.followup && !p.story ? `<p class="followup">${T(p.followup)}</p>` : ""}
          ${amounts(p.amounts)}
          ${evidence(p.evidence)}
          ${chips(p.services)}
        </div>
        <div class="cs-photos">${photos}${prepBox(p.prep)}</div>
      </div>`;
  };

  R.corporate = (p) => {
    const matters = p.matters.map((m) => `<div class="matter"><h2 class="mt">${T(m.t)}</h2><p class="matter-description">${T(m.description)}</p><span class="mstat"><span class="dot ${m.done ? "d2" : "d1"}"></span>${T(m.status)}</span></div>`).join("");
    return `${caseHead(p)}
      <h1 class="h1">${T(p.title)}</h1>
      <p class="meta"><span>${esc(ui("client"))}: <b>${T(p.client)}</b></span></p>
      ${teamLine(p.team)}
      <p class="p">${T(p.summary)}</p>
      <div class="co-grid">${matters}</div>
      ${p.notes ? `<div class="notes"><p class="label">${T(p.notes.h)}</p><ol>${p.notes.items.map((x) => `<li>${T(x)}</li>`).join("")}</ol></div>` : ""}
      ${evidence(p.evidence)}
      <div class="co-photos">${p.photos.map((ph) => fig(ph, "", { max: 1.08, min: 1.08 })).join("")}</div>`;
  };

  R.pair = (p) => {
    const cases = p.cases.map((c) => `<article class="pair-case"><div>
        ${caseHead(c)}
        <h2 class="h2">${T(c.title)}</h2>
        ${teamLine(c.team)}
        ${c.story ? caseStory(c.story) : timeline(c.timeline)}
        ${evidence(c.evidence)}
      </div><div>${fig(c.photo, c.photo.doc ? "contain doc" : "", { max: 1.45 })}</div></article>`).join("");
    return `<div class="pair">${cases}</div>${chips(p.services)}`;
  };

  R.land = (p) => {
    const a = p.land, b = p.invest;
    return `${caseHead(a)}
      <h1 class="h1">${T(a.title)}</h1>
      <p class="meta"><span>${esc(ui("client"))}: <b>${T(a.client)}</b></span></p>
      ${teamLine(a.team)}
      ${a.story ? caseStory(a.story) : timeline(a.timeline)}
      <div class="land-photos">${a.photos.map((ph) => fig(ph, "", { max: 0.75, min: 0.75 })).join("")}</div>
      ${evidence(a.evidence)}
      <section class="invest"><div>
        <div class="casehead"><span class="case-type">${T(b.type)}</span></div>
        <h2 class="h2">${T(b.title)}</h2>
        <p class="p">${T(b.intro)}</p><ul class="investment-work">${b.work.map(x=>`<li>${T(x)}</li>`).join('')}</ul>
        <p class="status-note">${T(b.statusNote)}</p>
        ${chips(p.services)}
      </div><div>${fig(b.photo, "", { max: 1.5 })}</div></section>`;
  };

  R.table = (p) => {
    const rows = p.rows.map((r) => `<article class="work-example"><h2>${T(r.t)}</h2><p>${T(r.d)}</p><div class="work-byline">${T(r.who)}<span>${T(r.s)}</span></div></article>`).join("");
    return `<h1 class="h1">${T(p.title)}</h1><p class="lede small">${T(p.lede)}</p>
      <div class="work-examples">${rows}</div>
      ${p.photos ? `<div class="tb-photos">${p.photos.map((ph) => fig(ph, "", { max: 1.1, min: 1.1 })).join("")}</div>` : ""}`;
  };

  R.docs = (p) => `<h1 class="h1">${T(p.title)}</h1><p class="p">${T(p.lede)}</p>
      <div class="docs">${p.docs.map((d) => `<div>${fig({ src: d.src, cap: d.t }, "contain doc", { nocap: true, max: 1.25, min: 1.25 })}<div class="dt"><a href="#${d.link}" data-goto="${d.link}">${T(d.t)}</a></div>${d.notes ? `<ul class="dn">${d.notes.map((n) => `<li>${T(n)}</li>`).join("")}</ul>` : ""}</div>`).join("")}</div>
      ${p.extra ? `<div class="docs-extra">${fig(p.extra, "contain doc")}</div>` : ""}
      <p class="method">${T(p.method)}</p>`;

  R.services = (p) => `<h1 class="h1">${T(p.title)}</h1><p class="lede small">${T(p.lede)}</p>
      <div class="svc">${p.groups.map((g) => `<section><h3>${T(g.h)}</h3>${g.items.map((it) => `<div class="svc-item"><b><a href="#${it.refs[0]}" data-goto="${it.refs[0]}">${T(it.t)}</a></b><span>${T(it.d)}</span></div>`).join("")}</section>`).join("")}</div>
      ${p.strengths ? `<section class="service-strengths">${p.strengths.map(x=>`<div><h2>${T(x.h)}</h2><p>${T(x.body)}</p></div>`).join('')}</section>` : ''}`;

  R.support = (p) => {
    const card = (x, small) => {
      const pe = person(x.id);
      return `<div class="sp-card"><div class="portrait">${img(pe.photo, 600, 755, L(pe.name))}</div><div><b>${nameHtml(pe.name)}</b><span class="role">${T(x.role)}</span><p>${T(x.work || x.scope)}</p></div></div>`;
    };
    return `<h1 class="h1">${T(p.title)}</h1><p class="p">${T(p.lede)}</p>
      <div class="sp-people">${p.support.map((x) => card(x)).join("")}</div>
      <div class="mgmt">${p.mgmt.map((x) => card(x, true)).join("")}</div>
      <p class="small muted" style="margin:1mm 0 0">${T(p.mgmtNote)}</p>
      <h2 class="h3" style="margin-top:var(--sp-3)">${T(p.agenciesTitle)}</h2>
      <div class="agencies">${p.agencies.map((a) => fig(a, "", { max: 0.72, min: 0.72 })).join("")}</div>`;
  };

  R.start = (p) => {
    const f = P.firm;
    const lbl = {
      phone: ["โทรศัพท์", "电话", "Phone"], email: ["อีเมล", "电子邮件", "Email"], line: ["LINE (ส่งเอกสารได้)", "LINE（可发送文件）", "LINE (documents welcome)"],
      web: ["เว็บไซต์", "网站", "Website"], addr: ["ที่อยู่สำนักงาน", "办公地址", "Office"], social: ["ช่องทางข่าวสาร", "社交媒体", "Social channels"]
    };
    return `<h1 class="h1">${T(p.title)}</h1>
      <ol class="steps">${p.steps.map((s, i) => `<li><span class="sn">${i + 1}</span><b>${T(s.t)}</b><span>${T(s.d)}</span></li>`).join("")}</ol>
      ${p.promise ? `<h2 class="h3">${T(p.promise.h)}</h2><div class="promise">${p.promise.items.map((x) => `<div><b>${T(x[0])}</b><span>${T(x[1])}</span></div>`).join("")}</div>` : ""}
      <h2 class="h3">${T(p.prepare.h)}</h2>
      <ul class="prep">${p.prepare.items.map((x) => `<li>${T(x)}</li>`).join("")}</ul>
      <p class="start-note">${T(p.note)}</p>
      <div class="contact">
        <h3><img src="assets/brand/logo-160.png" width="160" height="160" alt="">${T(p.contactTitle)}</h3>
        <dl><dt>${T(lbl.phone)}</dt><dd><a href="tel:${f.phoneIntl}">${f.phone}</a></dd>
            <dt>${T(lbl.line)}</dt><dd><a href="${f.lineUrl}" target="_blank" rel="noopener noreferrer">${f.line}</a></dd>
            <dt>${T(lbl.email)}</dt><dd><a href="mailto:${f.email}">${f.email}</a></dd></dl>
        <dl><dt>${T(lbl.addr)}</dt><dd>${T(f.address)}</dd>
            <dt>${T(lbl.web)}</dt><dd><a href="${f.webUrl}" target="_blank" rel="noopener noreferrer">${f.web}</a> · <a href="${L(f.chiangmaiUrl)}" target="_blank" rel="noopener noreferrer">${T(p.chiangmai)}</a></dd>
            <dt>${T(lbl.social)}</dt><dd>${f.social.map((s) => `<a href="${s[1]}" target="_blank" rel="noopener noreferrer">${s[0]}</a>`).join(", ")}</dd></dl>
        <div class="qr"><img src="assets/brand/qr-line.png" width="348" height="348" alt="QR LINE ${f.line}">LINE</div>
        <div class="qr"><img src="assets/brand/qr-web.png" width="396" height="396" alt="QR ${f.web}">${T(lbl.web)}</div>
      </div>`;
  };

  /* ---------- render ---------- */
  const main = document.getElementById("document");
  const tocEl = document.getElementById("toc");

  function render() {
    li = LANGS.indexOf(lang);
    document.documentElement.lang = HTML_LANG[lang];
    document.title = L(P.firm.name) + " | " + ui("docTitle");
    document.querySelectorAll("[data-ui]").forEach((el) => {
      const k = el.getAttribute("data-ui");
      if (k === "firm") el.textContent = L(P.firm.name);
      else if (P.ui[k]) el.textContent = ui(k);
    });
    document.getElementById("lang-group").setAttribute("aria-label", ui("language"));
    document.querySelectorAll(".lang button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
    document.getElementById("btn-print").title = ui("printHelp");
    document.getElementById("lightbox").setAttribute("aria-label", ui("enlarge"));
    updateFsLabel();

    main.innerHTML = P.pages.map((p) => shell(p, (R[p.kind] || (() => ""))(p))).join("");
    let lastSec = -1;
    tocEl.innerHTML = P.pages.map((p, i) => {
      let h = "";
      if (p.section !== lastSec) { h += `<li class="toc-sec">${T(P.ui.sections[p.section])}</li>`; lastSec = p.section; }
      return h + `<li><a href="#${p.id}" data-goto="${p.id}"><span>${i + 1}</span><span>${T(p.nav)}</span></a></li>`;
    }).join("");
    fit();
    observe();
  }

  /* ---------- fit sheets to the window ---------- */
  const MM = 96 / 25.4;
  function fit() {
    const wide = window.matchMedia("(min-width: 760px)").matches;
    let z = 1;
    if (wide) {
      const avail = main.clientWidth - 48;
      z = Math.max(0.5, Math.min(1.3, avail / (210 * MM)));
    }
    document.documentElement.style.setProperty("--zoom", z.toFixed(4));
  }

  /* ---------- current page tracking ---------- */
  let io = null;
  let current = "cover";
  let userMoved = false;
  ["wheel", "touchmove", "keydown", "click"].forEach((ev) => window.addEventListener(ev, () => { userMoved = true; }, { passive: true, once: true }));
  function observe() {
    if (io) io.disconnect();
    const ratios = new Map();
    io = new IntersectionObserver((entries) => {
      entries.forEach((e) => ratios.set(e.target.id, e.intersectionRatio));
      let best = null, bestR = 0;
      ratios.forEach((r, id) => { if (r > bestR) { bestR = r; best = id; } });
      if (best && best !== current) { current = best; markCurrent(); }
    }, { threshold: [0, 0.15, 0.3, 0.5, 0.7, 0.9] });
    main.querySelectorAll(".sheet").forEach((s) => io.observe(s));
    markCurrent();
  }
  function markCurrent() {
    tocEl.querySelectorAll("a").forEach((a) => a.setAttribute("aria-current", String(a.dataset.goto === current)));
    if (!userMoved) return;
    try { history.replaceState(null, "", location.pathname + location.search + "#" + current); } catch (e) { /* some browsers block this for local files */ }
  }

  function goTo(id, focus) {
    const el = document.getElementById(id);
    if (!el) return;
    userMoved = true;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    current = id; markCurrent();
    if (focus) { el.setAttribute("tabindex", "-1"); el.focus({ preventScroll: true }); }
  }

  /* ---------- language switching keeps the reader's place ---------- */
  function setLang(next, keepPlace) {
    if (!LANGS.includes(next) || next === lang) return;
    let id = current, frac = 0;
    const el = document.getElementById(id);
    if (keepPlace && el) {
      const r = el.getBoundingClientRect();
      frac = r.height ? Math.min(1, Math.max(0, (64 - r.top) / r.height)) : 0;
    }
    lang = next;
    try { localStorage.setItem("tclf-lang", lang); } catch (e) { /* ignore */ }
    render();
    const target = document.getElementById(id);
    if (target) {
      const top = target.getBoundingClientRect().top + window.scrollY - 64 + frac * target.getBoundingClientRect().height;
      window.scrollTo(0, Math.max(0, top));
      current = id; markCurrent();
    }
  }

  /* ---------- UI wiring ---------- */
  const sidebar = document.getElementById("sidebar");
  const backdrop = document.getElementById("backdrop");
  const tocToggle = document.getElementById("toc-toggle");
  function openToc(open) {
    sidebar.classList.toggle("open", open);
    backdrop.classList.toggle("show", open);
    tocToggle.setAttribute("aria-expanded", String(open));
    if (open) { const a = tocEl.querySelector('a[aria-current="true"]') || tocEl.querySelector("a"); if (a) a.focus(); }
  }
  tocToggle.addEventListener("click", () => openToc(!sidebar.classList.contains("open")));
  document.getElementById("toc-close").addEventListener("click", () => { openToc(false); tocToggle.focus(); });
  backdrop.addEventListener("click", () => openToc(false));

  document.addEventListener("click", (e) => {
    const g = e.target.closest("[data-goto]");
    if (g) {
      e.preventDefault();
      const wasOpen = sidebar.classList.contains("open");
      openToc(false);
      goTo(g.dataset.goto, true);
      if (wasOpen) tocToggle.blur();
      return;
    }
    const z = e.target.closest("[data-zoom]");
    if (z) { openLightbox(z.dataset.zoom, z.dataset.cap); }
  });
  document.querySelectorAll(".lang button").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang, true)));

  const lb = document.getElementById("lightbox");
  let lbReturn = null;
  function openLightbox(src, cap) {
    lbReturn = document.activeElement;
    document.getElementById("lb-img").src = src;
    document.getElementById("lb-img").alt = cap || "";
    document.getElementById("lb-cap").textContent = cap || "";
    if (lb.showModal) lb.showModal(); else lb.setAttribute("open", "");
  }
  document.getElementById("lb-close").addEventListener("click", () => lb.close());
  lb.addEventListener("click", (e) => { if (e.target === lb) lb.close(); });
  lb.addEventListener("close", () => { if (lbReturn) lbReturn.focus(); });

  const notice = document.getElementById("notice");
  let nt = null;
  function toast(msg, ms) {
    notice.textContent = msg; notice.classList.add("show");
    clearTimeout(nt); nt = setTimeout(() => notice.classList.remove("show"), ms || 4500);
  }
  document.getElementById("btn-print").addEventListener("click", async () => {
    toast(ui("printHelp"), 7000);
    await document.fonts.ready;
    await Promise.all(Array.from(document.images).filter(im=>im.getAttribute('src')).map(im=>im.decode().catch(()=>{})));
    window.print();
  });

  function updateFsLabel() {
    const b = document.querySelector("#btn-fullscreen .tb-label");
    if (b) b.textContent = document.fullscreenElement ? ui("exitFullscreen") : ui("fullscreen");
  }
  document.getElementById("btn-fullscreen").addEventListener("click", async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch (e) { toast(ui("fsError")); }
  });
  document.addEventListener("fullscreenchange", () => { updateFsLabel(); setTimeout(fit, 120); });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && sidebar.classList.contains("open")) { openToc(false); tocToggle.focus(); return; }
    if (lb.open) return;
    const tag = (e.target.tagName || "").toLowerCase();
    if (["input", "textarea", "select"].includes(tag)) return;
    const ids = P.pages.map((p) => p.id);
    const i = ids.indexOf(current);
    if (document.fullscreenElement && (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === "PageDown" || e.key === " ")) { e.preventDefault(); goTo(ids[Math.min(ids.length - 1, i + 1)]); }
    else if (document.fullscreenElement && (e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "PageUp")) { e.preventDefault(); goTo(ids[Math.max(0, i - 1)]); }
  });

  let rt = null;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(fit, 80); });
  window.addEventListener("beforeprint", () => document.documentElement.style.setProperty("--zoom", "1"));
  window.addEventListener("afterprint", fit);

  /* ---------- start ---------- */
  const qs = new URLSearchParams(location.search).get("lang");
  let stored = null;
  try { stored = localStorage.getItem("tclf-lang"); } catch (e) { stored = null; }
  lang = LANGS.includes(qs) ? qs : (LANGS.includes(stored) ? stored : "th");
  render();
  const h = decodeURIComponent((location.hash || "").slice(1));
  if (h && document.getElementById(h)) { current = h; requestAnimationFrame(() => { document.getElementById(h).scrollIntoView(); markCurrent(); }); }
})();
