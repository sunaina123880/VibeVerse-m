# VibeVerse – Music Playlist Management System

> **"Your Music. Your Mood. Your Universe."**

VibeVerse is a full-stack **Java Mini Project** built with **Spring Boot**, **Spring JDBC**, **MySQL**, **HTML5/CSS3**, **Vanilla JavaScript**, and **Chart.js**. It pairs a commercial-grade dark-violet streaming UI and persistent HTML5 audio player with real backend business logic demonstrating core Java Object-Oriented Programming and data structures.

---

## Key Features

- **Home Dashboard**: Live statistics cards (Total Songs, Total Playlists, Total Songs Played, Favourite Songs), Recently Played 5 tracks, Your Favourite Mixes, interactive *Made For Your Mood* cards, Weekly Listening Activity chart, Listening Streak, Listening Personality, Daily Music Goal tracker, and Quick Actions.
- **Discover Page**: Rule-based Java Recommendation Engine (`RecommendationService.java`) explaining *why* each track is suggested, Mood Selector, Trending Songs, Popular Artists, Recently Added Songs, Genre Collections, and **"Surprise Me"** random playback.
- **Music Library**: Dual **Table View** and **Album Grid View**, live search, Genre enum filtering (`POP`, `ROCK`, `CLASSICAL`, `JAZZ`, `HIPHOP`, `KPOP`), sorting (Name, Artist, Recently Added, Most Played), Add/Edit/Delete song modals with validation & delete confirmation.
- **Playlist Management**: Create, rename, and delete playlists; multi-select song addition with duplicate prevention; auto-calculated song count and total duration; Play All, Shuffle Playlist, Repeat Playlist; **Quick Mix Generator** by Genre; default `"My First Mix"` playlist.
- **Favourites**: Persistent starred songs stored in MySQL (`favourites` table) with live search and quick playlist assignment.
- **Persistent Music Player**: Bottom Spotify-style bar + dedicated **Music Player** page with Play/Pause, Next/Previous, Seek bar, Volume/Mute, Shuffle, Repeat (Off/Playlist/Song), error handling with Skip-to-Next, and runtime switching between `AudioPlayer` (Standard) and `PremiumPlayer` (Hi-Fi Spatial Audio).
- **Recently Played & Undo Last Played**: Powered by Java's `Stack<Song>` (`PlaybackHistory.java`), persisted in MySQL and restored on startup, featuring a live LIFO Stack visualizer and **Undo Last Played (`popSong()`)**.
- **Music Reports & Analytics**: 5 interactive **Chart.js** visualizations (Genre Distribution, Weekly Listening Activity, Most Played Songs, Artist Popularity, Listening Trends) plus dynamic insights generated from real SQL queries (`MusicReportService.java`).
- **About Project**: Viva-ready architecture diagram and plain-language explanations of every Java concept with exact source file references.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | HTML5, CSS3 (Glassmorphism + Dark Violet Theme), Vanilla JavaScript (ES6+), Chart.js 4, Font Awesome 6, Google Fonts (Inter, Plus Jakarta Sans) |
| **Backend** | Java 17+ (tested on OpenJDK 25 targeting `--release 17`), Spring Boot 3.4.5, Spring Web, Spring JDBC, Bean Validation |
| **Database** | MySQL (`vibeverse_db`) with `mysql-connector-j` 8.0.33 |
| **Build Tool** | Apache Maven / Included Windows Maven Wrapper (`mvnw.cmd`) |

---

## Project Folder Structure

```text
vibeverse/
├── backend/
│   ├── src/main/java/com/vibeverse/
│   │   ├── controller/          # REST API Controllers
│   │   ├── service/             # Business Logic & Recommendation Engine
│   │   ├── repository/          # Spring JDBC DAOs & DatabaseInitializer
│   │   ├── model/               # Song, Playlist, User, ListeningHistoryEntry, RecommendationItem
│   │   ├── enums/               # Genre.java (Enumeration)
│   │   ├── player/              # MusicPlayer.java, AudioPlayer.java, PremiumPlayer.java
│   │   ├── history/             # PlaybackHistory.java (Stack<Song>)
│   │   ├── report/              # MusicReportService.java (SQL Analytics)
│   │   ├── exception/           # Custom Exceptions & GlobalExceptionHandler
│   │   └── VibeVerseApplication.java
│   ├── src/main/resources/
│   │   └── application.properties
│   ├── src/test/java/com/vibeverse/
│   │   └── JavaConceptsTest.java
│   ├── .mvn/wrapper/
│   ├── mvnw.cmd
│   └── pom.xml
├── frontend/
│   ├── index.html
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   ├── api.js
│   │   ├── player.js
│   │   ├── library.js
│   │   ├── playlists.js
│   │   ├── reports.js
│   │   └── app.js
│   └── assets/
│       ├── audio/               # 18 royalty-free synthesized WAV tracks
│       └── covers/              # Custom SVG album & playlist artwork
├── database/
│   ├── schema.sql
│   └── sample_data.sql
├── README.md
└── .gitignore
```

