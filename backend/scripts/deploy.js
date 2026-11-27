const hre = require("hardhat");

async function main() {
  const UrbanIssueRegistry = await hre.ethers.getContractFactory("UrbanIssueRegistry");
  const registry = await UrbanIssueRegistry.deploy();
  await registry.waitForDeployment();

  const address = await registry.getAddress();
  console.log("UrbanIssueRegistry déployé à l'adresse :", address);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});