package com.vibeverse.repository;

import com.vibeverse.model.Song;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * JDBC Repository for persisted favourite songs.
 */
@Repository
public class FavouriteRepository {

    private final JdbcTemplate jdbcTemplate;

    public FavouriteRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<Song> findAll() {
        String sql = """
                SELECT s.song_id, s.title, s.artist, s.album, s.genre, s.duration,
                       s.cover_url, s.audio_url, s.mood, s.play_count, s.created_at,
                       1 AS is_favourite
                FROM favourites f
                INNER JOIN songs s ON f.song_id = s.song_id
                ORDER BY f.created_at DESC, f.favourite_id DESC
                """;
        return jdbcTemplate.query(sql, SongRepository.getSongRowMapper());
    }

    public boolean isFavourite(int songId) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM favourites WHERE song_id = ?",
                Integer.class,
                songId
        );
        return count != null && count > 0;
    }

    public void add(int songId) {
        jdbcTemplate.update("INSERT IGNORE INTO favourites (song_id) VALUES (?)", songId);
    }

    public boolean remove(int songId) {
        return jdbcTemplate.update("DELETE FROM favourites WHERE song_id = ?", songId) > 0;
    }
}
