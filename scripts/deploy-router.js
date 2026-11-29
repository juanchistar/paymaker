const { ethers } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();
  if (!deployer) {
    throw new Error(
      "No se encontró cuenta desplegadora. Configurá DEPLOYER_PRIVATE_KEY en .env.local"
    );
  }

  const usdcAddress = (
    process.env.NEXT_PUBLIC_MOCK_USDC_ADDRESS ||
    process.env.NEXT_PUBLIC_USDC_ADDRESS ||
    ""
  ).trim();

  if (!usdcAddress || !ethers.isAddress(usdcAddress)) {
    throw new Error(
      "Falta NEXT_PUBLIC_MOCK_USDC_ADDRESS (o NEXT_PUBLIC_USDC_ADDRESS) válido en .env.local"
    );
  }

  const feeRecipient = (
    process.env.PAYMAKER_FEE_RECIPIENT || deployer.address
  ).trim();

  if (!ethers.isAddress(feeRecipient)) {
    throw new Error("PAYMAKER_FEE_RECIPIENT no es una dirección EVM válida.");
  }

  const network = await ethers.provider.getNetwork();
  console.log("==========================================");
  console.log("PayMaker — Despliegue de PayMakerRouter");
  console.log("Red / Chain ID:", network.name, Number(network.chainId));
  console.log("Wallet desplegadora:", deployer.address);
  console.log("Token USDC / mUSDC:", usdcAddress);
  console.log("Fee Recipient (1%):", feeRecipient);

  const PayMakerRouter = await ethers.getContractFactory("PayMakerRouter");
  const router = await PayMakerRouter.deploy(usdcAddress, feeRecipient);
  await router.waitForDeployment();

  const routerAddress = await router.getAddress();
  console.log("PayMakerRouter desplegado en:", routerAddress);
  console.log("==========================================");
  console.log("Actualizá tu .env.local con esta línea:");
  console.log(`NEXT_PUBLIC_PAYMAKER_ROUTER_ADDRESS=${routerAddress}`);
  console.log("==========================================");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
