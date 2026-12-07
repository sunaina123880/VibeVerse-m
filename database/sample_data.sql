-- =============================================================================
-- VibeVerse - Sample Data Seed Script
-- =============================================================================
USE vibeverse_db;

-- Default user profile
INSERT IGNORE INTO users (user_id, username, email, password, daily_goal_minutes)
VALUES (1, 'Music Lover', 'listener@vibeverse.app', 'vibeverse-demo', 15);

-- 18 Curated Royalty-Free Songs across all 6 Genres (POP, ROCK, CLASSICAL, JAZZ, HIPHOP, KPOP)
-- and all 6 Moods (Happy, Sad, Energetic, Relaxed, Focused, Romantic)
INSERT IGNORE INTO songs (song_id, title, artist, album, genre, duration, cover_url, audio_url, mood, play_count) VALUES
(1,  'Neon Horizon',                'Aria Nova',             'Electric Dreams',    'POP',       24, '/assets/covers/cover-01.svg', '/assets/audio/track-01.wav', 'Happy',     6),
(2,  'Starlight Echo',              'Luna Pulse',            'Midnight Radio',     'POP',       26, '/assets/covers/cover-02.svg', '/assets/audio/track-02.wav', 'Romantic',  4),
(3,  'Velvet Sky',                  'Zara Vance',            'Prism Heart',        'POP',       22, '/assets/covers/cover-03.svg', '/assets/audio/track-03.wav', 'Relaxed',   3),
(4,  'Thunder Avenue',              'Crimson Voltage',       'High Octane',        'ROCK',      25, '/assets/covers/cover-04.svg', '/assets/audio/track-04.wav', 'Energetic', 5),
(5,  'Asphalt Revival',             'The Iron Chords',       'Neon Garage',        'ROCK',      28, '/assets/covers/cover-05.svg', '/assets/audio/track-05.wav', 'Happy',     2),
(6,  'Fading Embers',               'Echo Canyon',           'Broken Strings',     'ROCK',      24, '/assets/covers/cover-06.svg', '/assets/audio/track-06.wav', 'Sad',       2),
(7,  'Moonlight Sonata Reimagined', 'Clara Sterling',        'Nocturne Suite',     'CLASSICAL', 30, '/assets/covers/cover-07.svg', '/assets/audio/track-07.wav', 'Focused',   4),
(8,  'Autumn Waltz in D',           'Julian Mercer',         'Chamber Tales',      'CLASSICAL', 26, '/assets/covers/cover-08.svg', '/assets/audio/track-08.wav', 'Romantic',  2),
(9,  'Rain on Ivory Keys',          'Elena Rostova',         'Quiet Conservatory', 'CLASSICAL', 28, '/assets/covers/cover-09.svg', '/assets/audio/track-09.wav', 'Sad',       3),
(10, 'Blue Note Espresso',          'Miles Vance Quartet',   'Late Night Lounge',  'JAZZ',      26, '/assets/covers/cover-10.svg', '/assets/audio/track-10.wav', 'Relaxed',   3),
(11, 'Velvet Saxophone',            'Harlem Brass',          'After Hours',        'JAZZ',      24, '/assets/covers/cover-11.svg', '/assets/audio/track-11.wav', 'Romantic',  2),
(12, 'Syncopated Mind',             'Theo Monk Trio',        'Coffeehouse Blues',  'JAZZ',      22, '/assets/covers/cover-12.svg', '/assets/audio/track-12.wav', 'Focused',   2),
(13, 'City Lights Flow',            'K-Metro',               'Concrete Crown',     'HIPHOP',    24, '/assets/covers/cover-13.svg', '/assets/audio/track-13.wav', 'Energetic', 5),
(14, 'Lo-Fi Midnight',              'Jay Zenith',            'Tape Loops Vol. 2',  'HIPHOP',    22, '/assets/covers/cover-14.svg', '/assets/audio/track-14.wav', 'Focused',   6),
(15, 'Rainy Boulevard',             'Drake Solaris',         'Solitude Tape',      'HIPHOP',    26, '/assets/covers/cover-15.svg', '/assets/audio/track-15.wav', 'Sad',       2),
(16, 'Seoul Spark',                 'NOVA-X',                'Starlight Era',      'KPOP',      24, '/assets/covers/cover-16.svg', '/assets/audio/track-16.wav', 'Happy',     7),
(17, 'Cyber Love',                  'Cherry Blossom',        'Hyper Pink',         'KPOP',      22, '/assets/covers/cover-17.svg', '/assets/audio/track-17.wav', 'Energetic', 4),
(18, 'Lavender Mist',               'Haejin',                'Dreamcatcher',       'KPOP',      25, '/assets/covers/cover-18.svg', '/assets/audio/track-18.wav', 'Relaxed',   3);

