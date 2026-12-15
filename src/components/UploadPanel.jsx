import { useRef, useState } from "react";
import { uploadDatabase } from "../services/api";

function parseCSVLine(line) {
    const values = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i += 1) {
        const char = line[i];

        if (char === '"') {
            if (inQuotes && line[i + 1] === '"') {
                current += '"';
                i += 1;
            } else {
                inQuotes = !inQuotes;
            }
        } else if (char === "," && !inQuotes) {
            values.push(current.trim());
            current = "";
        } else {
            current += char;
        }
    }

    values.push(current.trim());
    return values;
}

function parseCSVToResult(text) {
    const cleaned = text.replace(/^\uFEFF/, "").trim();
    const lines = cleaned.split(/\r?\n/).filter((line) => line.trim() !== "");

    if (lines.length < 2) {
        throw new Error("File CSV tidak memiliki data pelanggan.");
    }

    const headers = parseCSVLine(lines[0]);
    const rows = lines.slice(1).map((line) => {
        const values = parseCSVLine(line);
        const row = {};

        headers.forEach((header, idx) => {
            row[header] = values[idx] ?? "";
        });

        return {
            NoPelanggan: row.NoPelanggan ?? row.id_pelanggan ?? "-",
            NamaPelanggan: row.NamaPelanggan ?? row.nama_pelanggan ?? "-",
            Recency: Number(row.Recency ?? 0),
            Frequency: Number(row.Frequency ?? 0),
            Monetary: Number(row.Monetary ?? 0),
            Segment: row.Segment ?? row.Segmentasi ?? "Lainnya",
        };
    });

    const distribution = {};
    rows.forEach((item) => {
        distribution[item.Segment] = (distribution[item.Segment] || 0) + 1;
    });

    return {
        data: rows,
        distribusi_segmentasi: distribution,
        total_pelanggan: rows.length,
        profil: [],
        source: "fallback-csv",
    };
}

