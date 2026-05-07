const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const cors = require("cors");
const express = require("express");
const multer = require("multer");
const http = require("http");
const { Server } = require("socket.io");
const { all, get, run } = require("./database/db");
const {
  NOT_FOUND_MESSAGE,
  askGemini,
  indexPdfDocument,
  searchRelevantChunks,
  uniqueSources,
} = require("./rag");

const PORT = process.env.PORT || 5000;
const FRONTEND_ORIGIN = "http://localhost:5173";
const uploadsDir = path.join(__dirname, "uploads");

fs.mkdirSync(uploadsDir, { recursive: true });

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: FRONTEND_ORIGIN,
    methods: ["GET", "POST", "PATCH"],
  },
});

app.use(
  cors({
    origin: FRONTEND_ORIGIN,
  })
);
app.use(express.json());
app.use("/uploads", express.static(uploadsDir));

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}-${safeName}`);
  },
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const isPdf =
      file.mimetype === "application/pdf" ||
      file.originalname.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      cb(new Error("Only PDF files are allowed."));
      return;
    }

    cb(null, true);
  },
});

function normalizeNotification(row) {
  return {
    ...row,
    read: Boolean(row.read),
  };
}

app.post("/api/upload", upload.array("files"), async (req, res, next) => {
  try {
    const files = req.files || [];

    if (files.length === 0) {
      return res.status(400).json({ message: "Please upload at least one PDF file." });
    }

    const uploadedDocuments = [];
    const uploadDate = new Date().toISOString();

    for (const file of files) {
      const relativePath = path.join("uploads", file.filename);
      const result = await run(
        `
          INSERT INTO documents (originalName, storedName, size, type, uploadDate, path)
          VALUES (?, ?, ?, ?, ?, ?)
        `,
        [
          file.originalname,
          file.filename,
          file.size,
          file.mimetype,
          uploadDate,
          relativePath,
        ]
      );

      uploadedDocuments.push({
        id: result.id,
        originalName: file.originalname,
        storedName: file.filename,
        size: file.size,
        type: file.mimetype,
        uploadDate,
        path: relativePath,
      });

      const filePath = path.join(__dirname, relativePath);

      try {
        await indexPdfDocument(result.id, file.originalname, filePath);
      } catch (indexError) {
        console.error(`Could not index ${file.originalname}:`, indexError.message);
      }
    }

    let notification = null;

    if (files.length > 3) {
      const timestamp = new Date().toISOString();
      const message = `${files.length} files uploaded successfully`;
      const result = await run(
        `
          INSERT INTO notifications (message, type, timestamp, read)
          VALUES (?, ?, ?, ?)
        `,
        [message, "success", timestamp, 0]
      );

      notification = normalizeNotification({
        id: result.id,
        message,
        type: "success",
        timestamp,
        read: 0,
      });

      io.emit("new-notification", notification);
    }

    return res.status(201).json({
      message: "Files uploaded successfully.",
      files: uploadedDocuments,
      notification,
    });
  } catch (error) {
    return next(error);
  }
});

app.post("/api/chat", async (req, res, next) => {
  try {
    const message = String(req.body?.message || "").trim();

    if (!message) {
      return res.status(400).json({ message: "Please enter a question." });
    }

    const chunks = await searchRelevantChunks(message);

    if (chunks.length === 0) {
      return res.json({
        answer: NOT_FOUND_MESSAGE,
        sources: [],
      });
    }

    const answer = await askGemini(message, chunks);
    const sources =
      answer === NOT_FOUND_MESSAGE || answer.includes(NOT_FOUND_MESSAGE)
        ? []
        : uniqueSources(chunks);

    return res.json({
      answer,
      sources,
    });
  } catch (error) {
    return next(error);
  }
});

app.get("/api/documents", async (req, res, next) => {
  try {
    const documents = await all("SELECT * FROM documents ORDER BY id DESC");
    res.json(documents);
  } catch (error) {
    next(error);
  }
});

app.get("/api/documents/download/:id", async (req, res, next) => {
  try {
    const document = await get("SELECT * FROM documents WHERE id = ?", [req.params.id]);

    if (!document) {
      return res.status(404).json({ message: "Document not found." });
    }

    const filePath = path.join(__dirname, document.path);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: "Uploaded file is missing." });
    }

    return res.download(filePath, document.originalName);
  } catch (error) {
    return next(error);
  }
});

app.get("/api/notifications", async (req, res, next) => {
  try {
    const notifications = await all(
      "SELECT * FROM notifications ORDER BY datetime(timestamp) DESC, id DESC"
    );
    res.json(notifications.map(normalizeNotification));
  } catch (error) {
    next(error);
  }
});

app.patch("/api/notifications/:id/read", async (req, res, next) => {
  try {
    await run("UPDATE notifications SET read = 1 WHERE id = ?", [req.params.id]);
    const notification = await get("SELECT * FROM notifications WHERE id = ?", [
      req.params.id,
    ]);

    if (!notification) {
      return res.status(404).json({ message: "Notification not found." });
    }

    return res.json(normalizeNotification(notification));
  } catch (error) {
    return next(error);
  }
});

app.patch("/api/notifications/read-all", async (req, res, next) => {
  try {
    await run("UPDATE notifications SET read = 1");
    res.json({ message: "All notifications marked as read." });
  } catch (error) {
    next(error);
  }
});

app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    return res.status(400).json({ message: error.message });
  }

  if (error.message === "Only PDF files are allowed.") {
    return res.status(400).json({ message: error.message });
  }

  console.error(error);
  return res.status(500).json({ message: "Server error. Please try again." });
});

async function indexExistingDocuments() {
  const documents = await all("SELECT * FROM documents ORDER BY id DESC");

  for (const document of documents) {
    const existingChunk = await get(
      "SELECT id FROM document_chunks WHERE documentId = ? LIMIT 1",
      [document.id]
    );

    if (existingChunk) {
      continue;
    }

    const filePath = path.join(__dirname, document.path);

    if (!fs.existsSync(filePath)) {
      continue;
    }

    try {
      await indexPdfDocument(document.id, document.originalName, filePath);
    } catch (error) {
      console.error(`Could not index ${document.originalName}:`, error.message);
    }
  }
}

server.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
  indexExistingDocuments().catch((error) => {
    console.error("Could not index existing documents:", error.message);
  });
});
