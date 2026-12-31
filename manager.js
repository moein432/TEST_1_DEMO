(() => {
  "use strict";

  const KEY = "mpb_manager_demo_v1";
  const ORG_ID = "org_demo_1";
  const ORG_NAME = "مجموعه نمونه حسن‌پور";
  const nav = [
    ["overview", "◫", "داشبورد"],
    ["consultants", "◉", "مشاوران"],
    ["students", "♧", "دانش‌آموزان"],
    ["assignments", "⇄", "تخصیص مشاور"],
    ["progress", "⌁", "پیشرفت تحصیلی"],
    ["reports", "▤", "گزارش‌ها"],
    ["settings", "⚙", "تنظیمات مجموعه"]
  ];
  const titles = Object.fromEntries(nav.map(([key,, label]) => [key, label]));
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const id = prefix => prefix + "_" + Math.random().toString(36).slice(2, 9);
  const seed = () => ({
    consultants: [
      {id:"mc1", name:"مشاور نمونه ۱", email:"consultant1@example.com", phone:"", status:"active"},
      {id:"mc2", name:"مشاور نمونه ۲", email:"consultant2@example.com", phone:"", status:"active"}
    ],
    students: [
      {id:"ms1", name:"دانش‌آموز نمونه ۱", grade:"دهم", consultantId:"mc1", status:"active", weeklyHours:18, average:19.2},
      {id:"ms2", name:"دانش‌آموز نمونه ۲", grade:"یازدهم", consultantId:"mc2", status:"active", weeklyHours:14, average:18.4},
      {id:"ms3", name:"دانش‌آموز نمونه ۳", grade:"دهم", consultantId:"", status:"active", weeklyHours:9, average:17.1}
    ],
    activity: [{id:id("log"), title:"راه‌اندازی پیش‌نمایش پنل مدیر", detail:"داده‌های نمونه مجموعه بارگذاری شدند.", at:new Date().toLocaleString("fa-IR")}]
  });
  let data = load();
  let page = "overview";
  let filter = "";

  function load() {
    if (window.MPBBridge) {
      const shared = window.MPBBridge.getState();
      return { consultants: shared.consultants, students: shared.students, activity: shared.audit || [] };
    }
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "null");
      if (saved && Array.isArray(saved.consultants) && Array.isArray(saved.students)) return saved;
    } catch (_) {}
    const fresh = seed();
    localStorage.setItem(KEY, JSON.stringify(fresh));
    return fresh;
  }
  function save() {
    if (window.MPBBridge) {
      const shared = window.MPBBridge.getState();
      shared.consultants = data.consultants;
      shared.students = data.students;
      shared.audit = data.activity || [];
      shared.activity = data.activity || [];
      window.MPBBridge.saveState(shared);
    } else {
      localStorage.setItem(KEY, JSON.stringify(data));
    }
  }
  function log(title, detail) {
    data.activity.unshift({id:id("log"), title, detail, at:new Date().toLocaleString("fa-IR")});
    data.activity = data.activity.slice(0, 80);
    save();
  }
  function consultantName(cid) { return data.consultants.find(x => x.id === cid)?.name || "تخصیص‌نیافته"; }
  function activeStudents() { return data.students.filter(x => x.status === "active").length; }
  function root() { return document.getElementById("mpbManagerRoot"); }

  function ensureRoot() {
    let el = root();
    if (el) return el;
    el = document.createElement("div");
    el.id = "mpbManagerRoot";
    el.innerHTML = `
      <div class="manager-shell">
        <aside class="manager-sidebar">
          <div class="manager-brand"><div class="manager-logo">M</div><div><b>MPB MANAGER</b><small>ORGANIZATION CONTROL</small></div></div>
          <div class="manager-profile"><div class="manager-avatar">مد</div><div><b>حسن‌پور</b><small>مدیر مجموعه</small></div></div>
          <div class="manager-org">${esc(ORG_NAME)}<small>دسترسی محدود به همین مجموعه</small></div>
          <nav class="manager-nav" id="managerNav">${nav.map(([k,ic,label]) => `<button data-manager-page="${k}"><span>${ic}</span>${label}</button>`).join("")}</nav>
          <div class="manager-foot">پیش‌نمایش رابط کاربری<br>بدون اتصال به سرور</div>
        </aside>
        <main class="manager-main">
          <header class="manager-topbar"><div><div class="manager-kicker">MPB / ORGANIZATION MANAGEMENT</div><h1 id="managerTitle">داشبورد</h1></div><div class="manager-actions"><button class="manager-btn" id="managerBackOwner">بازگشت به پنل مالک</button><button class="manager-btn primary" id="managerAdd">＋ افزودن</button></div></header>
          <div id="managerContent"></div>
        </main>
      </div>
      <div class="manager-modal-backdrop" id="managerModal"><section class="manager-modal"><div class="manager-modal-head"><h3 id="managerModalTitle">افزودن</h3><button class="manager-btn" id="managerModalClose">بستن ×</button></div><div id="managerModalBody"></div></section></div>`;
    document.body.append(el);
    el.querySelector("#managerNav").addEventListener("click", e => { const b=e.target.closest("[data-manager-page]"); if (b) showPage(b.dataset.managerPage); });
    el.querySelector("#managerBackOwner").onclick = close;
    el.querySelector("#managerAdd").onclick = () => openForm(page);
    el.querySelector("#managerModalClose").onclick = closeModal;
    el.querySelector("#managerModal").onclick = e => { if (e.target.id === "managerModal") closeModal(); };
    el.addEventListener("click", handleAction);
    el.addEventListener("input", e => { if (e.target.id === "managerSearch") { filter=e.target.value; render(); const input=el.querySelector("#managerSearch"); input?.focus(); input?.setSelectionRange(filter.length,filter.length); } });
    return el;
  }

  function open() {
    data = load();
    const el = ensureRoot();
    const owner = document.getElementById("mpbOwnerRoot");
    const student = document.querySelector(".app-shell");
    if (owner) owner.style.display = "none";
    if (student) student.style.display = "none";
    el.style.display = "block";
    showPage("overview");
  }
  function close() {
    const el = root(); if (el) el.style.display = "none";
    const owner = document.getElementById("mpbOwnerRoot");
    if (owner) owner.style.display = "block";
    else { const student=document.querySelector(".app-shell"); if (student) student.style.display=""; }
  }
  function stat(label, value, note) { return `<section class="manager-card"><div class="manager-stat-label">${label}<span>◆</span></div><div class="manager-stat-value">${value}</div><div class="manager-stat-note">${note}</div></section>`; }
  function showPage(next) {
    page=next; filter="";
    const el=ensureRoot();
    el.querySelector("#managerTitle").textContent=titles[next] || "پنل مدیر";
    el.querySelectorAll("[data-manager-page]").forEach(b=>b.classList.toggle("active",b.dataset.managerPage===next));
    el.querySelector("#managerAdd").style.display=["consultants","students"].includes(next)?"":"none";
    render();
  }
  function render() {
    const el=root(); if (!el) return;
    const content=el.querySelector("#managerContent");
    if (page === "overview") {
      content.innerHTML = `<div class="manager-alert">این پنل صرفاً پیش‌نمایش است. اطلاعات نمونه‌اند و هیچ حساب واقعی یا دسترسی سروری ایجاد نمی‌کنند.</div>
        <div class="manager-stats">${stat("مشاوران",data.consultants.length,"مشاور ثبت‌شده در مجموعه")}${stat("دانش‌آموزان فعال",activeStudents(),"دانش‌آموز فعال")}${stat("بدون مشاور",data.students.filter(s=>!s.consultantId).length,"نیازمند تخصیص")}${stat("میانگین ساعات هفتگی",(data.students.reduce((n,s)=>n+Number(s.weeklyHours||0),0)/Math.max(1,data.students.length)).toFixed(1),"ساعت به‌ازای هر دانش‌آموز")}</div>
        <div class="manager-columns"><section class="manager-card"><div class="manager-card-head"><h3>وضعیت دانش‌آموزان</h3><button class="manager-btn" data-goto="students">مشاهده همه</button></div>${data.students.map(s=>`<div class="manager-student-line"><div><b>${esc(s.name)}</b><small>${esc(s.grade)} · ${esc(consultantName(s.consultantId))}</small></div><span class="manager-pill ${s.status}">${s.status==="active"?"فعال":"متوقف"}</span></div>`).join("")}</section>
        <section class="manager-card"><div class="manager-card-head"><h3>فعالیت‌های اخیر</h3><button class="manager-btn" data-goto="reports">گزارش‌ها</button></div>${data.activity.slice(0,5).map(a=>`<div class="manager-activity"><b>${esc(a.title)}</b><small>${esc(a.detail)} · ${esc(a.at)}</small></div>`).join("")}</section></div>`;
    } else if (page === "consultants" || page === "students") {
      const isStudents=page==="students", list=data[page].filter(x=>[x.name,x.email,x.grade,consultantName(x.consultantId)].join(" ").toLowerCase().includes(filter.toLowerCase()));
      content.innerHTML=`<div class="manager-toolbar"><input id="managerSearch" class="manager-search" placeholder="جست‌وجو در همین مجموعه..." value="${esc(filter)}"><span>${list.length} مورد</span></div><section class="manager-card manager-table-wrap"><table class="manager-table"><thead><tr>${(isStudents?["نام دانش‌آموز","پایه","مشاور","ساعات هفتگی","میانگین","وضعیت"]:["نام مشاور","ایمیل","تعداد دانش‌آموز","وضعیت"]).map(x=>`<th>${x}</th>`).join("")}<th>عملیات</th></tr></thead><tbody>${list.map(x=>isStudents?`<tr><td>${esc(x.name)}</td><td>${esc(x.grade)}</td><td>${esc(consultantName(x.consultantId))}</td><td>${esc(x.weeklyHours)}</td><td>${esc(x.average)}</td><td>${x.status==="active"?"فعال":"متوقف"}</td><td><button class="manager-btn" data-edit="students:${x.id}">ویرایش</button></td></tr>`:`<tr><td>${esc(x.name)}</td><td>${esc(x.email||"—")}</td><td>${data.students.filter(s=>s.consultantId===x.id).length}</td><td>${x.status==="active"?"فعال":"متوقف"}</td><td><button class="manager-btn" data-edit="consultants:${x.id}">ویرایش</button></td></tr>`).join("")||`<tr><td colspan="7">موردی پیدا نشد.</td></tr>`}</tbody></table></section>`;
    } else if (page === "assignments") {
      content.innerHTML=`<div class="manager-alert">هر دانش‌آموز فقط به مشاوران همین مجموعه قابل تخصیص است.</div><section class="manager-card"><h3>تخصیص مشاور به دانش‌آموز</h3><div class="manager-assignment-list">${data.students.map(s=>`<div class="manager-assignment"><div><b>${esc(s.name)}</b><small>${esc(s.grade)}</small></div><select data-assign="${s.id}"><option value="">بدون مشاور</option>${data.consultants.filter(c=>c.status==="active").map(c=>`<option value="${c.id}" ${s.consultantId===c.id?"selected":""}>${esc(c.name)}</option>`).join("")}</select></div>`).join("")}</div></section>`;
    } else if (page === "progress") {
      content.innerHTML=`<section class="manager-card"><h3>نمای کلی پیشرفت تحصیلی</h3><div class="manager-progress-list">${data.students.map(s=>`<div class="manager-progress"><div><b>${esc(s.name)}</b><span>میانگین ${esc(s.average)} · ${esc(s.weeklyHours)} ساعت مطالعه هفتگی</span></div><div class="manager-progress-track"><i style="width:${Math.max(0,Math.min(100,Number(s.average||0)*5))}%"></i></div></div>`).join("")}</div><p class="manager-muted">این اعداد نمونه‌اند و از سامانه واقعی دریافت نشده‌اند.</p></section>`;
    } else if (page === "reports") {
      content.innerHTML=`<section class="manager-card"><h3>گزارش فعالیت مجموعه</h3>${data.activity.map(a=>`<div class="manager-activity"><b>${esc(a.title)}</b><small>${esc(a.detail)} · ${esc(a.at)}</small></div>`).join("")}</section>`;
    } else {
      content.innerHTML=`<section class="manager-card"><h3>تنظیمات مجموعه</h3><p class="manager-muted">نام مجموعه: ${esc(ORG_NAME)}</p><p class="manager-muted">مدیر: حسن‌پور</p><div class="manager-alert">مدیر مجموعه اجازه تغییر تنظیمات سراسری MPB، پلن‌ها یا اطلاعات مجموعه‌های دیگر را ندارد. کنترل واقعی این محدودیت باید در سرور اعمال شود.</div><button class="manager-btn danger" id="managerReset">بازنشانی داده‌های نمایشی مجموعه</button></section>`;
    }
  }
  function openForm(type, recordId="") {
    if (!["consultants","students"].includes(type)) return;
    const item=data[type].find(x=>x.id===recordId)||{}; const editing=!!recordId;
    const fields=type==="consultants"?[
      ["name","نام مشاور","text"],["email","ایمیل","email"],["phone","شماره تماس","tel"]
    ]:[ ["name","نام دانش‌آموز","text"],["grade","پایه تحصیلی","text"],["weeklyHours","ساعات مطالعه هفتگی","number"],["average","میانگین تحصیلی","number"] ];
    const el=root(); el.querySelector("#managerModalTitle").textContent=(editing?"ویرایش ":"افزودن ")+(type==="students"?"دانش‌آموز":"مشاور");
    el.querySelector("#managerModalBody").innerHTML=`<form id="managerForm" class="manager-form">${fields.map(([key,label,inputType])=>`<label>${label}<input name="${key}" type="${inputType}" value="${esc(item[key]??"")}" ${key==="name"?"required":""}></label>`).join("")}${type==="students"?`<label>مشاور<select name="consultantId"><option value="">بدون مشاور</option>${data.consultants.filter(c=>c.status==="active").map(c=>`<option value="${c.id}" ${item.consultantId===c.id?"selected":""}>${esc(c.name)}</option>`).join("")}</select></label>`:""}<div class="manager-form-actions"><button class="manager-btn primary" type="submit">${editing?"ذخیره تغییرات":"ثبت"}</button><button class="manager-btn" type="button" id="managerCancel">انصراف</button></div></form>`;
    el.querySelector("#managerModal").classList.add("open");
    el.querySelector("#managerCancel").onclick=closeModal;
    el.querySelector("#managerForm").onsubmit=e=>{e.preventDefault();const values=Object.fromEntries(new FormData(e.currentTarget));if(type==="students"){values.weeklyHours=Number(values.weeklyHours||0);values.average=Number(values.average||0);}if(editing)Object.assign(item,values);else data[type].push({id:id(type==="students"?"stu":"con"),status:"active",orgId:data.consultants[0]?.orgId || "org_demo_1",...values});save();log(editing?"ویرایش اطلاعات":"افزودن مورد",values.name);closeModal();render();};
  }
  function closeModal(){root()?.querySelector("#managerModal")?.classList.remove("open");}
  function handleAction(e){
    const el=root(); if(!el||el.style.display==="none")return;
    const b=e.target.closest("button");
    if(b?.dataset.goto){showPage(b.dataset.goto);return;}
    if(b?.dataset.edit){const [type,rid]=b.dataset.edit.split(":");openForm(type,rid);return;}
    if(b?.id==="managerReset"&&confirm("نمای این پنل از داده‌های مشترک دوباره بارگذاری شود؟")){data=load();showPage("settings");return;}
    const sel=e.target.closest("select[data-assign]");
    if(sel){const student=data.students.find(s=>s.id===sel.dataset.assign);if(student){student.consultantId=sel.value;save();log("تغییر تخصیص مشاور",student.name+" · "+consultantName(student.consultantId));render();}}
  }
  function addOwnerEntry(){
    const owner=rootOwner(); if(!owner)return;
    const actions=owner.querySelector(".owner-actions"); if(!actions||actions.querySelector("#mpbManagerPreviewButton"))return;
    const b=document.createElement("button");b.id="mpbManagerPreviewButton";b.className="owner-btn";b.textContent="پیش‌نمایش پنل مدیر";b.onclick=open;actions.insertBefore(b,actions.firstChild);
  }
  function rootOwner(){return document.getElementById("mpbOwnerRoot");}
  const observer=new MutationObserver(()=>{if(rootOwner())addOwnerEntry();});
  observer.observe(document.documentElement,{childList:true,subtree:true});
  window.MPBManagerPreview={open,close};
})();
