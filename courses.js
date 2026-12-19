(function () {
    var COURSES = [
        { id: "fx", name: "数分", prefix: "", days: "days.json", status: "status.json" },
        { id: "ode", name: "常微分", prefix: "ode", days: "ode-days.json", status: "ode-status.json" },
        { id: "dm", name: "离散", prefix: "dm", days: "dm-days.json", status: "dm-status.json" }
    ];

    var DEFAULT_COURSE = "ode";

    function byId(id) {
        for (var i = 0; i < COURSES.length; i++) {
            if (COURSES[i].id === id) return COURSES[i];
        }
        return byId(DEFAULT_COURSE);
    }

    function fromLocation() {
        var q = (location.search || "").match(/[?&]course=(fx|ode|dm)\b/);
        if (q) return byId(q[1]);
        var path = location.pathname || "";
        var file = path.split("/").pop() || "";
        if (/^ode\d{8}\.html$/i.test(file)) return byId("ode");
        if (/^dm\d{8}\.html$/i.test(file)) return byId("dm");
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
        ".cal-legend .graded,.legend .dot.graded{background:linear-gradient(to bottom,#27ae60 0 66.666%,#7c3aed 66.666% 100%);}";
    document.head.appendChild(style);

    window.FX_COURSES = COURSES;
    window.FX_DEFAULT_COURSE = DEFAULT_COURSE;
    window.fxCourseById = byId;
    window.fxCourseFromLocation = fromLocation;
    window.fxCourseFile = fileOf;
    window.fxCourseDaysUrl = daysUrl;
    window.fxCourseStatusUrl = statusUrl;
    window.fxLoadGraded = loadGraded;
})();
