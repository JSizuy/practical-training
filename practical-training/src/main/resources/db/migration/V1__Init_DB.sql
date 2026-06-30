-- Таблица пользователей
CREATE TABLE IF NOT EXISTS users (
                                     id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                     username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'USER'
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Таблица стадионов
CREATE TABLE IF NOT EXISTS stadiums (
                                        id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                        name VARCHAR(150) NOT NULL,
    city VARCHAR(100) NOT NULL,
    capacity INT
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Таблица лиг / турниров
CREATE TABLE IF NOT EXISTS leagues (
                                       id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                       name VARCHAR(150) NOT NULL UNIQUE,
    country VARCHAR(100)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Таблица команд
CREATE TABLE IF NOT EXISTS teams (
                                     id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                     name VARCHAR(100) NOT NULL UNIQUE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Таблица матчей (со всеми внешними ключами)
CREATE TABLE IF NOT EXISTS matches (
                                       id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                       season VARCHAR(20) NOT NULL,
    match_date DATE NOT NULL,
    stadium_id BIGINT NOT NULL,
    league_id BIGINT NOT NULL,
    home_team_id BIGINT NOT NULL,
    away_team_id BIGINT NOT NULL,
    home_score INT NOT NULL,
    away_score INT NOT NULL,

    CONSTRAINT fk_match_stadium FOREIGN KEY (stadium_id) REFERENCES stadiums(id) ON DELETE RESTRICT,
    CONSTRAINT fk_match_league FOREIGN KEY (league_id) REFERENCES leagues(id) ON DELETE RESTRICT,
    CONSTRAINT fk_match_home_team FOREIGN KEY (home_team_id) REFERENCES teams(id) ON DELETE RESTRICT,
    CONSTRAINT fk_match_away_team FOREIGN KEY (away_team_id) REFERENCES teams(id) ON DELETE RESTRICT,

    CONSTRAINT chk_different_teams CHECK (home_team_id <> away_team_id),
    CONSTRAINT chk_home_score_positive CHECK (home_score >= 0),
    CONSTRAINT chk_away_score_positive CHECK (away_score >= 0)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Индекс для оптимизации поиска по датам
CREATE INDEX idx_matches_date ON matches(match_date);