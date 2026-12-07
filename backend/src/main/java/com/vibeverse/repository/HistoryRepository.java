package com.vibeverse.repository;

import com.vibeverse.enums.Genre;
import com.vibeverse.model.ListeningHistoryEntry;
import com.vibeverse.model.Song;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.sql.Timestamp;
import java.util.List;
import java.util.Optional;

/**
 * JDBC Repository for persisting and restoring listening history from MySQL.
 */
@Repository
public class HistoryRepository {

    private final JdbcTemplate jdbcTemplate;

    public HistoryRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public Integer recordPlay(int songId) {
        String sql = "INSERT INTO listening_history (song_id) VALUES (?)";
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(connection -> {
            PreparedStatement ps = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            ps.setInt(1, songId);
            return ps;
        }, keyHolder);
        Number key = keyHolder.getKey();
        return key != null ? key.intValue() : null;
    }

    public List<ListeningHistoryEntry> findRecentEntries(int limit) {
        String sql = """
                SELECT lh.history_id, lh.played_at,
                       s.song_id, s.title, s.artist, s.album, s.genre, s.duration,
                       s.cover_url, s.audio_url, s.mood, s.play_count, s.created_at,
                       CASE WHEN f.favourite_id IS NOT NULL THEN 1 ELSE 0 END AS is_favourite
                FROM listening_history lh
                INNER JOIN songs s ON lh.song_id = s.song_id
                LEFT JOIN favourites f ON s.song_id = f.song_id
                ORDER BY lh.played_at DESC, lh.history_id DESC
                LIMIT ?
                """;
        return jdbcTemplate.query(sql, (rs, rowNum) -> {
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
            Timestamp songTs = rs.getTimestamp("created_at");
            if (songTs != null) {
                song.setCreatedAt(songTs.toLocalDateTime());
            }
            song.setFavourite(rs.getInt("is_favourite") == 1);

            Timestamp playedTs = rs.getTimestamp("played_at");
            return new ListeningHistoryEntry(
                    rs.getInt("history_id"),
                    song,
                    playedTs != null ? playedTs.toLocalDateTime() : null
            );
        }, limit);
    }

    /**
     * Loads songs chronologically (oldest -> newest) so PlaybackHistory Stack restores
     * with the most recently played song on top.
     */
    public List<Song> findAllChronologicalSongs() {
        String sql = """
                SELECT s.song_id, s.title, s.artist, s.album, s.genre, s.duration,
                       s.cover_url, s.audio_url, s.mood, s.play_count, s.created_at,
                       CASE WHEN f.favourite_id IS NOT NULL THEN 1 ELSE 0 END AS is_favourite
                FROM listening_history lh
                INNER JOIN songs s ON lh.song_id = s.song_id
                LEFT JOIN favourites f ON s.song_id = f.song_id
                ORDER BY lh.played_at ASC, lh.history_id ASC
                """;
        return jdbcTemplate.query(sql, SongRepository.getSongRowMapper());
    }

    public Optional<Integer> findLatestHistoryId() {
        List<Integer> ids = jdbcTemplate.query(
                "SELECT history_id FROM listening_history ORDER BY played_at DESC, history_id DESC LIMIT 1",
                (rs, rowNum) -> rs.getInt("history_id")
        );
        return ids.stream().findFirst();
    }

    public void deleteById(int historyId) {
        jdbcTemplate.update("DELETE FROM listening_history WHERE history_id = ?", historyId);
    }
}
