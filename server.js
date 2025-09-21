const express = require("express");
const multer = require("multer");
const archiver = require("archiver");
const path = require("path");
const fs = require("fs");

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

// Health check
app.get("/", (_req, res) => {
  res.type("text/plain").send("OK");
});

// POST /split
// Option A: upload a file as multipart field named "file"
// Option B: pass a query param ?file=sample.pdf for a local file
app.post("/split", upload.single("file"), (req, res) => {
  let fileBuffer;
  let fileName;

  if (req.file) {
    // Case A: File was uploaded
    fileBuffer = req.file.buffer;
    fileName = req.file.originalname;
  } else if (req.query.file) {
    // Case B: Use a file stored locally
    const filePath = path.join(__dirname, "files", req.query.file);
    if (!fs.existsSync(filePath)) {
      return res.status(404).send("File not found");
    }
    fileBuffer = fs.readFileSync(filePath);
    fileName = req.query.file;
  } else {
    return res.status(400).send("No file uploaded or specified");
  }

  // Send response headers so Zapier treats body as a ZIP
  res.setHeader("Content-Type", "application/zip");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${fileName}-split.zip"`
  );

  // Create ZIP
  const archive = archiver("zip", { zlib: { level: 9 } });
  archive.pipe(res);

  // For demo, just add 3 copies of the file as "pages"
  archive.append(fileBuffer, { name: `page-1-${fileName}` });
  archive.append(fileBuffer, { name: `page-2-${fileName}` });
  archive.append(fileBuffer, { name: `page-3-${fileName}` });

  archive.finalize();
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