function UploadPanel({ onUploadSuccess }) {
    const fileInputRef = useRef(null);
    const fallbackInputRef = useRef(null);

    const [selectedFile, setSelectedFile] = useState(null);
    const [isDragging, setIsDragging] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [showGuide, setShowGuide] = useState(false);
    const [progressText, setProgressText] = useState(
        "Mengunggah dan memproses database...",
    );
    const [errorMessage, setErrorMessage] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    // Memilih dan memvalidasi file .mdb
    function handleFileSelection(file) {
        setErrorMessage("");
        setSuccessMessage("");

        if (!file) return;

        if (!file.name.toLowerCase().endsWith(".mdb")) {
            setSelectedFile(null);

            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }

            setErrorMessage("Format file harus Microsoft Access (.mdb).");
            return;
        }

        if (file.size === 0) {
            setSelectedFile(null);

            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }

            setErrorMessage(
                "File database kosong (0 byte). Pilih file .mdb yang valid.",
            );
            return;
        }

        setSelectedFile(file);
    }

    function handleChooseFile() {
        fileInputRef.current?.click();
    }

    function handleFileChange(event) {
        const file = event.target.files?.[0];
        handleFileSelection(file);
    }

    function handleDragOver(event) {
        event.preventDefault();
        setIsDragging(true);
    }

    function handleDragLeave(event) {
        event.preventDefault();
        setIsDragging(false);
    }

    function handleDrop(event) {
        event.preventDefault();
        setIsDragging(false);

        const file = event.dataTransfer.files?.[0];
        handleFileSelection(file);
    }

    // Mengirim database ke backend
    async function handleUpload() {
        if (!selectedFile) {
            setErrorMessage("Pilih file MDB terlebih dahulu.");
            return;
        }

        setIsUploading(true);
        setErrorMessage("");
        setSuccessMessage("");
        setProgressText("Mengunggah dan memproses database...");

        try {
            const result = await uploadDatabase(selectedFile);

            setProgressText("Menampilkan hasil segmentasi...");

            if (!result || typeof result !== "object") {
                throw new Error(
                    "Backend mengembalikan respons yang tidak valid.",
                );
            }

            if (!Array.isArray(result.data)) {
                throw new Error(
                    "Format hasil segmentasi dari backend tidak sesuai.",
                );
            }

            setSuccessMessage(
                result.message || "Segmentasi berhasil dilakukan.",
            );
            setProgressText("Proses selesai.");
            onUploadSuccess(result);
        } catch (error) {
            console.error("SEGMENTASI ERROR:", error);
            setErrorMessage(
                error.message || "Terjadi kesalahan saat memproses data.",
            );
        } finally {
            setIsUploading(false);
        }
    }

    // Mode cadangan: muat file JSON atau CSV hasil segmentasi sebelumnya
    async function handleFallbackChange(event) {
        const file = event.target.files?.[0];
        event.target.value = "";

        if (!file) return;

        setErrorMessage("");
        setSuccessMessage("");

        const lowerName = file.name.toLowerCase();

        if (!lowerName.endsWith(".json") && !lowerName.endsWith(".csv")) {
            setErrorMessage(
                "File cadangan harus berformat .json atau .csv.",
            );
            return;
        }

        if (file.size === 0) {
            setErrorMessage("File cadangan kosong (0 byte).");
            return;
        }

        try {
            const text = await file.text();
            let parsed;

            if (lowerName.endsWith(".json")) {
                const json = JSON.parse(text);
                const rows = Array.isArray(json) ? json : json?.data;

                if (!Array.isArray(rows) || rows.length === 0) {
                    throw new Error(
                        "File JSON harus berisi array data pelanggan.",
                    );
                }

                parsed = Array.isArray(json)
                    ? { data: rows, total_pelanggan: rows.length }
                    : json;
            } else {
                parsed = parseCSVToResult(text);
            }

            setSuccessMessage(
                `Berhasil memuat hasil cadangan dari ${file.name}.`,
            );
            onUploadSuccess(parsed);
        } catch (error) {
            setErrorMessage(
                error.message || "Gagal membaca file cadangan.",
            );
        }
    }

    return (
        <section className="panel">
            <div className="section-heading">
                <div>
                    <h3>Upload Database</h3>

                    <p>
                        Unggah database Microsoft Access (.mdb) dari Bengkel2.0
                        untuk memulai proses segmentasi pelanggan.
                    </p>
                </div>

                <button
                    type="button"
                    className="button button-secondary button-sm"
                    onClick={() => setShowGuide((prev) => !prev)}
                >
                    {showGuide ? "Tutup Panduan" : "Panduan Singkat"}
                </button>
            </div>

            {showGuide && (
                <div className="guide-box">
                    <h4>Alur Penggunaan Admin</h4>
                    <ol>
                        <li>
                            Ekspor atau salin file database transaksi berformat{" "}
                            <strong>.mdb</strong> dari aplikasi Bengkel2.0.
                        </li>
                        <li>
                            Unggah file tersebut di area di bawah, lalu klik{" "}
                            <strong>Mulai Segmentasi</strong>.
                        </li>
                        <li>
                            Tinjau karakteristik tiap segmen dan rekomendasi
                            promosi yang tampil pada dashboard hasil.
                        </li>
                        <li>
                            Pilih segmen sasaran, salin template pesan atau
                            unduh daftar pelanggan (CSV) untuk dikirim manual
                            melalui WhatsApp.
                        </li>
                    </ol>
                </div>
            )}

            <div
                className={`upload-area ${isDragging ? "drag-active" : ""}`}
                id="dropArea"
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
            >
                <div className="upload-icon">
                    <span>↑</span>
                </div>

                <h3>Pilih Database Bengkel</h3>

                <p>Seret file ke area ini atau pilih file dari komputer.</p>

                <input
                    type="file"
                    id="fileInput"
                    accept=".mdb"
                    hidden
                    ref={fileInputRef}
                    onChange={handleFileChange}
                />

                <button
                    type="button"
                    className="button button-secondary"
                    id="chooseButton"
                    onClick={handleChooseFile}
                    disabled={isUploading}
                >
                    Pilih File MDB
                </button>

                <div id="fileName" className="file-name">
                    {selectedFile
                        ? `File dipilih: ${selectedFile.name}`
                        : "Belum ada file dipilih"}
                </div>
            </div>

            <div className="upload-footer">
                <div className="upload-note">
                    Format utama: Microsoft Access (.mdb)
                </div>

                <div className="upload-actions">
                    <input
                        type="file"
                        accept=".json,.csv"
                        hidden
                        ref={fallbackInputRef}
                        onChange={handleFallbackChange}
                    />

                    <button
                        type="button"
                        className="button button-secondary button-sm"
                        disabled={isUploading}
                        onClick={() => fallbackInputRef.current?.click()}
                        title="Rencana cadangan: muat hasil segmentasi dari file CSV atau JSON"
                    >
                        Muat Cadangan (CSV/JSON)
                    </button>

                    <button
                        type="button"
                        className="button button-primary"
                        id="uploadButton"
                        disabled={!selectedFile || isUploading}
                        onClick={handleUpload}
                    >
                        {isUploading ? "Memproses..." : "Mulai Segmentasi"}
                    </button>
                </div>
            </div>

            {isUploading && (
                <div id="progressArea" className="progress-area">
                    <div className="progress-track">
                        <div className="progress-bar"></div>
                    </div>

                    <p id="progressText">{progressText}</p>
                </div>
            )}

            {errorMessage && (
                <div className="message error" role="alert">
                    {errorMessage}
                </div>
            )}

            {successMessage && (
                <div className="message success" role="status">
                    {successMessage}
                </div>
            )}
        </section>
    );
}

export default UploadPanel;
