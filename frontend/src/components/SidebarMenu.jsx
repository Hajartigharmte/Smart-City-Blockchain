import ChibiMascot from "./ChibiMascot";

const MENU_ITEMS = [
  { id: "overview", label: "Vue d'ensemble", badge: "Home" },
  { id: "report", label: "Déclarer un signalement", badge: "Citoyen" },
  { id: "explore", label: "Consultation & Historique", badge: "Public" },
  { id: "municipality", label: "Gestion Municipalité", badge: "Admin" },
  { id: "import", label: "Import Excel / CSV", badge: "SheetJS" },
];

export default function SidebarMenu({ activeTab, setActiveTab, account, chainId }) {
  return (
    <aside className="sidebar">
      <div className="brand-box">
        <ChibiMascot size={58} />
        <div>
          <div className="brand-title">UrbanChain</div>
          <div className="brand-sub">Smart City DApp</div>
        </div>
      </div>

      <nav className="menu-list">
        {MENU_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`menu-btn ${isActive ? "active" : ""}`}
            >
              <span>{item.label}</span>
              <span className="menu-badge">{item.badge}</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div className="status-row">
          <span className={`dot ${account ? "dot-ok" : "dot-warn"}`} />
          <span>{account ? "Wallet connecté" : "Wallet déconnecté"}</span>
        </div>
        <div className="meta-small">
          Réseau : {chainId ? `Chain ID ${chainId}` : "Non détecté"}
        </div>
      </div>
    </aside>
  );
}