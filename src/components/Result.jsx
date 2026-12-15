import { useMemo, useState } from "react";
import { downloadSegmentationFile } from "../services/api";

const PAGE_SIZE = 15;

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

function buildPromotionSuggestion(segmentName, avgRecency, avgFrequency) {
    const name = String(segmentName || "").toLowerCase();

    if (
        name.includes("loyal") ||
        name.includes("champion") ||
        name.includes("setia") ||
        name.includes("vip")
    ) {
        return {
            summary:
                "Pelanggan aktif dengan frekuensi servis tinggi dan kontribusi transaksi besar.",
            promo:
                "Tawarkan paket member/bundling ganti oli + tune-up berkala dengan prioritas antrean servis.",
            whatsappTemplate:
                "Halo Bapak/Ibu pelanggan setia TRUST Auto Care and Service! Terima kasih telah mempercayakan perawatan kendaraan Anda kepada kami. Khusus bulan ini, nikmati Paket Bundling Ganti Oli + Tune-Up dengan prioritas antrean servis. Balas pesan ini untuk booking jadwal!",
        };
    }

    if (
        name.includes("risk") ||
        name.includes("berisiko") ||
        name.includes("churn") ||
        name.includes("jarang") ||
        name.includes("pasif") ||
        name.includes("lost")
    ) {
        return {
            summary:
                "Pelanggan sudah cukup lama tidak melakukan servis ulang dan berisiko berpindah bengkel.",
            promo:
                "Berikan voucher diskon jasa servis atau gratis pengecekan kondisi kendaraan (general check-up) untuk menarik kunjungan kembali.",
            whatsappTemplate:
                "Halo dari TRUST Auto Care and Service! Sudah cukup lama kendaraan Anda belum dicek kembali. Dapatkan GRATIS General Check-Up + Diskon Jasa Servis 15% khusus untuk kunjungan Anda minggu ini. Yuk jadwalkan servis Anda sekarang!",
        };
    }

    if (name.includes("baru") || name.includes("new")) {
        return {
            summary:
                "Pelanggan baru yang perlu didorong untuk melakukan kunjungan servis kedua.",
            promo:
                "Kirimkan reminder servis berkala berikutnya disertai potongan harga ringan untuk penggantian sparepart fast-moving.",
            whatsappTemplate:
                "Halo! Terima kasih telah berkunjung ke TRUST Auto Care and Service. Untuk menjaga performa kendaraan Anda tetap prima, nikmati potongan khusus untuk servis kedua atau penggantian sparepart fast-moving di bengkel kami!",
        };
    }

    if (Number.isFinite(avgRecency) && avgRecency > 90) {
        return {
            summary:
                "Waktu kunjungan terakhir tergolong cukup lama dibanding rata-rata pelanggan aktif.",
            promo:
                "Tawarkan promo reaktivasi berupa gratis cek kaki-kaki/aki atau diskon servis berkala.",
            whatsappTemplate:
                "Halo dari TRUST Auto Care and Service! Saatnya cek kondisi kendaraan Anda agar tetap aman di perjalanan. Dapatkan promo servis berkala dan pengecekan gratis minggu ini. Hubungi kami untuk booking!",
        };
    }

    if (Number.isFinite(avgFrequency) && avgFrequency >= 3) {
        return {
            summary:
                "Pelanggan rutin dengan frekuensi servis cukup stabil.",
            promo:
                "Berikan penawaran paket perawatan berkala dan diskon sparepart pendukung untuk menjaga loyalitas.",
            whatsappTemplate:
                "Halo pelanggan TRUST Auto Care and Service! Nikmati promo spesial paket perawatan berkala dan penawaran menarik untuk sparepart pilihan di bengkel kami bulan ini. Balas pesan ini untuk info lengkap!",
        };
    }

    return {
        summary:
            "Kelompok pelanggan potensial yang dapat ditingkatkan frekuensi servisnya.",
        promo:
            "Berikan pengingat jadwal ganti oli/servis rutin disertai promo paket servis ringan.",
        whatsappTemplate:
            "Halo dari TRUST Auto Care and Service! Jaga performa kendaraan Anda dengan servis rutin. Dapatkan penawaran spesial paket servis ringan minggu ini. Balas pesan ini untuk reservasi!",
    };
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
    const [currentPage, setCurrentPage] = useState(1);
    const [loadingDownload, setLoadingDownload] = useState("");
    const [copiedSegment, setCopiedSegment] = useState("");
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

    const distribution = useMemo(() => {
        return result?.distribusi_segmentasi &&
            typeof result.distribusi_segmentasi === "object" &&
            !Array.isArray(result.distribusi_segmentasi)
            ? result.distribusi_segmentasi
            : buildDistributionFromData(customerData);
    }, [result, customerData]);

    const totalCustomers = result?.total_pelanggan ?? customerData.length;
    const totalSegments = Object.keys(distribution).length;

    const segmentInsights = useMemo(() => {
        const profileBySegment = {};
        profileData.forEach((profile) => {
            if (profile?.Segment) {
                profileBySegment[profile.Segment] = profile;
            }
        });

        const statsFromCustomers = {};
        customerData.forEach((customer) => {
            const seg = customer?.Segment;
            if (!seg) return;

            if (!statsFromCustomers[seg]) {
                statsFromCustomers[seg] = {
                    count: 0,
                    sumR: 0,
                    sumF: 0,
                    sumM: 0,
                };
            }

            statsFromCustomers[seg].count += 1;
            statsFromCustomers[seg].sumR += Number(customer?.Recency || 0);
            statsFromCustomers[seg].sumF += Number(customer?.Frequency || 0);
            statsFromCustomers[seg].sumM += Number(customer?.Monetary || 0);
        });

        return Object.entries(distribution).map(([segment, total]) => {
            const profile = profileBySegment[segment];
            const stats = statsFromCustomers[segment];
            const count = Number(total) || stats?.count || 0;
            const percentage =
                totalCustomers > 0 ? (count / totalCustomers) * 100 : 0;

            const avgRecency =
                profile?.RataRataRecency ??
                (stats && stats.count > 0 ? stats.sumR / stats.count : null);
            const avgFrequency =
                profile?.RataRataFrequency ??
                (stats && stats.count > 0 ? stats.sumF / stats.count : null);
            const avgMonetary =
                profile?.RataRataMonetary ??
                (stats && stats.count > 0 ? stats.sumM / stats.count : null);

            const suggestion = buildPromotionSuggestion(
                segment,
                avgRecency,
                avgFrequency,
            );

            return {
                segment,
                count,
                percentage,
                avgRecency,
                avgFrequency,
                avgMonetary,
                sparepartPattern:
                    profile?.PolaSparepart || profile?.pola_sparepart || "",
                characteristic:
                    profile?.Karakteristik ||
                    profile?.karakteristik ||
                    suggestion.summary,
                promoRecommendation:
                    profile?.RekomendasiPromosi ||
                    profile?.SaranPromosi ||
                    profile?.rekomendasi_promosi ||
                    suggestion.promo,
                whatsappTemplate: suggestion.whatsappTemplate,
            };
        });
    }, [distribution, profileData, customerData, totalCustomers]);

    const activeInsight = useMemo(() => {
        if (!selectedSegment) return null;
        return (
            segmentInsights.find((item) => item.segment === selectedSegment) ||
            null
        );
    }, [segmentInsights, selectedSegment]);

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
    // 4. FILTER & PAGINATION DATA PELANGGAN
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

    const totalPages = Math.max(
        1,
        Math.ceil(filteredCustomers.length / PAGE_SIZE),
    );
    const safePage = Math.min(currentPage, totalPages);

    const paginatedCustomers = useMemo(() => {
        const start = (safePage - 1) * PAGE_SIZE;
        return filteredCustomers.slice(start, start + PAGE_SIZE);
    }, [filteredCustomers, safePage]);

    function handleSegmentSelect(segment) {
        setSelectedSegment(segment);
        setCurrentPage(1);
    }

    // ==================================================
    // 5. EXPORT & WHATSAPP HELPER
    // ==================================================

    function handleExportFiltered() {
        setErrorMessage("");

        const filename = selectedSegment
            ? `target_promosi_${selectedSegment.toLowerCase().replace(/[^a-z0-9]+/g, "_")}.csv`
            : "hasil_filter_segmentasi.csv";

        try {
            downloadCSV(filteredCustomers, filename);
        } catch (error) {
            setErrorMessage(error.message);
        }
    }

    async function handleCopyTemplate(insight) {
        try {
            await navigator.clipboard.writeText(insight.whatsappTemplate);
            setCopiedSegment(insight.segment);
            setTimeout(() => {
                setCopiedSegment("");
            }, 2000);
        } catch {
            setErrorMessage(
                "Gagal menyalin teks ke clipboard. Silakan salin secara manual.",
            );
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

                <span className="result-badge">
                    {result?.source === "fallback-csv"
                        ? "Mode Cadangan (CSV)"
                        : "Selesai"}
                </span>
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

            {/* PENJELASAN SINGKAT METRIK RFM */}
            <div className="rfm-legend" aria-label="Penjelasan Metrik RFM">
                <span>
                    <strong>Recency:</strong> Jarak hari sejak servis terakhir
                    (makin kecil makin baru)
                </span>
                <span>
                    <strong>Frequency:</strong> Jumlah kunjungan/transaksi
                    servis
                </span>
                <span>
                    <strong>Monetary:</strong> Rata-rata/total nilai transaksi
                    pelanggan
                </span>
            </div>

            {/* KARAKTERISTIK & REKOMENDASI PROMOSI PER SEGMEN */}
            <section className="panel">
                <div className="section-heading">
                    <div>
                        <h3>Karakteristik & Rekomendasi Promosi Segmen</h3>
                        <p>
                            Klik salah satu kartu segmen untuk memfilter daftar
                            pelanggan sasaran dan menyiapkan promosi WhatsApp.
                        </p>
                    </div>

                    {selectedSegment && (
                        <button
                            type="button"
                            className="button button-secondary button-sm"
                            onClick={() => handleSegmentSelect("")}
                        >
                            Tampilkan Semua Segmen
                        </button>
                    )}
                </div>

                {segmentInsights.length > 0 ? (
                    <div className="segment-cards-grid">
                        {segmentInsights.map((item) => {
                            const isSelected = selectedSegment === item.segment;

                            return (
                                <button
                                    type="button"
                                    key={item.segment}
                                    className={`segment-card ${isSelected ? "active" : ""}`}
                                    onClick={() =>
                                        handleSegmentSelect(
                                            isSelected ? "" : item.segment,
                                        )
                                    }
                                >
                                    <div className="segment-card-top">
                                        <span className="segment-card-title">
                                            {item.segment}
                                        </span>
                                        <span className="segment-tag">
                                            {formatNumber(item.count)} pelanggan
                                            ({formatNumber(item.percentage, 1)}
                                            %)
                                        </span>
                                    </div>

                                    <div className="segment-bar-track">
                                        <div
                                            className="segment-bar-fill"
                                            style={{
                                                width: `${Math.min(100, Math.max(4, item.percentage))}%`,
                                            }}
                                        />
                                    </div>

                                    <div className="segment-metrics-row">
                                        <span>
                                            Recency:{" "}
                                            <strong>
                                                {formatNumber(
                                                    item.avgRecency,
                                                    1,
                                                )}{" "}
                                                hr
                                            </strong>
                                        </span>
                                        <span>
                                            Frequency:{" "}
                                            <strong>
                                                {formatNumber(
                                                    item.avgFrequency,
                                                    1,
                                                )}
                                                x
                                            </strong>
                                        </span>
                                        <span>
                                            Monetary:{" "}
                                            <strong>
                                                {formatNumber(
                                                    item.avgMonetary,
                                                    0,
                                                )}
                                            </strong>
                                        </span>
                                    </div>

                                    <p className="segment-char-text">
                                        {item.characteristic}
                                    </p>

                                    {item.sparepartPattern && (
                                        <p className="segment-sparepart">
                                            <strong>Pola Sparepart:</strong>{" "}
                                            {item.sparepartPattern}
                                        </p>
                                    )}

                                    <div className="promo-box">
                                        <span className="promo-label">
                                            Saran Promosi
                                        </span>
                                        <p>{item.promoRecommendation}</p>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                ) : (
                    <p className="empty-state">
                        Belum ada distribusi segmentasi.
                    </p>
                )}
            </section>

            {/* TARGET PROMOSI WHATSAPP MANUAL */}
            {activeInsight && (
                <section className="panel whatsapp-panel">
                    <div className="section-heading">
                        <div>
                            <div className="eyebrow">WHATSAPP PROMOTION</div>
                            <h3>
                                Target Promosi: {activeInsight.segment} (
                                {formatNumber(filteredCustomers.length)}{" "}
                                pelanggan)
                            </h3>
                            <p>{activeInsight.promoRecommendation}</p>
                        </div>

                        <div className="download-actions">
                            <button
                                type="button"
                                className="button button-secondary button-sm"
                                onClick={() =>
                                    handleCopyTemplate(activeInsight)
                                }
                            >
                                {copiedSegment === activeInsight.segment
                                    ? "✓ Pesan Tersalin"
                                    : "Salin Pesan Promosi"}
                            </button>

                            <button
                                type="button"
                                className="button button-primary button-sm"
                                onClick={handleExportFiltered}
                                disabled={filteredCustomers.length === 0}
                            >
                                ↓ Unduh Target CSV
                            </button>
                        </div>
                    </div>

                    <div className="whatsapp-template">
                        <span className="promo-label">
                            Template Pesan WhatsApp (Siap Salin)
                        </span>
                        <p>{activeInsight.whatsappTemplate}</p>
                    </div>
                </section>
            )}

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
                            onChange={(event) => {
                                setSearchKeyword(event.target.value);
                                setCurrentPage(1);
                            }}
                        />
                    </div>

                    <select
                        id="segmentFilter"
                        value={selectedSegment}
                        onChange={(event) =>
                            handleSegmentSelect(event.target.value)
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
                        Menampilkan {formatNumber(paginatedCustomers.length)}{" "}
                        dari {formatNumber(filteredCustomers.length)} pelanggan
                        {filteredCustomers.length !== customerData.length
                            ? ` (total ${formatNumber(customerData.length)})`
                            : ""}
                    </div>

                    <button
                        type="button"
                        className="button button-secondary button-sm"
                        id="exportFiltered"
                        onClick={handleExportFiltered}
                        disabled={filteredCustomers.length === 0}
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
                            {paginatedCustomers.length > 0 ? (
                                paginatedCustomers.map((customer, index) => (
                                    <tr
                                        key={`${customer.NoPelanggan ?? "customer"}-${index}`}
                                    >
                                        <td>
                                            {(safePage - 1) * PAGE_SIZE +
                                                index +
                                                1}
                                        </td>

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

                {totalPages > 1 && (
                    <div className="pagination">
                        <button
                            type="button"
                            className="button button-secondary button-sm"
                            disabled={safePage <= 1}
                            onClick={() =>
                                setCurrentPage((page) => Math.max(1, page - 1))
                            }
                        >
                            ← Sebelumnya
                        </button>

                        <span className="pagination-info">
                            Halaman {safePage} dari {totalPages}
                        </span>

                        <button
                            type="button"
                            className="button button-secondary button-sm"
                            disabled={safePage >= totalPages}
                            onClick={() =>
                                setCurrentPage((page) =>
                                    Math.min(totalPages, page + 1),
                                )
                            }
                        >
                            Berikutnya →
                        </button>
                    </div>
                )}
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
