package com.vibeverse.repository;

import com.vibeverse.enums.Genre;
import com.vibeverse.model.Song;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.sql.Timestamp;
import java.util.List;
import java.util.Optional;

/**
 * JDBC Repository for CRUD, search, genre/mood filtering, and play count updates on songs.
 */
@Repository
public class SongRepository {

    private final JdbcTemplate jdbcTemplate;

    private static final String BASE_SELECT = """
            SELECT s.song_id, s.title, s.artist, s.album, s.genre, s.duration,
                   s.cover_url, s.audio_url, s.mood, s.play_count, s.created_at,
                   CASE WHEN f.favourite_id IS NOT NULL THEN 1 ELSE 0 END AS is_favourite
            FROM songs s
            LEFT JOIN favourites f ON s.song_id = f.song_id
            """;

    private static final RowMapper<Song> SONG_ROW_MAPPER = (rs, rowNum) -> {
        Song song = new Song();
        song.setSongId(rs.getInt("song_id"));
        song.setTitle(rs.getString("title"));
        song.setArtist(rs.getString("artist"));
        song.setAlbum(rs.getString("album"));
        song.setGenre(Genre.fromString(rs.getString("genre")));
        song.setDuration(rs.getInt("duration"));
        song.setCoverUrl(rs.getString("cover_url"));
        song.setAudioUrl(rs.getString("audio_url"));
        song.setMood(rs.getString("mood"));
        song.setPlayCount(rs.getInt("play_count"));
        Timestamp createdTs = rs.getTimestamp("created_at");
        if (createdTs != null) {
            song.setCreatedAt(createdTs.toLocalDateTime());
        }
        song.setFavourite(rs.getInt("is_favourite") == 1);
        return song;
    };

    public SongRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<Song> findAll(String sortBy) {
        String orderClause = switch (sortBy == null ? "" : sortBy.toLowerCase()) {
            case "title", "name" -> " ORDER BY s.title ASC";
            case "artist" -> " ORDER BY s.artist ASC, s.title ASC";
            case "popular", "plays" -> " ORDER BY s.play_count DESC, s.song_id ASC";
            case "recent", "newest" -> " ORDER BY s.created_at DESC, s.song_id DESC";
            default -> " ORDER BY s.song_id ASC";
        };
        return jdbcTemplate.query(BASE_SELECT + orderClause, SONG_ROW_MAPPER);
    }

    public Optional<Song> findById(int songId) {
        List<Song> results = jdbcTemplate.query(BASE_SELECT + " WHERE s.song_id = ?", SONG_ROW_MAPPER, songId);
        return results.stream().findFirst();
    }

    public List<Song> search(String query) {
        String like = "%" + (query == null ? "" : query.trim()) + "%";
        return jdbcTemplate.query(
                BASE_SELECT + " WHERE s.title LIKE ? OR s.artist LIKE ? OR s.album LIKE ? OR s.mood LIKE ? ORDER BY s.play_count DESC, s.title ASC",
                SONG_ROW_MAPPER,
                like, like, like, like
        );
    }

    public List<Song> findByGenre(Genre genre) {
        return jdbcTemplate.query(
                BASE_SELECT + " WHERE s.genre = ? ORDER BY s.play_count DESC, s.title ASC",
                SONG_ROW_MAPPER,
                genre.name()
        );
    }

    public List<Song> findByMood(String mood) {
        return jdbcTemplate.query(
                BASE_SELECT + " WHERE LOWER(s.mood) = LOWER(?) ORDER BY s.play_count DESC, s.title ASC",
                SONG_ROW_MAPPER,
                mood == null ? "" : mood.trim()
        );
    }

    public List<Song> findTopPlayed(int limit) {
        return jdbcTemplate.query(
                BASE_SELECT + " ORDER BY s.play_count DESC, s.song_id ASC LIMIT ?",
                SONG_ROW_MAPPER,
                limit
        );
    }

    public List<Song> findRecentlyAdded(int limit) {
        return jdbcTemplate.query(
                BASE_SELECT + " ORDER BY s.created_at DESC, s.song_id DESC LIMIT ?",
                SONG_ROW_MAPPER,
                limit
        );
    }

    public Song create(Song song) {
        String sql = """
                INSERT INTO songs (title, artist, album, genre, duration, cover_url, audio_url, mood, play_count)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """;
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(connection -> {
            PreparedStatement ps = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, song.getTitle().trim());
            ps.setString(2, song.getArtist().trim());
            ps.setString(3, song.getAlbum().trim());
            ps.setString(4, song.getGenre().name());
            ps.setInt(5, song.getDuration());
            ps.setString(6, song.getCoverUrl().trim());
            ps.setString(7, song.getAudioUrl().trim());
            ps.setString(8, song.getMood().trim());
            ps.setInt(9, song.getPlayCount() != null ? song.getPlayCount() : 0);
            return ps;
        }, keyHolder);

        Number key = keyHolder.getKey();
        if (key != null) {
            return findById(key.intValue()).orElse(song);
        }
        return song;
    }

    public Optional<Song> update(int songId, Song song) {
        String sql = """
                UPDATE songs
                SET title = ?, artist = ?, album = ?, genre = ?, duration = ?,
                    cover_url = ?, audio_url = ?, mood = ?
                WHERE song_id = ?
                """;
        int updated = jdbcTemplate.update(
                sql,
                song.getTitle().trim(),
                song.getArtist().trim(),
                song.getAlbum().trim(),
                song.getGenre().name(),
                song.getDuration(),
                song.getCoverUrl().trim(),
                song.getAudioUrl().trim(),
                song.getMood().trim(),
                songId
        );
        if (updated == 0) {
            return Optional.empty();
        }
        return findById(songId);
    }

    public boolean delete(int songId) {
        return jdbcTemplate.update("DELETE FROM songs WHERE song_id = ?", songId) > 0;
    }

    public void incrementPlayCount(int songId) {
        jdbcTemplate.update("UPDATE songs SET play_count = play_count + 1 WHERE song_id = ?", songId);
    }

    public void decrementPlayCount(int songId) {
        jdbcTemplate.update("UPDATE songs SET play_count = GREATEST(play_count - 1, 0) WHERE song_id = ?", songId);
    }

    public static RowMapper<Song> getSongRowMapper() {
        return SONG_ROW_MAPPER;
    }
}
