require("dotenv").config({ path: ".env.local" });
require("dotenv").config();
require("@nomicfoundation/hardhat-ethers");

const DEPLOYER_PRIVATE_KEY = process.env.DEPLOYER_PRIVATE_KEY || "";
const MINATO_RPC_URL =
  process.env.NEXT_PUBLIC_SONEIUM_RPC_URL || "https://rpc.minato.soneium.org/";

/** @type {import('hardhat/config').HardhatUserConfig} */
module.exports = {
  solidity: {
    version: "0.8.24",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  },
  networks: {
    soneiumMinato: {
      url: MINATO_RPC_URL,
      chainId: 1946,
      accounts: DEPLOYER_PRIVATE_KEY ? [DEPLOYER_PRIVATE_KEY] : [],
    },
  },
  paths: {
    sources: "./contracts",
    cache: "./cache",
    artifacts: "./artifacts",
  },
};
