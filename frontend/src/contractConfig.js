export const CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

export const STATUS_LABELS = [
  "Reported",
  "Assigned",
  "InProgress",
  "Resolved",
  "Closed",
];

export const CONTRACT_ABI = [
  "function createIssue(string _issueId, string _issueType, string _location, string _description, string _reportDate, string _priority, string _reportedBy, string _assignedTo, string _comment)",
  "function assignTeam(string _issueId, string _team, string _comment)",
  "function updateStatus(string _issueId, uint8 _newStatus, string _comment)",
  "function getIssue(string _issueId) view returns (tuple(string issueId, string issueType, string location, string description, string reportDate, string priority, string reportedBy, string assignedTo, uint8 status, bool exists))",
  "function getAllIssueIds() view returns (string[])",
  "function getIssueHistory(string _issueId) view returns (tuple(uint256 timestamp, uint8 status, string assignedTeam, string comment, address actor)[])",
];