---

## Java Concepts Implemented

1. **Enumeration (`backend/src/main/java/com/vibeverse/enums/Genre.java`)**
   - Defines `POP`, `ROCK`, `CLASSICAL`, `JAZZ`, `HIPHOP`, `KPOP` with display names, accent colors, and descriptions.
   - Stored as strings in MySQL `songs.genre`, parsed into `Genre` enum constants inside `SongRepository`, exposed via `GET /api/genres` to populate UI dropdowns, and used for type-safe filtering (`GET /api/songs/genre/{genre}`).

2. **Inheritance & Runtime Polymorphism (`backend/src/main/java/com/vibeverse/player/`)**
   - Parent class `MusicPlayer.java` defines `playSong()`, `pauseSong()`, `nextSong()`, `previousSong()`, and `displayPlayerInfo()`.
   - Child classes `AudioPlayer.java` (128 kbps Standard Mode) and `PremiumPlayer.java` (320 kbps Hi-Fi Lossless + Spatial 3D Audio + Dynamic EQ + 4s Crossfade) override these methods.
   - `PlayerService.java` maintains a `MusicPlayer activePlayer` parent reference and swaps between `new AudioPlayer()` and `new PremiumPlayer()` at runtime via `POST /api/player/mode`.

3. **Stack (`backend/src/main/java/com/vibeverse/history/PlaybackHistory.java`)**
   - Uses `java.util.Stack<Song>` with `pushSong(Song)`, `popSong()`, `peekLastPlayed()`, `getPlaybackHistory()`, and `isEmpty()`.
   - Every song play pushes onto the Stack and persists to MySQL `listening_history`.
   - Clicking **Undo Last Played** (`DELETE /api/player/history/last`) pops the latest track from the Stack and removes the matching record from MySQL. On startup, `DatabaseInitializer` restores the Stack chronologically from MySQL.

4. **Data Reporting (`backend/src/main/java/com/vibeverse/report/MusicReportService.java`)**
   - Executes live SQL queries (`COUNT`, `SUM`, `GROUP BY`, `DAYNAME`, `DATE_SUB`) via `JdbcTemplate` for total songs, total plays, total listening duration, most played song, most popular artist, favourite genre, most active day, weekly trends, listening streak, daily goal progress, and dynamic insights.

---

## Database Setup (MySQL)

1. Start your MySQL server (e.g., via XAMPP Control Panel or Windows MySQL service on port `3306`).
2. Optionally initialize manually in PowerShell / Command Prompt:

```powershell
# Using XAMPP MySQL (default root with empty password)
Get-Content database\schema.sql | C:\xampp2\mysql\bin\mysql.exe -u root
Get-Content database\sample_data.sql | C:\xampp2\mysql\bin\mysql.exe -u root
```

> **Note:** Spring Boot also includes `DatabaseInitializer.java`, which automatically creates missing tables and seeds `sample_data.sql` if the `songs` table is empty (without overwriting existing user data on restarts).

### MySQL Configuration

Configure credentials in `backend/src/main/resources/application.properties` or via environment variables (never hardcode production passwords):

```powershell
$env:VIBEVERSE_DB_URL = "jdbc:mysql://localhost:3306/vibeverse_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
$env:VIBEVERSE_DB_USER = "root"
$env:VIBEVERSE_DB_PASSWORD = ""
```

---

## How to Run the Application (Windows)

### 1. Start MySQL
Ensure MySQL is running on `localhost:3306` (XAMPP `mysql_start.bat` or MySQL service).

### 2. Run Backend & Frontend Together (Spring Boot serves `frontend/` at port `8080`)

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

