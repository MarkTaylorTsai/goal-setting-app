-- Database schema for the goal-setting API (MySQL 5.7+ / 8.x, MariaDB 10.3+).
-- Usage: mysql -u <user> -p <database> < api/schema.sql

CREATE TABLE IF NOT EXISTS goals (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title        VARCHAR(255) NOT NULL,
  action_plan  TEXT NULL,
  type         ENUM('halfYearly', 'quarterly', 'monthly', 'weekly', 'daily') NOT NULL,
  completed    TINYINT(1) NOT NULL DEFAULT 0,
  completed_at DATETIME NULL,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_goals_type_completed (type, completed)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- One row per item planned on a day of a given week.
-- week_start is the Monday of the week; day_of_week is 0 (Monday) .. 6 (Sunday).
CREATE TABLE IF NOT EXISTS weekly_plans (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  week_start  DATE NOT NULL,
  day_of_week TINYINT UNSIGNED NOT NULL,
  content     VARCHAR(500) NOT NULL,
  done        TINYINT(1) NOT NULL DEFAULT 0,
  goal_id     INT UNSIGNED NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_weekly_plans_week (week_start, day_of_week),
  CONSTRAINT fk_weekly_plans_goal FOREIGN KEY (goal_id) REFERENCES goals (id) ON DELETE SET NULL,
  CONSTRAINT chk_weekly_plans_day CHECK (day_of_week BETWEEN 0 AND 6)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
