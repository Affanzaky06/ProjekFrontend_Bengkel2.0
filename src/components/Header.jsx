function Header({
    email,
    isAuthenticated,
    onAccountSettings,
    onLogout,
    accountSettingsOpen = false,
}) {
    return (
        <header className="header">
            <div className="brand">
                <div className="brand-icon">B</div>

                <div className="brand-info">
                    <h1>Bengkel2.0</h1>
                    <p>Customer Segmentation System</p>
                </div>
            </div>

            {isAuthenticated && (
                <div id="userSessionBar" className="user-session">
                    <span id="currentUserEmail" className="user-email">
                        {email}
                    </span>

                    <button
                        type="button"
                        className="button button-secondary button-sm"
                        id="accountSettingsButton"
                        aria-expanded={accountSettingsOpen}
                        onClick={onAccountSettings}
                    >
                        Pengaturan Akun
                    </button>

                    <button
                        type="button"
                        className="button button-secondary button-sm"
                        id="logoutButton"
                        onClick={onLogout}
                    >
                        Keluar
                    </button>
                </div>
            )}
        </header>
    );
}

export default Header;
