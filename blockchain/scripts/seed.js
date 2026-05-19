/**
 * Seed script — lists 3 demo datasets on the deployed contract.
 * Run: npx hardhat run scripts/seed.js --network localhost
 *
 * Also POSTs each listing to the Flask backend so the Gas Dashboard
 * has data to display from day one.
 */
const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

const BACKEND_URL = "http://localhost:5000";

const DATASETS = [
  {
    title: "Global Stock Market Prices 2024",
    ipfsHash: "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco",
    priceEth: "0.01",
    description: "Daily OHLCV data for 500 global equities, Jan–Dec 2024",
    category: "Finance",
    tags: ["stocks", "finance", "OHLCV", "2024"],
  },
  {
    title: "Global Temperature Anomalies 1880–2024",
    ipfsHash: "QmYwAPJzv5CZsnAzt8auV39L3zbNFLhNfGCNTVkFKPCEZZ",
    priceEth: "0.05",
    description:
      "NASA GISS Surface Temperature Analysis — monthly mean temperature anomalies",
    category: "Science",
    tags: ["climate", "temperature", "NASA", "environment"],
  },
  {
    title: "Twitter Sentiment Dataset — Tech Companies",
    ipfsHash: "QmSgvgwxZGaBLqkGyWemEDqikCqU52XxsYLKtdy3vGZ8uq",
    priceEth: "0.1",
    description:
      "500k labelled tweets (positive/negative/neutral) about FAANG companies",
    category: "NLP",
    tags: ["NLP", "sentiment", "twitter", "social-media"],
  },
];

async function postToBackend(endpoint, body) {
  try {
    // Node 18+ has built-in fetch
    const res = await fetch(`${BACKEND_URL}${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const text = await res.text();
      console.warn(`  ⚠️  Backend ${endpoint} returned ${res.status}: ${text}`);
    }
  } catch (e) {
    console.warn(`  ⚠️  Could not reach backend (${e.message}) — skipping DB log`);
  }
}

async function main() {
  // Load deployed address
  const deployedPath = path.join(__dirname, "../deployed.json");
  if (!fs.existsSync(deployedPath)) {
    throw new Error("Run `npm run deploy` first — deployed.json not found");
  }
  const { address } = JSON.parse(fs.readFileSync(deployedPath, "utf8"));
  console.log("Contract:", address);

  const [seller] = await ethers.getSigners();
  console.log("Seeding from account:", seller.address, "\n");

  const DataMarketplace = await ethers.getContractFactory("DataMarketplace");
  const contract = DataMarketplace.attach(address);

  for (const ds of DATASETS) {
    const priceWei = ethers.parseEther(ds.priceEth);
    const tx = await contract.listDataset(ds.title, ds.ipfsHash, priceWei);
    const receipt = await tx.wait();

    // Parse the DatasetListed event to get the on-chain ID
    const event = receipt.logs
      .map((log) => {
        try {
          return contract.interface.parseLog(log);
        } catch {
          return null;
        }
      })
      .find((e) => e && e.name === "DatasetListed");

    const datasetId = event ? Number(event.args.datasetId) : null;
    const gasUsed = Number(receipt.gasUsed);
    const gasPrice = receipt.gasPrice ? ethers.formatUnits(receipt.gasPrice, "gwei") : "2";
    const txCostEth = receipt.gasPrice
      ? ethers.formatEther(receipt.gasUsed * receipt.gasPrice)
      : "0";

    console.log(`✅ Listed: "${ds.title}"`);
    console.log(`   datasetId : ${datasetId}`);
    console.log(`   price     : ${ds.priceEth} ETH`);
    console.log(`   txHash    : ${tx.hash}`);
    console.log(`   gasUsed   : ${gasUsed}`);

    // POST metadata to Flask backend
    await postToBackend("/api/datasets", {
      dataset_id: datasetId,
      title: ds.title,
      description: ds.description,
      ipfs_hash: ds.ipfsHash,
      price_eth: ds.priceEth,
      seller_address: seller.address,
      category: ds.category,
      tags: ds.tags,
      tx_hash: tx.hash,
    });

    // POST transaction log
    await postToBackend("/api/transactions", {
      tx_hash: tx.hash,
      tx_type: "list",
      sender_address: seller.address,
      dataset_id: datasetId,
      gas_used: gasUsed,
      gas_price_gwei: gasPrice,
      tx_cost_eth: txCostEth,
      block_number: receipt.blockNumber,
      status: "success",
    });

    console.log("   ✓ Logged to backend\n");
  }

  console.log("🌱 Seed complete — 3 datasets listed");
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
