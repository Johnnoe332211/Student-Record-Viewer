// Original dataset: loaded once from JSON, never modified afterwards.
let originalRecords = [];

// Bonus: pagination state
const PAGE_SIZE = 5;
let currentPage = 1;

// DOM references
const searchInput   = document.getElementById("searchInput");
const programFilter = document.getElementById("programFilter");
const yearFilter    = document.getElementById("yearFilter");
const sortSelect    = document.getElementById("sortSelect");
const resetBtn      = document.getElementById("resetBtn");
const tableBody     = document.getElementById("tableBody");
const recordCount   = document.getElementById("recordCount");
const messageEl     = document.getElementById("message");
const prevBtn       = document.getElementById("prevBtn");
const nextBtn       = document.getElementById("nextBtn");
const pageInfo      = document.getElementById("pageInfo");
const pagination    = document.getElementById("pagination");

/* ---------- Step 1: Load the data ---------- */
function loadStudents() {
  fetch("students_25.json")
    .then((response) => {
      if (!response.ok) {
        throw new Error("HTTP " + response.status + " while loading students_25.json");
      }
      return response.json();
    })
    .then((data) => {
      // Accept either a plain array or an object that wraps the array.
      const list = Array.isArray(data) ? data : (data.students || data.records || []);
      originalRecords = list.map(normalizeRecord);
      updateTable();
    })
    .catch((error) => {
      console.error(error);
      recordCount.textContent = "Total records displayed: 0";
      pagination.hidden = true;
      showMessage(
        "Could not load student records. Run the project with a local server " +
        "(e.g. VS Code Live Server) and make sure students_25.json is in the same folder.",
        true
      );
    });
}

// Maps common key spellings to one consistent shape.
function normalizeRecord(r) {
  const pick = (...keys) => {
    for (const k of keys) if (r[k] !== undefined && r[k] !== null) return r[k];
    return "";
  };
  return {
    firstName:     String(pick("firstName", "first_name", "firstname", "First Name", "fname")),
    middleInitial: String(pick("middleInitial", "middle_initial", "middleinitial", "Middle Initial", "mi", "MI")),
    lastName:      String(pick("lastName", "last_name", "lastname", "Last Name", "lname")),
    program:       String(pick("program", "Program", "course")),
    yearLevel:     Number(pick("yearLevel", "year_level", "yearlevel", "Year Level", "year"))
  };
}

/* ---------- Step 2: Render the table ---------- */
function renderTable(records) {
  tableBody.innerHTML = "";                       // 1. clear existing rows

  // Pagination: slice only what belongs on the current page
  const totalPages = Math.max(1, Math.ceil(records.length / PAGE_SIZE));
  if (currentPage > totalPages) currentPage = totalPages;
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageRecords = records.slice(start, start + PAGE_SIZE);

  pageRecords.forEach((student) => {              // 2-4. one row per student
    const row = document.createElement("tr");
    [student.firstName, student.middleInitial, student.lastName, student.program, student.yearLevel]
      .forEach((value) => {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
      });
    tableBody.appendChild(row);
  });

  // 5. update count (total matching records, not just this page)
  recordCount.textContent = "Total records displayed: " + records.length;

  if (records.length === 0) {
    showMessage("No matching records found.");
  } else {
    messageEl.hidden = true;
  }

  pageInfo.textContent = "Page " + currentPage + " of " + totalPages;
  prevBtn.disabled = currentPage <= 1;
  nextBtn.disabled = currentPage >= totalPages;
  pagination.hidden = records.length === 0;
}

function showMessage(text, isError = false) {
  messageEl.textContent = text;
  messageEl.className = "message" + (isError ? " error" : "");
  messageEl.hidden = false;
}

/* ---------- Step 3: Search and filters ---------- */
function getFilteredRecords() {
  const query   = searchInput.value.trim().toLowerCase();
  const program = programFilter.value;
  const year    = yearFilter.value;

  return originalRecords.filter((s) => {
    const matchesSearch =
      query === "" ||
      s.firstName.toLowerCase().includes(query) ||
      s.middleInitial.toLowerCase().includes(query) ||
      s.lastName.toLowerCase().includes(query) ||
      s.program.toLowerCase().includes(query);

    const matchesProgram = program === "all" || s.program === program;
    const matchesYear    = year === "all" || s.yearLevel === Number(year);

    return matchesSearch && matchesProgram && matchesYear;
  });
}

/* ---------- Step 4: Sorting ---------- */
function getSortedRecords(records) {
  const sorted = [...records];                    // sort a COPY, never the original
  const option = sortSelect.value;
  const byText = (a, b) => a.localeCompare(b, undefined, { sensitivity: "base" });

  switch (option) {
    case "first-asc":  sorted.sort((a, b) => byText(a.firstName, b.firstName)); break;
    case "first-desc": sorted.sort((a, b) => byText(b.firstName, a.firstName)); break;
    case "last-asc":   sorted.sort((a, b) => byText(a.lastName, b.lastName));   break;
    case "last-desc":  sorted.sort((a, b) => byText(b.lastName, a.lastName));   break;
    case "year-asc":   sorted.sort((a, b) => a.yearLevel - b.yearLevel);        break; // numeric
    case "year-desc":  sorted.sort((a, b) => b.yearLevel - a.yearLevel);        break; // numeric
    default: break;                               // keep file order
  }
  return sorted;
}

/* ---------- Step 5: Update the interface ---------- */
function updateTable() {
  const filtered = getFilteredRecords();          // search + filters first
  const sorted   = getSortedRecords(filtered);    // then sort the result
  renderTable(sorted);
}

// Any change to search/filter/sort goes back to page 1
function onControlChange() {
  currentPage = 1;
  updateTable();
}

searchInput.addEventListener("input", onControlChange);
programFilter.addEventListener("change", onControlChange);
yearFilter.addEventListener("change", onControlChange);
sortSelect.addEventListener("change", onControlChange);

resetBtn.addEventListener("click", () => {
  searchInput.value = "";
  programFilter.value = "all";
  yearFilter.value = "all";
  sortSelect.value = "default";
  onControlChange();
});

prevBtn.addEventListener("click", () => { currentPage--; updateTable(); });
nextBtn.addEventListener("click", () => { currentPage++; updateTable(); });

loadStudents();
