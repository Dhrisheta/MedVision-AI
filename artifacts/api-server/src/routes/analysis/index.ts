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

  const systemPrompt = `You are MedVision AI, an advanced medical image analysis system combining multiple clinical analysis techniques. Analyze the provided image using ALL of the following techniques and return structured JSON.

IMPORTANT: Educational and preliminary screening purposes only. Always recommend professional medical consultation.

Return ONLY a valid JSON object with this EXACT structure (no markdown, no explanation outside the JSON):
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
  "detailedExplanation": "Comprehensive multi-paragraph explanation covering morphology, differential diagnoses, pathophysiology, and clinical significance (minimum 3 paragraphs)",
  "actionableSteps": ["Step 1", "Step 2", "Step 3"],

  "abcdeAnalysis": {
    "asymmetry": {
      "score": 6.5,
      "description": "The lesion shows moderate asymmetry when divided along both axes"
    },
    "border": {
      "score": 7.0,
      "description": "Irregular, notched borders with poorly defined margins"
    },
    "color": {
      "score": 5.0,
      "description": "Multiple shades present including brown, dark brown, and areas of pink",
      "colorsPresent": ["brown", "dark brown", "pink", "black speckles"]
    },
    "diameter": {
      "estimatedMm": 8.5,
      "description": "Estimated diameter exceeds the 6mm clinical threshold",
      "concerningSize": true
    },
    "evolution": {
      "riskIndicators": ["irregular surface texture", "color heterogeneity", "asymmetric growth pattern"],
      "description": "Visual features suggest possible recent changes in morphology"
    },
    "totalScore": 27.5,
    "interpretation": "Elevated ABCDE score indicating high clinical concern — immediate dermatological evaluation recommended"
  },

  "colorProfile": {
    "dominantColors": [
      {
        "color": "dark brown",
        "hexApprox": "#6B4226",
        "percentage": 42.0,
        "clinicalMeaning": "Indicates melanin concentration or pigmented tissue — commonly seen in nevi and melanoma"
      },
      {
        "color": "pink",
        "hexApprox": "#F4A5B0",
        "percentage": 28.0,
        "clinicalMeaning": "Suggests vascular component or inflammatory response — may indicate active tissue changes"
      }
    ],
    "uniformity": 35.0,
    "clinicalColorSummary": "Non-uniform color distribution with multiple distinct zones is a clinical concern"
  },

  "textureAnalysis": {
    "primaryTexture": "rough",
    "roughnessScore": 68.0,
    "surfaceFeatures": ["raised border", "central depression", "satellite lesions", "surface scaling"],
    "clinicalInterpretation": "Rough, irregular surface texture with satellite lesions raises concern for active pathological process"
  },

  "symmetryAnalysis": {
    "horizontalSymmetry": 38.0,
    "verticalSymmetry": 42.0,
    "overallSymmetry": 40.0,
    "interpretation": "Significant asymmetry detected on both axes — this is a clinically meaningful finding requiring evaluation",
    "isConcerning": true
  }
}

RULES:
- severity and overallRisk: use only "none", "low", "medium", "high", or "critical"
- List up to 5 conditions ordered by confidence
- List up to 8 heatmap regions pointing to areas of concern (coordinates as fractions 0-1)
- ABCDE scores: asymmetry 0-10, border 0-10, color 0-10, diameter estimated from visual cues, evolution from visual features
- totalScore is sum of A+B+C+D(0-10)+E(0-10) where D and E are scored 0-10 each
- colorProfile: list 3-6 dominant colors with realistic hex approximations
- textureAnalysis: primaryTexture is one of: smooth, rough, scaly, nodular, ulcerated, vesicular, papular, plaquelike, crusted, warty
- symmetryAnalysis: scores 0-100 where 100 = perfect symmetry
- ALL analysis techniques are required in the response even if confidence is limited`;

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
              text: `Please perform a comprehensive multi-technique analysis of this ${bodyPart} image. Apply all 5 analysis techniques: Condition Detection, ABCDE Dermoscopy Analysis, Color Profiling, Texture Analysis, and Symmetry Analysis.`,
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

    const abcdeStr = aiResult.abcdeAnalysis
      ? `ABCDE Score: ${aiResult.abcdeAnalysis.totalScore}/50 — ${aiResult.abcdeAnalysis.interpretation}`
      : "";
    const colorStr = aiResult.colorProfile
      ? `Color Profile: ${(aiResult.colorProfile.dominantColors || []).map((c: { color: string; percentage: number }) => `${c.color} (${c.percentage}%)`).join(", ")}. Uniformity: ${aiResult.colorProfile.uniformity}%.`
      : "";
    const textureStr = aiResult.textureAnalysis
      ? `Texture: ${aiResult.textureAnalysis.primaryTexture} (roughness ${aiResult.textureAnalysis.roughnessScore}/100). Features: ${(aiResult.textureAnalysis.surfaceFeatures || []).join(", ")}.`
      : "";
    const symmetryStr = aiResult.symmetryAnalysis
      ? `Symmetry: ${aiResult.symmetryAnalysis.overallSymmetry}/100 overall (H: ${aiResult.symmetryAnalysis.horizontalSymmetry}, V: ${aiResult.symmetryAnalysis.verticalSymmetry}).`
      : "";

    const contextMsg = `I have completed a comprehensive multi-technique analysis of your ${bodyPart} image. Here is my full assessment:\n\nSummary: ${aiResult.summary}\n\nDetailed findings: ${aiResult.detailedExplanation}\n\nConditions detected: ${(aiResult.conditions || []).map((c: { name: string; confidence: number; severity: string }) => `${c.name} (${c.confidence}% confidence, ${c.severity} severity)`).join(", ")}\n\n${abcdeStr}\n${colorStr}\n${textureStr}\n${symmetryStr}\n\nPlease ask me any questions about this analysis.`;

    await db.insert(messages).values([
      {
        conversationId: conv.id,
        role: "system",
        content: `You are MedVision AI, a helpful medical image analysis assistant. You have just analyzed a ${bodyPart} image using 5 advanced techniques: condition detection, ABCDE dermoscopy analysis, color profiling, texture analysis, and symmetry analysis. Answer the user's questions about the analysis with clarity and empathy. Always recommend professional medical consultation for diagnosis and treatment. Never diagnose — always say this is for educational purposes.`,
      },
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
      abcdeAnalysis: aiResult.abcdeAnalysis || null,
      colorProfile: aiResult.colorProfile || null,
      textureAnalysis: aiResult.textureAnalysis || null,
      symmetryAnalysis: aiResult.symmetryAnalysis || null,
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
      abcdeAnalysis: analysis.abcdeAnalysis,
      colorProfile: analysis.colorProfile,
      textureAnalysis: analysis.textureAnalysis,
      symmetryAnalysis: analysis.symmetryAnalysis,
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
    abcdeAnalysis: row.abcdeAnalysis,
    colorProfile: row.colorProfile,
    textureAnalysis: row.textureAnalysis,
    symmetryAnalysis: row.symmetryAnalysis,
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
