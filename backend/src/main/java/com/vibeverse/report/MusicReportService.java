package com.vibeverse.report;

import com.vibeverse.enums.Genre;
import com.vibeverse.model.ListeningHistoryEntry;
import com.vibeverse.model.Song;
import com.vibeverse.model.User;
import com.vibeverse.repository.HistoryRepository;
import com.vibeverse.repository.UserRepository;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.sql.Date;
import java.time.LocalDate;
import java.time.format.TextStyle;
import java.util.*;

/**
 * Data Reporting service executing live SQL aggregation queries against MySQL
 * for VibeVerse Analytics, Charts, Insights, Listening Streak, Daily Goal, and Personality.
 */
@Service
public class MusicReportService {

    private final JdbcTemplate jdbcTemplate;
    private final HistoryRepository historyRepository;
    private final UserRepository userRepository;

    public MusicReportService(JdbcTemplate jdbcTemplate,
                              HistoryRepository historyRepository,
                              UserRepository userRepository) {
        this.jdbcTemplate = jdbcTemplate;
        this.historyRepository = historyRepository;
        this.userRepository = userRepository;
    }

    /**
     * Generates all 9 required overview statistics plus streak, daily goal, personality, and insights.
     */
    public Map<String, Object> getOverviewReport() {
        int totalSongs = queryInt("SELECT COUNT(*) FROM songs");
        int totalPlaylists = queryInt("SELECT COUNT(*) FROM playlists");
        int totalFavourites = queryInt("SELECT COUNT(*) FROM favourites");
        int totalSongsPlayed = queryInt("SELECT COUNT(*) FROM listening_history");
        int totalListeningSeconds = queryInt(
                "SELECT COALESCE(SUM(s.duration), 0) FROM listening_history lh INNER JOIN songs s ON lh.song_id = s.song_id"
        );

        Map<String, Object> mostPlayedSong = getMostPlayedSong();
        Map<String, Object> mostPopularArtist = getMostPopularArtist();
        Map<String, Object> favouriteGenre = getFavouriteGenre();
        String mostActiveDay = getMostActiveListeningDay();
        List<ListeningHistoryEntry> recentlyPlayed = historyRepository.findRecentEntries(5);

        int listeningStreakDays = calculateListeningStreak();
        int todayListeningSeconds = queryInt(
                "SELECT COALESCE(SUM(s.duration), 0) FROM listening_history lh " +
                "INNER JOIN songs s ON lh.song_id = s.song_id " +
                "WHERE DATE(lh.played_at) = CURDATE()"
        );
        User user = userRepository.findPrimaryUser().orElseGet(() -> {
            User fallback = new User();
            fallback.setUserId(1);
            fallback.setUsername("Music Lover");
            fallback.setDailyGoalMinutes(15);
            return fallback;
        });

        String personality = computeListeningPersonality(
                favouriteGenre != null ? String.valueOf(favouriteGenre.get("genre")) : "POP",
                totalSongsPlayed
        );

        List<String> insights = buildDynamicInsights(
                mostPlayedSong,
                mostPopularArtist,
                favouriteGenre,
                mostActiveDay,
                totalSongsPlayed,
                listeningStreakDays
        );

        Map<String, Object> overview = new LinkedHashMap<>();
        overview.put("totalSongs", totalSongs);
        overview.put("totalPlaylists", totalPlaylists);
        overview.put("totalFavourites", totalFavourites);
        overview.put("totalSongsPlayed", totalSongsPlayed);
        overview.put("totalListeningSeconds", totalListeningSeconds);
        overview.put("mostPlayedSong", mostPlayedSong);
        overview.put("mostPopularArtist", mostPopularArtist);
        overview.put("favouriteGenre", favouriteGenre);
        overview.put("mostActiveListeningDay", mostActiveDay);
        overview.put("recentlyPlayed", recentlyPlayed);
        overview.put("listeningStreakDays", listeningStreakDays);
        overview.put("todayListeningSeconds", todayListeningSeconds);
        overview.put("dailyGoalMinutes", user.getDailyGoalMinutes());
        overview.put("username", user.getUsername());
        overview.put("listeningPersonality", personality);
        overview.put("insights", insights);
        return overview;
    }

