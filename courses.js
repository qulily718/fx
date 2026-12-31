(function () {
    var COURSES = [
        { id: "fx", name: "数分", prefix: "", days: "days.json", status: "status.json" },
        { id: "ode", name: "常微分", prefix: "ode", days: "ode-days.json", status: "ode-status.json" },
        { id: "dm", name: "离散", prefix: "dm", days: "dm-days.json", status: "dm-status.json" },
        { id: "phy", name: "大物", prefix: "phy", days: "phy-days.json", status: "phy-status.json" }
    ];

    var DEFAULT_COURSE = "fx";

    function byId(id) {
        for (var i = 0; i < COURSES.length; i++) {
            if (COURSES[i].id === id) return COURSES[i];
        }
        return byId(DEFAULT_COURSE);
    }

    function fromLocation() {
        var q = (location.search || "").match(/[?&]course=(fx|ode|dm|phy)\b/);
        if (q) return byId(q[1]);
        var path = location.pathname || "";
        var file = path.split("/").pop() || "";
        if (/^ode\d{8}\.html$/i.test(file)) return byId("ode");
        if (/^dm\d{8}\.html$/i.test(file)) return byId("dm");
        if (/^phy\d{8}\.html$/i.test(file)) return byId("phy");
        if (/^\d{8}\.html$/i.test(file)) return byId("fx");
        return byId(DEFAULT_COURSE);
    }

    function fileOf(course, key) {
        return (course.prefix || "") + key + ".html";
    }

    function daysUrl(course) {
        return course.days;
    }

    function statusUrl(course) {
        return course.status;
    }

    function loadGraded(course) {
        return fetch("graded.json", { cache: "no-store" })
            .then(function (res) { return res.ok ? res.json() : {}; })
            .then(function (obj) {
                var map = {};
                var list = obj && course && obj[course.id];
                if (!Array.isArray(list)) return map;
                list.forEach(function (key) {
                    if (/^\d{8}$/.test(String(key))) map[String(key)] = true;
                });
                return map;
            })
            .catch(function () { return {}; });
    }

    var style = document.createElement("style");
    style.textContent =
        ".fx-courses{display:flex;gap:6px;margin:0 0 12px;}" +
        ".fx-courses button{flex:1;border:1px solid #d5dde0;background:#f4f7f6;color:#2c3e50;" +
        "border-radius:8px;padding:6px 0;font-size:0.85rem;cursor:pointer;line-height:1.2;}" +
        ".fx-courses button.is-on{background:#2c3e50;color:#fff;border-color:#2c3e50;}" +
        ".cal-day.graded,.day.graded,.cal-day.current.graded,.day.today.graded{" +
        "background:linear-gradient(to bottom,#27ae60 0 66.666%,#7c3aed 66.666% 100%)!important;color:#fff!important;font-weight:600;cursor:pointer;}" +
        ".cal-day.graded:hover,.day.graded:hover{filter:brightness(0.94);}" +
        ".cal-legend .graded,.legend .dot.graded{background:linear-gradient(to bottom,#27ae60 0 66.666%,#7c3aed 66.666% 100%);}" +
        ".cal-day.round2.todo,.day.round2.todo{background:#f5b7b1!important;color:#7b241c!important;border-color:#f1948a!important;}" +
        ".cal-day.round2.todo:hover,.day.round2.todo:hover{background:#f1948a!important;}" +
        ".cal-day.round2.done,.day.round2.done{background:#abebc6!important;color:#145a32!important;border-color:#82e0aa!important;}" +
        ".cal-day.round2.done:hover,.day.round2.done:hover{background:#82e0aa!important;}" +
        ".cal-day.round2.graded,.day.round2.graded,.cal-day.current.round2.graded,.day.today.round2.graded{" +
        "background:linear-gradient(to bottom,#abebc6 0 66.666%,#d7bde2 66.666% 100%)!important;color:#4a235a!important;}" +
        ".cal-legend .todo.round2,.legend .dot.todo.round2{background:#f5b7b1;}" +
        ".cal-legend .done.round2,.legend .dot.done.round2{background:#abebc6;}" +
        ".cal-legend .graded.round2,.legend .dot.graded.round2{background:linear-gradient(to bottom,#abebc6 0 66.666%,#d7bde2 66.666% 100%);}" +
        ".cal-day.summary,.day.summary,.cal-day.current.summary,.day.today.summary," +
        ".cal-day.round2.summary,.day.round2.summary,.cal-day.round2.done.summary,.day.round2.done.summary," +
        ".cal-day.round2.todo.summary,.day.round2.todo.summary,.cal-day.graded.summary,.day.graded.summary," +
        ".cal-day.round2.graded.summary,.day.round2.graded.summary{" +
        "background:#e0b422!important;color:#5c4810!important;border-color:#c49612!important;font-weight:700;cursor:pointer;}" +
        ".cal-day.summary:hover,.day.summary:hover,.cal-day.round2.summary:hover,.day.round2.summary:hover{" +
        "background:#c99612!important;color:#fff!important;}" +
        ".cal-legend .summary,.legend .dot.summary{background:#e0b422;}" +
        ".legend span,.cal-legend span{white-space:nowrap;}";
    document.head.appendChild(style);

    var ROUND2_START = "20261222";

    function shownCourseId() {
        var on = document.querySelector(".fx-course.is-on");
        return on ? on.getAttribute("data-course") : "";
    }

    function dayKey(btn) {
        var key = btn.getAttribute("data-key");
        if (key && /^\d{8}$/.test(key)) return key;
        var file = btn.getAttribute("data-file") || "";
        var matched = file.match(/^(?:ode|dm|phy)?(\d{8})\.html$/i);
        return matched ? matched[1] : "";
    }

    var summaryKeys = {};
    var summaryLoading = {};

    function ensureSummaryKey(courseId) {
        if (!courseId || summaryKeys[courseId] || summaryLoading[courseId]) return;
        summaryLoading[courseId] = true;
        fetch(byId(courseId).days, { cache: "no-store" })
            .then(function (res) { return res.ok ? res.json() : []; })
            .then(function (list) {
                var last = "";
                if (Array.isArray(list)) {
                    list.forEach(function (key) {
                        key = String(key);
                        if (/^\d{8}$/.test(key) && key > last) last = key;
                    });
                }
                summaryKeys[courseId] = last;
                summaryLoading[courseId] = false;
                paintCalendarMarks();
            })
            .catch(function () {
                summaryLoading[courseId] = false;
            });
    }

    function paintSummary() {
        var courseId = shownCourseId();
        ensureSummaryKey(courseId);
        var last = summaryKeys[courseId] || "";
        document.querySelectorAll(".cal-day, .day").forEach(function (btn) {
            var key = dayKey(btn);
            btn.classList.toggle("summary", !!(last && key === last));
        });
        document.querySelectorAll(".cal-legend, .legend").forEach(function (legend) {
            if (legend.querySelector(".summary-legend")) return;
            var span = document.createElement("span");
            span.className = "summary-legend";
            var dot = document.createElement("i");
            dot.className = (legend.classList.contains("legend") ? "dot " : "") + "summary";
            span.appendChild(dot);
            span.appendChild(document.createTextNode("总结篇"));
            legend.appendChild(span);
        });
    }

    function paintRound2() {
        var fx = shownCourseId() === "fx";
        document.querySelectorAll(".cal-day, .day").forEach(function (btn) {
            var key = dayKey(btn);
            btn.classList.toggle("round2", !!(fx && key && key >= ROUND2_START));
        });
        document.querySelectorAll(".cal-legend, .legend").forEach(function (legend) {
            var extras = legend.querySelectorAll(".round2-legend");
            if (!fx) {
                extras.forEach(function (node) { node.remove(); });
                return;
            }
            if (extras.length) return;
            [
                ["done", "二轮完成"],
                ["todo", "二轮未完成"],
                ["graded", "二轮已批改"]
            ].forEach(function (item) {
                var span = document.createElement("span");
                span.className = "round2-legend";
                var dot = document.createElement("i");
                dot.className = (legend.classList.contains("legend") ? "dot " : "") + item[0] + " round2";
                span.appendChild(dot);
                span.appendChild(document.createTextNode(item[1]));
                legend.appendChild(span);
            });
        });
    }

    function paintCalendarMarks() {
        paintRound2();
        paintSummary();
    }

    function startRound2Paint() {
        paintCalendarMarks();
        var observer = new MutationObserver(function () { paintCalendarMarks(); });
        observer.observe(document.documentElement, { childList: true, subtree: true });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", startRound2Paint);
    } else {
        startRound2Paint();
    }

    window.FX_COURSES = COURSES;
    window.FX_DEFAULT_COURSE = DEFAULT_COURSE;
    window.fxCourseById = byId;
    window.fxCourseFromLocation = fromLocation;
    window.fxCourseFile = fileOf;
    window.fxCourseDaysUrl = daysUrl;
    window.fxCourseStatusUrl = statusUrl;
    window.fxLoadGraded = loadGraded;
})();
