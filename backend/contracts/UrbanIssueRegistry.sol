// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract UrbanIssueRegistry {
    enum Status {
        Reported,
        Assigned,
        InProgress,
        Resolved,
        Closed
    }

    struct HistoryEntry {
        uint256 timestamp;
        Status status;
        string assignedTeam;
        string comment;
        address actor;
    }

    struct Issue {
        string issueId;
        string issueType;
        string location;
        string description;
        string reportDate;
        string priority;
        string reportedBy;
        string assignedTo;
        Status status;
        bool exists;
    }

    mapping(string => Issue) private issues;
    mapping(string => HistoryEntry[]) private issueHistory;
    string[] private issueIds;

    event IssueCreated(
        string indexed issueId,
        string issueType,
        string location,
        address indexed actor
    );

    event IssueAssigned(
        string indexed issueId,
        string assignedTo,
        Status newStatus,
        address indexed actor
    );

    event IssueStatusUpdated(
        string indexed issueId,
        Status previousStatus,
        Status newStatus,
        address indexed actor
    );

    modifier issueExists(string memory _issueId) {
        require(issues[_issueId].exists, "Signalement introuvable");
        _;
    }

    function createIssue(
        string memory _issueId,
        string memory _issueType,
        string memory _location,
        string memory _description,
        string memory _reportDate,
        string memory _priority,
        string memory _reportedBy,
        string memory _assignedTo,
        string memory _comment
    ) public {
        require(bytes(_issueId).length > 0, "issueId obligatoire");
        require(!issues[_issueId].exists, "Cet issueId existe deja");

        Status initialStatus = bytes(_assignedTo).length > 0
            ? Status.Assigned
            : Status.Reported;

        issues[_issueId] = Issue({
            issueId: _issueId,
            issueType: _issueType,
            location: _location,
            description: _description,
            reportDate: _reportDate,
            priority: _priority,
            reportedBy: _reportedBy,
            assignedTo: _assignedTo,
            status: initialStatus,
            exists: true
        });

        issueIds.push(_issueId);

        issueHistory[_issueId].push(
            HistoryEntry({
                timestamp: block.timestamp,
                status: initialStatus,
                assignedTeam: _assignedTo,
                comment: bytes(_comment).length > 0
                    ? _comment
                    : "Creation du signalement",
                actor: msg.sender
            })
        );

        emit IssueCreated(_issueId, _issueType, _location, msg.sender);
    }

    function assignTeam(
        string memory _issueId,
        string memory _team,
        string memory _comment
    ) public issueExists(_issueId) {
        require(bytes(_team).length > 0, "Equipe obligatoire");

        Issue storage issue = issues[_issueId];
        issue.assignedTo = _team;

        if (issue.status == Status.Reported) {
            issue.status = Status.Assigned;
        }

        issueHistory[_issueId].push(
            HistoryEntry({
                timestamp: block.timestamp,
                status: issue.status,
                assignedTeam: _team,
                comment: bytes(_comment).length > 0
                    ? _comment
                    : "Affectation a une equipe",
                actor: msg.sender
            })
        );

        emit IssueAssigned(_issueId, _team, issue.status, msg.sender);
    }

    function updateStatus(
        string memory _issueId,
        Status _newStatus,
        string memory _comment
    ) public issueExists(_issueId) {
        Issue storage issue = issues[_issueId];
        Status previousStatus = issue.status;

        require(previousStatus != _newStatus, "Le statut est deja identique");
        require(previousStatus != Status.Closed, "Signalement deja cloture");

        issue.status = _newStatus;

        issueHistory[_issueId].push(
            HistoryEntry({
                timestamp: block.timestamp,
                status: _newStatus,
                assignedTeam: issue.assignedTo,
                comment: bytes(_comment).length > 0
                    ? _comment
                    : "Mise a jour du statut",
                actor: msg.sender
            })
        );

        emit IssueStatusUpdated(_issueId, previousStatus, _newStatus, msg.sender);
    }

    function getIssue(string memory _issueId)
        public
        view
        issueExists(_issueId)
        returns (Issue memory)
    {
        return issues[_issueId];
    }

    function getAllIssueIds() public view returns (string[] memory) {
        return issueIds;
    }

    function getIssueHistory(string memory _issueId)
        public
        view
        issueExists(_issueId)
        returns (HistoryEntry[] memory)
    {
        return issueHistory[_issueId];
    }
}