const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("UrbanIssueRegistry", function () {
  let registry;

  beforeEach(async function () {
    const UrbanIssueRegistry = await ethers.getContractFactory("UrbanIssueRegistry");
    registry = await UrbanIssueRegistry.deploy();
    await registry.waitForDeployment();
  });

  it("devrait créer un signalement et enregistrer son historique initial", async function () {
    await registry.createIssue(
      "CITY-2026-001",
      "StreetLight",
      "Avenue Mohammed V",
      "Streetlight not working",
      "2026-11-19",
      "High",
      "Citizen01",
      "",
      "Signalement initial"
    );

    const issue = await registry.getIssue("CITY-2026-001");
    expect(issue.issueId).to.equal("CITY-2026-001");
    expect(issue.issueType).to.equal("StreetLight");
    expect(issue.status).to.equal(0); // Reported

    const history = await registry.getIssueHistory("CITY-2026-001");
    expect(history.length).to.equal(1);
    expect(history[0].comment).to.equal("Signalement initial");
  });

  it("devrait affecter une équipe et passer au statut Assigned", async function () {
    await registry.createIssue(
      "CITY-2026-002",
      "RoadDamage",
      "Boulevard Pasteur",
      "Nid de poule important",
      "2026-11-19",
      "Medium",
      "Citizen02",
      "",
      ""
    );

    await registry.assignTeam("CITY-2026-002", "UrbanTeam01", "Équipe notifiée");

    const issue = await registry.getIssue("CITY-2026-002");
    expect(issue.assignedTo).to.equal("UrbanTeam01");
    expect(issue.status).to.equal(1); // Assigned

    const history = await registry.getIssueHistory("CITY-2026-002");
    expect(history.length).to.equal(2);
  });

  it("devrait mettre à jour le statut jusqu'à Resolved", async function () {
    await registry.createIssue(
      "CITY-2026-003",
      "Waste",
      "Quartier Ibn Batouta",
      "Déchets accumulés",
      "2026-11-19",
      "Low",
      "Citizen03",
      "UrbanTeam02",
      ""
    );

    await registry.updateStatus("CITY-2026-003", 2, "Intervention en cours"); // InProgress
    await registry.updateStatus("CITY-2026-003", 3, "Problème résolu"); // Resolved

    const issue = await registry.getIssue("CITY-2026-003");
    expect(issue.status).to.equal(3); // Resolved
  });
});