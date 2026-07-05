/* =========================================================
   CINEMASCOPE — app.js
   Talks to the OMDb API (https://www.omdbapi.com) to search
   and display movie/series/episode details.

   STEP 0: Get a free API key at https://www.omdbapi.com/apikey.aspx
   and paste it below before running the project.
   ========================================================= */

const OMDB_API_KEY = "a1519f9e"; // ⚠️ replace with your own free key from omdbapi.com/apikey.aspx
const OMDB_BASE_URL = "https://www.omdbapi.com/";

// ---- DOM references ----
const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("searchInput");
const typeFilter = document.getElementById("typeFilter");
const yearFilter = document.getElementById("yearFilter");
const resultsGrid = document.getElementById("resultsGrid");
const statusArea = document.getElementById("statusArea");
const recentSearchesEl = document.getElementById("recentSearches");
const paginationEl = document.getElementById("pagination");
const prevPageBtn = document.getElementById("prevPage");
const nextPageBtn = document.getElementById("nextPage");
const pageInfoEl = document.getElementById("pageInfo");
const modalOverlay = document.getElementById("modalOverlay");
const modalCard = document.getElementById("modalCard");
const modalContent = document.getElementById("modalContent");
const modalClose = document.getElementById("modalClose");

// ---- App state ----
let currentQuery = "";
let currentPage = 1;
let totalResults = 0;
const RESULTS_PER_PAGE = 10;

// =========================================================
// Utilities
// =========================================================

/** Debounce: waits until the user stops typing before firing */
function debounce(fn, delay = 500) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

function setStatus(html) {
  statusArea.innerHTML = html;
}

function showLoading() {
  setStatus(`<div class="reel-spinner"></div><p>Rolling the film…</p>`);
  renderSkeletonCards();
}

function renderSkeletonCards(count = 10) {
  resultsGrid.innerHTML = Array.from({ length: count })
    .map(
      (_, i) => `
      <div class="skeleton-card" style="animation-delay:${i * 0.04}s">
        <div class="skeleton-card__poster"></div>
        <div class="skeleton-card__line"></div>
        <div class="skeleton-card__line skeleton-card__line--short"></div>
      </div>`
    )
    .join("");
}

function showError(message) {
  setStatus(`<p class="status-error">${message}</p>`);
}

function clearStatus() {
  setStatus("");
}

// =========================================================
// Recent searches (persisted with localStorage)
// =========================================================

function getRecentSearches() {
  try {
    return JSON.parse(localStorage.getItem("cinemascope_recent") || "[]");
  } catch {
    return [];
  }
}

function addRecentSearch(term) {
  let recent = getRecentSearches().filter(
    (t) => t.toLowerCase() !== term.toLowerCase()
  );
  recent.unshift(term);
  recent = recent.slice(0, 6);
  localStorage.setItem("cinemascope_recent", JSON.stringify(recent));
  renderRecentSearches();
}

function renderRecentSearches() {
  const recent = getRecentSearches();
  recentSearchesEl.innerHTML = recent
    .map((term) => `<button type="button" class="recent-chip">${escapeHtml(term)}</button>`)
    .join("");

  recentSearchesEl.querySelectorAll(".recent-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      searchInput.value = chip.textContent;
      runSearch(1);
    });
  });
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

// =========================================================
// API calls
// =========================================================

function checkHttpStatus(response) {
  if (response.ok) return;
  if (response.status === 401) {
    throw new Error("Invalid or expired API key. Get a free key at omdbapi.com/apikey.aspx and update js/app.js.");
  }
  if (response.status === 429) {
    throw new Error("Daily API request limit reached for this key. Get your own free key at omdbapi.com/apikey.aspx.");
  }
  throw new Error(`Network error (status ${response.status}), try again.`);
}

async function searchMovies(query, page = 1) {
  const params = new URLSearchParams({
    apikey: OMDB_API_KEY,
    s: query,
    page: String(page),
  });

  if (typeFilter.value) params.set("type", typeFilter.value);
  if (yearFilter.value) params.set("y", yearFilter.value);

  const response = await fetch(`${OMDB_BASE_URL}?${params.toString()}`);
  checkHttpStatus(response);

  const data = await response.json();
  if (data.Response === "False") {
    throw new Error(data.Error || "No results found.");
  }
  return data; // { Search: [...], totalResults, Response }
}

async function fetchMovieDetails(imdbID) {
  const params = new URLSearchParams({
    apikey: OMDB_API_KEY,
    i: imdbID,
    plot: "full",
  });

  const response = await fetch(`${OMDB_BASE_URL}?${params.toString()}`);
  checkHttpStatus(response);

  const data = await response.json();
  if (data.Response === "False") {
    throw new Error(data.Error || "Details not found.");
  }
  return data;
}

// =========================================================
// Rendering
// =========================================================

