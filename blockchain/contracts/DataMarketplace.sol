// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title DataMarketplace
 * @notice Decentralized data marketplace with on-chain escrow.
 *         Sellers list datasets (IPFS-hosted), buyers pay ETH,
 *         funds sit in escrow until the seller withdraws.
 *         Buyers can raise disputes; the contract owner resolves them.
 */
contract DataMarketplace {
    // ────────────────────────────────────────────────────────────────────────
    // Structs
    // ────────────────────────────────────────────────────────────────────────

    struct Dataset {
        uint256 id;
        address payable seller;
        string title;
        string ipfsHash;
        uint256 price;       // in wei
        bool isActive;
        uint256 purchaseCount;
    }

    struct Purchase {
        address buyer;
        uint256 datasetId;
        uint256 amount;      // in wei
        bool disputed;
        bool resolved;
    }

    // ────────────────────────────────────────────────────────────────────────
    // State
    // ────────────────────────────────────────────────────────────────────────

    address public owner;

    uint256 public datasetCount;
    mapping(uint256 => Dataset) public datasets;

    uint256 public purchaseCount;
    mapping(uint256 => Purchase) public purchases;

    // buyer → datasetId → already purchased?
    mapping(address => mapping(uint256 => bool)) public hasPurchased;

    // seller → claimable balance in escrow
    mapping(address => uint256) public sellerBalance;

    // ────────────────────────────────────────────────────────────────────────
    // Events
    // ────────────────────────────────────────────────────────────────────────

    event DatasetListed(
        uint256 indexed datasetId,
        address indexed seller,
        string title,
        string ipfsHash,
        uint256 price
    );

    event DatasetPurchased(
        uint256 indexed purchaseId,
        uint256 indexed datasetId,
        address indexed buyer,
        uint256 amount
    );

    event FundsWithdrawn(address indexed seller, uint256 amount);

    event DisputeRaised(uint256 indexed purchaseId, address indexed buyer);

    event DisputeResolved(uint256 indexed purchaseId, bool refundBuyer);

    // ────────────────────────────────────────────────────────────────────────
    // Modifiers
    // ────────────────────────────────────────────────────────────────────────

    modifier onlyOwner() {
        require(msg.sender == owner, "Not contract owner");
        _;
    }

    // ────────────────────────────────────────────────────────────────────────
    // Constructor
    // ────────────────────────────────────────────────────────────────────────

    constructor() {
        owner = msg.sender;
    }

    // ────────────────────────────────────────────────────────────────────────
    // Core functions
    // ────────────────────────────────────────────────────────────────────────

    /**
     * @notice List a dataset for sale.
     * @param _title     Human-readable name shown in the UI.
     * @param _ipfsHash  CIDv0/v1 pointing to the dataset on IPFS.
     * @param _price     Price in wei (use ethers.parseEther on the front end).
     * @return datasetId The on-chain ID assigned to this dataset.
     */
    function listDataset(
        string calldata _title,
        string calldata _ipfsHash,
        uint256 _price
    ) external returns (uint256) {
        require(bytes(_title).length > 0, "Title is required");
        require(bytes(_ipfsHash).length > 0, "IPFS hash is required");
        require(_price > 0, "Price must be greater than zero");

        datasetCount++;
        datasets[datasetCount] = Dataset({
            id: datasetCount,
            seller: payable(msg.sender),
            title: _title,
            ipfsHash: _ipfsHash,
            price: _price,
            isActive: true,
            purchaseCount: 0
        });

        emit DatasetListed(datasetCount, msg.sender, _title, _ipfsHash, _price);
        return datasetCount;
    }

    /**
     * @notice Purchase access to a dataset.  Send exactly dataset.price in wei.
     * @param _datasetId On-chain dataset ID returned by listDataset.
     * @return purchaseId The on-chain ID for this purchase record.
     */
    function purchaseDataset(uint256 _datasetId) external payable returns (uint256) {
        Dataset storage ds = datasets[_datasetId];
        require(ds.isActive, "Dataset is not active");
        require(msg.value == ds.price, "Incorrect payment amount");
        require(msg.sender != ds.seller, "Seller cannot purchase own dataset");
        require(!hasPurchased[msg.sender][_datasetId], "Already purchased");

        hasPurchased[msg.sender][_datasetId] = true;
        ds.purchaseCount++;
        sellerBalance[ds.seller] += msg.value;

        purchaseCount++;
        purchases[purchaseCount] = Purchase({
            buyer: msg.sender,
            datasetId: _datasetId,
            amount: msg.value,
            disputed: false,
            resolved: false
        });

        emit DatasetPurchased(purchaseCount, _datasetId, msg.sender, msg.value);
        return purchaseCount;
    }

    /**
     * @notice Seller withdraws all accumulated escrow balance.
     */
    function withdrawFunds() external {
        uint256 amount = sellerBalance[msg.sender];
        require(amount > 0, "No funds available to withdraw");

        sellerBalance[msg.sender] = 0;
        payable(msg.sender).transfer(amount);

        emit FundsWithdrawn(msg.sender, amount);
    }

    /**
     * @notice Buyer flags a purchase as disputed.
     * @param _purchaseId On-chain purchase ID.
     */
    function raiseDispute(uint256 _purchaseId) external {
        Purchase storage p = purchases[_purchaseId];
        require(p.buyer == msg.sender, "Only the buyer can raise a dispute");
        require(!p.disputed, "Dispute already raised");
        require(!p.resolved, "Purchase already resolved");

        p.disputed = true;
        emit DisputeRaised(_purchaseId, msg.sender);
    }

    /**
     * @notice Contract owner resolves a dispute.
     * @param _purchaseId  On-chain purchase ID.
     * @param _refundBuyer True → refund buyer; False → release funds to seller.
     */
    function resolveDispute(uint256 _purchaseId, bool _refundBuyer) external onlyOwner {
        Purchase storage p = purchases[_purchaseId];
        require(p.disputed, "No dispute has been raised");
        require(!p.resolved, "Dispute already resolved");

        p.resolved = true;

        if (_refundBuyer) {
            Dataset storage ds = datasets[p.datasetId];
            sellerBalance[ds.seller] -= p.amount;
            payable(p.buyer).transfer(p.amount);
        }

        emit DisputeResolved(_purchaseId, _refundBuyer);
    }

    // ────────────────────────────────────────────────────────────────────────
    // View helpers
    // ────────────────────────────────────────────────────────────────────────

    function getDataset(uint256 _datasetId) external view returns (Dataset memory) {
        return datasets[_datasetId];
    }

    function getAllDatasets() external view returns (Dataset[] memory) {
        Dataset[] memory all = new Dataset[](datasetCount);
        for (uint256 i = 1; i <= datasetCount; i++) {
            all[i - 1] = datasets[i];
        }
        return all;
    }

    function getPurchase(uint256 _purchaseId) external view returns (Purchase memory) {
        return purchases[_purchaseId];
    }

    function getSellerBalance(address _seller) external view returns (uint256) {
        return sellerBalance[_seller];
    }
}
