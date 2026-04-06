import { pgTable, text, serial, integer, real, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const analysesTable = pgTable("analyses", {
  id: serial("id").primaryKey(),
  bodyPart: text("body_part").notNull(),
  imageBase64: text("image_base64").notNull(),
  overallRisk: text("overall_risk").notNull(),
  summary: text("summary").notNull(),
  detailedExplanation: text("detailed_explanation").notNull(),
  conditions: jsonb("conditions").notNull(),
  heatmapRegions: jsonb("heatmap_regions").notNull(),
  actionableSteps: jsonb("actionable_steps").notNull(),
  conversationId: integer("conversation_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAnalysisSchema = createInsertSchema(analysesTable).omit({ id: true, createdAt: true });
export type InsertAnalysis = z.infer<typeof insertAnalysisSchema>;
export type Analysis = typeof analysesTable.$inferSelect;
