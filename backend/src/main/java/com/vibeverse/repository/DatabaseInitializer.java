package com.vibeverse.repository;

import com.vibeverse.history.PlaybackHistory;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ScriptUtils;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.io.File;
import java.sql.Connection;

/**
 * Ensures database schema exists on startup, seeds sample data ONLY when empty
 * (so restarts preserve all user modifications), and restores PlaybackHistory Stack.
 */
@Component
public class DatabaseInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DatabaseInitializer.class);

    private final DataSource dataSource;
    private final JdbcTemplate jdbcTemplate;
    private final HistoryRepository historyRepository;
    private final PlaybackHistory playbackHistory;

    public DatabaseInitializer(DataSource dataSource,
                               JdbcTemplate jdbcTemplate,
                               HistoryRepository historyRepository,
                               PlaybackHistory playbackHistory) {
        this.dataSource = dataSource;
        this.jdbcTemplate = jdbcTemplate;
        this.historyRepository = historyRepository;
        this.playbackHistory = playbackHistory;
    }

    @Override
    public void run(String... args) {
        ensureSchema();
        seedIfEmpty();
        playbackHistory.restoreFromDatabase(historyRepository.findAllChronologicalSongs());
        log.info("PlaybackHistory Stack restored from MySQL with {} entries.", playbackHistory.size());
    }

    private void ensureSchema() {
        jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS users (
                    user_id INT AUTO_INCREMENT PRIMARY KEY,
                    username VARCHAR(80) NOT NULL UNIQUE,
                    email VARCHAR(150) NOT NULL UNIQUE,
                    password VARCHAR(255) NOT NULL,
                    daily_goal_minutes INT NOT NULL DEFAULT 15,
                    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                """);

        jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS songs (
                    song_id INT AUTO_INCREMENT PRIMARY KEY,
                    title VARCHAR(150) NOT NULL,
                    artist VARCHAR(120) NOT NULL,
                    album VARCHAR(120) NOT NULL,
                    genre VARCHAR(30) NOT NULL,
                    duration INT NOT NULL,
                    cover_url VARCHAR(500) NOT NULL,
                    audio_url VARCHAR(500) NOT NULL,
                    mood VARCHAR(40) NOT NULL,
                    play_count INT NOT NULL DEFAULT 0,
                    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    INDEX idx_songs_genre (genre),
                    INDEX idx_songs_artist (artist),
                    INDEX idx_songs_mood (mood),
                    INDEX idx_songs_play_count (play_count)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                """);

        jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS playlists (
                    playlist_id INT AUTO_INCREMENT PRIMARY KEY,
                    playlist_name VARCHAR(120) NOT NULL UNIQUE,
                    description VARCHAR(500) DEFAULT '',
                    cover_url VARCHAR(500) NOT NULL,
                    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                """);

        jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS playlist_songs (
                    playlist_id INT NOT NULL,
                    song_id INT NOT NULL,
                    added_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    PRIMARY KEY (playlist_id, song_id),
                    CONSTRAINT fk_ps_playlist FOREIGN KEY (playlist_id)
                        REFERENCES playlists(playlist_id) ON DELETE CASCADE,
                    CONSTRAINT fk_ps_song FOREIGN KEY (song_id)
                        REFERENCES songs(song_id) ON DELETE CASCADE
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                """);

        jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS favourites (
                    favourite_id INT AUTO_INCREMENT PRIMARY KEY,
                    song_id INT NOT NULL UNIQUE,
                    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    CONSTRAINT fk_fav_song FOREIGN KEY (song_id)
                        REFERENCES songs(song_id) ON DELETE CASCADE
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                """);

        jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS listening_history (
                    history_id INT AUTO_INCREMENT PRIMARY KEY,
                    song_id INT NOT NULL,
                    played_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    INDEX idx_history_played_at (played_at),
                    CONSTRAINT fk_hist_song FOREIGN KEY (song_id)
                        REFERENCES songs(song_id) ON DELETE CASCADE
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                """);
    }

    private void seedIfEmpty() {
        Integer songCount = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM songs", Integer.class);
        if (songCount != null && songCount > 0) {
            ensureDefaultPlaylistExists();
            return;
        }

        Resource seedScript = resolveSeedScript();
        if (seedScript != null && seedScript.exists()) {
            try (Connection conn = dataSource.getConnection()) {
                ScriptUtils.executeSqlScript(conn, seedScript);
                log.info("Seeded VibeVerse MySQL database from {}", seedScript.getFilename());
            } catch (Exception ex) {
                log.error("Failed executing sample_data.sql: {}", ex.getMessage(), ex);
            }
        } else {
            log.warn("sample_data.sql not found; ensuring default user and My First Mix playlist.");
            ensureDefaultPlaylistExists();
        }
    }

    private void ensureDefaultPlaylistExists() {
        Integer userCount = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM users", Integer.class);
        if (userCount == null || userCount == 0) {
            jdbcTemplate.update(
                    "INSERT IGNORE INTO users (username, email, password, daily_goal_minutes) VALUES (?, ?, ?, ?)",
                    "Music Lover", "listener@vibeverse.app", "vibeverse-demo", 15
            );
        }
        Integer mixCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM playlists WHERE playlist_name = 'My First Mix'", Integer.class);
        if (mixCount == null || mixCount == 0) {
            jdbcTemplate.update(
                    "INSERT IGNORE INTO playlists (playlist_name, description, cover_url) VALUES (?, ?, ?)",
                    "My First Mix",
                    "Your starter VibeVerse playlist.",
                    "/assets/covers/playlist-01.svg"
            );
        }
    }

    private Resource resolveSeedScript() {
        String[] candidates = {
                "../database/sample_data.sql",
                "database/sample_data.sql"
        };
        for (String path : candidates) {
            File file = new File(path);
            if (file.exists() && file.isFile()) {
                return new FileSystemResource(file);
            }
        }
        return null;
    }
}
