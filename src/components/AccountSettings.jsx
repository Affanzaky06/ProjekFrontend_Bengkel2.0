import { useState } from "react";
import { changeCredentials, getToken } from "../services/api";

function AccountSettings({
    email,
    onBack,
    onUnauthorized,
    onCredentialsUpdated,
}) {
    const [form, setForm] = useState({
        currentEmail: email || "",
        currentPassword: "",
        newEmail: email || "",
        newPassword: "",
        confirmPassword: "",
    });

    const [isSaving, setIsSaving] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    function handleChange(event) {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value,
        }));
    }

    async function handleSubmit(event) {
        event.preventDefault();

        setErrorMessage("");
        setSuccessMessage("");

        const {
            currentEmail,
            currentPassword,
            newEmail,
            newPassword,
            confirmPassword,
        } = form;

        if (
            !currentEmail.trim() ||
            !currentPassword ||
            !newEmail.trim() ||
            !newPassword ||
            !confirmPassword
        ) {
            setErrorMessage("Semua kolom wajib diisi.");
            return;
        }

        if (
            currentPassword.length < 8 ||
            newPassword.length < 8 ||
            confirmPassword.length < 8
        ) {
            setErrorMessage("Password harus terdiri dari minimal 8 karakter.");
            return;
        }

        if (
            currentPassword.length > 128 ||
            newPassword.length > 128 ||
            confirmPassword.length > 128
        ) {
            setErrorMessage("Password maksimal 128 karakter.");
            return;
        }

        if (newPassword !== confirmPassword) {
            setErrorMessage("Konfirmasi password baru tidak cocok.");
            return;
        }

        if (
            newEmail.trim() === currentEmail.trim() &&
            newPassword === currentPassword
        ) {
            setErrorMessage(
                "Email baru atau password baru harus berbeda dari kredensial saat ini.",
            );
            return;
        }

        if (!getToken()) {
            onUnauthorized(
                "Sesi login tidak ditemukan. Silakan login kembali.",
            );
            return;
        }

        setIsSaving(true);

        try {
            const result = await changeCredentials({
                current_email: currentEmail.trim(),
                current_password: currentPassword,
                new_email: newEmail.trim(),
                new_password: newPassword,
                confirm_new_password: confirmPassword,
            });

            const updatedEmail = result.email || newEmail.trim();

            setSuccessMessage(
                result.message || "Email dan password berhasil diperbarui.",
            );

            if (result.requires_relogin === false) {
                setForm((previous) => ({
                    ...previous,
                    currentEmail: updatedEmail,
                    currentPassword: "",
                    newEmail: updatedEmail,
                    newPassword: "",
                    confirmPassword: "",
                }));

                onCredentialsUpdated({
                    requiresRelogin: false,
                    email: updatedEmail,
                });

                return;
            }

            window.setTimeout(() => {
                onCredentialsUpdated({
                    requiresRelogin: true,
                    email: updatedEmail,
                });
            }, 1200);
        } catch (error) {
            console.error("CHANGE CREDENTIALS ERROR:", error);

            if (error.status === 401) {
                onUnauthorized(
                    "Sesi login tidak valid. Silakan login kembali.",
                );
                return;
            }

            setErrorMessage(
                error.message || "Terjadi kesalahan saat memperbarui akun.",
            );
        } finally {
            setIsSaving(false);
        }
    }

    function handleBack() {
        onBack();
    }

    return (
        <section className="panel">
            <div className="section-heading">
                <div>
                    <div className="eyebrow">ACCOUNT SETTINGS</div>
                    <h3>Pengaturan Akun</h3>
                    <p>
                        Perbarui email dan password akun Anda. Masukkan
                        kredensial saat ini untuk melakukan perubahan.
                    </p>
                </div>

                <button
                    type="button"
                    className="button button-secondary button-sm"
                    onClick={handleBack}
                    disabled={isSaving}
                >
                    ← Kembali
                </button>
            </div>

            <form className="auth-form" onSubmit={handleSubmit} noValidate>
                <div className="form-group">
                    <label htmlFor="changeCurrentEmail">Email Saat Ini</label>
                    <input
                        type="email"
                        id="changeCurrentEmail"
                        name="currentEmail"
                        value={form.currentEmail}
                        onChange={handleChange}
                        autoComplete="username"
                        required
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="changeCurrentPassword">
                        Password Saat Ini
                    </label>
                    <input
                        type="password"
                        id="changeCurrentPassword"
                        name="currentPassword"
                        value={form.currentPassword}
                        onChange={handleChange}
                        minLength={8}
                        maxLength={128}
                        autoComplete="current-password"
                        required
                    />
                </div>

                <div className="form-divider" />

                <div className="form-group">
                    <label htmlFor="changeNewEmail">Email Baru</label>
                    <input
                        type="email"
                        id="changeNewEmail"
                        name="newEmail"
                        value={form.newEmail}
                        onChange={handleChange}
                        autoComplete="email"
                        required
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="changeNewPassword">Password Baru</label>
                    <input
                        type="password"
                        id="changeNewPassword"
                        name="newPassword"
                        value={form.newPassword}
                        onChange={handleChange}
                        minLength={8}
                        maxLength={128}
                        autoComplete="new-password"
                        required
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="changeConfirmPassword">
                        Konfirmasi Password Baru
                    </label>
                    <input
                        type="password"
                        id="changeConfirmPassword"
                        name="confirmPassword"
                        value={form.confirmPassword}
                        onChange={handleChange}
                        minLength={8}
                        maxLength={128}
                        autoComplete="new-password"
                        required
                    />
                </div>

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

                <div className="download-actions">
                    <button
                        type="submit"
                        className="button button-primary"
                        disabled={isSaving}
                    >
                        {isSaving ? "Menyimpan..." : "Simpan Perubahan"}
                    </button>

                    <button
                        type="button"
                        className="button button-secondary"
                        onClick={handleBack}
                        disabled={isSaving}
                    >
                        Batal
                    </button>
                </div>
            </form>
        </section>
    );
}

export default AccountSettings;