Wait until you see `Started VibeVerseApplication in ... seconds`, then open:

```text
http://localhost:8080
```

### 3. Run Unit Tests

```powershell
cd backend
.\mvnw.cmd test
```

### 4. Optional Separate Frontend Server
Spring Boot serves `../frontend/` automatically at `http://localhost:8080`. If you also want to serve `frontend/` separately (e.g., with Python), CORS is already enabled in `VibeVerseApplication.java` and `api.js` automatically targets `http://localhost:8080/api`:

```powershell
cd frontend
python -m http.server 5500
```

---

## REST API Endpoints

| Resource | Method & Path | Description |
|---|---|---|
| **Songs** | `GET /api/songs?sort=popular\|title\|artist\|recent` | List & sort all songs |
| | `GET /api/songs/{id}` | Get single song details |
| | `POST /api/songs` | Add a new song (validated) |
| | `PUT /api/songs/{id}` | Update existing song |
| | `DELETE /api/songs/{id}` | Delete song |
| | `GET /api/songs/search?q=...` | Search by title, artist, album, mood |
| | `GET /api/songs/genre/{genre}` | Filter by `Genre` enum |
| | `GET /api/songs/surprise` | Random song for *Surprise Me* |
| **Genres** | `GET /api/genres` | Return all `Genre` enum values |
| **Playlists** | `GET /api/playlists` | List playlists with counts & duration |
| | `GET /api/playlists/{id}` | Playlist details + songs |
| | `POST /api/playlists` | Create playlist (supports initial songs) |
| | `PUT /api/playlists/{id}` | Rename / edit playlist |
| | `DELETE /api/playlists/{id}` | Delete playlist |
| | `GET /api/playlists/{id}/songs` | List songs in playlist |
| | `POST /api/playlists/{id}/songs/{songId}` | Add song (prevents duplicates) |
| | `POST /api/playlists/{id}/songs/batch` | Add multiple songs at once |
| | `DELETE /api/playlists/{id}/songs/{songId}` | Remove song from playlist |
| | `POST /api/playlists/quick-mix/{genre}` | Generate genre Quick Mix |
| **Favourites** | `GET /api/favourites?q=...` | List / search favourites |
| | `POST /api/favourites/{songId}` | Add to favourites |
| | `DELETE /api/favourites/{songId}` | Remove from favourites |
| **Player & Stack** | `POST /api/player/play/{songId}` | Play song, push to `Stack`, record MySQL history |
| | `POST /api/player/pause` | Pause via polymorphic `MusicPlayer` |
| | `POST /api/player/next` / `previous` | Navigate queue via `MusicPlayer` |
| | `POST /api/player/mode` | Switch `STANDARD` (`AudioPlayer`) / `PREMIUM` (`PremiumPlayer`) |
| | `GET /api/player/current` | Current song & `displayPlayerInfo()` |
| | `GET /api/player/history` | Stack contents & MySQL timeline |
| | `DELETE /api/player/history/last` | Pop last song from `Stack` (Undo) |
| **Reports** | `GET /api/reports/overview` | 9 overview stats, streak, goal, personality, insights |
| | `GET /api/reports/genres` | Genre distribution |
| | `GET /api/reports/weekly` | 7-day listening activity & duration |
| | `GET /api/reports/top-songs` | Most played songs |
| | `GET /api/reports/top-artists` | Top artists |
| **Recommendations & About** | `GET /api/recommendations` | Rule-based personalized recommendations |
| | `GET /api/recommendations/mood/{mood}` | Mood-filtered recommendations |
| | `GET /api/about` | Project & Java concepts summary |

---

## Troubleshooting

- **MySQL Connection Refused (`localhost:3306`)**: Verify MySQL is running (`Get-NetTCPConnection -LocalPort 3306`) and check `VIBEVERSE_DB_USER` / `VIBEVERSE_DB_PASSWORD`.
- **Port `8080` Already in Use**: Set `$env:VIBEVERSE_PORT = "8081"` before running `.\mvnw.cmd spring-boot:run`.
- **Audio Not Playing in Browser**: Modern browsers require a user click before audio playback. Click any Play button on the dashboard or player bar.
- **`JAVA_HOME` Not Set**: `backend\mvnw.cmd` checks `PATH` and Eclipse JustJ installations automatically, or set `$env:JAVA_HOME` to your JDK 17+ directory.
