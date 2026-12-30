
// =====================================================
// CONFIGURATION
// =====================================================

const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p/w500";

let nextFileNumber = 1;
let isLoading = false;

const gallery = document.getElementById("gallery");
const loadMoreButton = document.getElementById("load_more_btn");
const loadStatus = document.getElementById("load_status");

// =====================================================
// SORT MOVIES
// =====================================================

function sortMovies(movies) {

    return movies.sort((a, b) => {

        const dateA = a.most_recent_release_date
            ? new Date(a.most_recent_release_date).getTime()
            : 0;

        const dateB = b.most_recent_release_date
            ? new Date(b.most_recent_release_date).getTime()
            : 0;

        if (dateA !== dateB) {
            return dateB - dateA;
        }

        const vjCompare = Number(a.vj_id) - Number(b.vj_id);

        if (vjCompare !== 0) {
            return vjCompare;
        }

        return Number(a.media_type_id) - Number(b.media_type_id);
    });
}

// =====================================================
// CREATE MOVIE CARDS
// =====================================================


function createMovieCards(movies) {

    return movies.map(movie => {

        const image = movie.image_path
            ? TMDB_IMAGE_BASE + movie.image_path
            : "";

        const mediaType =
            String(movie.media_type_id) === "19" ? "Movie" :
            String(movie.media_type_id) === "20" ? "TV Series" :
            "Other";

        // =============================================
        // VALIDATE POSITIVE NUMBERS
        // =============================================

        const validPositiveNumber = value => {

            if (
                value === null ||
                value === undefined ||
                value === ""
            ) {
                return null;
            }

            const number = Number(value);

            return Number.isFinite(number) && number > 0
                ? number
                : null;
        };

        // =============================================
        // HIGHEST SEASON NUMBER
        // =============================================

        const seasonNumbers = Array.isArray(movie.seasons)
            ? movie.seasons
                .map(s => validPositiveNumber(s.season_number))
                .filter(n => n !== null)
            : [];

        const highestSeasonNumber = seasonNumbers.length > 0
            ? Math.max(...seasonNumbers)
            : null;

        // =============================================
        // HIGHEST EPISODE NUMBER
        // AND ITS HIGHEST PORTION
        // =============================================

        let highestEpisode = null;

        if (Array.isArray(movie.episodes)) {

            const validEpisodes = movie.episodes.filter(
                e => validPositiveNumber(e.episode_number) !== null
            );

            if (validEpisodes.length > 0) {

                const highestEpisodeNumber = Math.max(
                    ...validEpisodes.map(e =>
                        validPositiveNumber(e.episode_number)
                    )
                );

                const lastEpisode = validEpisodes.find(
                    e => Number(e.episode_number) === highestEpisodeNumber
                );

                const portionNumbers = Array.isArray(lastEpisode.portions)
                    ? lastEpisode.portions
                        .map(p => validPositiveNumber(p.portion_number))
                        .filter(n => n !== null)
                    : [];

                if (portionNumbers.length > 0) {

                    const highestPortionNumber = Math.max(...portionNumbers);

                    highestEpisode =
                        `${highestEpisodeNumber}.${highestPortionNumber}`;

                } else {

                    highestEpisode = highestEpisodeNumber;
                }
            }
        }

        // =============================================
        // TOTAL VJ EPISODES
        // =============================================

        let vjEpisodes = null;

        if (Array.isArray(movie.episodes)) {

            let total = 0;

            movie.episodes.forEach(episode => {

                const portions = Array.isArray(episode.portions)
                    ? episode.portions.filter(
                        p => validPositiveNumber(p.portion_number) !== null
                    )
                    : [];

                if (portions.length > 0) {
                    total += portions.length;
                } else if (
                    validPositiveNumber(episode.episode_number) !== null
                ) {
                    total++;
                }
            });

            vjEpisodes = total > 0 ? total : null;
        }

        // =============================================
        // BUILD METADATA
        // =============================================

        const metadata = [];

        if (highestSeasonNumber !== null) {
            metadata.push(`Sn${highestSeasonNumber}`);
        }

        if (highestEpisode !== null) {
            metadata.push(`Ep${highestEpisode}`);
        }

        if (vjEpisodes !== null) {
            metadata.push(`Episodes:${vjEpisodes}`);
        }

        // =============================================
        // RETURN CARD
        // =============================================

        return `
            <article class="movie-card">

                <img
                    src="${escapeHTML(image)}"
                    alt="${escapeHTML(movie.title)}"
                    loading="lazy"
                    onerror="this.style.display='none'"
                >

                <div class="movie-info">

                    <h3>${escapeHTML(movie.title)}</h3>

                    <p>${escapeHTML(movie.vj_name || "")}</p>

                    <p>${mediaType}</p>

                    ${metadata.length > 0 ? `
                        <p class="movie-metadata">
                            ${metadata.map(escapeHTML).join(" ")}
                        </p>
                    ` : ""}

                </div>

            </article>
        `;

    }).join("");
}


