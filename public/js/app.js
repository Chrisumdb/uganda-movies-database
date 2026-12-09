
const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p/w500";

async function loadMovies() {
    const gallery = document.getElementById("gallery");

    try {
        const response = await fetch("data/movies.json");

        if (!response.ok) {
            throw new Error("Failed to load movies.json");
        }

        const result = await response.json();

        if (!result.success || !Array.isArray(result.data)) {
            throw new Error("Invalid movie data");
        }

        const movies = result.data;

        // Sort movies
        movies.sort((a, b) => {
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

        // Display movies
        gallery.innerHTML = movies.map(movie => {
            const image = movie.image_path
                ? TMDB_IMAGE_BASE + movie.image_path
                : "";

            const mediaType =
                movie.media_type_id === "19" ? "Movie" :
                movie.media_type_id === "20" ? "TV Series" :
                "Other";

            return `
                <article class="movie-card">
                    <img
                        src="${image}"
                        alt="${escapeHTML(movie.title)}"
                        loading="lazy"
                        onerror="this.style.display='none'"
                    >

                    <div class="movie-info">
                        <h3>${escapeHTML(movie.title)}</h3>
                        <p>${escapeHTML(movie.vj_name || "")}</p>
                        <p>${mediaType}</p>
                    </div>
                </article>
            `;
        }).join("");

    } catch (error) {
        console.error(error);
        gallery.textContent = "Unable to load movies.";
    }
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

loadMovies();
