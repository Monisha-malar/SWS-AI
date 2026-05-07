import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { Download, RefreshCw } from "lucide-react";

function formatBytes(bytes) {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(2)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(value) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function DocumentTable({ apiUrl, refreshKey }) {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${apiUrl}/api/documents`);
      setDocuments(response.data);
      setError("");
    } catch {
      setError("Could not load documents. Please check that the backend is running.");
    } finally {
      setLoading(false);
    }
  }, [apiUrl]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments, refreshKey]);

  const handleDownload = async (document) => {
    try {
      const response = await axios.get(
        `${apiUrl}/api/documents/download/${document.id}`,
        { responseType: "blob" }
      );
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = window.document.createElement("a");
      link.href = url;
      link.setAttribute("download", document.originalName);
      window.document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      setError("Download failed. The file may be missing from the uploads folder.");
    }
  };

  return (
    <section className="rounded-lg bg-white p-5 shadow-sm ring-1 ring-blue-100 sm:p-6">
      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">
            Library
          </p>
          <h2 className="text-xl font-bold text-[#111827]">Uploaded Documents</h2>
        </div>
        <button
          type="button"
          onClick={fetchDocuments}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-blue-200 px-4 py-2.5 text-sm font-bold uppercase tracking-[0.12em] text-blue-700 transition hover:bg-blue-50"
        >
          <RefreshCw size={16} aria-hidden="true" />
          Refresh
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-lg border border-blue-100">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-blue-100 text-left">
            <thead className="bg-blue-50">
              <tr>
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-[0.14em] text-blue-800">
                  Document Name
                </th>
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-[0.14em] text-blue-800">
                  Size
                </th>
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-[0.14em] text-blue-800">
                  Type
                </th>
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-[0.14em] text-blue-800">
                  Upload Date
                </th>
                <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-[0.14em] text-blue-800">
                  Download
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-50 bg-white">
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-4 py-8 text-center text-sm text-[#6b7280]">
                    Loading documents...
                  </td>
                </tr>
              ) : documents.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-4 py-8 text-center text-sm text-[#6b7280]">
                    No documents uploaded yet.
                  </td>
                </tr>
              ) : (
                documents.map((document) => (
                  <tr key={document.id} className="transition hover:bg-blue-50/60">
                    <td className="max-w-[320px] px-4 py-4">
                      <p className="truncate font-semibold text-[#111827]">
                        {document.originalName}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-sm text-[#6b7280]">
                      {formatBytes(document.size)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-sm text-[#6b7280]">
                      {document.type || "application/pdf"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-sm text-[#6b7280]">
                      {formatDate(document.uploadDate)}
                    </td>
                    <td className="px-4 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDownload(document)}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-white transition hover:bg-blue-700"
                      >
                        <Download size={15} aria-hidden="true" />
                        Download
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export default DocumentTable;
