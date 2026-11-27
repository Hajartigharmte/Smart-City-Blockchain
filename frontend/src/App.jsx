import { useEffect, useState } from "react";
import { ethers } from "ethers";
import * as XLSX from "xlsx";
import {
  CONTRACT_ADDRESS,
  CONTRACT_ABI,
  STATUS_LABELS,
} from "./contractConfig";
import SidebarMenu from "./components/SidebarMenu";
import ChibiMascot from "./components/ChibiMascot";
import "./styles.css";

const EMPTY_FORM = {
  issueId: "",
  issueType: "StreetLight",
  location: "",
  description: "",
  reportDate: new Date().toISOString().slice(0, 10),
  priority: "High",
  reportedBy: "Citizen01",
  assignedTo: "",
  comment: "Déclaration initiale du signalement",
};

function formatTimestamp(ts) {
  const num = Number(ts);
  if (!num) return "-";
  return new Date(num * 1000).toLocaleString("fr-FR");
}

function parseBlockchainError(err) {
  return (
    err?.reason ||
    err?.shortMessage ||
    err?.info?.error?.message ||
    err?.message ||
    "Erreur de transaction blockchain."
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState("overview");
  const [account, setAccount] = useState("");
  const [chainId, setChainId] = useState(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState(EMPTY_FORM);
  const [issues, setIssues] = useState([]);
  const [selectedIssueId, setSelectedIssueId] = useState("");
  const [history, setHistory] = useState([]);

  // Étape 5 : Gestion Municipalité
  const [adminIssueId, setAdminIssueId] = useState("");
  const [teamName, setTeamName] = useState("UrbanTeam01");
  const [teamComment, setTeamComment] = useState(
    "Affectation de l'équipe technique au signalement"
  );
  const [newStatus, setNewStatus] = useState("2");
  const [statusComment, setStatusComment] = useState(
    "Intervention en cours sur le terrain"
  );

  // Étape 6 : Import Excel / CSV via SheetJS
  const [importedRows, setImportedRows] = useState([]);

  async function getReadContract() {
    if (!window.ethereum) return null;
    const provider = new ethers.BrowserProvider(window.ethereum);
    return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
  }

  async function getWriteContract() {
    if (!window.ethereum) {
      throw new Error("MetaMask n'est pas installé dans ce navigateur.");
    }
    const provider = new ethers.BrowserProvider(window.ethereum);
    const network = await provider.getNetwork();
    if (Number(network.chainId) !== 31337) {
      throw new Error(
        `Mauvais réseau (Chain ID ${Number(
          network.chainId
        )}). Passe sur Hardhat Local (31337).`
      );
    }
    const signer = await provider.getSigner();
    return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
  }

  async function connectWallet() {
    setErrorMessage("");
    setStatusMessage("");

    if (!window.ethereum) {
      setErrorMessage("MetaMask n'est pas installé dans ce navigateur.");
      return;
    }

    try {
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });
      const provider = new ethers.BrowserProvider(window.ethereum);
      const network = await provider.getNetwork();
      const currentChain = Number(network.chainId);

      setAccount(accounts[0]);
      setChainId(currentChain);

      if (currentChain !== 31337) {
        setErrorMessage(
          `Réseau actuel : Chain ID ${currentChain}. Sélectionne Hardhat Local (Chain ID 31337) dans MetaMask.`
        );
      } else {
        setStatusMessage("Connecté au réseau Hardhat Local (Chain ID 31337).");
        await loadAllIssues();
      }
    } catch (err) {
      setErrorMessage(parseBlockchainError(err));
    }
  }

  async function loadAllIssues() {
    try {
      const contract = await getReadContract();
      if (!contract) return;

      const ids = await contract.getAllIssueIds();
      const loaded = [];

      for (const id of ids) {
        const item = await contract.getIssue(id);
        loaded.push({
          issueId: item.issueId,
          issueType: item.issueType,
          location: item.location,
          description: item.description,
          reportDate: item.reportDate,
          priority: item.priority,
          reportedBy: item.reportedBy,
          assignedTo: item.assignedTo,
          status: Number(item.status),
        });
      }

      setIssues(loaded);
      if (loaded.length > 0) {
        const targetId = selectedIssueId || loaded[0].issueId;
        if (!selectedIssueId) {
          setSelectedIssueId(loaded[0].issueId);
        }
        if (!adminIssueId) {
          setAdminIssueId(loaded[0].issueId);
        }
        await loadHistory(targetId);
      }
    } catch (err) {
      setErrorMessage(parseBlockchainError(err));
    }
  }

  async function loadHistory(issueId) {
    if (!issueId) {
      setHistory([]);
      return;
    }
    try {
      const contract = await getReadContract();
      if (!contract) return;
      const entries = await contract.getIssueHistory(issueId);
      setHistory(
        entries.map((h) => ({
          timestamp: Number(h.timestamp),
          status: Number(h.status),
          assignedTeam: h.assignedTeam,
          comment: h.comment,
          actor: h.actor,
        }))
      );
    } catch (err) {
      setErrorMessage(parseBlockchainError(err));
    }
  }

  async function handleCreateIssue(e) {
    e.preventDefault();
    setErrorMessage("");
    setStatusMessage("");

    if (!form.issueId.trim() || !form.location.trim() || !form.description.trim()) {
      setErrorMessage("Merci de remplir au moins issueId, location et description.");
      return;
    }

    try {
      setLoading(true);
      const contract = await getWriteContract();
      const tx = await contract.createIssue(
        form.issueId.trim(),
        form.issueType.trim(),
        form.location.trim(),
        form.description.trim(),
        form.reportDate.trim(),
        form.priority.trim(),
        form.reportedBy.trim() || "Citizen01",
        form.assignedTo.trim(),
        form.comment.trim()
      );
      await tx.wait();

      const createdId = form.issueId.trim();
      setStatusMessage(`Signalement ${createdId} enregistré sur la blockchain.`);
      setForm(EMPTY_FORM);
      setAdminIssueId(createdId);
      await loadAllIssues();
      setSelectedIssueId(createdId);
      await loadHistory(createdId);
      setActiveTab("explore");
    } catch (err) {
      setErrorMessage(parseBlockchainError(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleAssignTeam(e) {
    e.preventDefault();
    setErrorMessage("");
    setStatusMessage("");

    if (!adminIssueId.trim() || !teamName.trim()) {
      setErrorMessage("Merci de sélectionner un signalement et d'indiquer une équipe.");
      return;
    }

    try {
      setLoading(true);
      const contract = await getWriteContract();
      const tx = await contract.assignTeam(
        adminIssueId.trim(),
        teamName.trim(),
        teamComment.trim()
      );
      await tx.wait();

      setStatusMessage(
        `Équipe "${teamName.trim()}" affectée au signalement ${adminIssueId.trim()}.`
      );
      await loadAllIssues();
      setSelectedIssueId(adminIssueId.trim());
      await loadHistory(adminIssueId.trim());
    } catch (err) {
      setErrorMessage(parseBlockchainError(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdateStatus(e) {
    e.preventDefault();
    setErrorMessage("");
    setStatusMessage("");

    if (!adminIssueId.trim()) {
      setErrorMessage("Merci de sélectionner un signalement.");
      return;
    }

    try {
      setLoading(true);
      const contract = await getWriteContract();
      const tx = await contract.updateStatus(
        adminIssueId.trim(),
        Number(newStatus),
        statusComment.trim()
      );
      await tx.wait();

      const label = STATUS_LABELS[Number(newStatus)] ?? newStatus;
      setStatusMessage(
        `Statut du signalement ${adminIssueId.trim()} mis à jour vers "${label}".`
      );
      await loadAllIssues();
      setSelectedIssueId(adminIssueId.trim());
      await loadHistory(adminIssueId.trim());
    } catch (err) {
      setErrorMessage(parseBlockchainError(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleFileUpload(e) {
    setErrorMessage("");
    setStatusMessage("");
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      const rows = XLSX.utils.sheet_to_json(worksheet, { defval: "" });

      const normalized = rows
        .map((r, idx) => ({
          issueId: String(
            r.issueId || r.ID || `CITY-2026-${String(idx + 10).padStart(3, "0")}`
          ).trim(),
          issueType: String(r.issueType || r.Type || "StreetLight").trim(),
          location: String(r.location || r.Lieu || "Avenue Mohammed V").trim(),
          description: String(
            r.description || r.Description || "Signalement importé via fichier"
          ).trim(),
          reportDate: String(
            r.reportDate || r.Date || new Date().toISOString().slice(0, 10)
          ).trim(),
          priority: String(r.priority || r.Priorite || "High").trim(),
          reportedBy: String(r.reportedBy || "Citizen01").trim(),
          assignedTo: String(r.assignedTo || r.Equipe || "").trim(),
          comment: String(r.comment || "Import batch SheetJS").trim(),
        }))
        .filter((item) => item.issueId && item.location && item.description);

      setImportedRows(normalized);
      setStatusMessage(`${normalized.length} ligne(s) chargée(s) depuis ${file.name}.`);
    } catch (err) {
      setErrorMessage(
        "Erreur lors de la lecture du fichier : " + parseBlockchainError(err)
      );
    }
  }

  async function handleImportAllToChain() {
    setErrorMessage("");
    setStatusMessage("");
    if (importedRows.length === 0) {
      setErrorMessage("Charge d'abord un fichier Excel (.xlsx) ou CSV.");
      return;
    }

    try {
      setLoading(true);
      const contract = await getWriteContract();
      let count = 0;

      for (const row of importedRows) {
        const tx = await contract.createIssue(
          row.issueId,
          row.issueType,
          row.location,
          row.description,
          row.reportDate,
          row.priority,
          row.reportedBy,
          row.assignedTo,
          row.comment
        );
        await tx.wait();
        count++;
      }

      setStatusMessage(`${count} signalement(s) enregistré(s) sur la blockchain.`);
      setImportedRows([]);
      await loadAllIssues();
      setActiveTab("explore");
    } catch (err) {
      setErrorMessage(parseBlockchainError(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (window.ethereum) {
      loadAllIssues();
      const onAccountsChanged = (accs) => {
        setAccount(accs[0] || "");
      };
      const onChainChanged = (hexChain) => {
        setChainId(parseInt(hexChain, 16));
        loadAllIssues();
      };
      window.ethereum.on("accountsChanged", onAccountsChanged);
      window.ethereum.on("chainChanged", onChainChanged);
      return () => {
        window.ethereum.removeListener("accountsChanged", onAccountsChanged);
        window.ethereum.removeListener("chainChanged", onChainChanged);
      };
    }
  }, []);

  const inputStyle = {
    width: "100%",
    padding: 9,
    marginTop: 6,
    borderRadius: 8,
    background: "var(--bg-input)",
    color: "var(--text)",
    border: "1px solid var(--border)",
  };

  return (
    <div className="app-shell">
      <SidebarMenu
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        account={account}
        chainId={chainId}
      />

      <div className="main-content">
        <header className="topbar">
          <div>
            <h1 className="topbar-title">Plateforme Décentralisée — Services Urbains</h1>
            <p className="topbar-sub">
              Smart City &amp; Blockchain • Traçabilité des signalements et interventions
            </p>
          </div>

          <div className="wallet-zone">
            {account && (
              <span className="addr-pill">
                {account.slice(0, 6)}...{account.slice(-4)}
              </span>
            )}
            <button onClick={connectWallet} className="btn-primary">
              {account ? "Wallet connecté" : "Connecter MetaMask"}
            </button>
          </div>
        </header>

        <main className="page-container">
          {statusMessage && <div className="alert-ok">{statusMessage}</div>}
          {errorMessage && <div className="alert-err">{errorMessage}</div>}

          {activeTab === "overview" && (
            <>
              <div
                className="card"
                style={{ display: "flex", alignItems: "center", gap: 18 }}
              >
                <ChibiMascot size={74} />
                <div>
                  <h2>Bienvenue sur UrbanChain</h2>
                  <p style={{ color: "var(--muted)", margin: 0 }}>
                    Suivi transparent des problèmes urbains (éclairage public, voirie,
                    déchets...) depuis la déclaration jusqu&apos;à la clôture sur blockchain.
                  </p>
                </div>
              </div>

              <div className="grid-3">
                <div className="stat-box">
                  <div className="stat-label">Signalements enregistrés</div>
                  <div className="stat-value">{issues.length}</div>
                </div>
                <div className="stat-box">
                  <div className="stat-label">Cycle de vie</div>
                  <div className="stat-value" style={{ fontSize: "0.95rem" }}>
                    Reported → Closed
                  </div>
                </div>
                <div className="stat-box">
                  <div className="stat-label">Étape actuelle</div>
                  <div className="stat-value" style={{ fontSize: "0.95rem" }}>
                    Étape 6 : Import Excel / CSV
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === "report" && (
            <form className="card" onSubmit={handleCreateIssue}>
              <h2>Déclarer un signalement urbain</h2>
              <p style={{ color: "var(--muted)" }}>
                Utilise un identifiant générique (ex: <code>Citizen01</code>) sans données
                personnelles sensibles.
              </p>

              <div className="grid-3">
                <div>
                  <label>Identifiant (issueId)</label>
                  <input
                    type="text"
                    placeholder="CITY-2026-001"
                    value={form.issueId}
                    onChange={(e) => setForm({ ...form, issueId: e.target.value })}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label>Type (issueType)</label>
                  <input
                    type="text"
                    value={form.issueType}
                    onChange={(e) => setForm({ ...form, issueType: e.target.value })}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label>Localisation (location)</label>
                  <input
                    type="text"
                    placeholder="Avenue Mohammed V"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label>Date (reportDate)</label>
                  <input
                    type="date"
                    value={form.reportDate}
                    onChange={(e) => setForm({ ...form, reportDate: e.target.value })}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label>Priorité (priority)</label>
                  <select
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value })}
                    style={inputStyle}
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                <div>
                  <label>Déclaré par (reportedBy)</label>
                  <input
                    type="text"
                    value={form.reportedBy}
                    onChange={(e) => setForm({ ...form, reportedBy: e.target.value })}
                    style={inputStyle}
                  />
                </div>
              </div>

              <div style={{ marginTop: 14 }}>
                <label>Description (description)</label>
                <textarea
                  rows={3}
                  placeholder="Streetlight not working"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  style={inputStyle}
                />
              </div>

              <div className="grid-3" style={{ marginTop: 14 }}>
                <div>
                  <label>Équipe initiale (optionnel)</label>
                  <input
                    type="text"
                    placeholder="UrbanTeam01"
                    value={form.assignedTo}
                    onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
                    style={inputStyle}
                  />
                </div>
                <div style={{ gridColumn: "span 2" }}>
                  <label>Commentaire initial</label>
                  <input
                    type="text"
                    value={form.comment}
                    onChange={(e) => setForm({ ...form, comment: e.target.value })}
                    style={inputStyle}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn-primary"
                disabled={loading}
                style={{ marginTop: 18 }}
              >
                {loading ? "Enregistrement..." : "Enregistrer sur la blockchain"}
              </button>
            </form>
          )}

          {activeTab === "explore" && (
            <>
              <div className="card">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                    flexWrap: "wrap",
                  }}
                >
                  <h2 style={{ margin: 0 }}>
                    Consultation des signalements ({issues.length})
                  </h2>
                  <button className="btn-primary" onClick={loadAllIssues}>
                    Actualiser
                  </button>
                </div>

                {issues.length === 0 ? (
                  <p style={{ color: "var(--muted)", marginTop: 14 }}>
                    Aucun signalement enregistré pour le moment.
                  </p>
                ) : (
                  <div style={{ overflowX: "auto", marginTop: 14 }}>
                    <table
                      style={{
                        width: "100%",
                        borderCollapse: "collapse",
                        fontSize: "0.9rem",
                      }}
                    >
                      <thead>
                        <tr
                          style={{
                            borderBottom: "1px solid var(--border)",
                            textAlign: "left",
                            color: "var(--muted)",
                          }}
                        >
                          <th style={{ padding: 10 }}>ID</th>
                          <th style={{ padding: 10 }}>Type</th>
                          <th style={{ padding: 10 }}>Lieu</th>
                          <th style={{ padding: 10 }}>Priorité</th>
                          <th style={{ padding: 10 }}>Équipe</th>
                          <th style={{ padding: 10 }}>Statut</th>
                          <th style={{ padding: 10 }}>Historique</th>
                        </tr>
                      </thead>
                      <tbody>
                        {issues.map((it) => (
                          <tr
                            key={it.issueId}
                            style={{ borderBottom: "1px solid var(--border)" }}
                          >
                            <td style={{ padding: 10 }}>
                              <code>{it.issueId}</code>
                            </td>
                            <td style={{ padding: 10 }}>{it.issueType}</td>
                            <td style={{ padding: 10 }}>{it.location}</td>
                            <td style={{ padding: 10 }}>{it.priority}</td>
                            <td style={{ padding: 10 }}>{it.assignedTo || "-"}</td>
                            <td style={{ padding: 10 }}>
                              <span className="addr-pill">
                                {STATUS_LABELS[it.status] ?? it.status}
                              </span>
                            </td>
                            <td style={{ padding: 10 }}>
                              <button
                                className="btn-primary"
                                style={{ padding: "6px 12px", fontSize: "0.82rem" }}
                                onClick={() => {
                                  setSelectedIssueId(it.issueId);
                                  loadHistory(it.issueId);
                                }}
                              >
                                Voir historique
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="card">
                <h3>
                  Traçabilité / Historique{" "}
                  {selectedIssueId ? `— ${selectedIssueId}` : ""}
                </h3>
                {history.length === 0 ? (
                  <p style={{ color: "var(--muted)" }}>
                    Sélectionne un signalement pour consulter son historique.
                  </p>
                ) : (
                  history.map((h, idx) => (
                    <div key={idx} className="stat-box" style={{ marginBottom: 10 }}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          gap: 10,
                          flexWrap: "wrap",
                        }}
                      >
                        <strong>
                          Statut : {STATUS_LABELS[h.status] ?? h.status}
                        </strong>
                        <span className="meta-small">
                          {formatTimestamp(h.timestamp)}
                        </span>
                      </div>
                      <p style={{ margin: "6px 0" }}>{h.comment}</p>
                      <div className="meta-small">
                        Équipe : {h.assignedTeam || "-"} • Acteur :{" "}
                        <code>{h.actor}</code>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}

          {activeTab === "municipality" && (
            <>
              <div className="card">
                <h2>Gestion Municipalité (Étape 5)</h2>
                <p style={{ color: "var(--muted)" }}>
                  Affecte une équipe d&apos;intervention ou mets à jour le statut d&apos;un
                  signalement enregistré sur la blockchain.
                </p>

                <div style={{ marginTop: 12 }}>
                  <label>Signalement cible (issueId)</label>
                  {issues.length > 0 ? (
                    <select
                      value={adminIssueId}
                      onChange={(e) => setAdminIssueId(e.target.value)}
                      style={inputStyle}
                    >
                      {issues.map((it) => (
                        <option key={it.issueId} value={it.issueId}>
                          {it.issueId} — {it.issueType} ({it.location}) •{" "}
                          {STATUS_LABELS[it.status] ?? it.status}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      placeholder="CITY-2026-001"
                      value={adminIssueId}
                      onChange={(e) => setAdminIssueId(e.target.value)}
                      style={inputStyle}
                    />
                  )}
                </div>
              </div>

              <form className="card" onSubmit={handleAssignTeam}>
                <h3>1. Affecter une équipe (assignTeam)</h3>
                <div className="grid-3">
                  <div>
                    <label>Équipe (team)</label>
                    <input
                      type="text"
                      placeholder="UrbanTeam01"
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                      style={inputStyle}
                    />
                  </div>
                  <div style={{ gridColumn: "span 2" }}>
                    <label>Commentaire d&apos;affectation</label>
                    <input
                      type="text"
                      value={teamComment}
                      onChange={(e) => setTeamComment(e.target.value)}
                      style={inputStyle}
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={loading}
                  style={{ marginTop: 14 }}
                >
                  {loading ? "Envoi..." : "Affecter l'équipe sur la blockchain"}
                </button>
              </form>

              <form className="card" onSubmit={handleUpdateStatus}>
                <h3>2. Mettre à jour le statut (updateStatus)</h3>
                <div className="grid-3">
                  <div>
                    <label>Nouveau statut</label>
                    <select
                      value={newStatus}
                      onChange={(e) => setNewStatus(e.target.value)}
                      style={inputStyle}
                    >
                      <option value="0">Reported</option>
                      <option value="1">Assigned</option>
                      <option value="2">InProgress</option>
                      <option value="3">Resolved</option>
                      <option value="4">Closed</option>
                    </select>
                  </div>
                  <div style={{ gridColumn: "span 2" }}>
                    <label>Commentaire de mise à jour</label>
                    <input
                      type="text"
                      value={statusComment}
                      onChange={(e) => setStatusComment(e.target.value)}
                      style={inputStyle}
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={loading}
                  style={{ marginTop: 14 }}
                >
                  {loading ? "Mise à jour..." : "Mettre à jour le statut"}
                </button>
              </form>
            </>
          )}

          {activeTab === "import" && (
            <div className="card">
              <h2>Import Excel / CSV via SheetJS (Étape 6)</h2>
              <p style={{ color: "var(--muted)" }}>
                Sélectionne un fichier <code>.xlsx</code>, <code>.xls</code> ou{" "}
                <code>.csv</code> contenant les colonnes : <code>issueId</code>,{" "}
                <code>issueType</code>, <code>location</code>, <code>description</code>,{" "}
                <code>reportDate</code>, <code>priority</code>, <code>reportedBy</code>,{" "}
                <code>assignedTo</code>, <code>comment</code>.
              </p>

              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileUpload}
                style={{ marginTop: 12 }}
              />

              {importedRows.length > 0 && (
                <>
                  <div style={{ overflowX: "auto", marginTop: 16 }}>
                    <table
                      style={{
                        width: "100%",
                        borderCollapse: "collapse",
                        fontSize: "0.88rem",
                      }}
                    >
                      <thead>
                        <tr
                          style={{
                            borderBottom: "1px solid var(--border)",
                            textAlign: "left",
                            color: "var(--muted)",
                          }}
                        >
                          <th style={{ padding: 8 }}>issueId</th>
                          <th style={{ padding: 8 }}>issueType</th>
                          <th style={{ padding: 8 }}>location</th>
                          <th style={{ padding: 8 }}>priority</th>
                          <th style={{ padding: 8 }}>assignedTo</th>
                          <th style={{ padding: 8 }}>description</th>
                        </tr>
                      </thead>
                      <tbody>
                        {importedRows.map((r, i) => (
                          <tr
                            key={i}
                            style={{ borderBottom: "1px solid var(--border)" }}
                          >
                            <td style={{ padding: 8 }}>
                              <code>{r.issueId}</code>
                            </td>
                            <td style={{ padding: 8 }}>{r.issueType}</td>
                            <td style={{ padding: 8 }}>{r.location}</td>
                            <td style={{ padding: 8 }}>{r.priority}</td>
                            <td style={{ padding: 8 }}>{r.assignedTo || "-"}</td>
                            <td style={{ padding: 8 }}>{r.description}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <button
                    type="button"
                    className="btn-primary"
                    disabled={loading}
                    onClick={handleImportAllToChain}
                    style={{ marginTop: 16 }}
                  >
                    {loading
                      ? "Enregistrement en cours..."
                      : `Enregistrer ${importedRows.length} signalement(s) sur la blockchain`}
                  </button>
                </>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}