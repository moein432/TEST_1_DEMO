
(() => {
  "use strict";

  const ROOT_ID = "mpbConsultantRoot";
  const STORAGE_KEY = "mpb_consultant_demo_v1";

  const seed = {
    consultant: {
      name: "مشاور نمونه",
      organization: "مؤسسه آموزشی MPB"
    },
    students: [
      {
        id: "cs1",
        name: "آرین محمدی",
        grade: "دهم ریاضی",
        phone: "09120000001",
        average: 18.75,
        weeklyHours: 32,
        progress: 82,
        status: "active",
        note: "در هندسه نیاز به تمرین بیشتر دارد."
      },
      {
        id: "cs2",
        name: "پارسا احمدی",
        grade: "یازدهم ریاضی",
        phone: "09120000002",
        average: 17.9,
        weeklyHours: 28,
        progress: 65,
        status: "active",
        note: "پیگیری تکالیف فیزیک."
      },
      {
        id: "cs3",
        name: "امیر رضایی",
        grade: "دهم تجربی",
        phone: "09120000003",
        average: 19.2,
        weeklyHours: 36,
        progress: 91,
        status: "active",
        note: "عملکرد مناسب."
      }
    ],
    plans: [
      {
        id: "cp1",
        studentId: "cs1",
        title: "برنامه هفتگی ریاضی",
        subject: "ریاضی",
        date: "1405/10/10",
        hours: 8,
        description: "تمرین تابع و هندسه"
      },
      {
        id: "cp2",
        studentId: "cs2",
        title: "مرور فیزیک",
        subject: "فیزیک",
        date: "1405/10/11",
        hours: 6,
        description: "حل تمرین و مرور نکات"
      }
    ],
    notes: [
      {
        id: "cn1",
        studentId: "cs1",
        title: "پیگیری هندسه",
        text: "جلسه بعدی وضعیت تمرین‌های هندسه بررسی شود.",
        date: "امروز"
      }
    ]
  };

  let data = load();
  let currentPage = "overview";
  let searchText = "";

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function load() {
    if (window.MPBBridge) {
      const shared = window.MPBBridge.getState();
      const consultantId = window.MPBBridge.getCurrentConsultantId();
      const consultant = shared.consultants.find(item => item.id === consultantId) || {};
      const organization = shared.organizations.find(item => item.id === consultant.orgId);
      const students = shared.students.filter(item => item.consultantId === consultantId);
      const studentIds = new Set(students.map(item => item.id));
      return {
        consultant: { id: consultantId, name: consultant.name || "مشاور", organization: organization?.name || "مجموعه MPB" },
        students,
        plans: shared.plans.filter(item => studentIds.has(item.studentId)),
        notes: shared.notes.filter(item => studentIds.has(item.studentId))
      };
    }
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.students)) return parsed;
      }
    } catch (error) {
      console.warn("MPB Consultant storage error:", error);
    }
    return clone(seed);
  }

  function save() {
    if (window.MPBBridge) {
      const shared = window.MPBBridge.getState();
      const consultantId = window.MPBBridge.getCurrentConsultantId();
      const consultant = shared.consultants.find(item => item.id === consultantId);
      const organizationId = consultant?.orgId || shared.organizations[0]?.id || "org_demo_1";
      for (const student of data.students) {
        const record = { ...student, orgId: student.orgId || organizationId, consultantId };
        const index = shared.students.findIndex(item => item.id === record.id);
        if (index >= 0) shared.students[index] = { ...shared.students[index], ...record };
        else shared.students.push(record);
      }
      const visibleIds = new Set(data.students.map(item => item.id));
      shared.plans = shared.plans.filter(item => !visibleIds.has(item.studentId)).concat(data.plans);
      shared.notes = shared.notes.filter(item => !visibleIds.has(item.studentId)).concat(data.notes);
      if (consultant && data.consultant.name) consultant.name = data.consultant.name;
      window.MPBBridge.saveState(shared);
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);
  }

  function studentName(id) {
    return data.students.find(student => student.id === id)?.name || "دانش‌آموز حذف‌شده";
  }

  function getRoot() {
    let root = document.getElementById(ROOT_ID);

    if (!root) {
      root = document.createElement("div");
      root.id = ROOT_ID;
      document.body.appendChild(root);
    }

    return root;
  }

  function statCard(label, value, detail) {
    return `
      <div class="consultant-stat">
        <span>${label}</span>
        <strong>${value}</strong>
        <small>${detail}</small>
      </div>
    `;
  }

  function pageTitle(title, description, actions = "") {
    return `
      <div class="consultant-topbar">
        <div class="consultant-heading">
          <h1>${title}</h1>
          <p>${description}</p>
        </div>
        <div class="consultant-top-actions">
          <div class="consultant-user-chip">
            ${escapeHTML(data.consultant.name)}
          </div>
          ${actions}
        </div>
      </div>
    `;
  }

  function panel(title, content, extra = "") {
    return `
      <section class="consultant-panel">
        <div class="consultant-panel-header">
          <h2>${title}</h2>
          ${extra}
        </div>
        ${content}
      </section>
    `;
  }

  function studentTable(students) {
    if (!students.length) {
      return `<div class="consultant-empty">دانش‌آموزی پیدا نشد.</div>`;
    }

    return `
      <div class="consultant-table-wrap">
        <table class="consultant-table">
          <thead>
            <tr>
              <th>نام دانش‌آموز</th>
              <th>پایه</th>
              <th>میانگین</th>
              <th>پیشرفت</th>
              <th>وضعیت</th>
              <th>عملیات</th>
            </tr>
          </thead>
          <tbody>
            ${students.map(student => `
              <tr>
                <td>${escapeHTML(student.name)}</td>
                <td>${escapeHTML(student.grade)}</td>
                <td>${student.average}</td>
                <td>${student.progress}%</td>
                <td>
                  <span class="consultant-status ${student.status === "inactive" ? "danger" : ""}">
                    ${student.status === "inactive" ? "غیرفعال" : "فعال"}
                  </span>
                </td>
                <td>
                  <div class="consultant-actions">
                    <button class="consultant-action-btn" data-action="edit-student" data-id="${student.id}">ویرایش</button>
                    <button class="consultant-action-btn" data-action="student-detail" data-id="${student.id}">جزئیات</button>
                  </div>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function progressList(students) {
    return students.map(student => `
      <div class="consultant-progress-item">
        <div class="consultant-progress-info">
          <span>${escapeHTML(student.name)}</span>
          <strong>${student.progress}%</strong>
        </div>
        <div class="consultant-progress-track">
          <div class="consultant-progress-fill" style="width:${Math.max(0, Math.min(100, student.progress))}%"></div>
        </div>
      </div>
    `).join("");
  }

  function overviewPage() {
    const active = data.students.filter(student => student.status === "active");
    const average = active.length
      ? (active.reduce((sum, student) => sum + Number(student.average || 0), 0) / active.length).toFixed(2)
      : "۰";

    return `
      ${pageTitle("داشبورد مشاور", "نمای کلی وضعیت دانش‌آموزان و برنامه‌های شما")}

      <div class="consultant-stats">
        ${statCard("دانش‌آموزان من", data.students.length, "تعداد کل دانش‌آموزان")}
        ${statCard("دانش‌آموزان فعال", active.length, "در حال پیگیری")}
        ${statCard("میانگین تحصیلی", average, "میانگین دانش‌آموزان فعال")}
        ${statCard("برنامه‌های ثبت‌شده", data.plans.length, "برنامه‌های درسی")}
      </div>

      <div class="consultant-grid">
        ${panel("آخرین دانش‌آموزان", studentTable(data.students.slice(0, 5)), `<span>نمای کلی</span>`)}
        ${panel("وضعیت پیشرفت", progressList(data.students))}
      </div>

      ${panel("آخرین برنامه‌های ثبت‌شده", planTable(data.plans.slice(0, 5)))}
    `;
  }

  function studentsPage() {
    const students = data.students.filter(student =>
      [student.name, student.grade, student.phone]
        .join(" ")
        .toLowerCase()
        .includes(searchText.toLowerCase())
    );

    return `
      ${pageTitle(
        "دانش‌آموزان من",
        "مدیریت و بررسی وضعیت دانش‌آموزان تحت مشاوره",
        `<button class="consultant-btn" data-action="add-student">+ افزودن دانش‌آموز</button>`
      )}
      <div class="consultant-panel">
        <div class="consultant-field" style="max-width:350px;margin-bottom:18px">
          <label>جست‌وجوی دانش‌آموز</label>
          <input id="consultantSearch" placeholder="نام، پایه یا شماره تماس..." value="${escapeHTML(searchText)}">
        </div>
        ${studentTable(students)}
      </div>
    `;
  }

  function planTable(plans) {
    if (!plans.length) {
      return `<div class="consultant-empty">هنوز برنامه‌ای ثبت نشده است.</div>`;
    }

    return `
      <div class="consultant-table-wrap">
        <table class="consultant-table">
          <thead>
            <tr>
              <th>عنوان برنامه</th>
              <th>دانش‌آموز</th>
              <th>درس</th>
              <th>تاریخ</th>
              <th>ساعت</th>
              <th>عملیات</th>
            </tr>
          </thead>
          <tbody>
            ${plans.map(plan => `
              <tr>
                <td>${escapeHTML(plan.title)}</td>
                <td>${escapeHTML(studentName(plan.studentId))}</td>
                <td>${escapeHTML(plan.subject)}</td>
                <td>${escapeHTML(plan.date)}</td>
                <td>${plan.hours}</td>
                <td>
                  <button class="consultant-action-btn" data-action="delete-plan" data-id="${plan.id}">حذف</button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function plansPage() {
    return `
      ${pageTitle(
        "برنامه‌ریزی درسی",
        "طراحی و مدیریت برنامه‌های مطالعاتی دانش‌آموزان",
        `<button class="consultant-btn" data-action="add-plan">+ ثبت برنامه</button>`
      )}
      ${panel("برنامه‌های ثبت‌شده", planTable(data.plans))}
    `;
  }

  function reportsPage() {
    return `
      ${pageTitle("گزارش عملکرد", "بررسی پیشرفت و وضعیت تحصیلی دانش‌آموزان")}
      <div class="consultant-stats">
        ${statCard("تعداد کل", data.students.length, "دانش‌آموز")}
        ${statCard("کل برنامه‌ها", data.plans.length, "برنامه ثبت‌شده")}
        ${statCard("یادداشت‌ها", data.notes.length, "یادداشت مشاور")}
        ${statCard("میانگین پیشرفت", data.students.length
          ? Math.round(data.students.reduce((sum, s) => sum + Number(s.progress || 0), 0) / data.students.length) + "%"
          : "۰", "درصد")}
      </div>
      ${panel("پیشرفت دانش‌آموزان", progressList(data.students))}
      ${panel("اطلاعات تحصیلی", studentTable(data.students))}
    `;
  }

  function notesPage() {
    const content = data.notes.length ? `
      <div class="consultant-table-wrap">
        <table class="consultant-table">
          <thead>
            <tr>
              <th>عنوان</th>
              <th>دانش‌آموز</th>
              <th>یادداشت</th>
              <th>تاریخ</th>
              <th>عملیات</th>
            </tr>
          </thead>
          <tbody>
            ${data.notes.map(note => `
              <tr>
                <td>${escapeHTML(note.title)}</td>
                <td>${escapeHTML(studentName(note.studentId))}</td>
                <td>${escapeHTML(note.text)}</td>
                <td>${escapeHTML(note.date)}</td>
                <td>
                  <button class="consultant-action-btn" data-action="delete-note" data-id="${note.id}">حذف</button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    ` : `<div class="consultant-empty">یادداشتی ثبت نشده است.</div>`;

    return `
      ${pageTitle(
        "یادداشت‌ها",
        "ثبت نکات و پیگیری‌های مربوط به دانش‌آموزان",
        `<button class="consultant-btn" data-action="add-note">+ یادداشت جدید</button>`
      )}
      ${panel("یادداشت‌های مشاور", content)}
    `;
  }

  function settingsPage() {
    return `
      ${pageTitle("تنظیمات حساب", "مدیریت اطلاعات نمایشی حساب مشاور")}
      ${panel("اطلاعات مشاور", `
        <form id="consultantSettingsForm" class="consultant-form-grid">
          <div class="consultant-field">
            <label>نام مشاور</label>
            <input name="name" required value="${escapeHTML(data.consultant.name)}">
          </div>
          <div class="consultant-field">
            <label>نام مؤسسه</label>
            <input name="organization" required value="${escapeHTML(data.consultant.organization)}">
          </div>
          <div class="consultant-field full">
            <button class="consultant-btn" type="submit">ذخیره تنظیمات</button>
          </div>
        </form>
      `)}
      <div style="margin-top:18px">
        ${panel("اطلاعات نسخه", `
          <p style="color:#9aa8bc;font-size:12px;line-height:2">
            MPB V10 — پنل نمایشی مشاور<br>
            اطلاعات این نسخه فقط در مرورگر فعلی ذخیره می‌شود.
          </p>
          <button class="consultant-btn danger" data-action="reset-demo">بازنشانی اطلاعات نمایشی</button>
        `)}
      </div>
    `;
  }

  const pages = {
    overview: overviewPage,
    students: studentsPage,
    plans: plansPage,
    reports: reportsPage,
    notes: notesPage,
    settings: settingsPage
  };

  const navigation = [
    ["overview", "▦", "داشبورد"],
    ["students", "♙", "دانش‌آموزان من"],
    ["plans", "▤", "برنامه‌ریزی درسی"],
    ["reports", "◫", "گزارش عملکرد"],
    ["notes", "✎", "یادداشت‌ها"],
    ["settings", "⚙", "تنظیمات"]
  ];

  function render() {
    const root = getRoot();
    const content = pages[currentPage] ? pages[currentPage]() : overviewPage();

    root.innerHTML = `
      <div class="consultant-shell">
        <aside class="consultant-sidebar">
          <div class="consultant-brand">
            <div class="consultant-brand-mark">M</div>
            <div>
              <strong>MPB V10</strong>
              <small>پنل اختصاصی مشاور</small>
            </div>
          </div>

          <div class="consultant-nav-title">حساب نمایشی مشاور</div>
          <select id="consultantPreviewSelect" style="width:100%;margin:0 0 14px;padding:10px;border-radius:9px;background:#172337;color:#e8edf6;border:1px solid #34435d;font:inherit">
            ${window.MPBBridge ? window.MPBBridge.getState().consultants.map(item => `<option value="${escapeHTML(item.id)}" ${item.id === window.MPBBridge.getCurrentConsultantId() ? "selected" : ""}>${escapeHTML(item.name)}</option>`).join("") : `<option value="">مشاور نمونه</option>`}
          </select>
          <div class="consultant-nav-title">منوی اصلی</div>
          <nav class="consultant-nav">
            ${navigation.map(([id, icon, label]) => `
              <button class="${currentPage === id ? "active" : ""}" data-page="${id}">
                <span style="display:inline-block;width:25px">${icon}</span>
                ${label}
              </button>
            `).join("")}
          </nav>

          <div class="consultant-sidebar-footer">
            نسخه نمایشی MPB V10<br>
            پنل مشاور
          </div>
        </aside>

        <main class="consultant-main">
          ${content}
          <div style="margin-top:25px">
            <button class="consultant-btn secondary" data-action="close">بازگشت به برنامه</button>
          </div>
        </main>
      </div>
    `;

    root.style.display = "block";
  }

  function showModal(title, fields, onSave) {
    const root = getRoot();
    const backdrop = document.createElement("div");
    backdrop.className = "consultant-modal-backdrop";

    backdrop.innerHTML = `
      <div class="consultant-modal">
        <h2>${title}</h2>
        <form id="consultantModalForm">
          <div class="consultant-form-grid">
            ${fields}
          </div>
          <div class="consultant-modal-actions">
            <button class="consultant-btn" type="submit">ذخیره</button>
            <button class="consultant-btn secondary" type="button" data-action="cancel-modal">انصراف</button>
          </div>
        </form>
      </div>
    `;

    root.appendChild(backdrop);

    backdrop.querySelector("[data-action='cancel-modal']").onclick = () => backdrop.remove();

    backdrop.querySelector("form").onsubmit = event => {
      event.preventDefault();
      const formData = new FormData(event.target);
      const values = Object.fromEntries(formData.entries());
      if (onSave(values) !== false) {
        save();
        backdrop.remove();
        render();
      }
    };
  }

  function addStudent() {
    showModal("افزودن دانش‌آموز", `
      <div class="consultant-field">
        <label>نام و نام خانوادگی</label>
        <input name="name" required>
      </div>
      <div class="consultant-field">
        <label>پایه تحصیلی</label>
        <input name="grade" required placeholder="مثلاً دهم ریاضی">
      </div>
      <div class="consultant-field">
        <label>شماره تماس</label>
        <input name="phone" inputmode="tel">
      </div>
      <div class="consultant-field">
        <label>میانگین تحصیلی</label>
        <input name="average" type="number" min="0" max="20" step="0.01" value="0">
      </div>
      <div class="consultant-field">
        <label>ساعت مطالعه هفتگی</label>
        <input name="weeklyHours" type="number" min="0" value="0">
      </div>
      <div class="consultant-field">
        <label>درصد پیشرفت</label>
        <input name="progress" type="number" min="0" max="100" value="0">
      </div>
      <div class="consultant-field full">
        <label>یادداشت</label>
        <textarea name="note"></textarea>
      </div>
    `, values => {
      data.students.push({
        id: "cs" + Date.now(),
        name: values.name.trim(),
        grade: values.grade.trim(),
        phone: values.phone.trim(),
        average: Number(values.average || 0),
        weeklyHours: Number(values.weeklyHours || 0),
        progress: Number(values.progress || 0),
        status: "active",
        note: values.note.trim()
      });
    });
  }

  function editStudent(id) {
    const student = data.students.find(item => item.id === id);
    if (!student) return;

    showModal("ویرایش اطلاعات دانش‌آموز", `
      <div class="consultant-field">
        <label>نام</label>
        <input name="name" required value="${escapeHTML(student.name)}">
      </div>
      <div class="consultant-field">
        <label>پایه</label>
        <input name="grade" required value="${escapeHTML(student.grade)}">
      </div>
      <div class="consultant-field">
        <label>شماره تماس</label>
        <input name="phone" value="${escapeHTML(student.phone)}">
      </div>
      <div class="consultant-field">
        <label>میانگین</label>
        <input name="average" type="number" min="0" max="20" step="0.01" value="${student.average}">
      </div>
      <div class="consultant-field">
        <label>ساعت مطالعه هفتگی</label>
        <input name="weeklyHours" type="number" min="0" value="${student.weeklyHours}">
      </div>
      <div class="consultant-field">
        <label>درصد پیشرفت</label>
        <input name="progress" type="number" min="0" max="100" value="${student.progress}">
      </div>
      <div class="consultant-field">
        <label>وضعیت</label>
        <select name="status">
          <option value="active" ${student.status === "active" ? "selected" : ""}>فعال</option>
          <option value="inactive" ${student.status === "inactive" ? "selected" : ""}>غیرفعال</option>
        </select>
      </div>
      <div class="consultant-field full">
        <label>یادداشت</label>
        <textarea name="note">${escapeHTML(student.note)}</textarea>
      </div>
    `, values => {
      Object.assign(student, {
        name: values.name.trim(),
        grade: values.grade.trim(),
        phone: values.phone.trim(),
        average: Number(values.average || 0),
        weeklyHours: Number(values.weeklyHours || 0),
        progress: Number(values.progress || 0),
        status: values.status,
        note: values.note.trim()
      });
    });
  }

  function addPlan() {
    if (!data.students.length) {
      alert("ابتدا یک دانش‌آموز اضافه کنید.");
      return;
    }

    showModal("ثبت برنامه درسی", `
      <div class="consultant-field full">
        <label>دانش‌آموز</label>
        <select name="studentId" required>
          ${data.students.map(student => `
            <option value="${student.id}">${escapeHTML(student.name)}</option>
          `).join("")}
        </select>
      </div>
      <div class="consultant-field">
        <label>عنوان برنامه</label>
        <input name="title" required>
      </div>
      <div class="consultant-field">
        <label>درس</label>
        <input name="subject" required>
      </div>
      <div class="consultant-field">
        <label>تاریخ</label>
        <input name="date" required placeholder="مثلاً 1405/10/15">
      </div>
      <div class="consultant-field">
        <label>ساعت مطالعه</label>
        <input name="hours" type="number" min="1" max="24" required>
      </div>
      <div class="consultant-field full">
        <label>توضیحات</label>
        <textarea name="description"></textarea>
      </div>
    `, values => {
      data.plans.push({
        id: "cp" + Date.now(),
        studentId: values.studentId,
        title: values.title.trim(),
        subject: values.subject.trim(),
        date: values.date.trim(),
        hours: Number(values.hours),
        description: values.description.trim()
      });
    });
  }

  function addNote() {
    if (!data.students.length) {
      alert("ابتدا یک دانش‌آموز اضافه کنید.");
      return;
    }

    showModal("یادداشت جدید", `
      <div class="consultant-field full">
        <label>دانش‌آموز</label>
        <select name="studentId">
          ${data.students.map(student => `
            <option value="${student.id}">${escapeHTML(student.name)}</option>
          `).join("")}
        </select>
      </div>
      <div class="consultant-field full">
        <label>عنوان</label>
        <input name="title" required>
      </div>
      <div class="consultant-field full">
        <label>متن یادداشت</label>
        <textarea name="text" required></textarea>
      </div>
    `, values => {
      data.notes.push({
        id: "cn" + Date.now(),
        studentId: values.studentId,
        title: values.title.trim(),
        text: values.text.trim(),
        date: "امروز"
      });
    });
  }

  function studentDetail(id) {
    const student = data.students.find(item => item.id === id);
    if (!student) return;

    showModal("جزئیات دانش‌آموز", `
      <div class="consultant-field">
        <label>نام</label>
        <input value="${escapeHTML(student.name)}" disabled>
      </div>
      <div class="consultant-field">
        <label>پایه</label>
        <input value="${escapeHTML(student.grade)}" disabled>
      </div>
      <div class="consultant-field">
        <label>میانگین</label>
        <input value="${student.average}" disabled>
      </div>
      <div class="consultant-field">
        <label>ساعت مطالعه هفتگی</label>
        <input value="${student.weeklyHours}" disabled>
      </div>
      <div class="consultant-field">
        <label>درصد پیشرفت</label>
        <input value="${student.progress}%" disabled>
      </div>
      <div class="consultant-field">
        <label>وضعیت</label>
        <input value="${student.status === "active" ? "فعال" : "غیرفعال"}" disabled>
      </div>
      <div class="consultant-field full">
        <label>یادداشت مشاور</label>
        <textarea disabled>${escapeHTML(student.note)}</textarea>
      </div>
    `, () => false);
  }

  function close() {
    const root = document.getElementById(ROOT_ID);
    if (root) root.style.display = "none";
  }

  function open() {
    data = load();
    currentPage = "overview";
    searchText = "";
    render();
  }

  function handleAction(action, id) {
    switch (action) {
      case "close":
        close();
        break;
      case "add-student":
        addStudent();
        break;
      case "edit-student":
        editStudent(id);
        break;
      case "student-detail":
        studentDetail(id);
        break;
      case "add-plan":
        addPlan();
        break;
      case "delete-plan":
        if (confirm("این برنامه حذف شود؟")) {
          data.plans = data.plans.filter(plan => plan.id !== id);
          save();
          render();
        }
        break;
      case "add-note":
        addNote();
        break;
      case "delete-note":
        if (confirm("این یادداشت حذف شود؟")) {
          data.notes = data.notes.filter(note => note.id !== id);
          save();
          render();
        }
        break;
      case "reset-demo":
        if (confirm("اطلاعات مشترک دوباره بارگذاری شود؟")) {
          data = load();
          render();
        }
        break;
    }
  }

  function bindEvents() {
    const root = getRoot();

    root.addEventListener("click", event => {
      const pageButton = event.target.closest("[data-page]");
      if (pageButton) {
        currentPage = pageButton.dataset.page;
        render();
        return;
      }

      const actionButton = event.target.closest("[data-action]");
      if (actionButton) {
        handleAction(actionButton.dataset.action, actionButton.dataset.id);
      }
    });

    root.addEventListener("input", event => {
      if (event.target.id === "consultantSearch") {
        const position = event.target.selectionStart;
        searchText = event.target.value;
        const input = event.target;
        const students = data.students.filter(student =>
          [student.name, student.grade, student.phone]
            .join(" ")
            .toLowerCase()
            .includes(searchText.toLowerCase())
        );

        const table = root.querySelector(".consultant-panel .consultant-table-wrap, .consultant-panel .consultant-empty");
        if (table) {
          const wrapper = document.createElement("div");
          wrapper.innerHTML = studentTable(students);
          table.replaceWith(wrapper.firstElementChild);
        }

        const nextInput = root.querySelector("#consultantSearch");
        if (nextInput) {
          nextInput.focus();
          nextInput.setSelectionRange(position, position);
        }
      }
    });

    root.addEventListener("change", event => {
      if (event.target.id === "consultantPreviewSelect" && window.MPBBridge) {
        if (window.MPBBridge.setCurrentConsultantId(event.target.value)) {
          data = load();
          currentPage = "overview";
          render();
        }
      }
    });

    root.addEventListener("submit", event => {
      if (event.target.id === "consultantSettingsForm") {
        event.preventDefault();
        const formData = new FormData(event.target);
        data.consultant.name = String(formData.get("name") || "").trim();
        data.consultant.organization = String(formData.get("organization") || "").trim();
        save();
        render();
        alert("تنظیمات ذخیره شد.");
      }
    });
  }

  function addEntryButton() {
    if (document.getElementById("mpbConsultantEntryButton")) return;

    const button = document.createElement("button");
    button.id = "mpbConsultantEntryButton";
    button.type = "button";
    button.textContent = "پنل مشاور";
    button.style.cssText = [
      "border:1px solid #b18c42",
      "background:#172337",
      "color:#f1d38b",
      "border-radius:9px",
      "padding:9px 13px",
      "font:inherit",
      "font-size:12px",
      "cursor:pointer",
      "margin-inline-start:7px"
    ].join(";");

    button.addEventListener("click", open);

    const target = document.querySelector(".top-actions");
    if (target) target.appendChild(button);
  }

  function init() {
    bindEvents();
    addEntryButton();

    const observer = new MutationObserver(addEntryButton);
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  window.MPBConsultantPreview = {
    open,
    close
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
