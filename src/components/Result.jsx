import { useMemo, useState } from "react";
import { downloadSegmentationFile } from "../services/api";

// ==================================================
// 1. HELPER
// ==================================================

function formatNumber(value, digits = 0) {
    if (value === null || value === undefined || value === "") {
        return "-";
    }

    const number = Number(value);

    if (!Number.isFinite(number)) {
        return "-";
    }

    return number.toLocaleString("id-ID", {
        maximumFractionDigits: digits,
    });
}

function buildDistributionFromData(data) {
    const counts = {};

    data.forEach((customer) => {
        const segment = customer?.Segment;

        if (!segment) return;

        counts[segment] = (counts[segment] || 0) + 1;
    });

    return counts;
}

function resolveDownloadPath(rawPath, defaultFilename) {
    if (typeof rawPath === "string" && rawPath.trim()) {
        const trimmed = rawPath.trim();

        if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith("/")) {
            return trimmed;
        }

        return `/segmentasi/download/${trimmed}`;
    }

    return `/segmentasi/download/${defaultFilename}`;
}

function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 1000);
}

function downloadCSV(data, filename) {
    if (!data || data.length === 0) {
        throw new Error("Tidak ada data untuk diunduh.");
    }

    const headers = Object.keys(data[0]);

    function escapeCSV(value) {
        let text = String(value ?? "");

        // Mencegah CSV Formula Injection.
        if (typeof value === "string" && /^[\s]*[=+\-@]/.test(text)) {
            text = `'${text}`;
        }

        return `"${text.replace(/"/g, '""')}"`;
    }

    const rows = [
        headers.map(escapeCSV).join(","),
        ...data.map((item) =>
            headers.map((header) => escapeCSV(item[header])).join(","),
        ),
    ];

    const csvContent = "\uFEFF" + rows.join("\r\n");

    const blob = new Blob([csvContent], {
        type: "text/csv;charset=utf-8;",
    });

    triggerBlobDownload(blob, filename);
}

// ==================================================
// 2. KOMPONEN RESULTS
// ==================================================

