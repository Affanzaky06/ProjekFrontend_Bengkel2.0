export function getDeviceName() {
    const userAgent = navigator.userAgent;

    let operatingSystem = "Unknown OS";
    let browser = "Unknown Browser";

    // Deteksi sistem operasi.
    if (/Windows/i.test(userAgent)) {
        operatingSystem = "Windows";
    } else if (/Android/i.test(userAgent)) {
        operatingSystem = "Android";
    } else if (/iPhone|iPad|iPod/i.test(userAgent)) {
        operatingSystem = "iOS";
    } else if (/Mac OS X|Macintosh/i.test(userAgent)) {
        operatingSystem = "macOS";
    } else if (/Linux/i.test(userAgent)) {
        operatingSystem = "Linux";
    }

    // Deteksi browser.
    if (/Edg\//i.test(userAgent)) {
        browser = "Edge";
    } else if (/OPR\//i.test(userAgent)) {
        browser = "Opera";
    } else if (/Chrome\//i.test(userAgent)) {
        browser = "Chrome";
    } else if (/Firefox\//i.test(userAgent)) {
        browser = "Firefox";
    } else if (/Safari\//i.test(userAgent)) {
        browser = "Safari";
    }

    const deviceName = `${operatingSystem} - ${browser}`;

    console.log("=== DETEKSI PERANGKAT ===");
    console.log("User Agent:", userAgent);
    console.log("Sistem Operasi:", operatingSystem);
    console.log("Browser:", browser);
    console.log("Nama Perangkat:", deviceName);

    return deviceName;
}
