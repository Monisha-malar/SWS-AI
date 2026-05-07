import { useRef, useState } from "react";
import axios from "axios";
import { UploadCloud, X } from "lucide-react";

function formatBytes(bytes) {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(2)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function statusClasses(status) {
  const classes = {
    pending: "bg-gray-100 text-gray-700",
    uploading: "bg-blue-100 text-blue-700",
    complete: "bg-green-100 text-green-700",
    failed: "bg-red-100 text-red-700",
  };

  return classes[status] || classes.pending;
}

function UploadBox({ apiUrl, onUploadSuccess }) {
  const [files, setFiles] = useState([]);
  const [message, setMessage] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef(null);

  const addFiles = (fileList) => {
    const selectedFiles = Array.from(fileList);

    if (selectedFiles.length === 0) {
      return;
    }

    const nonPdf = selectedFiles.find(
      (file) => file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")
    );

    if (nonPdf) {
      setMessage("Only PDF files can be uploaded.");
      return;
    }

    setFiles(
      selectedFiles.map((file) => ({
        id: `${file.name}-${file.size}-${file.lastModified}`,
        file,
        progress: 0,
        status: "pending",
      }))
    );
    setMessage("");
  };

  const handleUpload = async () => {
    if (files.length === 0) {
      alert("Please select at least one PDF file before uploading.");
      return;
    }

    const formData = new FormData();
    files.forEach((item) => formData.append("files", item.file));

    setFiles((current) =>
      current.map((item) => ({ ...item, status: "uploading", progress: 0 }))
    );
    setMessage("");

    try {
      await axios.post(`${apiUrl}/api/upload`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
        onUploadProgress: (progressEvent) => {
          const total = progressEvent.total || 1;
          const percentage = Math.min(
            99,
            Math.round((progressEvent.loaded * 100) / total)
          );

          setFiles((current) =>
            current.map((item) => ({ ...item, progress: percentage }))
          );
        },
      });

      setFiles((current) =>
        current.map((item) => ({
          ...item,
          progress: 100,
          status: "complete",
        }))
      );
      setMessage("Upload complete. Your documents are ready.");
      onUploadSuccess();

      window.setTimeout(() => {
        setFiles([]);
        if (inputRef.current) {
          inputRef.current.value = "";
        }
      }, 1400);
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        "Upload failed. Please confirm the backend is running and try again.";

      setMessage(errorMessage);
      setFiles((current) =>
        current.map((item) => ({ ...item, status: "failed" }))
      );
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    addFiles(event.dataTransfer.files);
  };

  return (
    <section className="rounded-lg bg-white p-5 shadow-sm ring-1 ring-blue-100 sm:p-6">
      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">
            Upload
          </p>
          <h2 className="text-xl font-bold text-[#111827]">
            Upload PDF Documents
          </h2>
        </div>
        <button
          type="button"
          onClick={handleUpload}
          className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-5 py-3 text-sm font-bold uppercase tracking-[0.14em] text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        >
          Upload
        </button>
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-lg border-2 border-dashed p-6 text-center transition ${
          isDragging
            ? "border-blue-500 bg-blue-50"
            : "border-blue-200 bg-[#f8fbff]"
        }`}
      >
        <UploadCloud className="mx-auto mb-3 text-blue-600" size={34} />
        <p className="font-semibold text-[#111827]">
          Drag and drop PDFs here, or choose files
        </p>
        <p className="mt-1 text-sm text-[#6b7280]">
          Single and bulk PDF uploads are supported.
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="application/pdf"
          onChange={(event) => addFiles(event.target.files)}
          className="mt-4 w-full cursor-pointer rounded-lg border border-blue-100 bg-white p-3 text-sm text-[#6b7280] file:mr-4 file:rounded-md file:border-0 file:bg-blue-600 file:px-4 file:py-2 file:text-sm file:font-bold file:uppercase file:tracking-[0.12em] file:text-white hover:file:bg-blue-700"
        />
      </div>

      {files.length > 3 && (
        <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-800">
          Upload in progress - processing {files.length} files in background.
        </div>
      )}

      {message && (
        <div className="mt-4 rounded-lg border border-blue-100 bg-white px-4 py-3 text-sm font-semibold text-[#111827]">
          {message}
        </div>
      )}

      {files.length > 0 && (
        <div className="mt-5 space-y-3">
          {files.map((item) => (
            <article
              key={item.id}
              className="rounded-lg border border-blue-100 bg-white p-4 shadow-sm"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate font-bold text-[#111827]">
                    {item.file.name}
                  </p>
                  <p className="mt-1 text-sm text-[#6b7280]">
                    {formatBytes(item.file.size)} - {item.file.type || "application/pdf"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-[0.1em] ${statusClasses(
                      item.status
                    )}`}
                  >
                    {item.status}
                  </span>
                  {item.status === "pending" && (
                    <button
                      type="button"
                      onClick={() =>
                        setFiles((current) =>
                          current.filter((fileItem) => fileItem.id !== item.id)
                        )
                      }
                      className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-800"
                      aria-label={`Remove ${item.file.name}`}
                    >
                      <X size={16} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-4 flex items-center gap-3">
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-gray-200">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all duration-300"
                    style={{ width: `${item.progress}%` }}
                  />
                </div>
                <span className="w-12 text-right text-sm font-bold text-[#111827]">
                  {item.progress}%
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default UploadBox;
