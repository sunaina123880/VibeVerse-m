package com.vibeverse.repository;

import com.vibeverse.model.Playlist;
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
 * JDBC Repository for playlists and playlist-song associations.
 */
@Repository
public class PlaylistRepository {

    private final JdbcTemplate jdbcTemplate;

    private static final RowMapper<Playlist> PLAYLIST_ROW_MAPPER = (rs, rowNum) -> {
        Playlist playlist = new Playlist();
        playlist.setPlaylistId(rs.getInt("playlist_id"));
        playlist.setPlaylistName(rs.getString("playlist_name"));
        playlist.setDescription(rs.getString("description"));
        playlist.setCoverUrl(rs.getString("cover_url"));
        Timestamp ts = rs.getTimestamp("created_at");
        if (ts != null) {
            playlist.setCreatedAt(ts.toLocalDateTime());
        }
        playlist.setSongCount(rs.getInt("song_count"));
        playlist.setTotalDuration(rs.getInt("total_duration"));
        return playlist;
    };

    public PlaylistRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<Playlist> findAll() {
        String sql = """
                SELECT p.playlist_id, p.playlist_name, p.description, p.cover_url, p.created_at,
                       COUNT(ps.song_id) AS song_count,
                       COALESCE(SUM(s.duration), 0) AS total_duration
                FROM playlists p
                LEFT JOIN playlist_songs ps ON p.playlist_id = ps.playlist_id
                LEFT JOIN songs s ON ps.song_id = s.song_id
                GROUP BY p.playlist_id, p.playlist_name, p.description, p.cover_url, p.created_at
                ORDER BY p.playlist_id ASC
                """;
        return jdbcTemplate.query(sql, PLAYLIST_ROW_MAPPER);
    }

    public Optional<Playlist> findById(int playlistId) {
        String sql = """
                SELECT p.playlist_id, p.playlist_name, p.description, p.cover_url, p.created_at,
                       COUNT(ps.song_id) AS song_count,
                       COALESCE(SUM(s.duration), 0) AS total_duration
                FROM playlists p
                LEFT JOIN playlist_songs ps ON p.playlist_id = ps.playlist_id
                LEFT JOIN songs s ON ps.song_id = s.song_id
                WHERE p.playlist_id = ?
                GROUP BY p.playlist_id, p.playlist_name, p.description, p.cover_url, p.created_at
                """;
        List<Playlist> results = jdbcTemplate.query(sql, PLAYLIST_ROW_MAPPER, playlistId);
        return results.stream().findFirst();
    }

    public boolean existsByName(String name, Integer excludeId) {
        if (excludeId == null) {
            Integer count = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM playlists WHERE LOWER(playlist_name) = LOWER(?)",
                    Integer.class,
                    name.trim()
            );
            return count != null && count > 0;
        }
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM playlists WHERE LOWER(playlist_name) = LOWER(?) AND playlist_id <> ?",
                Integer.class,
                name.trim(),
                excludeId
        );
        return count != null && count > 0;
    }

    public Playlist create(Playlist playlist) {
        String sql = "INSERT INTO playlists (playlist_name, description, cover_url) VALUES (?, ?, ?)";
        KeyHolder keyHolder = new GeneratedKeyHolder();
        String cover = (playlist.getCoverUrl() == null || playlist.getCoverUrl().isBlank())
                ? "/assets/covers/default-cover.svg"
                : playlist.getCoverUrl().trim();
        String desc = playlist.getDescription() == null ? "" : playlist.getDescription().trim();

        jdbcTemplate.update(connection -> {
            PreparedStatement ps = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, playlist.getPlaylistName().trim());
            ps.setString(2, desc);
            ps.setString(3, cover);
            return ps;
        }, keyHolder);

        Number key = keyHolder.getKey();
        if (key != null) {
            return findById(key.intValue()).orElse(playlist);
        }
        return playlist;
    }

    public Optional<Playlist> update(int playlistId, Playlist playlist) {
        String sql = "UPDATE playlists SET playlist_name = ?, description = ?, cover_url = ? WHERE playlist_id = ?";
        String cover = (playlist.getCoverUrl() == null || playlist.getCoverUrl().isBlank())
                ? "/assets/covers/default-cover.svg"
                : playlist.getCoverUrl().trim();
        String desc = playlist.getDescription() == null ? "" : playlist.getDescription().trim();
        int updated = jdbcTemplate.update(sql, playlist.getPlaylistName().trim(), desc, cover, playlistId);
        if (updated == 0) {
            return Optional.empty();
        }
        return findById(playlistId);
    }

    public boolean delete(int playlistId) {
        return jdbcTemplate.update("DELETE FROM playlists WHERE playlist_id = ?", playlistId) > 0;
    }

    public List<Song> findSongsByPlaylistId(int playlistId) {
        String sql = """
                SELECT s.song_id, s.title, s.artist, s.album, s.genre, s.duration,
                       s.cover_url, s.audio_url, s.mood, s.play_count, s.created_at,
                       CASE WHEN f.favourite_id IS NOT NULL THEN 1 ELSE 0 END AS is_favourite
                FROM playlist_songs ps
                INNER JOIN songs s ON ps.song_id = s.song_id
                LEFT JOIN favourites f ON s.song_id = f.song_id
                WHERE ps.playlist_id = ?
                ORDER BY ps.added_at ASC, s.song_id ASC
                """;
        return jdbcTemplate.query(sql, SongRepository.getSongRowMapper(), playlistId);
    }

    public boolean containsSong(int playlistId, int songId) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM playlist_songs WHERE playlist_id = ? AND song_id = ?",
                Integer.class,
                playlistId,
                songId
        );
        return count != null && count > 0;
    }

    public void addSong(int playlistId, int songId) {
        jdbcTemplate.update(
                "INSERT INTO playlist_songs (playlist_id, song_id) VALUES (?, ?)",
                playlistId,
                songId
        );
    }

    public boolean removeSong(int playlistId, int songId) {
        return jdbcTemplate.update(
                "DELETE FROM playlist_songs WHERE playlist_id = ? AND song_id = ?",
                playlistId,
                songId
        ) > 0;
    }
}
