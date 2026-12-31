(() => {
  "use strict";

  const STORAGE_KEY = "mpb_owner_demo_v1";
  const rootId = "mpbOwnerRoot";
  const navItems = [
    ["overview","◫","نمای کلی"],["organizations","▦","مجموعه‌ها"],["managers","♙","مدیران"],
    ["consultants","◉","مشاوران"],["students","♧","دانش‌آموزان"],["plans","◇","پلن‌ها و اشتراک‌ها"],
    ["audit","⌁","گزارش فعالیت"],["settings","⚙","تنظیمات"]
  ];
  const titles = Object.fromEntries(navItems.map(([k,,v]) => [k,v]));
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const nowLabel = () => new Date().toLocaleString("fa-IR",{dateStyle:"medium",timeStyle:"short"});
  const uid = () => "own_" + Math.random().toString(36).slice(2,10);
  const seed = () => ({
    organizations:[
      {id:"org_demo_1",name:"مجموعه نمونه حسن‌پور",code:"MPB-ORG-01",managerId:"mgr_demo_1",status:"active",createdAt:"نمونه"},
      {id:"org_demo_2",name:"مجموعه آزمایشی دوم",code:"MPB-ORG-02",managerId:"",status:"active",createdAt:"نمونه"}
    ],
    managers:[{id:"mgr_demo_1",name:"حسن‌پور",email:"manager@example.com",phone:"",orgId:"org_demo_1",status:"active"}],
    consultants:[
      {id:"con_demo_1",name:"مشاور نمونه ۱",email:"consultant1@example.com",phone:"",orgId:"org_demo_1",studentCount:12,status:"active"},
      {id:"con_demo_2",name:"مشاور نمونه ۲",email:"consultant2@example.com",phone:"",orgId:"org_demo_1",studentCount:8,status:"active"}
    ],
    students:[
      {id:"stu_demo_1",name:"دانش‌آموز نمونه ۱",email:"student1@example.com",phone:"",orgId:"org_demo_1",consultantId:"con_demo_1",grade:"دهم",status:"active"},
      {id:"stu_demo_2",name:"دانش‌آموز نمونه ۲",email:"student2@example.com",phone:"",orgId:"org_demo_1",consultantId:"con_demo_2",grade:"یازدهم",status:"active"},
      {id:"stu_demo_3",name:"دانش‌آموز نمونه ۳",email:"student3@example.com",phone:"",orgId:"org_demo_2",consultantId:"",grade:"دوازدهم",status:"paused"}
    ],
    audit:[{id:uid(),action:"راه‌اندازی پیش‌نمایش پنل مالک",detail:"داده‌های نمایشی و غیرواقعی بارگذاری شدند.",at:nowLabel()}]
  });
  let data = load();
  let currentPage = "overview";
  let currentFilter = "";

  function load(){
    if (window.MPBBridge) return window.MPBBridge.getState();
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (saved && Array.isArray(saved.organizations) && Array.isArray(saved.managers)) return saved;
    } catch {}
    const fresh = seed();
    localStorage.setItem(STORAGE_KEY,JSON.stringify(fresh));
    return fresh;
  }
  function persist(){
    if (window.MPBBridge) window.MPBBridge.saveState(data);
    else localStorage.setItem(STORAGE_KEY,JSON.stringify(data));
  }
  function log(action,detail){ data.audit.unshift({id:uid(),action,detail,at:nowLabel()}); data.audit=data.audit.slice(0,100); persist(); }
  function orgName(id){ return data.organizations.find(x=>x.id===id)?.name || "بدون مجموعه"; }
  function managerName(id){ return data.managers.find(x=>x.id===id)?.name || "—"; }
  function consultantName(id){ return data.consultants.find(x=>x.id===id)?.name || "تخصیص‌نیافته"; }
  function countBy(list,key,id){ return list.filter(x=>x[key]===id).length; }

  function ensureRoot(){
    let root=document.getElementById(rootId);
    if(root) return root;
    root=document.createElement("div"); root.id=rootId;
    root.innerHTML=`
      <div class="owner-shell">
        <aside class="owner-sidebar">
          <div class="owner-brand"><div class="owner-logo">M</div><div><b>MPB OWNER</b><small>MASTER CONTROL CENTER</small></div></div>
          <div class="owner-profile"><div class="owner-avatar">OW</div><div><b>مالک سامانه</b><small>دسترسی کامل · پیش‌نمایش</small></div></div>
          <nav class="owner-nav" id="ownerNav">${navItems.map(([k,icon,label])=>`<button data-owner-page="${k}"><span>${icon}</span>${label}</button>`).join("")}</nav>
          <div class="owner-sidebar-foot">پنل مالک MPB<br>نسخه نمایشی رابط کاربری · بدون اتصال به سرور</div>
        </aside>
        <main class="owner-main">
          <header class="owner-topbar"><div><div class="owner-kicker">MPB / OWNER CONTROL</div><h1 id="ownerPageTitle">نمای کلی</h1></div>
            <div class="owner-actions"><button class="owner-btn" id="ownerBack">بازگشت به پنل دانش‌آموز</button><button class="owner-btn primary" id="ownerAdd">＋ افزودن</button></div>
          </header>
          <div id="ownerPageContent"></div>
        </main>
      </div>
      <div class="owner-modal-backdrop" id="ownerModal"><section class="owner-modal">
        <div class="owner-modal-head"><h3 id="ownerModalTitle">افزودن</h3><button class="owner-btn" id="ownerModalClose">بستن ×</button></div>
        <div id="ownerModalBody"></div>
      </section></div>`;
    document.body.append(root);
    root.querySelector("#ownerNav").addEventListener("click",e=>{
      const b=e.target.closest("[data-owner-page]"); if(b) showPage(b.dataset.ownerPage);
    });
    root.querySelector("#ownerBack").onclick=exitOwner;
    root.querySelector("#ownerAdd").onclick=()=>openForm(currentPage);
    root.querySelector("#ownerModalClose").onclick=closeModal;
    root.querySelector("#ownerModal").onclick=e=>{if(e.target.id==="ownerModal")closeModal();};
    root.addEventListener("click",handleAction);
    return root;
  }

  function enterOwner(){
    if (window.MPBBridge) data = window.MPBBridge.getState();
    const root=ensureRoot();
    const app=document.querySelector(".app-shell");
    if(app) app.style.display="none";
    root.style.display="block";
    showPage("overview");
  }
  function exitOwner(){
    const root=document.getElementById(rootId);
    if(root) root.style.display="none";
    const app=document.querySelector(".app-shell");
    if(app) app.style.display="";
  }
  function showPage(page){
    currentPage=page;
    const root=ensureRoot();
    root.querySelector("#ownerPageTitle").textContent=titles[page] || "پنل مالک";
    root.querySelectorAll("[data-owner-page]").forEach(b=>b.classList.toggle("active",b.dataset.ownerPage===page));
    root.querySelector("#ownerAdd").style.display=["organizations","managers","consultants","students"].includes(page)?"":"none";
    root.querySelector("#ownerPageContent").innerHTML=pageMarkup(page);
  }

  function stat(label,value,note){
    return `<section class="owner-card"><div class="owner-stat-label"><span>${label}</span><span>◆</span></div><div class="owner-stat-value">${value}</div><div class="owner-stat-note">${note}</div></section>`;
  }
  function tablePage(type, rows, columns){
    const list=data[type] || [];
    const filtered=list.filter(x=>{
      const hay=[x.name,x.email,x.phone,x.code,x.grade,orgName(x.orgId),managerName(x.managerId),consultantName(x.consultantId)].join(" ").toLowerCase();
      return hay.includes(currentFilter.toLowerCase());
    });
    return `<div class="owner-toolbar"><input class="owner-search" id="ownerSearch" placeholder="جست‌وجو..." value="${esc(currentFilter)}"><span class="owner-muted">${filtered.length} مورد</span></div>
      <section class="owner-card"><div class="owner-table-wrap">${filtered.length?`<table class="owner-table"><thead><tr>${columns.map(c=>`<th>${c[0]}</th>`).join("")}<th>وضعیت</th><th>عملیات</th></tr></thead><tbody>
      ${filtered.map(x=>`<tr>${columns.map(c=>`<td>${c[1](x)}</td>`).join("")}<td><span class="owner-pill ${x.status==="active"?"active":"paused"}">${x.status==="active"?"فعال":"متوقف"}</span></td>
      <td><div class="owner-actions"><button class="owner-btn" data-edit="${type}:${x.id}">ویرایش</button><button class="owner-btn" data-toggle="${type}:${x.id}">${x.status==="active"?"توقف":"فعال‌سازی"}</button><button class="owner-btn danger" data-delete="${type}:${x.id}">حذف</button></div></td></tr>`).join("")}</tbody></table>`:`<div class="owner-empty">موردی پیدا نشد.</div>`}</div></section>`;
  }

  function pageMarkup(page){
    if(page==="overview"){
      const active=list=>list.filter(x=>x.status==="active").length;
      const orgRows=data.organizations.slice(0,5);
      const latest=data.audit.slice(0,5);
      return `<div class="owner-alert">این محیط فعلاً پیش‌نمایش فرانت‌اند است. اطلاعات زیر نمونه و ساختگی‌اند و فقط در همین مرورگر ذخیره می‌شوند؛ هنوز هیچ حساب یا دسترسی واقعی ایجاد نمی‌شود.</div>
        <div class="owner-grid owner-stats">
          ${stat("مجموعه‌ها",data.organizations.length,"مجموعه ثبت‌شده")}
          ${stat("مدیران",data.managers.length,"حساب مدیر مجموعه")}
          ${stat("مشاوران",data.consultants.length,active(data.consultants)+" مشاور فعال")}
          ${stat("دانش‌آموزان",data.students.length,active(data.students)+" دانش‌آموز فعال")}
        </div>
        <div class="owner-grid owner-two">
          <section class="owner-card"><div class="owner-card-head"><h3>وضعیت مجموعه‌ها</h3><span class="owner-muted">نمای کلی</span></div>
          ${orgRows.map(o=>`<div style="margin:13px 0"><div class="owner-card-head"><b style="font-size:11px">${esc(o.name)}</b><span class="owner-pill ${o.status==="active"?"active":"paused"}">${o.status==="active"?"فعال":"متوقف"}</span></div>
          <div class="owner-muted">مدیر: ${esc(managerName(o.managerId))} · ${countBy(data.students,"orgId",o.id)} دانش‌آموز · ${countBy(data.consultants,"orgId",o.id)} مشاور</div>
          <div class="owner-progress"><i style="width:${Math.min(100,countBy(data.students,"orgId",o.id)*5)}%"></i></div></div>`).join("") || `<div class="owner-empty">هنوز مجموعه‌ای ثبت نشده است.</div>`}</section>
          <section class="owner-card"><div class="owner-card-head"><h3>فعالیت‌های اخیر</h3><button class="owner-btn" data-goto="audit">همه گزارش‌ها</button></div>
          <div class="owner-audit">${latest.map(a=>`<div class="owner-audit-row">${esc(a.action)}<small>${esc(a.detail)} · ${esc(a.at)}</small></div>`).join("") || `<div class="owner-empty">فعالیتی ثبت نشده است.</div>`}</div></section>
        </div>
        <div class="owner-grid owner-three" style="margin-top:14px">
          <section class="owner-card"><h3>ساختار دسترسی</h3><p class="owner-muted">مالک ← مدیر مجموعه ← مشاور ← دانش‌آموز</p></section>
          <section class="owner-card"><h3>اصل کنترل دسترسی</h3><p class="owner-muted">هر مدیر فقط داده‌های مجموعه خودش را می‌بیند؛ هر مشاور فقط دانش‌آموزان تخصیص‌یافته را.</p></section>
          <section class="owner-card"><h3>وضعیت اتصال</h3><p class="owner-muted">اتصال API و احراز هویت نقش‌محور در مرحله بعد انجام می‌شود.</p></section>
        </div>`;
    }
    if(page==="organizations") return tablePage("organizations",data.organizations,[["نام مجموعه",x=>esc(x.name)],["کد",x=>esc(x.code)],["مدیر",x=>esc(managerName(x.managerId))],["مشاور",x=>countBy(data.consultants,"orgId",x.id)],["دانش‌آموز",x=>countBy(data.students,"orgId",x.id)]]);
    if(page==="managers") return tablePage("managers",data.managers,[["نام",x=>esc(x.name)],["ایمیل",x=>esc(x.email)],["مجموعه",x=>esc(orgName(x.orgId))],["تلفن",x=>esc(x.phone||"—")]]);
    if(page==="consultants") return tablePage("consultants",data.consultants,[["نام",x=>esc(x.name)],["ایمیل",x=>esc(x.email)],["مجموعه",x=>esc(orgName(x.orgId))],["دانش‌آموز",x=>countBy(data.students,"consultantId",x.id)]]);
    if(page==="students") return tablePage("students",data.students,[["نام",x=>esc(x.name)],["ایمیل",x=>esc(x.email)],["پایه",x=>esc(x.grade||"—")],["مجموعه",x=>esc(orgName(x.orgId))],["مشاور",x=>esc(consultantName(x.consultantId))]]);
    if(page==="plans") return `<div class="owner-alert">این بخش در حال حاضر نمایشی است؛ قیمت، پرداخت و فعال‌سازی اشتراک به سامانه واقعی متصل نشده‌اند.</div>
      <div class="owner-grid owner-three">
      ${[["FREE","رایگان","امکانات پایه برنامه‌ریز","۰ تومان"],["PREMIUM","پریمیوم","امکانات پیشرفته و گزارش‌ها","قیمت در تنظیمات تجاری"],["SUPER_VIP","سوپر وی‌آی‌پی","امکانات کامل و خدمات ویژه","قیمت در تنظیمات تجاری"]].map(p=>`<section class="owner-card"><div class="owner-card-head"><h3>${p[0]}</h3><span class="owner-pill active">تعریف‌شده</span></div><h2 style="color:#f0d58e">${p[1]}</h2><p class="owner-muted">${p[2]}</p><b style="font-size:12px">${p[3]}</b></section>`).join("")}</div>`;
    if(page==="audit") return `<section class="owner-card"><div class="owner-card-head"><h3>گزارش فعالیت پنل</h3><span class="owner-muted">${data.audit.length} رویداد</span></div><div class="owner-audit">${data.audit.map(a=>`<div class="owner-audit-row">${esc(a.action)}<small>${esc(a.detail)} · ${esc(a.at)}</small></div>`).join("") || `<div class="owner-empty">گزارشی ثبت نشده است.</div>`}</div></section>`;
    if(page==="settings") return `<section class="owner-card"><h3>تنظیمات پنل مالک</h3><p class="owner-muted">تنظیمات واقعی سامانه پس از اتصال به API و تعریف مجوزهای سمت سرور فعال می‌شوند.</p><div class="owner-alert" style="margin-top:12px">نکته امنیتی: نقش مالک نباید از localStorage یا رابط کاربری تعیین شود. سرور باید نقش را از نشست معتبر تشخیص دهد و تمام عملیات را مجدداً مجوزسنجی کند.</div><button class="owner-btn danger" id="ownerResetDemo">بازنشانی داده‌های نمایشی</button></section>`;
    return `<div class="owner-empty">این بخش در دست ساخت است.</div>`;
  }

  function openForm(type,id){
    const map={organizations:"مجموعه",managers:"مدیر",consultants:"مشاور",students:"دانش‌آموز"};
    if(!map[type]) return;
    const existing=(data[type]||[]).find(x=>x.id===id)||{};
    const editing=!!id;
    const options=(list,selected,emptyLabel)=>`<option value="">${emptyLabel}</option>`+list.map(x=>`<option value="${esc(x.id)}" ${x.id===selected?"selected":""}>${esc(x.name)}</option>`).join("");
    let fields="";
    if(type==="organizations"){
      fields=`<div class="owner-field full"><label>نام مجموعه</label><input name="name" required value="${esc(existing.name||"")}"></div><div class="owner-field"><label>کد مجموعه</label><input name="code" required value="${esc(existing.code||"")}"></div><div class="owner-field"><label>مدیر مجموعه</label><select name="managerId">${options(data.managers,existing.managerId,"بدون مدیر")}</select></div>`;
    } else if(type==="managers"){
      fields=`<div class="owner-field"><label>نام و نام خانوادگی</label><input name="name" required value="${esc(existing.name||"")}"></div><div class="owner-field"><label>ایمیل</label><input name="email" type="email" required value="${esc(existing.email||"")}"></div><div class="owner-field"><label>شماره تماس</label><input name="phone" value="${esc(existing.phone||"")}"></div><div class="owner-field"><label>مجموعه تحت مدیریت</label><select name="orgId" required>${options(data.organizations,existing.orgId,"انتخاب مجموعه")}</select></div>`;
    } else if(type==="consultants"){
      fields=`<div class="owner-field"><label>نام و نام خانوادگی</label><input name="name" required value="${esc(existing.name||"")}"></div><div class="owner-field"><label>ایمیل</label><input name="email" type="email" required value="${esc(existing.email||"")}"></div><div class="owner-field"><label>شماره تماس</label><input name="phone" value="${esc(existing.phone||"")}"></div><div class="owner-field"><label>مجموعه</label><select name="orgId" required>${options(data.organizations,existing.orgId,"انتخاب مجموعه")}</select></div>`;
    } else {
      fields=`<div class="owner-field"><label>نام و نام خانوادگی</label><input name="name" required value="${esc(existing.name||"")}"></div><div class="owner-field"><label>ایمیل</label><input name="email" type="email" value="${esc(existing.email||"")}"></div><div class="owner-field"><label>شماره تماس</label><input name="phone" value="${esc(existing.phone||"")}"></div><div class="owner-field"><label>پایه تحصیلی</label><select name="grade">${["دهم","یازدهم","دوازدهم","فارغ‌التحصیل"].map(g=>`<option ${existing.grade===g?"selected":""}>${g}</option>`).join("")}</select></div><div class="owner-field"><label>مجموعه</label><select name="orgId" required>${options(data.organizations,existing.orgId,"انتخاب مجموعه")}</select></div><div class="owner-field"><label>مشاور</label><select name="consultantId">${options(data.consultants.filter(c=>!existing.orgId||c.orgId===existing.orgId),existing.consultantId,"بدون مشاور")}</select></div>`;
    }
    const root=ensureRoot(), modal=root.querySelector("#ownerModal");
    root.querySelector("#ownerModalTitle").textContent=(editing?"ویرایش ":"افزودن ")+map[type];
    root.querySelector("#ownerModalBody").innerHTML=`<form id="ownerEntityForm"><div class="owner-form-grid">${fields}</div><div class="owner-modal-actions"><button class="owner-btn primary" type="submit">${editing?"ذخیره تغییرات":"ثبت"}</button><button class="owner-btn" type="button" id="ownerCancel">انصراف</button></div></form>`;
    modal.classList.add("open");
    root.querySelector("#ownerCancel").onclick=closeModal;
    root.querySelector("#ownerEntityForm").onsubmit=e=>{
      e.preventDefault();
      const fd=new FormData(e.target), values=Object.fromEntries(fd.entries());
      const record={...existing,...values,id:existing.id||uid(),status:existing.status||"active"};
      if(type==="organizations" && !record.code) record.code="ORG-"+Date.now().toString().slice(-5);
      if(type==="students" && record.consultantId){
        const c=data.consultants.find(x=>x.id===record.consultantId);
        if(c && c.orgId!==record.orgId){alert("مشاور باید متعلق به همان مجموعه دانش‌آموز باشد.");return;}
      }
      if(editing) data[type]=data[type].map(x=>x.id===id?record:x); else data[type].push(record);
      log((editing?"ویرایش ":"افزودن ")+map[type],record.name);
      closeModal(); currentFilter=""; showPage(currentPage);
    };
  }
  function closeModal(){ const m=document.getElementById(rootId)?.querySelector("#ownerModal"); if(m)m.classList.remove("open"); }

  function handleAction(e){
    const root=document.getElementById(rootId); if(!root || root.style.display==="none") return;
    const b=e.target.closest("button"); if(!b)return;
    if(b.dataset.goto){showPage(b.dataset.goto);return;}
    if(b.dataset.edit){const [type,id]=b.dataset.edit.split(":");openForm(type,id);return;}
    if(b.dataset.toggle){
      const [type,id]=b.dataset.toggle.split(":"); const x=data[type].find(v=>v.id===id); if(!x)return;
      x.status=x.status==="active"?"paused":"active";log("تغییر وضعیت",x.name+" · "+x.status);showPage(currentPage);return;
    }
    if(b.dataset.delete){
      const [type,id]=b.dataset.delete.split(":"); const x=data[type].find(v=>v.id===id);if(!x)return;
      if(!confirm("این مورد از داده‌های نمایشی حذف شود؟"))return;
      data[type]=data[type].filter(v=>v.id!==id);log("حذف مورد",x.name);showPage(currentPage);return;
    }
    if(b.id==="ownerResetDemo"){
      if(!confirm("تمام تغییرات نمایشی پاک و داده نمونه بازسازی شود؟"))return;
      localStorage.removeItem(STORAGE_KEY);data=load();showPage("settings");
    }
  }
  function closeOwnerIfHidden(){const root=document.getElementById(rootId);return !root || root.style.display==="none";}

  function addPreviewButton(){
    if(document.getElementById("mpbOwnerPreviewButton"))return;
    const host=document.querySelector(".top-actions");if(!host)return;
    const b=document.createElement("button");b.id="mpbOwnerPreviewButton";
    b.textContent="پنل مالک · پیش‌نمایش";
    b.style.cssText="border:1px solid #c6a052;background:transparent;color:inherit;padding:9px 11px;border-radius:10px;cursor:pointer;font:inherit;font-size:10px";
    b.onclick=enterOwner;host.appendChild(b);
  }

  document.addEventListener("input",e=>{
    if(e.target.id==="ownerSearch"){currentFilter=e.target.value;const pos=e.target.selectionStart;showPage(currentPage);const next=document.getElementById("ownerSearch");if(next){next.focus();next.setSelectionRange(pos,pos);}}
  });
  window.addEventListener("mpb:shared-data-updated", () => {
    if (!window.MPBBridge) return;
    data = window.MPBBridge.getState();
    const root = document.getElementById(rootId);
    if (root && root.style.display !== "none") showPage(currentPage);
  });
  window.MPBOwnerPreview={open:enterOwner,close:exitOwner};
  window.addEventListener("load",addPreviewButton);
})();
