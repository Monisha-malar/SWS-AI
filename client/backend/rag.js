const fs = require("fs");
const pdfParse = require("pdf-parse");
const { all, run } = require("./database/db");

const EMBEDDING_SIZE = 384;
const MIN_RELEVANCE = 0.18;
const MAX_CONTEXT_CHUNKS = 5;
const NOT_FOUND_MESSAGE =
  "I could not find this information in the uploaded SWS AI company documents.";
const GEMINI_MODEL_CANDIDATES = [
  "gemini-2.5-flash",
  "gemini-flash-latest",
  "gemini-2.0-flash-lite",
  "gemini-2.0-flash",
];

let cachedGeminiModel = null;

const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "by",
  "for",
  "from",
  "how",
  "in",
  "is",
  "it",
  "of",
  "on",
  "or",
  "our",
  "the",
  "to",
  "what",
  "with",
]);

function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word));
}

function hashToken(token) {
  let hash = 2166136261;

  for (let index = 0; index < token.length; index += 1) {
    hash ^= token.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return Math.abs(hash) % EMBEDDING_SIZE;
}

function createEmbedding(text) {
  const vector = Array(EMBEDDING_SIZE).fill(0);
  const tokens = tokenize(text);

  tokens.forEach((token) => {
    vector[hashToken(token)] += 1;
  });

  const magnitude = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0));

  if (magnitude === 0) {
    return vector;
  }

  return vector.map((value) => Number((value / magnitude).toFixed(6)));
}

function cosineSimilarity(left, right) {
  return left.reduce((sum, value, index) => sum + value * right[index], 0);
}

function countTokenOverlap(questionTokens, text) {
  const textTokens = new Set(tokenize(text));
  return questionTokens.filter((token) => textTokens.has(token)).length;
}

function splitIntoChunks(text) {
  const cleanText = text.replace(/\s+/g, " ").trim();
  const words = cleanText.split(" ").filter(Boolean);
  const chunks = [];
  const chunkSize = 170;
  const overlap = 35;

  for (let start = 0; start < words.length; start += chunkSize - overlap) {
    const chunk = words.slice(start, start + chunkSize).join(" ").trim();

    if (chunk.length > 80) {
      chunks.push(chunk);
    }
  }

  return chunks;
}

async function indexPdfDocument(documentId, documentName, filePath) {
  const buffer = fs.readFileSync(filePath);
  const parsed = await pdfParse(buffer);
  const chunks = splitIntoChunks(parsed.text || "");

  await run("DELETE FROM document_chunks WHERE documentId = ?", [documentId]);

  for (let index = 0; index < chunks.length; index += 1) {
    await run(
      `
        INSERT INTO document_chunks
          (documentId, documentName, chunkIndex, content, embedding, createdAt)
        VALUES (?, ?, ?, ?, ?, ?)
      `,
      [
        documentId,
        documentName,
        index,
        chunks[index],
        JSON.stringify(createEmbedding(chunks[index])),
        new Date().toISOString(),
      ]
    );
  }

  return chunks.length;
}

async function searchRelevantChunks(message) {
  const questionEmbedding = createEmbedding(message);
  const questionTokens = tokenize(message);
  const chunks = await all("SELECT * FROM document_chunks ORDER BY id DESC");

  const candidates = chunks
    .map((chunk) => {
      const contentOverlap = countTokenOverlap(questionTokens, chunk.content);
      const nameOverlap = countTokenOverlap(questionTokens, chunk.documentName);
      const vectorScore = cosineSimilarity(
        questionEmbedding,
        JSON.parse(chunk.embedding)
      );

      return {
        ...chunk,
        contentOverlap,
        nameOverlap,
        score: vectorScore + contentOverlap * 0.08 + nameOverlap * 0.12,
      };
    })
    .filter(
      (chunk) =>
        chunk.score >= MIN_RELEVANCE &&
        (chunk.contentOverlap > 0 || chunk.nameOverlap > 0)
    )
    .sort((left, right) => right.score - left.score);

  if (candidates.length === 0) {
    return [];
  }

  const strongScoreThreshold = Math.max(MIN_RELEVANCE, candidates[0].score * 0.55);

  return candidates
    .filter((chunk) => chunk.score >= strongScoreThreshold)
    .slice(0, MAX_CONTEXT_CHUNKS);
}

function uniqueSources(chunks) {
  return [...new Set(chunks.map((chunk) => chunk.documentName))];
}

function buildFallbackAnswer(chunks, reason = "Gemini API key is not configured") {
  if (chunks.length === 0) {
    return NOT_FOUND_MESSAGE;
  }

  const answer = chunks
    .slice(0, 3)
    .map((chunk) => chunk.content)
    .join("\n\n")
    .slice(0, 1200);

  return `${reason}. Based only on the uploaded SWS AI company documents, the most relevant information I found is:\n\n${answer}`;
}

async function askGemini(message, chunks) {
  if (!process.env.GEMINI_API_KEY) {
    return buildFallbackAnswer(chunks);
  }

  const context = chunks
    .map(
      (chunk, index) =>
        `Source ${index + 1}: ${chunk.documentName}\n${chunk.content}`
    )
    .join("\n\n");

  const requestBody = {
      systemInstruction: {
        parts: [
          {
            text: "You are the SWS AI Company Assistant. Answer only from the provided SWS AI company document excerpts. If the answer is not explicitly present in the excerpts, reply exactly: I could not find this information in the uploaded SWS AI company documents.",
          },
        ],
      },
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Company document excerpts:\n\n${context}\n\nQuestion: ${message}`,
            },
          ],
        },
      ],
      generationConfig: {
        maxOutputTokens: 700,
        temperature: 0.1,
      },
    };

  let finalErrorStatus = null;
  const models = cachedGeminiModel
    ? [cachedGeminiModel, ...GEMINI_MODEL_CANDIDATES.filter((model) => model !== cachedGeminiModel)]
    : GEMINI_MODEL_CANDIDATES;

  for (const model of models) {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY,
        },
        body: JSON.stringify(requestBody),
      }
    );

    if (!response.ok) {
      finalErrorStatus = response.status;
      const errorText = await response.text();
      console.error(`Gemini API error ${response.status} using ${model}: ${errorText}`);
      continue;
    }

    cachedGeminiModel = model;
    const data = await response.json();
    const answer = data.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("")
      .trim();

    return answer || NOT_FOUND_MESSAGE;
  }

  return buildFallbackAnswer(
    chunks,
    `Gemini AI is currently unavailable (HTTP ${finalErrorStatus || "unknown"})`
  );
}

module.exports = {
  NOT_FOUND_MESSAGE,
  askGemini,
  indexPdfDocument,
  searchRelevantChunks,
  uniqueSources,
};
