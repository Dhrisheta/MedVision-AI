# MedVision AI

## Overview

An advanced AI-powered medical image analysis application. Users upload photos of body parts (skin, eyes, teeth, lesions, wounds, nails, etc.) and receive detailed AI analysis including:
- Detected conditions with confidence scores and severity ratings
- Heatmap visualization highlighting areas of concern directly on the image
- Detailed clinical explanations, differential diagnoses, and actionable steps
- Integrated AI chatbot to ask follow-up questions about the analysis
- History tracking with statistics and risk distribution charts

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Frontend**: React + Vite + TailwindCSS + shadcn/ui
- **AI**: OpenAI GPT-5.2 via Replit AI Integrations (vision analysis + chat)
- **Validation**: Zod, drizzle-zod
- **API codegen**: Orval (from OpenAPI spec)
- **Routing**: Wouter
- **Charts**: Recharts
- **Animations**: Framer Motion

## Architecture

- `artifacts/skin-ai/` — React + Vite frontend (served at /)
- `artifacts/api-server/` — Express API server (served at /api)
- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth)
- `lib/api-client-react/` — Generated React Query hooks
- `lib/api-zod/` — Generated Zod schemas for server-side validation
- `lib/db/` — Drizzle ORM database client and schema
- `lib/integrations-openai-ai-server/` — OpenAI server-side integration
- `lib/integrations-openai-ai-react/` — OpenAI React hooks

## DB Tables

- `analyses` — stores image analyses with conditions, heatmap regions, etc.
- `conversations` — chat conversations linked to analyses
- `messages` — chat messages per conversation

## Key Endpoints

- `POST /api/analysis/upload` — analyze an image (base64 + bodyPart + mimeType)
- `GET /api/analysis/history` — list past analyses
- `GET /api/analysis/:id` — get a specific analysis
- `GET /api/analysis/stats` — overall statistics
- `DELETE /api/analysis/:id` — delete an analysis
- `GET /api/openai/conversations` — list conversations
- `POST /api/openai/conversations` — create a conversation
- `GET /api/openai/conversations/:id` — get conversation with messages
- `POST /api/openai/conversations/:id/messages` — send message (SSE stream response)

## Key Commands

- `pnpm run typecheck` — full typecheck
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks
- `pnpm --filter @workspace/db run push` — push DB schema changes
