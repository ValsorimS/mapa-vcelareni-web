(() => {
  const monthIds = ["leden", "unor", "brezen", "duben", "kveten", "cerven", "cervenec", "srpen", "zari", "rijen", "listopad", "prosinec"];
  const currentMonthId = monthIds[new Date().getMonth()];
  document.querySelectorAll(`[data-month-id="${currentMonthId}"]`).forEach((item) => {
    item.classList.add("is-current");
    item.setAttribute("aria-current", "date");
    const meta = item.querySelector(".meta");
    if (meta && !meta.textContent.includes("teď")) meta.textContent = `${meta.textContent} · teď`;
  });

  const checked = JSON.parse(localStorage.getItem("mapaVcelareniChecked") || "{}");
  document.querySelectorAll("[data-topic-check]").forEach((input) => {
    const id = input.getAttribute("data-topic-check");
    input.checked = Boolean(checked[id]);
    input.addEventListener("change", () => {
      checked[id] = input.checked;
      localStorage.setItem("mapaVcelareniChecked", JSON.stringify(checked));
    });
  });

  const searchInput = document.querySelector("#search-input");
  const results = document.querySelector("#search-results");
  let filter = "all";
  const labels = { topic: "Téma", season: "Sezóna", month: "Měsíc", beginner: "Začátečník", situation: "Situace", health: "Zdraví", talk: "Přednáška", review: "Ověřit", coverage: "Pokrytí", area: "Oblast" };
  function renderSearch() {
    if (!searchInput || !results || !window.SEARCH_DATA) return;
    const q = searchInput.value.trim().toLowerCase();
    const items = window.SEARCH_DATA
      .filter((item) => filter === "all" || item.type === filter)
      .filter((item) => !q || `${item.title} ${item.text}`.toLowerCase().includes(q))
      .slice(0, 24);
    results.innerHTML = items.map((item) => `<a class="result" href="${item.url}"><span>${labels[item.type] || item.type}</span><strong>${item.title}</strong><small>${item.text.slice(0, 140)}</small></a>`).join("") || "<p>Nic jsem nenašla. Zkuste obecnější výraz.</p>";
  }
  document.querySelectorAll("[data-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      filter = button.getAttribute("data-filter");
      document.querySelectorAll("[data-filter]").forEach((b) => b.classList.toggle("active", b === button));
      renderSearch();
    });
  });
  searchInput?.addEventListener("input", renderSearch);
  renderSearch();

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/mapa-vcelareni-web/sw.js").catch(() => {});
  }
})();
