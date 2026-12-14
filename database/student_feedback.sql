-- =====================================================================
-- Student Feedback and Complaint Management System
-- Database setup file. Import this in phpMyAdmin (Import tab) or run it
-- from the MySQL console. It creates the database, tables, and a default
-- administrator account.
-- =====================================================================

CREATE DATABASE IF NOT EXISTS student_feedback_system
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE student_feedback_system;

-- ---------------------------------------------------------------------
-- users table: stores both students and administrators
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
    last_name   VARCHAR(60)  NOT NULL,
    first_name  VARCHAR(60)  NOT NULL,
    student_id  VARCHAR(30)  NOT NULL,
    email       VARCHAR(120) NOT NULL,
    course_year VARCHAR(60)  NOT NULL,
    password    VARCHAR(255) NOT NULL,           -- bcrypt hash from password_hash()
    role        ENUM('student','admin') NOT NULL DEFAULT 'student',
    created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_users_student_id (student_id),
    UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- feedback table: feedback and complaints submitted by students
-- Deleting a user also deletes their submissions (ON DELETE CASCADE).
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS feedback (
    id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id     INT UNSIGNED NOT NULL,
    title       VARCHAR(150) NOT NULL,
    type        ENUM('Feedback','Complaint') NOT NULL,
    category    ENUM('Academic','Facilities','Faculty','Administration','Student Services','Other') NOT NULL,
    description TEXT NOT NULL,
    status      ENUM('Pending','Under Review','Resolved','Rejected') NOT NULL DEFAULT 'Pending',
    admin_reply TEXT NULL,                       -- administrator's explanation, shown to the student
    replied_at  TIMESTAMP NULL DEFAULT NULL,     -- when the reply was last written or changed
    created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_feedback_user (user_id),
    KEY idx_feedback_status (status),
    CONSTRAINT fk_feedback_user FOREIGN KEY (user_id)
        REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Default administrator account
--   Email:      admin@school.edu
--   Student ID: ADMIN001
--   Password:   Admin@12345
-- The password below is a bcrypt hash made with PHP password_hash().
-- CHANGE THIS PASSWORD after your first login (see README.md).
-- ---------------------------------------------------------------------
INSERT INTO users (last_name, first_name, student_id, email, course_year, password, role)
VALUES (
    'Administrator',
    'System',
    'ADMIN001',
    'admin@school.edu',
    'Administration',
    '$2y$10$a4YXAIsKzZi0mOB2JCBlCOmesi0bVnaN8971W3U0AnXvsXqDqQeru',
    'admin'
)
ON DUPLICATE KEY UPDATE email = email;
