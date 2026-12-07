package com.vibeverse.repository;

import com.vibeverse.model.User;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.util.List;
import java.util.Optional;

/**
 * JDBC Repository for listener profile and daily listening goal persistence.
 */
@Repository
public class UserRepository {

    private final JdbcTemplate jdbcTemplate;

    public UserRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public Optional<User> findPrimaryUser() {
        String sql = "SELECT user_id, username, email, daily_goal_minutes, created_at FROM users ORDER BY user_id ASC LIMIT 1";
        List<User> users = jdbcTemplate.query(sql, (rs, rowNum) -> {
            User user = new User();
            user.setUserId(rs.getInt("user_id"));
            user.setUsername(rs.getString("username"));
            user.setEmail(rs.getString("email"));
            user.setDailyGoalMinutes(rs.getInt("daily_goal_minutes"));
            Timestamp ts = rs.getTimestamp("created_at");
            if (ts != null) {
                user.setCreatedAt(ts.toLocalDateTime());
            }
            return user;
        });
        return users.stream().findFirst();
    }

    public void updateDailyGoal(int userId, int minutes) {
        jdbcTemplate.update("UPDATE users SET daily_goal_minutes = ? WHERE user_id = ?", minutes, userId);
    }
}
