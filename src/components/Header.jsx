import trustLogo from "../assets/trust-logo.png";

const LANDING_PAGE_URL = import.meta.env.VITE_LANDING_PAGE_URL || "";

function Header({
    email,
    isAuthenticated,
    onLogout,
}) {
    return (
        <header className="header">
            <div className="header-inner">
                <div className="brand">
                    <div className="brand-logo">
                        <img
                            src={trustLogo}
                            alt="Logo TRUST Auto Care and Service"
                        />
                    </div>

                    <div className="brand-info">
                        <h1>TRUST</h1>
                        <p>Auto Care and Service</p>
                    </div>
                </div>

                <div className="user-session">
                    {LANDING_PAGE_URL && (
                        <a
                            href={LANDING_PAGE_URL}
                            className="button button-header-outline button-sm"
                        >
                            ← Landing Page
                        </a>
                    )}

                    {isAuthenticated && (
                        <div id="userSessionBar" className="user-session">
                            <span id="currentUserEmail" className="user-email">
                                {email}
                            </span>

                            <button
                                type="button"
                                className="button button-header-outline button-sm"
                                id="logoutButton"
                                onClick={onLogout}
                            >
                                Keluar
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}

export default Header;
