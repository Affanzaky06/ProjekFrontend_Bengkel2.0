import { useState } from "react";
import { login, initializeAccount } from "../services/api";
import { getDeviceName } from "../utils/device";

function Auth({ onLoginSuccess, initialEmail = "" }) {
    // Mengatur panel yang sedang ditampilkan.
    const [activePanel, setActivePanel] = useState("login");

    // Status proses.
    const [loading, setLoading] = useState(false);

    // Pesan login.
    const [authError, setAuthError] = useState("");
    const [authSuccess, setAuthSuccess] = useState("");

    // Pesan inisialisasi.
    const [initError, setInitError] = useState("");
    const [initSuccess, setInitSuccess] = useState("");

    // Data form login.
    const [loginData, setLoginData] = useState({
        email: initialEmail,
        password: "",
        device_name: "",
    });

    // Data form inisialisasi.
    const [initData, setInitData] = useState({
        current_email: "",
        current_password: "",
        new_email: "",
        new_password: "",
        confirm_new_password: "",
    });

    // Mengubah nilai form login.
    function handleLoginChange(event) {
        const { name, value } = event.target;

        setLoginData((previous) => ({
            ...previous,
            [name]: value,
        }));
    }

    // Mengubah nilai form inisialisasi.
    function handleInitChange(event) {
        const { name, value } = event.target;

        setInitData((previous) => ({
            ...previous,
            [name]: value,
        }));
    }

    // Berpindah panel.
    function showLogin() {
        setActivePanel("login");
        setAuthError("");
        setAuthSuccess("");
        setInitError("");
        setInitSuccess("");
    }

    function showInitialize() {
        setActivePanel("initialize");
        setAuthError("");
        setAuthSuccess("");
        setInitError("");
        setInitSuccess("");
    }

    // ==================================================
    // LOGIN
    // ==================================================

    async function handleLoginSubmit(event) {
        event.preventDefault();

        setAuthError("");
        setAuthSuccess("");

        const trimmedEmail = loginData.email.trim();

        if (!trimmedEmail || !loginData.password) {
            setAuthError("Email dan password wajib diisi.");
            return;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
            setAuthError("Format email tidak valid.");
            return;
        }

        if (loginData.password.length < 8) {
            setAuthError("Password minimal 8 karakter.");
            return;
        }

        if (loginData.password.length > 128) {
            setAuthError("Password maksimal 128 karakter.");
            return;
        }

        setLoading(true);

        try {
            const result = await login({
                ...loginData,
                email: trimmedEmail,
                device_name: getDeviceName(),
            });

            // Backend meminta akun diinisialisasi terlebih dahulu.
            if (result.requires_initialization) {
                setInitData((previous) => ({
                    ...previous,
                    current_email: trimmedEmail,
                    current_password: loginData.password,
                }));

                setActivePanel("initialize");
                setInitSuccess(
                    result.message || "Silakan lakukan inisialisasi akun.",
                );

                return;
            }

            // Login berhasil.
            if (!result.access_token) {
                throw new Error(
                    "Token akses tidak ditemukan dalam respons server.",
                );
            }

            onLoginSuccess(result, trimmedEmail);
        } catch (error) {
            setAuthError(error.message || "Login gagal.");
        } finally {
            setLoading(false);
        }
    }

    // ==================================================
    // INISIALISASI AKUN
    // ==================================================

    async function handleInitializeSubmit(event) {
        event.preventDefault();

        setInitError("");
        setInitSuccess("");

        const currentEmail = initData.current_email.trim();
        const newEmail = initData.new_email.trim();

        if (
            !currentEmail ||
            !initData.current_password ||
            !newEmail ||
            !initData.new_password ||
            !initData.confirm_new_password
        ) {
            setInitError("Semua kolom wajib diisi.");
            return;
        }

        if (
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(currentEmail) ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)
        ) {
            setInitError("Format email tidak valid.");
            return;
        }

        if (
            initData.current_password.length < 8 ||
            initData.new_password.length < 8
        ) {
            setInitError("Password minimal 8 karakter.");
            return;
        }

        if (
            initData.current_password.length > 128 ||
            initData.new_password.length > 128
        ) {
            setInitError("Password maksimal 128 karakter.");
            return;
        }

        if (initData.new_password !== initData.confirm_new_password) {
            setInitError("Konfirmasi password baru tidak sama.");
            return;
        }

        if (
            newEmail === currentEmail &&
            initData.new_password === initData.current_password
        ) {
            setInitError(
                "Email baru atau password baru harus berbeda dari kredensial saat ini.",
            );
            return;
        }

        setLoading(true);

        try {
            const result = await initializeAccount({
                ...initData,
                current_email: currentEmail,
                new_email: newEmail,
            });

            setInitSuccess(
                result.message || "Inisialisasi akun berhasil. Silakan login.",
            );

            // Siapkan email baru untuk login berikutnya.
            setLoginData({
                email: newEmail,
                password: "",
                device_name: loginData.device_name,
            });
        } catch (error) {
            setInitError(error.message || "Inisialisasi akun gagal.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <section id="authSection" className="auth-wrapper">
            {/* ==================================================
          LOGIN PANEL
      ================================================== */}

            {activePanel === "login" && (
                <div id="loginCard" className="panel auth-card">
                    <div className="eyebrow">AUTHENTICATION</div>

                    <h2>Masuk ke TRUST Auto Care</h2>

                    <p className="auth-subtitle">
                        Silakan login menggunakan akun Anda untuk mengakses
                        sistem segmentasi pelanggan.
                    </p>

                    <form
                        id="loginForm"
                        className="auth-form"
                        onSubmit={handleLoginSubmit}
                        noValidate
                    >
                        <div className="form-group">
                            <label htmlFor="loginEmail">Email</label>

                            <input
                                type="email"
                                id="loginEmail"
                                name="email"
                                placeholder="nama@bengkel.com"
                                autoComplete="email"
                                value={loginData.email}
                                onChange={handleLoginChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="loginPassword">Password</label>

                            <input
                                type="password"
                                id="loginPassword"
                                name="password"
                                placeholder="Minimal 8 karakter"
                                autoComplete="current-password"
                                minLength={8}
                                maxLength={128}
                                value={loginData.password}
                                onChange={handleLoginChange}
                                required
                            />
                        </div>

                        <button
                            type="submit"
                            className="button button-primary button-block"
                            id="loginButton"
                            disabled={loading}
                        >
                            {loading ? "Memproses..." : "Masuk"}
                        </button>
                    </form>

                    <div className="auth-switch">
                        <span>Akun baru belum diaktivasi?</span>

                        <button
                            type="button"
                            className="link-button"
                            id="goToInitializeButton"
                            onClick={showInitialize}
                        >
                            Inisialisasi Akun
                        </button>
                    </div>

                    {authError && (
                        <div
                            id="authErrorMessage"
                            className="message error"
                            role="alert"
                        >
                            {authError}
                        </div>
                    )}

                    {authSuccess && (
                        <div
                            id="authSuccessMessage"
                            className="message success"
                            role="status"
                        >
                            {authSuccess}
                        </div>
                    )}
                </div>
            )}

            {/* ==================================================
          INITIALIZE ACCOUNT PANEL
      ================================================== */}

            {activePanel === "initialize" && (
                <div id="initializeCard" className="panel auth-card">
                    <div className="eyebrow">FIRST-TIME SETUP</div>

                    <h2>Inisialisasi Akun</h2>

                    <p className="auth-subtitle">
                        Akun Anda belum diinisialisasi. Perbarui email dan
                        password awal sebelum mulai menggunakan aplikasi.
                    </p>

                    <form
                        id="initializeForm"
                        className="auth-form"
                        onSubmit={handleInitializeSubmit}
                        noValidate
                    >
                        <div className="form-group">
                            <label htmlFor="currentEmail">Email Saat Ini</label>

                            <input
                                type="email"
                                id="currentEmail"
                                name="current_email"
                                placeholder="email.awal@bengkel.com"
                                autoComplete="username"
                                value={initData.current_email}
                                onChange={handleInitChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="currentPassword">
                                Password Saat Ini
                            </label>

                            <input
                                type="password"
                                id="currentPassword"
                                name="current_password"
                                placeholder="Password awal (min. 8 karakter)"
                                autoComplete="current-password"
                                minLength={8}
                                maxLength={128}
                                value={initData.current_password}
                                onChange={handleInitChange}
                                required
                            />
                        </div>

                        <div className="form-divider"></div>

                        <div className="form-group">
                            <label htmlFor="newEmail">Email Baru</label>

                            <input
                                type="email"
                                id="newEmail"
                                name="new_email"
                                placeholder="email.baru@bengkel.com"
                                autoComplete="email"
                                value={initData.new_email}
                                onChange={handleInitChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="newPassword">Password Baru</label>

                            <input
                                type="password"
                                id="newPassword"
                                name="new_password"
                                placeholder="Minimal 8 karakter & berbeda dari sebelumnya"
                                autoComplete="new-password"
                                minLength={8}
                                maxLength={128}
                                value={initData.new_password}
                                onChange={handleInitChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="confirmNewPassword">
                                Konfirmasi Password Baru
                            </label>

                            <input
                                type="password"
                                id="confirmNewPassword"
                                name="confirm_new_password"
                                placeholder="Ulangi password baru"
                                autoComplete="new-password"
                                minLength={8}
                                maxLength={128}
                                value={initData.confirm_new_password}
                                onChange={handleInitChange}
                                required
                            />
                        </div>

                        <button
                            type="submit"
                            className="button button-primary button-block"
                            id="initializeButton"
                            disabled={loading}
                        >
                            {loading
                                ? "Memproses..."
                                : "Simpan & Inisialisasi Akun"}
                        </button>
                    </form>

                    <div className="auth-switch">
                        <span>Sudah selesai inisialisasi?</span>

                        <button
                            type="button"
                            className="link-button"
                            id="backToLoginButton"
                            onClick={showLogin}
                        >
                            Kembali ke Login
                        </button>
                    </div>

                    {initError && (
                        <div
                            id="initErrorMessage"
                            className="message error"
                            role="alert"
                        >
                            {initError}
                        </div>
                    )}

                    {initSuccess && (
                        <div
                            id="initSuccessMessage"
                            className="message success"
                            role="status"
                        >
                            {initSuccess}
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}

export default Auth;
