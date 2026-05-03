-- Add question/answer_key/rubric to assignments for student submission flow
ALTER TABLE `assignments` ADD COLUMN `question` text;
--> statement-breakpoint
ALTER TABLE `assignments` ADD COLUMN `answer_key` text;
--> statement-breakpoint
ALTER TABLE `assignments` ADD COLUMN `rubric` text;

--> statement-breakpoint
-- Add letter_grade, status, user_id to graded_responses
ALTER TABLE `graded_responses` ADD COLUMN `letter_grade` text;
--> statement-breakpoint
ALTER TABLE `graded_responses` ADD COLUMN `status` text DEFAULT 'graded';
--> statement-breakpoint
-- user_id links graded_response to authenticated student (user table)
ALTER TABLE `graded_responses` ADD COLUMN `user_id` text;