-- Sample Playlists (including required default "My First Mix")
INSERT IGNORE INTO playlists (playlist_id, playlist_name, description, cover_url) VALUES
(1, 'My First Mix',         'Your starter VibeVerse playlist blending upbeat pop, jazz, and lo-fi.', '/assets/covers/playlist-01.svg'),
(2, 'Late Night Coding',    'Deep focus classical keys, jazz grooves, and midnight lo-fi beats.',     '/assets/covers/playlist-02.svg'),
(3, 'Neon Workout',         'High-energy rock, hip-hop, and K-Pop anthems to power your session.',    '/assets/covers/playlist-03.svg'),
(4, 'Seoul & Pop Anthems',  'Shimmering synth-pop and K-Pop hits for bright moods.',                  '/assets/covers/playlist-04.svg');

-- Playlist Songs
INSERT IGNORE INTO playlist_songs (playlist_id, song_id) VALUES
(1, 1), (1, 10), (1, 14), (1, 16), (1, 4),
(2, 7), (2, 12), (2, 14), (2, 10),
(3, 4), (3, 13), (3, 17), (3, 5),
(4, 16), (4, 17), (4, 1), (4, 2);

-- Favourites
INSERT IGNORE INTO favourites (song_id) VALUES
(1), (7), (10), (14), (16);