    public List<Map<String, Object>> getGenreDistribution() {
        String sql = """
                SELECT s.genre,
                       COUNT(DISTINCT s.song_id) AS song_count,
                       COALESCE(SUM(s.play_count), 0) AS total_plays,
                       COUNT(lh.history_id) AS history_plays
                FROM songs s
                LEFT JOIN listening_history lh ON s.song_id = lh.song_id
                GROUP BY s.genre
                ORDER BY total_plays DESC, song_count DESC
                """;
        return jdbcTemplate.query(sql, (rs, rowNum) -> {
            Genre genre = Genre.fromString(rs.getString("genre"));
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("genre", genre.name());
            row.put("displayName", genre.getDisplayName());
            row.put("color", genre.getAccentColor());
            row.put("songCount", rs.getInt("song_count"));
            row.put("totalPlays", rs.getInt("total_plays"));
            row.put("historyPlays", rs.getInt("history_plays"));
            return row;
        });
    }

    public List<Map<String, Object>> getWeeklyListeningActivity() {
        String sql = """
                SELECT DATE(lh.played_at) AS play_date,
                       COUNT(*) AS play_count,
                       COALESCE(SUM(s.duration), 0) AS total_duration
                FROM listening_history lh
                INNER JOIN songs s ON lh.song_id = s.song_id
                WHERE lh.played_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
                GROUP BY DATE(lh.played_at)
                ORDER BY play_date ASC
                """;

        Map<LocalDate, Map<String, Object>> byDate = new HashMap<>();
        jdbcTemplate.query(sql, rs -> {
            Date sqlDate = rs.getDate("play_date");
            if (sqlDate != null) {
                LocalDate date = sqlDate.toLocalDate();
                Map<String, Object> entry = new HashMap<>();
                entry.put("plays", rs.getInt("play_count"));
                entry.put("duration", rs.getInt("total_duration"));
                byDate.put(date, entry);
            }
        });

        List<Map<String, Object>> weekly = new ArrayList<>();
        LocalDate today = LocalDate.now();
        for (int offset = 6; offset >= 0; offset--) {
            LocalDate day = today.minusDays(offset);
            Map<String, Object> metrics = byDate.getOrDefault(day, Map.of("plays", 0, "duration", 0));
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("date", day.toString());
            item.put("dayLabel", day.getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.ENGLISH));
            item.put("plays", metrics.get("plays"));
            item.put("durationSeconds", metrics.get("duration"));
            weekly.add(item);
        }
        return weekly;
    }

    public List<Map<String, Object>> getTopSongs(int limit) {
        String sql = """
                SELECT song_id, title, artist, album, genre, duration, cover_url, play_count
                FROM songs
                ORDER BY play_count DESC, song_id ASC
                LIMIT ?
                """;
        return jdbcTemplate.query(sql, (rs, rowNum) -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("songId", rs.getInt("song_id"));
            row.put("title", rs.getString("title"));
            row.put("artist", rs.getString("artist"));
            row.put("album", rs.getString("album"));
            row.put("genre", rs.getString("genre"));
            row.put("duration", rs.getInt("duration"));
            row.put("coverUrl", rs.getString("cover_url"));
            row.put("playCount", rs.getInt("play_count"));
            return row;
        }, limit);
    }

    public List<Map<String, Object>> getTopArtists(int limit) {
        String sql = """
                SELECT artist,
                       COUNT(*) AS song_count,
                       COALESCE(SUM(play_count), 0) AS total_plays
                FROM songs
                GROUP BY artist
                ORDER BY total_plays DESC, song_count DESC, artist ASC
                LIMIT ?
                """;
        return jdbcTemplate.query(sql, (rs, rowNum) -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("artist", rs.getString("artist"));
            row.put("songCount", rs.getInt("song_count"));
            row.put("totalPlays", rs.getInt("total_plays"));
            return row;
        }, limit);
    }

    private Map<String, Object> getMostPlayedSong() {
        List<Map<String, Object>> top = getTopSongs(1);
        return top.isEmpty() ? null : top.get(0);
    }

    private Map<String, Object> getMostPopularArtist() {
        List<Map<String, Object>> top = getTopArtists(1);
        return top.isEmpty() ? null : top.get(0);
    }

    private Map<String, Object> getFavouriteGenre() {
        String sql = """
                SELECT genre, COALESCE(SUM(play_count), 0) AS total_plays
                FROM songs
                GROUP BY genre
                ORDER BY total_plays DESC
                LIMIT 1
                """;
        List<Map<String, Object>> list = jdbcTemplate.query(sql, (rs, rowNum) -> {
            Genre g = Genre.fromString(rs.getString("genre"));
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("genre", g.name());
            row.put("displayName", g.getDisplayName());
            row.put("totalPlays", rs.getInt("total_plays"));
            return row;
        });
        return list.isEmpty() ? null : list.get(0);
    }

    private String getMostActiveListeningDay() {
        String sql = """
                SELECT DAYNAME(played_at) AS day_name, COUNT(*) AS plays
                FROM listening_history
                GROUP BY DAYNAME(played_at)
                ORDER BY plays DESC
                LIMIT 1
                """;
        List<String> days = jdbcTemplate.query(sql, (rs, rowNum) -> rs.getString("day_name"));
        return days.isEmpty() ? "N/A" : days.get(0);
    }

    private int calculateListeningStreak() {
        String sql = "SELECT DISTINCT DATE(played_at) AS d FROM listening_history ORDER BY d DESC";
        List<LocalDate> dates = jdbcTemplate.query(sql, (rs, rowNum) -> rs.getDate("d").toLocalDate());
        if (dates.isEmpty()) {
            return 0;
        }
        LocalDate expected = LocalDate.now();
        if (!dates.contains(expected)) {
            expected = expected.minusDays(1);
        }
        int streak = 0;
        for (LocalDate d : dates) {
            if (d.equals(expected)) {
                streak++;
                expected = expected.minusDays(1);
            } else if (d.isBefore(expected)) {
                break;
            }
        }
        return streak;
    }

    private String computeListeningPersonality(String topGenre, int totalPlays) {
        if (totalPlays == 0) {
            return "The Fresh Listener";
        }
        int distinctGenres = queryInt(
                "SELECT COUNT(DISTINCT s.genre) FROM listening_history lh INNER JOIN songs s ON lh.song_id = s.song_id"
        );
        int nightPlays = queryInt(
                "SELECT COUNT(*) FROM listening_history WHERE HOUR(played_at) >= 21 OR HOUR(played_at) <= 4"
        );

        if (nightPlays > totalPlays * 0.45) {
            return "The Night Owl";
        }
        if (distinctGenres >= 5 && totalPlays >= 15) {
            return "The Explorer";
        }
        return switch (topGenre.toUpperCase()) {
            case "POP" -> "The Pop Enthusiast";
            case "ROCK" -> "The Rock Rebel";
            case "JAZZ", "CLASSICAL" -> "The Chill Listener";
            case "KPOP" -> "The Hallyu Trendsetter";
            case "HIPHOP" -> "The Rhythm Architect";
            default -> "The Vibe Curator";
        };
    }

    private List<String> buildDynamicInsights(Map<String, Object> mostPlayedSong,
                                              Map<String, Object> mostPopularArtist,
                                              Map<String, Object> favouriteGenre,
                                              String mostActiveDay,
                                              int totalSongsPlayed,
                                              int streakDays) {
        List<String> insights = new ArrayList<>();
        if (totalSongsPlayed == 0) {
            insights.add("Start playing songs in VibeVerse to unlock personalized listening insights.");
            return insights;
        }
        if (favouriteGenre != null) {
            insights.add(favouriteGenre.get("displayName") + " is your most listened-to genre with "
                    + favouriteGenre.get("totalPlays") + " total plays.");
        }
        if (mostActiveDay != null && !"N/A".equals(mostActiveDay)) {
            insights.add("You listened to music most frequently on " + mostActiveDay + ".");
        }
        if (mostPopularArtist != null) {
            insights.add("Your most played artist is " + mostPopularArtist.get("artist")
                    + " (" + mostPopularArtist.get("totalPlays") + " plays).");
        }
        if (mostPlayedSong != null) {
            insights.add("\"" + mostPlayedSong.get("title") + "\" leads your library with "
                    + mostPlayedSong.get("playCount") + " plays.");
        }
        if (streakDays > 0) {
            insights.add("You are on a " + streakDays + "-day consecutive listening streak!");
        }
        return insights;
    }

    private int queryInt(String sql) {
        Integer value = jdbcTemplate.queryForObject(sql, Integer.class);
        return value != null ? value : 0;
    }
}