// =====================================================
// FETCH JSON FILE
// =====================================================

async function fetchMoviesFile(filename) {

    const response = await fetch(
        `data/${filename}`,
        {
            cache: "no-store"
        }
    );

    // File does not exist
    if (response.status === 404) {
        return null;
    }

    if (!response.ok) {
        throw new Error(`Failed to load ${filename}`);
    }

    const result = await response.json();

    if (!result.success || !Array.isArray(result.data)) {
        throw new Error(`Invalid data in ${filename}`);
    }

    return result.data;
}

// =====================================================
// LOAD INITIAL MOVIES
// =====================================================

async function loadMovies() {

    try {

        isLoading = true;

        loadMoreButton.disabled = true;
        loadStatus.textContent = "Loading movies...";

        const movies = await fetchMoviesFile("movies.json");

        if (!movies || movies.length === 0) {
            throw new Error("No movies found in movies.json");
        }

        const sortedMovies = sortMovies(movies);

        gallery.innerHTML = createMovieCards(sortedMovies);

        // Prepare Load More button
        loadMoreButton.hidden = false;
        loadMoreButton.disabled = false;

        loadStatus.textContent = "";

    } catch (error) {

        console.error(error);

        gallery.textContent = "Unable to load movies.";

        loadStatus.textContent = "Failed to load movies.";

        loadMoreButton.hidden = true;

    } finally {

        isLoading = false;

    }
}

// =====================================================
// LOAD NEXT JSON FILE
// =====================================================

async function loadMoreMovies() {

    if (isLoading) return;

    try {

        isLoading = true;

        loadMoreButton.disabled = true;
        loadMoreButton.textContent = "Loading...";

        loadStatus.textContent = "";

        const filename = `movies${nextFileNumber}.json`;

        console.log(`Fetching: data/${filename}`);

        const movies = await fetchMoviesFile(filename);

        // No more JSON files
        if (!movies || movies.length === 0) {

            loadMoreButton.hidden = true;

            loadStatus.textContent = "No more movies available.";

            return;
        }

        const sortedMovies = sortMovies(movies);

        // Append movies without removing existing cards
        gallery.insertAdjacentHTML(
            "beforeend",
            createMovieCards(sortedMovies)
        );

        // Prepare next filename
        nextFileNumber++;

        loadMoreButton.textContent = "Load More";

    } catch (error) {

        console.error(error);

        loadStatus.textContent =
            "Unable to load more movies. Please try again.";

    } finally {

        isLoading = false;

        if (!loadMoreButton.hidden) {

            loadMoreButton.disabled = false;
            loadMoreButton.textContent = "Load More";

        }
    }
}

// =====================================================
// ESCAPE HTML
// =====================================================

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);

}

// =====================================================
// BUTTON EVENT
// =====================================================

loadMoreButton.addEventListener(
    "click",
    loadMoreMovies
);

// =====================================================
// INITIALIZE APPLICATION
// =====================================================

loadMovies();