const FALLBACK_POSTER =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='300' height='450'>
       <rect width='100%' height='100%' fill='#17171f'/>
       <text x='50%' y='50%' fill='#8b8a94' font-family='sans-serif'
             font-size='18' text-anchor='middle'>No Poster</text>
     </svg>`
  );

function renderResults(movies) {
  resultsGrid.innerHTML = "";

  movies.forEach((movie, index) => {
    const poster = movie.Poster && movie.Poster !== "N/A" ? movie.Poster : FALLBACK_POSTER;

    const card = document.createElement("article");
    card.className = "movie-card";
    card.style.setProperty("--enter-delay", `${index * 0.05}s`);
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");

    card.innerHTML = `
      <div class="movie-card__poster-wrap">
        <img src="${poster}" alt="${escapeHtml(movie.Title)} poster" loading="lazy" />
        <div class="movie-card__spotlight"><span>View details →</span></div>
      </div>
      <div class="movie-card__body">
        <p class="movie-card__title">${escapeHtml(movie.Title)}</p>
        <div class="movie-card__meta">
          <span>${movie.Year}</span>
          <span class="movie-card__type-badge">${movie.Type}</span>
        </div>
      </div>
    `;

    const open = () => openModal(movie.imdbID);
    card.addEventListener("click", open);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") open();
    });

    resultsGrid.appendChild(card);
  });
}

function renderPagination() {
  const totalPages = Math.ceil(totalResults / RESULTS_PER_PAGE);

  if (totalPages <= 1) {
    paginationEl.hidden = true;
    return;
  }

  paginationEl.hidden = false;
  pageInfoEl.textContent = `Page ${currentPage} of ${totalPages}`;
  prevPageBtn.disabled = currentPage <= 1;
  nextPageBtn.disabled = currentPage >= totalPages;
}

// =========================================================
// Modal
// =========================================================

async function openModal(imdbID) {
  modalOverlay.hidden = false;
  document.body.style.overflow = "hidden";
  modalContent.innerHTML = `<div class="reel-spinner"></div>`;

  try {
    const movie = await fetchMovieDetails(imdbID);
    const poster = movie.Poster && movie.Poster !== "N/A" ? movie.Poster : FALLBACK_POSTER;

    const ratingsHtml = (movie.Ratings || [])
      .map(
        (r) => `
        <div class="rating-pill">
          <span class="rating-pill__source">${escapeHtml(r.Source)}</span>
          <span class="rating-pill__value">${escapeHtml(r.Value)}</span>
        </div>`
      )
      .join("");

    modalContent.innerHTML = `
      <img src="${poster}" alt="${escapeHtml(movie.Title)} poster" />
      <div>
        <h2 id="modalTitle">${escapeHtml(movie.Title)}</h2>
        <div class="modal-card__meta-row">
          <span>${escapeHtml(movie.Year)}</span>
          <span>${escapeHtml(movie.Runtime)}</span>
          <span>${escapeHtml(movie.Genre)}</span>
          <span>${escapeHtml(movie.Rated)}</span>
        </div>
        <p class="modal-card__plot">${escapeHtml(movie.Plot)}</p>
        <p class="modal-card__detail"><b>Director:</b> ${escapeHtml(movie.Director)}</p>
        <p class="modal-card__detail"><b>Cast:</b> ${escapeHtml(movie.Actors)}</p>
        <p class="modal-card__detail"><b>Language:</b> ${escapeHtml(movie.Language)}</p>
        <p class="modal-card__detail"><b>Box Office:</b> ${escapeHtml(movie.BoxOffice || "N/A")}</p>
        <div class="modal-card__ratings">${ratingsHtml}</div>
      </div>
    `;
  } catch (err) {
    modalContent.innerHTML = `<p class="status-error">${err.message}</p>`;
  }
}

function closeModal() {
  modalOverlay.hidden = true;
  document.body.style.overflow = "";
}

modalClose.addEventListener("click", closeModal);
modalOverlay.addEventListener("click", (e) => {
  if (e.target === modalOverlay) closeModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !modalOverlay.hidden) closeModal();
});

// =========================================================
// Main search flow
// =========================================================

async function runSearch(page = 1) {
  const query = searchInput.value.trim();
  if (query.length < 2) {
    showError("Type at least 2 characters to search.");
    return;
  }

  currentQuery = query;
  currentPage = page;

  showLoading();
  paginationEl.hidden = true;

  try {
    const data = await searchMovies(query, page);
    totalResults = parseInt(data.totalResults, 10) || 0;
    clearStatus();
    renderResults(data.Search);
    renderPagination();
    addRecentSearch(query);
  } catch (err) {
    resultsGrid.innerHTML = "";
    showError(err.message);
  }
}

// ---- Event listeners ----
searchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  runSearch(1);
});

const debouncedAutoSearch = debounce(() => {
  if (searchInput.value.trim().length >= 2) runSearch(1);
}, 600);

searchInput.addEventListener("input", debouncedAutoSearch);

prevPageBtn.addEventListener("click", () => {
  if (currentPage > 1) runSearch(currentPage - 1);
});

nextPageBtn.addEventListener("click", () => {
  runSearch(currentPage + 1);
});

// ---- Init ----
renderRecentSearches();