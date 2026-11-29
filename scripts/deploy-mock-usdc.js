const { ethers } = require("hardhat");

const INITIAL_MINT_WHOLE_TOKENS = 10_000n; // 10,000 mUSDC

async function main() {
  const [deployer] = await ethers.getSigners();
  if (!deployer) {
    throw new Error(
      "No se encontró cuenta desplegadora. Configurá DEPLOYER_PRIVATE_KEY en .env.local"
    );
  }

  const network = await ethers.provider.getNetwork();
  console.log("==========================================");
  console.log("PayMaker — Despliegue de MockUSDC");
  console.log("Red / Chain ID:", network.name, Number(network.chainId));
  console.log("Wallet desplegadora:", deployer.address);

  const balanceWei = await ethers.provider.getBalance(deployer.address);
  console.log("Balance ETH nativo:", ethers.formatEther(balanceWei), "ETH");

  const MockUSDC = await ethers.getContractFactory("MockUSDC");
  const mockUsdc = await MockUSDC.deploy();
  await mockUsdc.waitForDeployment();

  const contractAddress = await mockUsdc.getAddress();
  console.log("MockUSDC desplegado en:", contractAddress);

  console.log(
    `Acuñando ${INITIAL_MINT_WHOLE_TOKENS.toString()} mUSDC a ${deployer.address}...`
  );
  const mintTx = await mockUsdc.mintHuman(
    deployer.address,
    INITIAL_MINT_WHOLE_TOKENS
  );
  await mintTx.wait();

  const mintedRaw = await mockUsdc.balanceOf(deployer.address);
  console.log(
    "Saldo mUSDC actual:",
    ethers.formatUnits(mintedRaw, 6),
    "mUSDC"
  );
  console.log("==========================================");
  console.log("Agregá esta variable en tu .env.local:");
  console.log(`NEXT_PUBLIC_MOCK_USDC_ADDRESS=${contractAddress}`);
  console.log("==========================================");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
