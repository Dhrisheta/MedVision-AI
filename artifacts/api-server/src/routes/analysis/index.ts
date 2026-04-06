import { Router } from "express";
import { z } from "zod";
import { db, analysesTable } from "@workspace/db";
import { desc, eq } from "drizzle-orm";
import { openai } from "@workspace/integrations-openai-ai-server";
import { conversations, messages } from "@workspace/db";

const router = Router();

const AnalyzeBodySchema = z.object({
  imageBase64: z.string().min(1),
  bodyPart: z.string().min(1),
  mimeType: z.string().min(1),
});

router.post("/analysis/upload", async (req, res) => {
  const parsed = AnalyzeBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  const { imageBase64, bodyPart, mimeType } = parsed.data;

  const systemPrompt = `You are MedVision AI, an advanced medical image analysis assistant specializing in dermatology, ophthalmology, and dental conditions. Your task is to analyze the provided medical image and return structured JSON with detailed findings.

IMPORTANT: This is for educational and preliminary screening purposes only. Always recommend professional medical consultation.

Analyze the image and return ONLY a valid JSON object with this exact structure:
{
  "conditions": [
    {
      "name": "condition name",
      "confidence": 85.5,
      "severity": "medium",
      "description": "detailed clinical description",
      "recommendation": "specific recommendation",
      "icdCode": "L30.9"
    }
  ],
  "heatmapRegions": [
    {
      "x": 0.2,
      "y": 0.3,
      "width": 0.15,
      "height": 0.12,
      "intensity": 0.85,
      "label": "Primary lesion area"
    }
  ],
  "overallRisk": "medium",
  "summary": "Brief 1-2 sentence summary",
  "detailedExplanation": "Comprehensive multi-paragraph explanation covering morphology, differential diagnoses, pathophysiology, and clinical significance",
  "actionableSteps": ["Step 1", "Step 2", "Step 3"]
}

For severity and overallRisk, use: "none", "low", "medium", "high", or "critical"
List up to 5 conditions ordered by confidence.
List up to 8 heatmap regions pointing to areas of concern.
Coordinates are fractions (0-1) of image dimensions.
The detailedExplanation should be at least 3 paragraphs covering: visual findings, differential diagnosis, and clinical guidance.`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 8192,
      messages: [
        {
          role: "system",
          content: systemPrompt,
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Please analyze this ${bodyPart} image and provide a detailed medical assessment.`,
            },
            {
              type: "image_url",
              image_url: {
                url: `data:${mimeType};base64,${imageBase64}`,
                detail: "high",
              },
            },
          ],
        },
      ],
    });

    const rawContent = response.choices[0]?.message?.content ?? "{}";

    const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      res.status(500).json({ error: "Failed to parse AI response" });
      return;
    }

    const aiResult = JSON.parse(jsonMatch[0]);

    const convTitle = `${bodyPart} analysis - ${new Date().toLocaleDateString()}`;
    const [conv] = await db.insert(conversations).values({ title: convTitle }).returning();

    const contextMsg = `I have just analyzed a ${bodyPart} image. Here is my assessment:\n\nSummary: ${aiResult.summary}\n\nDetailed findings: ${aiResult.detailedExplanation}\n\nConditions found: ${(aiResult.conditions || []).map((c: { name: string; confidence: number; severity: string }) => `${c.name} (${c.confidence}% confidence, ${c.severity} severity)`).join(", ")}\n\nPlease feel free to ask me any questions about this analysis.`;

    await db.insert(messages).values([
      { conversationId: conv.id, role: "system", content: `You are MedVision AI, a helpful medical image analysis assistant. You have just analyzed a ${bodyPart} image and provided findings. Answer the user's questions about the analysis with clarity and empathy. Always recommend professional medical consultation for diagnosis and treatment.` },
      { conversationId: conv.id, role: "assistant", content: contextMsg },
    ]);

    const [analysis] = await db.insert(analysesTable).values({
      bodyPart,
      imageBase64,
      overallRisk: aiResult.overallRisk || "low",
      summary: aiResult.summary || "",
      detailedExplanation: aiResult.detailedExplanation || "",
      conditions: aiResult.conditions || [],
      heatmapRegions: aiResult.heatmapRegions || [],
      actionableSteps: aiResult.actionableSteps || [],
      conversationId: conv.id,
    }).returning();

    const topCondition = (aiResult.conditions?.[0] as { name?: string } | undefined)?.name ?? null;

    res.json({
      id: analysis.id,
      bodyPart: analysis.bodyPart,
      conditions: analysis.conditions,
      heatmapRegions: analysis.heatmapRegions,
      overallRisk: analysis.overallRisk,
      summary: analysis.summary,
      detailedExplanation: analysis.detailedExplanation,
      actionableSteps: analysis.actionableSteps,
      imageBase64: analysis.imageBase64,
      conversationId: analysis.conversationId,
      createdAt: analysis.createdAt.toISOString(),
      topCondition,
    });
  } catch (err) {
    req.log.error({ err }, "Analysis failed");
    res.status(500).json({ error: "Analysis failed" });
  }
});

router.get("/analysis/history", async (req, res) => {
  const rows = await db
    .select({
      id: analysesTable.id,
      bodyPart: analysesTable.bodyPart,
      overallRisk: analysesTable.overallRisk,
      conditions: analysesTable.conditions,
      createdAt: analysesTable.createdAt,
    })
    .from(analysesTable)
    .orderBy(desc(analysesTable.createdAt))
    .limit(50);

  const result = rows.map((r) => {
    const conds = r.conditions as Array<{ name?: string }>;
    return {
      id: r.id,
      bodyPart: r.bodyPart,
      overallRisk: r.overallRisk,
      topCondition: conds?.[0]?.name ?? null,
      createdAt: r.createdAt.toISOString(),
    };
  });

  res.json(result);
});

router.get("/analysis/stats", async (req, res) => {
  const all = await db
    .select({
      overallRisk: analysesTable.overallRisk,
      bodyPart: analysesTable.bodyPart,
      createdAt: analysesTable.createdAt,
    })
    .from(analysesTable);

  const totalAnalyses = all.length;
  const byRisk: Record<string, number> = {};
  const byBodyPart: Record<string, number> = {};
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  let recentCount = 0;

  for (const row of all) {
    byRisk[row.overallRisk] = (byRisk[row.overallRisk] || 0) + 1;
    byBodyPart[row.bodyPart] = (byBodyPart[row.bodyPart] || 0) + 1;
    if (row.createdAt > sevenDaysAgo) recentCount++;
  }

  res.json({ totalAnalyses, byRisk, byBodyPart, recentCount });
});

router.get("/analysis/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const [row] = await db.select().from(analysesTable).where(eq(analysesTable.id, id)).limit(1);
  if (!row) {
    res.status(404).json({ error: "Analysis not found" });
    return;
  }

  res.json({
    id: row.id,
    bodyPart: row.bodyPart,
    conditions: row.conditions,
    heatmapRegions: row.heatmapRegions,
    overallRisk: row.overallRisk,
    summary: row.summary,
    detailedExplanation: row.detailedExplanation,
    actionableSteps: row.actionableSteps,
    imageBase64: row.imageBase64,
    conversationId: row.conversationId,
    createdAt: row.createdAt.toISOString(),
  });
});

router.delete("/analysis/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const deleted = await db.delete(analysesTable).where(eq(analysesTable.id, id)).returning();
  if (deleted.length === 0) {
    res.status(404).json({ error: "Analysis not found" });
    return;
  }

  res.status(204).end();
});

export default router;
