-- =============================================================================
-- VibeVerse - Music Playlist Management System
-- MySQL Database Schema (Compatible with MySQL 5.5+ / 5.7 / 8.0)
-- =============================================================================

CREATE DATABASE IF NOT EXISTS vibeverse_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE vibeverse_db;

-- 1. Users table
CREATE TABLE IF NOT EXISTS users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(80) NOT NULL UNIQUE,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    daily_goal_minutes INT NOT NULL DEFAULT 15,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Songs table (genre stored as VARCHAR matching com.vibeverse.enums.Genre)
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Playlists table
CREATE TABLE IF NOT EXISTS playlists (
    playlist_id INT AUTO_INCREMENT PRIMARY KEY,
    playlist_name VARCHAR(120) NOT NULL UNIQUE,
    description VARCHAR(500) DEFAULT '',
    cover_url VARCHAR(500) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Playlist-Songs join table (composite PK prevents duplicate songs per playlist)
CREATE TABLE IF NOT EXISTS playlist_songs (
    playlist_id INT NOT NULL,
    song_id INT NOT NULL,
    added_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (playlist_id, song_id),
    CONSTRAINT fk_ps_playlist FOREIGN KEY (playlist_id)
        REFERENCES playlists(playlist_id) ON DELETE CASCADE,
    CONSTRAINT fk_ps_song FOREIGN KEY (song_id)
        REFERENCES songs(song_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Favourites table (unique constraint on song_id prevents duplicate favourites)
CREATE TABLE IF NOT EXISTS favourites (
    favourite_id INT AUTO_INCREMENT PRIMARY KEY,
    song_id INT NOT NULL UNIQUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_fav_song FOREIGN KEY (song_id)
        REFERENCES songs(song_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Listening History table (backed by Java Stack<Song> in PlaybackHistory.java)
CREATE TABLE IF NOT EXISTS listening_history (
    history_id INT AUTO_INCREMENT PRIMARY KEY,
    song_id INT NOT NULL,
    played_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_history_played_at (played_at),
    CONSTRAINT fk_hist_song FOREIGN KEY (song_id)
        REFERENCES songs(song_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
