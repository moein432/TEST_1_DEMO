(() => {
  "use strict";

  const KEY = "mpb_shared_workspace_v1";
  const ACTIVE_CONSULTANT_KEY = "mpb_demo_active_consultant";
  const ACTIVE_STUDENT_KEY = "mpb_demo_active_student";

  const clone = value => JSON.parse(JSON.stringify(value));
  const readJSON = key => {
    try { return JSON.parse(localStorage.getItem(key) || "null"); }
    catch { return null; }
  };
  const uid = prefix => prefix + "_" + Math.random().toString(36).slice(2, 10);
  const now = () => new Date().toLocaleString("fa-IR");

  function seed() {
    return {
      organizations: [
        { id: "org_demo_1", name: "مجموعه نمونه حسن‌پور", code: "MPB-ORG-01", managerId: "mgr_demo_1", status: "active", createdAt: "نمونه" },
        { id: "org_demo_2", name: "مجموعه آزمایشی دوم", code: "MPB-ORG-02", managerId: "", status: "active", createdAt: "نمونه" }
      ],
      managers: [
        { id: "mgr_demo_1", name: "حسن‌پور", email: "manager@example.com", phone: "", orgId: "org_demo_1", status: "active" }
      ],
      consultants: [
        { id: "con_demo_1", name: "مشاور نمونه ۱", email: "consultant1@example.com", phone: "", orgId: "org_demo_1", status: "active" },
        { id: "con_demo_2", name: "مشاور نمونه ۲", email: "consultant2@example.com", phone: "", orgId: "org_demo_1", status: "active" }
      ],
      students: [
        { id: "stu_demo_1", name: "دانش‌آموز نمونه ۱", email: "student1@example.com", phone: "", orgId: "org_demo_1", consultantId: "con_demo_1", grade: "دهم", status: "active", weeklyHours: 18, average: 19.2, progress: 82, note: "" },
        { id: "stu_demo_2", name: "دانش‌آموز نمونه ۲", email: "student2@example.com", phone: "", orgId: "org_demo_1", consultantId: "con_demo_2", grade: "یازدهم", status: "active", weeklyHours: 14, average: 18.4, progress: 65, note: "" },
        { id: "stu_demo_3", name: "دانش‌آموز نمونه ۳", email: "student3@example.com", phone: "", orgId: "org_demo_2", consultantId: "", grade: "دوازدهم", status: "paused", weeklyHours: 9, average: 17.1, progress: 40, note: "" }
      ],
      plans: [
        { id: "cp1", studentId: "stu_demo_1", title: "برنامه هفتگی ریاضی", subject: "ریاضی", date: "1405/10/10", hours: 8, description: "تمرین تابع و هندسه" },
        { id: "cp2", studentId: "stu_demo_2", title: "مرور فیزیک", subject: "فیزیک", date: "1405/10/11", hours: 6, description: "حل تمرین و مرور نکات" }
      ],
      notes: [
        { id: "cn1", studentId: "stu_demo_1", title: "پیگیری هندسه", text: "جلسه بعدی وضعیت تمرین‌های هندسه بررسی شود.", date: "امروز" }
      ],
      audit: [{ id: uid("log"), action: "راه‌اندازی فضای مشترک MPB", detail: "چهار پنل از یک مجموعه داده نمایشی استفاده می‌کنند.", at: now() }],
      activity: []
    };
  }

  function normalize(state) {
    const base = seed();
    const next = state && typeof state === "object" ? state : base;
    for (const key of ["organizations", "managers", "consultants", "students", "plans", "notes", "audit"]) {
      if (!Array.isArray(next[key])) next[key] = base[key];
    }
    if (!Array.isArray(next.activity)) next.activity = next.audit;
    next.students = next.students.map(student => ({
      weeklyHours: 0, average: 0, progress: 0, note: "", status: "active",
      ...student
    }));
    return next;
  }

  function migrate() {
    const current = readJSON(KEY);
    if (current) return normalize(current);

    const oldOwner = readJSON("mpb_owner_demo_v1");
    const oldManager = readJSON("mpb_manager_demo_v1");
    const oldConsultant = readJSON("mpb_consultant_demo_v1");
    let state = oldOwner && Array.isArray(oldOwner.organizations) && Array.isArray(oldOwner.students)
      ? normalize(oldOwner)
      : seed();

    // Preserve useful consultant metrics and plans from the previous demo data.
    if (oldConsultant && Array.isArray(oldConsultant.students)) {
      const legacyIds = ["stu_demo_1", "stu_demo_2", "stu_demo_3"];
      oldConsultant.students.forEach((student, index) => {
        const target = state.students.find(item => item.id === legacyIds[index]);
        if (target) {
          target.average = Number(student.average ?? target.average);
          target.weeklyHours = Number(student.weeklyHours ?? target.weeklyHours);
          target.progress = Number(student.progress ?? target.progress);
          target.note = student.note || target.note || "";
        }
      });
      if (Array.isArray(oldConsultant.plans)) {
        state.plans = oldConsultant.plans.map(plan => ({
          ...plan,
          studentId: legacyIds[["cs1", "cs2", "cs3"].indexOf(plan.studentId)] || plan.studentId
        }));
      }
      if (Array.isArray(oldConsultant.notes)) {
        state.notes = oldConsultant.notes.map(note => ({
          ...note,
          studentId: legacyIds[["cs1", "cs2", "cs3"].indexOf(note.studentId)] || note.studentId
        }));
      }
    }

    // Migrate manager-only records when no owner workspace existed.
    if ((!oldOwner || !Array.isArray(oldOwner.organizations)) && oldManager) {
      const consultantIds = ["con_demo_1", "con_demo_2"];
      if (Array.isArray(oldManager.consultants)) {
        state.consultants = oldManager.consultants.map((item, index) => ({
          ...item, id: consultantIds[index] || item.id, orgId: item.orgId || "org_demo_1"
        }));
      }
      if (Array.isArray(oldManager.students)) {
        state.students = oldManager.students.map((item, index) => ({
          ...item,
          id: ["stu_demo_1", "stu_demo_2", "stu_demo_3"][index] || item.id,
          orgId: item.orgId || "org_demo_1",
          consultantId: item.consultantId === "mc1" ? "con_demo_1" : item.consultantId === "mc2" ? "con_demo_2" : item.consultantId || "",
          progress: Number(item.progress || 0),
          average: Number(item.average || 0),
          weeklyHours: Number(item.weeklyHours || 0)
        }));
      }
    }

    localStorage.setItem(KEY, JSON.stringify(normalize(state)));
    return normalize(state);
  }

  let state = migrate();

  function getState() {
    state = normalize(readJSON(KEY) || state);
    return clone(state);
  }

  function saveState(next) {
    state = normalize(clone(next));
    localStorage.setItem(KEY, JSON.stringify(state));
    window.dispatchEvent(new CustomEvent("mpb:shared-data-updated", { detail: { updatedAt: Date.now() } }));
    return clone(state);
  }

  function update(mutator) {
    const next = getState();
    mutator(next);
    return saveState(next);
  }

  function getCurrentConsultantId() {
    const saved = localStorage.getItem(ACTIVE_CONSULTANT_KEY);
    const data = getState();
    return data.consultants.some(item => item.id === saved) ? saved : (data.consultants[0]?.id || "");
  }

  function setCurrentConsultantId(id) {
    const data = getState();
    if (!data.consultants.some(item => item.id === id)) return false;
    localStorage.setItem(ACTIVE_CONSULTANT_KEY, id);
    window.dispatchEvent(new CustomEvent("mpb:demo-role-changed"));
    return true;
  }

  function getCurrentStudentId() {
    const saved = localStorage.getItem(ACTIVE_STUDENT_KEY);
    const data = getState();
    return data.students.some(item => item.id === saved) ? saved : (data.students[0]?.id || "");
  }

  function setCurrentStudentId(id) {
    const data = getState();
    if (!data.students.some(item => item.id === id)) return false;
    localStorage.setItem(ACTIVE_STUDENT_KEY, id);
    window.dispatchEvent(new CustomEvent("mpb:demo-role-changed"));
    return true;
  }

  window.MPBBridge = {
    getState, saveState, update,
    getCurrentConsultantId, setCurrentConsultantId,
    getCurrentStudentId, setCurrentStudentId
  };

  window.addEventListener("storage", event => {
    if (event.key === KEY) {
      state = normalize(readJSON(KEY) || state);
      window.dispatchEvent(new CustomEvent("mpb:shared-data-updated", { detail: { external: true } }));
    }
  });
})();