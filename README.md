# CINEMASCOPE — Movie Database Search

A cinema-marquee themed movie/series search app built with vanilla HTML, CSS and JavaScript, powered by the [OMDb API](https://www.omdbapi.com).

## Features
- Live search with debounce (auto-searches as you type, after you pause)
- Filter by type (movie / series / episode) and year
- Paginated results (10 per page, matching the OMDb API)
- Click any poster to open a detail modal (plot, cast, ratings, box office)
- Recent searches saved in `localStorage`
- Animated marquee-bulb chase, glowing search bar, staggered card entrance, film-reel loading spinner

## File Structure
```
movie-database-search/
├── index.html
├── css/
│   └── style.css
├── js/
│   └── app.js
└── README.md
```

## Setup
1. Get a free API key: https://www.omdbapi.com/apikey.aspx (choose the FREE tier, verify via email).
2. Open `js/app.js` and replace `YOUR_API_KEY_HERE` with your key.
3. Open `index.html` directly in a browser, or serve it with VS Code's "Live Server" extension for auto-reload.

No build tools, no npm install — pure HTML/CSS/JS.# CINEMASCOPE-Movie-Database-Search
