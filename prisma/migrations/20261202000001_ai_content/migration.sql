-- Content update for EXISTING installs (fresh installs get this from prisma/seed.ts).
-- Every statement is a no-op on an empty database, so the seed still runs normally.

-- GenAI skills from the resume ("GenAI: LLMs, RAG, Embeddings, Vector Database, Groq API") get their own category.
UPDATE "skills" SET "category" = 'AI' WHERE "name" IN ('Groq API', 'RAG', 'Vector Database');
INSERT INTO "skills" ("id", "name", "category", "professional", "order")
SELECT gen_random_uuid()::text, v.name, 'AI', false, v.ord
FROM (VALUES ('LLMs', 0), ('Embeddings', 2)) AS v(name, ord)
WHERE EXISTS (SELECT 1 FROM "skills")
  AND NOT EXISTS (SELECT 1 FROM "skills" s WHERE s."name" = v.name AND s."category" = 'AI');

-- SpecGPT uses an LLM via Groq and embeddings (per resume).
UPDATE "projects" SET "technologies" = array_cat("technologies", ARRAY['LLMs', 'Embeddings'])
WHERE "slug" = 'specgpt-ai-5g-spec-assistant' AND NOT ('LLMs' = ANY("technologies"));

-- Capgemini logo on the experience card.
UPDATE "experiences" SET "logoUrl" = '/brand/companies/capgemini.png' WHERE "company" = 'Capgemini' AND "logoUrl" IS NULL;

-- AI service, backed by the SpecGPT project.
INSERT INTO "services" ("id", "slug", "title", "description", "technologies", "deliverables", "timeline", "icon", "published", "order", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, 'ai-integration-genai',
  'AI Integration & GenAI Apps',
  'Add AI to your product: retrieval-augmented (RAG) assistants, document Q&A and chatbots grounded in your own data, with source citations.',
  ARRAY['LLMs', 'RAG', 'Embeddings', 'Vector Database', 'Groq API', 'React.js', 'Node.js', 'TypeScript'],
  ARRAY['Use-case & data review', 'RAG pipeline', 'Chat UI with citations', 'API & deployment'],
  '2 – 6 weeks', 'brain', true, 2, now(), now()
WHERE EXISTS (SELECT 1 FROM "services")
  AND NOT EXISTS (SELECT 1 FROM "services" WHERE "slug" = 'ai-integration-genai');
UPDATE "services" SET "order" = "order" + 1 WHERE "slug" <> 'ai-integration-genai' AND "order" >= 2
  AND EXISTS (SELECT 1 FROM "services" WHERE "slug" = 'ai-integration-genai');
