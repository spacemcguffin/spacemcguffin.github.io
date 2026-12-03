document.addEventListener("DOMContentLoaded", function () {
  const search = document.getElementById("diarySearch");
  const wrapper = document.getElementById("diarySearchWrap") || document.querySelector(".diary-search");
  const clearButton = document.getElementById("clearDiarySearch");
  const count = document.getElementById("searchCount");
  const noResults = document.getElementById("diaryNoResults");
  const table = document.querySelector(".maintable table");
  const backToTop = document.getElementById("backToTop");

  if (search && wrapper && clearButton && table) {
    const rows = Array.from(table.querySelectorAll("tbody > tr"));
    const monthRows = rows.filter(row => row.querySelector(".month"));
    const entryRows = rows.filter(row => !row.querySelector(".month") && row.cells.length >= 2);

    function normalizeSearch(text) {
      return text.toLocaleLowerCase()
        .replace(/['‘’“”"]/g, "")
        .replace(/\s+/g, " ")
        .trim();
    }

    function updateSearch() {
      const query = normalizeSearch(search.value);
      let visibleCount = 0;

      entryRows.forEach(row => {
        const titleCell = row.cells[row.cells.length - 1];
        const matches = !query || normalizeSearch(titleCell.textContent).includes(query);
        row.hidden = !matches;
        if (matches) visibleCount += 1;
      });

      monthRows.forEach((monthRow, index) => {
        const nextMonth = monthRows[index + 1];
        let row = monthRow.nextElementSibling;
        let hasVisibleEntry = false;

        while (row && row !== nextMonth) {
          if (!row.querySelector(".month") && row.cells.length >= 2 && !row.hidden) {
            hasVisibleEntry = true;
            break;
          }
          row = row.nextElementSibling;
        }

        monthRow.hidden = query ? !hasVisibleEntry : false;
      });

      wrapper.classList.toggle("has-text", search.value.length > 0);

      if (count) {
        count.textContent = query
          ? visibleCount + (visibleCount === 1 ? " result" : " results")
          : entryRows.length + " entries";
      }

      if (noResults) {
        noResults.hidden = !query || visibleCount !== 0;
      }
    }

    search.addEventListener("input", updateSearch);

    clearButton.addEventListener("click", function () {
      search.value = "";
      updateSearch();
      search.focus();
    });

    updateSearch();
  }

  if (backToTop) {
    function updateBackToTop() {
      backToTop.classList.toggle("visible", window.scrollY > 450);
    }

    window.addEventListener("scroll", updateBackToTop, { passive: true });
    backToTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    updateBackToTop();
  }
});