function Results({ result, onUnauthorized }) {
    const [searchKeyword, setSearchKeyword] = useState("");
    const [selectedSegment, setSelectedSegment] = useState("");
    const [loadingDownload, setLoadingDownload] = useState("");

    const [errorMessage, setErrorMessage] = useState("");

    // ==================================================
    // 3. NORMALISASI DATA
    // ==================================================

    const customerData = useMemo(() => {
        return Array.isArray(result?.data) ? result.data : [];
    }, [result]);

    const profileData = useMemo(() => {
        return Array.isArray(result?.profil) ? result.profil : [];
    }, [result]);

    const distribution =
        result?.distribusi_segmentasi &&
        typeof result.distribusi_segmentasi === "object" &&
        !Array.isArray(result.distribusi_segmentasi)
            ? result.distribusi_segmentasi
            : buildDistributionFromData(customerData);

    const totalCustomers = result?.total_pelanggan ?? customerData.length;

    const totalSegments = Object.keys(distribution).length;

    const resultDownloadPath =
        customerData.length > 0
            ? resolveDownloadPath(
                  result?.hasil_segmentasi,
                  "hasil_segmentasi_access.csv",
              )
            : null;

    const profileDownloadPath =
        profileData.length > 0 || result?.profil_cluster
            ? resolveDownloadPath(
                  result?.profil_cluster,
                  "profil_cluster_access.csv",
              )
            : null;

    // ==================================================
    // 4. FILTER DATA PELANGGAN
    // ==================================================

    const segmentOptions = useMemo(() => {
        return [
            ...new Set(
                customerData
                    .map((customer) => customer?.Segment)
                    .filter(Boolean),
            ),
        ];
    }, [customerData]);

    const filteredCustomers = useMemo(() => {
        const keyword = searchKeyword.trim().toLowerCase();

        return customerData.filter((customer) => {
            const id = String(customer?.NoPelanggan ?? "").toLowerCase();

            const name = String(customer?.NamaPelanggan ?? "").toLowerCase();

            const segment = String(customer?.Segment ?? "");

            const matchesSearch =
                id.includes(keyword) || name.includes(keyword);

            const matchesSegment =
                !selectedSegment || segment === selectedSegment;

            return matchesSearch && matchesSegment;
        });
    }, [customerData, searchKeyword, selectedSegment]);

    // ==================================================
    // 5. EXPORT HASIL FILTER
    // ==================================================

    function handleExportFiltered() {
        setErrorMessage("");

        try {
            downloadCSV(filteredCustomers, "hasil_filter_segmentasi.csv");
        } catch (error) {
            setErrorMessage(error.message);
        }
    }

    // ==================================================
    // 6. DOWNLOAD FILE BACKEND
    // ==================================================

    async function handleDownload(type) {
        setErrorMessage("");
        setLoadingDownload(type);

        const isResult = type === "result";

        const filePath = isResult ? resultDownloadPath : profileDownloadPath;

        const fallbackData = isResult ? customerData : profileData;

        const fallbackFilename = isResult
            ? "hasil_segmentasi_access.csv"
            : "profil_cluster_access.csv";

        try {
            if (!filePath) {
                downloadCSV(fallbackData, fallbackFilename);
                return;
            }

            try {
                const downloadedFile = await downloadSegmentationFile(filePath);

                triggerBlobDownload(
                    downloadedFile.blob,
                    downloadedFile.filename,
                );
            } catch (error) {
                if (error.status === 401) {
                    onUnauthorized?.(
                        "Sesi Anda telah berakhir. Silakan login kembali.",
                    );

                    return;
                }

                // Jika file backend tidak tersedia,
                // gunakan data yang sudah diterima frontend.
                if (error.status === 404 && fallbackData.length > 0) {
                    downloadCSV(fallbackData, fallbackFilename);
                    return;
                }

                throw error;
            }
        } catch (error) {
            setErrorMessage(error.message);
        } finally {
            setLoadingDownload("");
        }
    }

    // ==================================================
    // 7. TAMPILAN
    // ==================================================

    return (
        <section id="resultSection">
            {/* RESULT HEADING */}
            <div className="result-heading">
                <div>
                    <div className="eyebrow">ANALYSIS RESULT</div>

                    <h2>Hasil Segmentasi</h2>

                    <p>
                        Berikut merupakan hasil pengelompokan pelanggan
                        berdasarkan database yang diproses terakhir.
                    </p>
                </div>

                <span className="result-badge">Selesai</span>
            </div>

            {/* SUMMARY */}
            <div className="summary-grid">
                <div className="summary-card">
                    <div className="summary-label">Total Pelanggan</div>

                    <div className="summary-value">
                        {formatNumber(totalCustomers)}
                    </div>

                    <div className="summary-description">
                        Pelanggan yang berhasil diproses
                    </div>
                </div>

                <div className="summary-card">
                    <div className="summary-label">Total Segmentasi</div>

                    <div className="summary-value">
                        {formatNumber(totalSegments)}
                    </div>

                    <div className="summary-description">
                        Kelompok pelanggan yang terbentuk
                    </div>
                </div>

                <div className="summary-card">
                    <div className="summary-label">Status Analisis</div>

                    <div className="summary-value status-success">Berhasil</div>

                    <div className="summary-description">
                        Proses segmentasi selesai
                    </div>
                </div>
            </div>

            {/* DISTRIBUTION */}
            <section className="panel">
                <div className="section-heading">
                    <div>
                        <h3>Distribusi Segmentasi</h3>

                        <p>Jumlah pelanggan berdasarkan setiap kelompok.</p>
                    </div>
                </div>

                <div className="distribution-grid">
                    {Object.entries(distribution).length > 0 ? (
                        Object.entries(distribution).map(([segment, total]) => (
                            <div className="distribution-item" key={segment}>
                                <p>{segment}</p>

                                <strong>{formatNumber(total)}</strong>
                            </div>
                        ))
                    ) : (
                        <p className="empty-state">
                            Belum ada distribusi segmentasi.
                        </p>
                    )}
                </div>
            </section>

            {/* CUSTOMER DATA */}
            <section className="panel">
                <div className="section-heading">
                    <div>
                        <h3>Data Pelanggan</h3>

                        <p>
                            Cari pelanggan berdasarkan ID, nama, atau jenis
                            segmentasi.
                        </p>
                    </div>
                </div>

                {/* FILTER */}
                <div className="filter-area">
                    <div className="search-box">
                        <span className="search-icon">⌕</span>

                        <input
                            type="search"
                            id="searchInput"
                            placeholder="Cari nama atau ID pelanggan..."
                            value={searchKeyword}
                            onChange={(event) =>
                                setSearchKeyword(event.target.value)
                            }
                        />
                    </div>

                    <select
                        id="segmentFilter"
                        value={selectedSegment}
                        onChange={(event) =>
                            setSelectedSegment(event.target.value)
                        }
                    >
                        <option value="">Semua Segmentasi</option>

                        {segmentOptions.map((segment) => (
                            <option key={segment} value={segment}>
                                {segment}
                            </option>
                        ))}
                    </select>
                </div>

                {/* TABLE INFORMATION */}
                <div className="table-toolbar">
                    <div id="tableCount">
                        Menampilkan {formatNumber(filteredCustomers.length)}{" "}
                        dari {formatNumber(customerData.length)} pelanggan
                    </div>

                    <button
                        type="button"
                        className="button button-secondary"
                        id="exportFiltered"
                        onClick={handleExportFiltered}
                    >
                        Export Hasil Filter
                    </button>
                </div>

                {/* CUSTOMER TABLE */}
                <div className="table-wrapper">
                    <table>
                        <thead>
                            <tr>
                                <th>No</th>
                                <th>ID Pelanggan</th>
                                <th>Nama Pelanggan</th>
                                <th>Recency</th>
                                <th>Frequency</th>
                                <th>Monetary</th>
                                <th>Segmentasi</th>
                            </tr>
                        </thead>

                        <tbody id="customerTable">
                            {filteredCustomers.length > 0 ? (
                                filteredCustomers.map((customer, index) => (
                                    <tr
                                        key={`${customer.NoPelanggan ?? "customer"}-${index}`}
                                    >
                                        <td>{index + 1}</td>

                                        <td>{customer.NoPelanggan ?? "-"}</td>

                                        <td>{customer.NamaPelanggan ?? "-"}</td>

                                        <td>
                                            {formatNumber(customer.Recency)}
                                        </td>

                                        <td>
                                            {formatNumber(customer.Frequency)}
                                        </td>

                                        <td>
                                            {formatNumber(customer.Monetary, 2)}
                                        </td>

                                        <td>
                                            <span className="segment-tag">
                                                {customer.Segment ?? "-"}
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="7" className="empty-state">
                                        {customerData.length === 0
                                            ? "Belum ada data segmentasi."
                                            : "Pelanggan tidak ditemukan."}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* CLUSTER PROFILE */}
            <section className="panel">
                <div className="section-heading">
                    <div>
                        <h3>Profil Cluster</h3>

                        <p>
                            Karakteristik rata-rata pelanggan pada setiap
                            cluster.
                        </p>
                    </div>
                </div>

                <div className="table-wrapper">
                    <table>
                        <thead>
                            <tr>
                                <th>Cluster</th>
                                <th>Segmentasi</th>
                                <th>Total Pelanggan</th>
                                <th>Rata-rata Recency</th>
                                <th>Rata-rata Frequency</th>
                                <th>Rata-rata Monetary</th>
                            </tr>
                        </thead>

                        <tbody id="profileTable">
                            {profileData.length > 0 ? (
                                profileData.map((profile, index) => (
                                    <tr
                                        key={`${profile.Cluster ?? "cluster"}-${index}`}
                                    >
                                        <td>{profile.Cluster ?? "-"}</td>

                                        <td>{profile.Segment ?? "-"}</td>

                                        <td>
                                            {formatNumber(
                                                profile.TotalPelanggan,
                                            )}
                                        </td>

                                        <td>
                                            {formatNumber(
                                                profile.RataRataRecency,
                                                2,
                                            )}
                                        </td>

                                        <td>
                                            {formatNumber(
                                                profile.RataRataFrequency,
                                                2,
                                            )}
                                        </td>

                                        <td>
                                            {formatNumber(
                                                profile.RataRataMonetary,
                                                2,
                                            )}
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="6" className="empty-state">
                                        Belum ada profil cluster.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* DOWNLOAD */}
            <section className="panel">
                <div className="section-heading">
                    <div>
                        <h3>Export Hasil Analisis</h3>

                        <p>
                            Unduh hasil segmentasi pelanggan dan profil cluster
                            dalam format CSV.
                        </p>
                    </div>
                </div>

                {errorMessage && (
                    <div className="error-message" role="alert">
                        {errorMessage}
                    </div>
                )}

                <div className="download-actions">
                    <button
                        type="button"
                        id="downloadResult"
                        className="button button-primary"
                        disabled={
                            loadingDownload !== "" || customerData.length === 0
                        }
                        onClick={() => handleDownload("result")}
                    >
                        {loadingDownload === "result"
                            ? "Mengunduh..."
                            : "↓ Hasil Segmentasi"}
                    </button>

                    <button
                        type="button"
                        id="downloadProfile"
                        className="button button-secondary"
                        disabled={
                            loadingDownload !== "" || profileData.length === 0
                        }
                        onClick={() => handleDownload("profile")}
                    >
                        {loadingDownload === "profile"
                            ? "Mengunduh..."
                            : "↓ Profil Cluster"}
                    </button>
                </div>
            </section>
        </section>
    );
}

export default Results;
