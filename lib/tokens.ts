import { keccak256, toUtf8Bytes } from "ethers";

/**
 * Configuración centralizada de red y dirección de token USDC para PayMaker.
 * Permite alternar entre MockUSDC (Soneium Minato) y USDC real (Soneium Mainnet)
 * usando variables de entorno, sin modificar la lógica de la app.
 */
export const SONEIUM_MINATO_CHAIN_ID = Number(
  process.env.NEXT_PUBLIC_SONEIUM_CHAIN_ID ?? 1946
);

export const SONEIUM_MINATO_CHAIN_ID_HEX = `0x${SONEIUM_MINATO_CHAIN_ID.toString(16)}`;

export const SONEIUM_MINATO_RPC_URL =
  process.env.NEXT_PUBLIC_SONEIUM_RPC_URL ?? "https://rpc.minato.soneium.org/";

export const SONEIUM_MINATO_EXPLORER_URL =
  "https://soneium-minato.blockscout.com";

export const SONEIUM_MINATO_NETWORK_PARAMS = {
  chainId: SONEIUM_MINATO_CHAIN_ID_HEX,
  chainName: "Soneium Minato Testnet",
  nativeCurrency: {
    name: "Ether",
    symbol: "ETH",
    decimals: 18,
  },
  rpcUrls: [SONEIUM_MINATO_RPC_URL],
  blockExplorerUrls: [SONEIUM_MINATO_EXPLORER_URL],
};

export const USDC_DECIMALS = 6;

export function getActiveUsdcAddress(): string {
  return (
    process.env.NEXT_PUBLIC_MOCK_USDC_ADDRESS ||
    process.env.NEXT_PUBLIC_USDC_ADDRESS ||
    ""
  ).trim();
}

export function getRouterAddress(): string {
  return (process.env.NEXT_PUBLIC_PAYMAKER_ROUTER_ADDRESS || "").trim();
}

export function getPayMakerSpenderAddress(fallbackMerchantWallet: string): string {
  return getRouterAddress() || fallbackMerchantWallet.trim();
}

export function toOrderIdBytes32(orderId: string): string {
  return keccak256(toUtf8Bytes(orderId));
}

export const PAYMAKER_ROUTER_ABI = [
  "function payOrder(bytes32 orderId, address token, address merchant, uint256 amount) external",
  "function paidOrders(bytes32 orderId) view returns (bool)",
  "function previewSplit(uint256 amount) view returns (uint256 merchantAmount, uint256 feeAmount)",
  "event OrderPaid(bytes32 indexed orderId, address indexed payer, address indexed merchant, uint256 totalAmount, uint256 merchantAmount, uint256 feeAmount)",
] as const;

export const MOCK_USDC_ABI = [
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function balanceOf(address owner) view returns (uint256)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function approve(address spender, uint256 value) returns (bool)",
  "function transfer(address to, uint256 value) returns (bool)",
  "function mintHuman(address to, uint256 wholeTokens) external",
] as const;
