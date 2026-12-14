-- =====================================================================
-- Upgrade script: adds admin replies to an EXISTING database.
-- Run this once in phpMyAdmin (SQL tab) if you already imported the old
-- student_feedback.sql and want to keep your data.
-- (New installs do not need this file: student_feedback.sql already has it.)
-- =====================================================================
USE student_feedback_system;

ALTER TABLE feedback
    ADD COLUMN admin_reply TEXT NULL AFTER status,
    ADD COLUMN replied_at  TIMESTAMP NULL DEFAULT NULL AFTER admin_reply;
