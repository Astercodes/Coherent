CREATE TYPE "public"."message_difficulty" AS ENUM('beginner', 'intermediate', 'advanced');--> statement-breakpoint
CREATE TYPE "public"."message_role" AS ENUM('user', 'ai');--> statement-breakpoint
CREATE TYPE "public"."message_tone" AS ENUM('formal', 'casual', 'neutral');--> statement-breakpoint
CREATE TYPE "public"."session_status" AS ENUM('active', 'completed');--> statement-breakpoint
CREATE TYPE "public"."simulation_category" AS ENUM('interview', 'meeting', 'networking', 'conflict', 'casual', 'negotiation', 'presentation', 'workplace', 'leadership', 'high_stakes');--> statement-breakpoint
CREATE TYPE "public"."simulation_difficulty" AS ENUM('beginner', 'intermediate', 'advanced');--> statement-breakpoint
CREATE TYPE "public"."mission_category" AS ENUM('career', 'social', 'leadership', 'negotiation', 'networking');--> statement-breakpoint
CREATE TYPE "public"."mission_difficulty" AS ENUM('beginner', 'intermediate', 'advanced');--> statement-breakpoint
CREATE TYPE "public"."mission_outcome" AS ENUM('successful', 'partial', 'unsuccessful');--> statement-breakpoint
CREATE TYPE "public"."pattern_context" AS ENUM('professional', 'casual', 'conflict', 'persuasion', 'empathy', 'leadership', 'negotiation');--> statement-breakpoint
CREATE TYPE "public"."pattern_difficulty" AS ENUM('beginner', 'intermediate', 'advanced');--> statement-breakpoint
CREATE TYPE "public"."vault_item_type" AS ENUM('pattern', 'vocabulary', 'template', 'phrase', 'connector', 'structure', 'tone_shift');--> statement-breakpoint
CREATE TYPE "public"."vocabulary_type" AS ENUM('word', 'phrase', 'structure');--> statement-breakpoint
CREATE TYPE "public"."observatory_lab_type" AS ENUM('observation', 'reflection', 'socratic', 'concept', 'challenge', 'reconstruction', 'debate', 'creation', 'wisdom', 'connection');--> statement-breakpoint
CREATE TYPE "public"."observatory_layer" AS ENUM('raw', 'patterns', 'phrases', 'structures', 'tone');--> statement-breakpoint
CREATE TYPE "public"."observatory_session_status" AS ENUM('active', 'completed', 'archived');--> statement-breakpoint
CREATE TYPE "public"."observatory_source_type" AS ENUM('video', 'audio', 'text', 'file');--> statement-breakpoint
CREATE TYPE "public"."library_highlight_color" AS ENUM('yellow', 'blue', 'green', 'pink', 'orange');--> statement-breakpoint
CREATE TYPE "public"."library_progress_status" AS ENUM('not_started', 'in_progress', 'completed');--> statement-breakpoint
CREATE TYPE "public"."library_resource_type" AS ENUM('video', 'audio', 'text', 'document');--> statement-breakpoint
CREATE TABLE "simulation_messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"session_id" integer NOT NULL,
	"role" "message_role" NOT NULL,
	"content" text NOT NULL,
	"pattern_tags" text[] DEFAULT '{}' NOT NULL,
	"tone_indicator" text,
	"feedback" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "simulation_sessions" (
	"id" serial PRIMARY KEY NOT NULL,
	"simulation_id" integer NOT NULL,
	"tone" text DEFAULT 'neutral' NOT NULL,
	"difficulty" text DEFAULT 'beginner' NOT NULL,
	"status" "session_status" DEFAULT 'active' NOT NULL,
	"communication_score" integer,
	"fluency_score" integer,
	"pattern_usage_score" integer,
	"engagement_score" integer,
	"what_worked" text[] DEFAULT '{}',
	"what_to_improve" text[] DEFAULT '{}',
	"patterns_detected" text[] DEFAULT '{}',
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "simulations" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"category" "simulation_category" NOT NULL,
	"difficulty" "simulation_difficulty" NOT NULL,
	"estimated_minutes" integer DEFAULT 10 NOT NULL,
	"tags" text[] DEFAULT '{}' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mission_completions" (
	"id" serial PRIMARY KEY NOT NULL,
	"mission_id" integer NOT NULL,
	"what_happened" text NOT NULL,
	"what_you_said" text NOT NULL,
	"outcome" "mission_outcome" NOT NULL,
	"reflection" text NOT NULL,
	"score" integer DEFAULT 0 NOT NULL,
	"feedback" text DEFAULT '' NOT NULL,
	"patterns_used" text[] DEFAULT '{}' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "missions" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"category" "mission_category" NOT NULL,
	"difficulty" "mission_difficulty" NOT NULL,
	"objectives" text[] DEFAULT '{}' NOT NULL,
	"recommended_patterns" text[] DEFAULT '{}' NOT NULL,
	"estimated_minutes" integer DEFAULT 15 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "patterns" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"formula" text NOT NULL,
	"use_cases" text[] DEFAULT '{}' NOT NULL,
	"example_sentences" text[] DEFAULT '{}' NOT NULL,
	"context" "pattern_context" NOT NULL,
	"difficulty" "pattern_difficulty" NOT NULL,
	"mastery_level" integer DEFAULT 0 NOT NULL,
	"usage_count" integer DEFAULT 0 NOT NULL,
	"connected_to" integer[] DEFAULT '{}' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vault_collection_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"collection_id" integer NOT NULL,
	"vault_item_id" integer NOT NULL,
	"added_at" timestamp with time zone DEFAULT now() NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vault_collections" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"emoji" text DEFAULT '📁' NOT NULL,
	"color" text DEFAULT 'orange' NOT NULL,
	"is_pinned" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vault_drill_history" (
	"id" serial PRIMARY KEY NOT NULL,
	"vault_item_id" integer NOT NULL,
	"scenario" text NOT NULL,
	"response" text NOT NULL,
	"score" integer DEFAULT 0 NOT NULL,
	"feedback" text DEFAULT '' NOT NULL,
	"encouragement" text DEFAULT '' NOT NULL,
	"naturalness" text DEFAULT 'missing' NOT NULL,
	"mastery_score_after" integer DEFAULT 0 NOT NULL,
	"voice_style" text DEFAULT 'natural' NOT NULL,
	"audio_data" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vault_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"dissection_id" integer,
	"type" "vault_item_type" DEFAULT 'pattern' NOT NULL,
	"name" text NOT NULL,
	"content" text NOT NULL,
	"formula" text DEFAULT '' NOT NULL,
	"explanation" text DEFAULT '' NOT NULL,
	"examples" text[] DEFAULT '{}' NOT NULL,
	"practice_prompt" text DEFAULT '' NOT NULL,
	"category" text DEFAULT 'workplace' NOT NULL,
	"secondary_tags" text[] DEFAULT '{}' NOT NULL,
	"tone" text DEFAULT 'neutral' NOT NULL,
	"is_favorite" boolean DEFAULT false NOT NULL,
	"usage_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"source_person" text DEFAULT '' NOT NULL,
	"difficulty" text DEFAULT 'intermediate' NOT NULL,
	"language_category" text DEFAULT '' NOT NULL,
	"formality" text DEFAULT 'hybrid' NOT NULL,
	"last_reviewed_at" timestamp with time zone,
	"mastery_score" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vocabulary" (
	"id" serial PRIMARY KEY NOT NULL,
	"word" text NOT NULL,
	"type" "vocabulary_type" NOT NULL,
	"definition" text NOT NULL,
	"example_usage" text NOT NULL,
	"context" text NOT NULL,
	"mastery_level" integer DEFAULT 0 NOT NULL,
	"frequency" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dissector_analyses" (
	"id" serial PRIMARY KEY NOT NULL,
	"input_text" text NOT NULL,
	"source" text DEFAULT 'text' NOT NULL,
	"detected_patterns" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"extracted_vocabulary" text[] DEFAULT '{}' NOT NULL,
	"extracted_phrases" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"extracted_connectors" text[] DEFAULT '{}' NOT NULL,
	"extracted_structures" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"tone_shifts" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"formula_sequence" text DEFAULT '' NOT NULL,
	"overall_tone" text DEFAULT 'neutral' NOT NULL,
	"insights" text[] DEFAULT '{}' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "score_timeline" (
	"id" serial PRIMARY KEY NOT NULL,
	"score_date" date NOT NULL,
	"communication_score" integer NOT NULL,
	"fluency_score" integer NOT NULL,
	"adaptability_score" integer NOT NULL,
	"engagement_score" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_scores" (
	"id" serial PRIMARY KEY NOT NULL,
	"communication_score" integer DEFAULT 50 NOT NULL,
	"fluency_score" integer DEFAULT 50 NOT NULL,
	"adaptability_score" integer DEFAULT 50 NOT NULL,
	"pattern_mastery_score" integer DEFAULT 0 NOT NULL,
	"vocabulary_score" integer DEFAULT 50 NOT NULL,
	"engagement_score" integer DEFAULT 50 NOT NULL,
	"streak_days" integer DEFAULT 0 NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "conversations" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"conversation_id" integer NOT NULL,
	"role" text NOT NULL,
	"content" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_goals" (
	"id" serial PRIMARY KEY NOT NULL,
	"horizon" text DEFAULT 'weekly' NOT NULL,
	"type" text DEFAULT 'domain' NOT NULL,
	"title" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"category" text DEFAULT 'general' NOT NULL,
	"target_value" integer DEFAULT 1 NOT NULL,
	"current_value" integer DEFAULT 0 NOT NULL,
	"is_completed" boolean DEFAULT false NOT NULL,
	"due_date" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "arena_sessions" (
	"id" serial PRIMARY KEY NOT NULL,
	"arena_type" text NOT NULL,
	"scenario_title" text NOT NULL,
	"scenario_context" text DEFAULT '' NOT NULL,
	"messages" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"scores" jsonb,
	"feedback" jsonb,
	"is_completed" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "observatory_concepts" (
	"id" serial PRIMARY KEY NOT NULL,
	"session_id" integer NOT NULL,
	"name" text NOT NULL,
	"definition" text DEFAULT '' NOT NULL,
	"examples" text[] DEFAULT '{}' NOT NULL,
	"connections" text[] DEFAULT '{}' NOT NULL,
	"practice_questions" text[] DEFAULT '{}' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "observatory_lab_entries" (
	"id" serial PRIMARY KEY NOT NULL,
	"session_id" integer NOT NULL,
	"lab_type" "observatory_lab_type" NOT NULL,
	"prompt" text DEFAULT '' NOT NULL,
	"response" text DEFAULT '' NOT NULL,
	"ai_response" text DEFAULT '' NOT NULL,
	"score" integer,
	"metadata" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "observatory_metrics" (
	"id" serial PRIMARY KEY NOT NULL,
	"session_id" integer NOT NULL,
	"observation_score" integer DEFAULT 0 NOT NULL,
	"reflection_depth" integer DEFAULT 0 NOT NULL,
	"concept_mastery" integer DEFAULT 0 NOT NULL,
	"critical_thinking" integer DEFAULT 0 NOT NULL,
	"connection_score" integer DEFAULT 0 NOT NULL,
	"curiosity_index" integer DEFAULT 0 NOT NULL,
	"mental_flexibility" integer DEFAULT 0 NOT NULL,
	"retention_score" integer DEFAULT 0 NOT NULL,
	"creation_score" integer DEFAULT 0 NOT NULL,
	"wisdom_score" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "observatory_metrics_session_id_unique" UNIQUE("session_id")
);
--> statement-breakpoint
CREATE TABLE "observatory_mined_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"session_id" integer NOT NULL,
	"type" text DEFAULT 'pattern' NOT NULL,
	"name" text NOT NULL,
	"content" text NOT NULL,
	"explanation" text DEFAULT '' NOT NULL,
	"formula" text DEFAULT '' NOT NULL,
	"examples" text[] DEFAULT '{}' NOT NULL,
	"practice_prompt" text DEFAULT '' NOT NULL,
	"timestamp_seconds" real,
	"vault_item_id" integer,
	"is_auto_detected" boolean DEFAULT false NOT NULL,
	"category" text DEFAULT 'workplace' NOT NULL,
	"secondary_tags" text[] DEFAULT '{}' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "observatory_notes" (
	"id" serial PRIMARY KEY NOT NULL,
	"session_id" integer NOT NULL,
	"content" text NOT NULL,
	"timestamp_seconds" real,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "observatory_sessions" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"source_type" "observatory_source_type" DEFAULT 'text' NOT NULL,
	"source_url" text,
	"source_text" text,
	"source_file_name" text,
	"last_position" real DEFAULT 0 NOT NULL,
	"active_layer" "observatory_layer" DEFAULT 'raw' NOT NULL,
	"status" "observatory_session_status" DEFAULT 'active' NOT NULL,
	"mined_count" integer DEFAULT 0 NOT NULL,
	"notes_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "observatory_wisdom" (
	"id" serial PRIMARY KEY NOT NULL,
	"session_id" integer,
	"raw_insight" text NOT NULL,
	"refined_principle" text DEFAULT '' NOT NULL,
	"why" text DEFAULT '' NOT NULL,
	"review_question" text DEFAULT '' NOT NULL,
	"next_review_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "communicator_content" (
	"id" serial PRIMARY KEY NOT NULL,
	"profile_id" integer NOT NULL,
	"title" text NOT NULL,
	"source_type" text DEFAULT 'speech' NOT NULL,
	"url" text,
	"description" text DEFAULT '' NOT NULL,
	"source_text" text,
	"is_system" boolean DEFAULT true NOT NULL,
	"is_extracted" boolean DEFAULT false NOT NULL,
	"added_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "communicator_patterns" (
	"id" serial PRIMARY KEY NOT NULL,
	"profile_id" integer NOT NULL,
	"type" text NOT NULL,
	"name" text NOT NULL,
	"content" text NOT NULL,
	"formula" text DEFAULT '' NOT NULL,
	"explanation" text DEFAULT '' NOT NULL,
	"examples" text[] DEFAULT '{}' NOT NULL,
	"practice_prompt" text DEFAULT '' NOT NULL,
	"category" text DEFAULT 'workplace' NOT NULL,
	"tags" text[] DEFAULT '{}' NOT NULL,
	"vault_item_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "communicator_profiles" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"category" text NOT NULL,
	"style_summary" text NOT NULL,
	"strengths" text[] DEFAULT '{}' NOT NULL,
	"signature_traits" text[] DEFAULT '{}' NOT NULL,
	"overview_text" text DEFAULT '' NOT NULL,
	"tone_profile" jsonb DEFAULT '{"primary":"","secondary":"","arc":[],"formality":"semi-formal","energy":"medium"}'::jsonb NOT NULL,
	"pattern_count" integer DEFAULT 0 NOT NULL,
	"content_count" integer DEFAULT 0 NOT NULL,
	"is_custom" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "communicator_profiles_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "library_categories" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"group_name" text DEFAULT '' NOT NULL,
	"icon" text DEFAULT '📚' NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "library_categories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "library_highlights" (
	"id" serial PRIMARY KEY NOT NULL,
	"resource_id" integer NOT NULL,
	"text" text NOT NULL,
	"color" "library_highlight_color" DEFAULT 'yellow' NOT NULL,
	"context" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "library_ledger" (
	"id" serial PRIMARY KEY NOT NULL,
	"resource_id" integer NOT NULL,
	"content" text NOT NULL,
	"tags" text[] DEFAULT '{}' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "library_mined_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"resource_id" integer NOT NULL,
	"vault_item_id" integer,
	"type" text DEFAULT 'phrase' NOT NULL,
	"name" text NOT NULL,
	"content" text NOT NULL,
	"explanation" text DEFAULT '' NOT NULL,
	"formula" text DEFAULT '' NOT NULL,
	"timestamp_seconds" real,
	"context" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "library_resources" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"type" "library_resource_type" DEFAULT 'text' NOT NULL,
	"category_id" integer,
	"tags" text[] DEFAULT '{}' NOT NULL,
	"source" text DEFAULT '' NOT NULL,
	"url" text,
	"description" text DEFAULT '' NOT NULL,
	"progress_status" "library_progress_status" DEFAULT 'not_started' NOT NULL,
	"progress_position" real DEFAULT 0 NOT NULL,
	"last_studied_at" timestamp with time zone,
	"observatory_session_id" integer,
	"notes" text DEFAULT '' NOT NULL,
	"transcript" text,
	"transcript_segments" jsonb,
	"file_url" text,
	"is_archived" boolean DEFAULT false NOT NULL,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "uploaded_file_chunks" (
	"file_id" uuid NOT NULL,
	"index" integer NOT NULL,
	"data" "bytea" NOT NULL,
	CONSTRAINT "uploaded_file_chunks_file_id_index_pk" PRIMARY KEY("file_id","index")
);
--> statement-breakpoint
CREATE TABLE "uploaded_files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"mime_type" text NOT NULL,
	"size" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "simulation_messages" ADD CONSTRAINT "simulation_messages_session_id_simulation_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."simulation_sessions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "simulation_sessions" ADD CONSTRAINT "simulation_sessions_simulation_id_simulations_id_fk" FOREIGN KEY ("simulation_id") REFERENCES "public"."simulations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mission_completions" ADD CONSTRAINT "mission_completions_mission_id_missions_id_fk" FOREIGN KEY ("mission_id") REFERENCES "public"."missions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vault_collection_items" ADD CONSTRAINT "vault_collection_items_collection_id_vault_collections_id_fk" FOREIGN KEY ("collection_id") REFERENCES "public"."vault_collections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vault_collection_items" ADD CONSTRAINT "vault_collection_items_vault_item_id_vault_items_id_fk" FOREIGN KEY ("vault_item_id") REFERENCES "public"."vault_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vault_drill_history" ADD CONSTRAINT "vault_drill_history_vault_item_id_vault_items_id_fk" FOREIGN KEY ("vault_item_id") REFERENCES "public"."vault_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vault_items" ADD CONSTRAINT "vault_items_dissection_id_dissector_analyses_id_fk" FOREIGN KEY ("dissection_id") REFERENCES "public"."dissector_analyses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_conversation_id_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."conversations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "observatory_concepts" ADD CONSTRAINT "observatory_concepts_session_id_observatory_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."observatory_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "observatory_lab_entries" ADD CONSTRAINT "observatory_lab_entries_session_id_observatory_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."observatory_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "observatory_metrics" ADD CONSTRAINT "observatory_metrics_session_id_observatory_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."observatory_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "observatory_mined_items" ADD CONSTRAINT "observatory_mined_items_session_id_observatory_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."observatory_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "observatory_notes" ADD CONSTRAINT "observatory_notes_session_id_observatory_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."observatory_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "observatory_wisdom" ADD CONSTRAINT "observatory_wisdom_session_id_observatory_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."observatory_sessions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "communicator_content" ADD CONSTRAINT "communicator_content_profile_id_communicator_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."communicator_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "communicator_patterns" ADD CONSTRAINT "communicator_patterns_profile_id_communicator_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."communicator_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "library_highlights" ADD CONSTRAINT "library_highlights_resource_id_library_resources_id_fk" FOREIGN KEY ("resource_id") REFERENCES "public"."library_resources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "library_ledger" ADD CONSTRAINT "library_ledger_resource_id_library_resources_id_fk" FOREIGN KEY ("resource_id") REFERENCES "public"."library_resources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "library_mined_items" ADD CONSTRAINT "library_mined_items_resource_id_library_resources_id_fk" FOREIGN KEY ("resource_id") REFERENCES "public"."library_resources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "library_resources" ADD CONSTRAINT "library_resources_category_id_library_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."library_categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "uploaded_file_chunks" ADD CONSTRAINT "uploaded_file_chunks_file_id_uploaded_files_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."uploaded_files"("id") ON DELETE cascade ON UPDATE no action;