-- Seeded Listening History across the past 7 days (total 65 plays matching play_count sums)
INSERT INTO listening_history (song_id, played_at)
SELECT * FROM (
    SELECT 1  AS song_id, DATE_SUB(NOW(), INTERVAL 6 DAY) + INTERVAL 1 HOUR AS played_at UNION ALL
    SELECT 16, DATE_SUB(NOW(), INTERVAL 6 DAY) + INTERVAL 2 HOUR UNION ALL
    SELECT 14, DATE_SUB(NOW(), INTERVAL 6 DAY) + INTERVAL 3 HOUR UNION ALL
    SELECT 4,  DATE_SUB(NOW(), INTERVAL 6 DAY) + INTERVAL 4 HOUR UNION ALL
    SELECT 10, DATE_SUB(NOW(), INTERVAL 6 DAY) + INTERVAL 5 HOUR UNION ALL
    SELECT 7,  DATE_SUB(NOW(), INTERVAL 6 DAY) + INTERVAL 6 HOUR UNION ALL
    SELECT 2,  DATE_SUB(NOW(), INTERVAL 5 DAY) + INTERVAL 1 HOUR UNION ALL
    SELECT 13, DATE_SUB(NOW(), INTERVAL 5 DAY) + INTERVAL 2 HOUR UNION ALL
    SELECT 16, DATE_SUB(NOW(), INTERVAL 5 DAY) + INTERVAL 3 HOUR UNION ALL
    SELECT 14, DATE_SUB(NOW(), INTERVAL 5 DAY) + INTERVAL 4 HOUR UNION ALL
    SELECT 1,  DATE_SUB(NOW(), INTERVAL 5 DAY) + INTERVAL 5 HOUR UNION ALL
    SELECT 17, DATE_SUB(NOW(), INTERVAL 5 DAY) + INTERVAL 6 HOUR UNION ALL
    SELECT 9,  DATE_SUB(NOW(), INTERVAL 5 DAY) + INTERVAL 7 HOUR UNION ALL
    SELECT 3,  DATE_SUB(NOW(), INTERVAL 4 DAY) + INTERVAL 1 HOUR UNION ALL
    SELECT 18, DATE_SUB(NOW(), INTERVAL 4 DAY) + INTERVAL 2 HOUR UNION ALL
    SELECT 16, DATE_SUB(NOW(), INTERVAL 4 DAY) + INTERVAL 3 HOUR UNION ALL
    SELECT 4,  DATE_SUB(NOW(), INTERVAL 4 DAY) + INTERVAL 4 HOUR UNION ALL
    SELECT 13, DATE_SUB(NOW(), INTERVAL 4 DAY) + INTERVAL 5 HOUR UNION ALL
    SELECT 12, DATE_SUB(NOW(), INTERVAL 4 DAY) + INTERVAL 6 HOUR UNION ALL
    SELECT 7,  DATE_SUB(NOW(), INTERVAL 4 DAY) + INTERVAL 7 HOUR UNION ALL
    SELECT 1,  DATE_SUB(NOW(), INTERVAL 3 DAY) + INTERVAL 1 HOUR UNION ALL
    SELECT 2,  DATE_SUB(NOW(), INTERVAL 3 DAY) + INTERVAL 2 HOUR UNION ALL
    SELECT 14, DATE_SUB(NOW(), INTERVAL 3 DAY) + INTERVAL 3 HOUR UNION ALL
    SELECT 11, DATE_SUB(NOW(), INTERVAL 3 DAY) + INTERVAL 4 HOUR UNION ALL
    SELECT 16, DATE_SUB(NOW(), INTERVAL 3 DAY) + INTERVAL 5 HOUR UNION ALL
    SELECT 5,  DATE_SUB(NOW(), INTERVAL 3 DAY) + INTERVAL 6 HOUR UNION ALL
    SELECT 6,  DATE_SUB(NOW(), INTERVAL 3 DAY) + INTERVAL 7 HOUR UNION ALL
    SELECT 8,  DATE_SUB(NOW(), INTERVAL 3 DAY) + INTERVAL 8 HOUR UNION ALL
    SELECT 15, DATE_SUB(NOW(), INTERVAL 2 DAY) + INTERVAL 1 HOUR UNION ALL
    SELECT 13, DATE_SUB(NOW(), INTERVAL 2 DAY) + INTERVAL 2 HOUR UNION ALL
    SELECT 4,  DATE_SUB(NOW(), INTERVAL 2 DAY) + INTERVAL 3 HOUR UNION ALL
    SELECT 17, DATE_SUB(NOW(), INTERVAL 2 DAY) + INTERVAL 4 HOUR UNION ALL
    SELECT 1,  DATE_SUB(NOW(), INTERVAL 2 DAY) + INTERVAL 5 HOUR UNION ALL
    SELECT 10, DATE_SUB(NOW(), INTERVAL 2 DAY) + INTERVAL 6 HOUR UNION ALL
    SELECT 9,  DATE_SUB(NOW(), INTERVAL 2 DAY) + INTERVAL 7 HOUR UNION ALL
    SELECT 14, DATE_SUB(NOW(), INTERVAL 2 DAY) + INTERVAL 8 HOUR UNION ALL
    SELECT 16, DATE_SUB(NOW(), INTERVAL 2 DAY) + INTERVAL 9 HOUR UNION ALL
    SELECT 3,  DATE_SUB(NOW(), INTERVAL 1 DAY) + INTERVAL 1 HOUR UNION ALL
    SELECT 18, DATE_SUB(NOW(), INTERVAL 1 DAY) + INTERVAL 2 HOUR UNION ALL
    SELECT 7,  DATE_SUB(NOW(), INTERVAL 1 DAY) + INTERVAL 3 HOUR UNION ALL
    SELECT 12, DATE_SUB(NOW(), INTERVAL 1 DAY) + INTERVAL 4 HOUR UNION ALL
    SELECT 13, DATE_SUB(NOW(), INTERVAL 1 DAY) + INTERVAL 5 HOUR UNION ALL
    SELECT 2,  DATE_SUB(NOW(), INTERVAL 1 DAY) + INTERVAL 6 HOUR UNION ALL
    SELECT 17, DATE_SUB(NOW(), INTERVAL 1 DAY) + INTERVAL 7 HOUR UNION ALL
    SELECT 4,  DATE_SUB(NOW(), INTERVAL 1 DAY) + INTERVAL 8 HOUR UNION ALL
    SELECT 1,  DATE_SUB(NOW(), INTERVAL 1 DAY) + INTERVAL 9 HOUR UNION ALL
    SELECT 14, DATE_SUB(NOW(), INTERVAL 1 DAY) + INTERVAL 10 HOUR UNION ALL
    SELECT 16, DATE_SUB(NOW(), INTERVAL 1 DAY) + INTERVAL 11 HOUR UNION ALL
    SELECT 5,  DATE_SUB(NOW(), INTERVAL 6 HOUR) UNION ALL
    SELECT 6,  DATE_SUB(NOW(), INTERVAL 5 HOUR) UNION ALL
    SELECT 8,  DATE_SUB(NOW(), INTERVAL 4 HOUR) UNION ALL
    SELECT 9,  DATE_SUB(NOW(), INTERVAL 3 HOUR) UNION ALL
    SELECT 11, DATE_SUB(NOW(), INTERVAL 2 HOUR) UNION ALL
    SELECT 15, DATE_SUB(NOW(), INTERVAL 90 MINUTE) UNION ALL
    SELECT 3,  DATE_SUB(NOW(), INTERVAL 75 MINUTE) UNION ALL
    SELECT 18, DATE_SUB(NOW(), INTERVAL 60 MINUTE) UNION ALL
    SELECT 17, DATE_SUB(NOW(), INTERVAL 50 MINUTE) UNION ALL
    SELECT 13, DATE_SUB(NOW(), INTERVAL 40 MINUTE) UNION ALL
    SELECT 4,  DATE_SUB(NOW(), INTERVAL 35 MINUTE) UNION ALL
    SELECT 2,  DATE_SUB(NOW(), INTERVAL 30 MINUTE) UNION ALL
    SELECT 7,  DATE_SUB(NOW(), INTERVAL 25 MINUTE) UNION ALL
    SELECT 10, DATE_SUB(NOW(), INTERVAL 20 MINUTE) UNION ALL
    SELECT 14, DATE_SUB(NOW(), INTERVAL 15 MINUTE) UNION ALL
    SELECT 1,  DATE_SUB(NOW(), INTERVAL 10 MINUTE) UNION ALL
    SELECT 16, DATE_SUB(NOW(), INTERVAL 5 MINUTE)
) AS seed_hist
WHERE NOT EXISTS (SELECT 1 FROM listening_history LIMIT 1);
