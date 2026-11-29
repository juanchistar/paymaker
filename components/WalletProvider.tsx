"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { BrowserProvider, Contract, formatUnits } from "ethers";
import { useLanguage } from "@/lib/i18n";
import {
  MOCK_USDC_ABI,
  SONEIUM_MINATO_CHAIN_ID,
  SONEIUM_MINATO_CHAIN_ID_HEX,
  SONEIUM_MINATO_NETWORK_PARAMS,
  USDC_DECIMALS,
  getActiveUsdcAddress,
} from "@/lib/tokens";

interface EthereumProvider {
  isMetaMask?: boolean;
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, listener: (...args: unknown[]) => void) => void;
  removeListener?: (
    event: string,
    listener: (...args: unknown[]) => void
  ) => void;
}

declare global {
  interface Window {
    ethereum?: EthereumProvider;
  }
}

interface WalletContextValue {
  address: string | null;
  chainId: number | null;
  isConnected: boolean;
  isCorrectNetwork: boolean;
  hasProvider: boolean;
  musdcAddress: string;
  musdcBalance: string | null;
  musdcBalanceRaw: bigint;
  isConnecting: boolean;
  isSwitchingNetwork: boolean;
  isRefreshingBalance: boolean;
  error: string | null;
  connect: () => Promise<void>;
  disconnect: () => void;
  switchToMinato: () => Promise<void>;
  refreshBalance: () => Promise<void>;
  mintTestMusdc: (wholeTokens?: number) => Promise<string | null>;
  clearError: () => void;
}

const DISCONNECTED_KEY = "paymaker_wallet_disconnected";

const WalletContext = createContext<WalletContextValue | undefined>(undefined);

function getInjectedProvider(): EthereumProvider | null {
  if (typeof window === "undefined") return null;
  return window.ethereum ?? null;
}

function parseChainId(raw: unknown): number | null {
  if (typeof raw === "number") return raw;
  if (typeof raw === "string") {
    return raw.startsWith("0x") ? parseInt(raw, 16) : parseInt(raw, 10);
  }
  return null;
}

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();
  const [address, setAddress] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [hasProvider, setHasProvider] = useState(false);
  const [musdcBalance, setMusdcBalance] = useState<string | null>(null);
  const [musdcBalanceRaw, setMusdcBalanceRaw] = useState<bigint>(BigInt(0));
  const [isConnecting, setIsConnecting] = useState(false);
  const [isSwitchingNetwork, setIsSwitchingNetwork] = useState(false);
  const [isRefreshingBalance, setIsRefreshingBalance] = useState(false);
  const [errorState, setErrorState] = useState<
    | { key: "errNoProvider" | "errConnectFailed" | "errAddNetworkFailed" | "errSwitchNetworkFailed" | "errMintFailed" }
    | { raw: string }
    | null
  >(null);

  const error = errorState
    ? "key" in errorState
      ? t.wallet[errorState.key]
      : errorState.raw
    : null;

  const musdcAddress = useMemo(() => getActiveUsdcAddress(), []);
  const isConnected = Boolean(address);
  const isCorrectNetwork = chainId === SONEIUM_MINATO_CHAIN_ID;

  const refreshBalance = useCallback(async () => {
    const ethereum = getInjectedProvider();
    if (!ethereum || !address || chainId !== SONEIUM_MINATO_CHAIN_ID) {
      setMusdcBalance(null);
      setMusdcBalanceRaw(BigInt(0));
      return;
    }

    if (!musdcAddress) {
      setMusdcBalance(null);
      setMusdcBalanceRaw(BigInt(0));
      return;
    }

    setIsRefreshingBalance(true);
    try {
      const provider = new BrowserProvider(ethereum);
      const token = new Contract(musdcAddress, MOCK_USDC_ABI, provider);
      const raw: bigint = await token.balanceOf(address);
      setMusdcBalanceRaw(raw);
      setMusdcBalance(formatUnits(raw, USDC_DECIMALS));
    } catch {
      setMusdcBalance(null);
      setMusdcBalanceRaw(BigInt(0));
    } finally {
      setIsRefreshingBalance(false);
    }
  }, [address, chainId, musdcAddress]);

  // Initial passive check (no popup)
  useEffect(() => {
    const ethereum = getInjectedProvider();
    setHasProvider(Boolean(ethereum));
    if (!ethereum) return;

    const manuallyDisconnected =
      window.sessionStorage.getItem(DISCONNECTED_KEY) === "1";

    const syncInitial = async () => {
      try {
        const rawChain = await ethereum.request({ method: "eth_chainId" });
        setChainId(parseChainId(rawChain));

        if (!manuallyDisconnected) {
          const accounts = (await ethereum.request({
            method: "eth_accounts",
          })) as string[];
          if (Array.isArray(accounts) && accounts.length > 0) {
            setAddress(accounts[0]);
          }
        }
      } catch {
        // Ignore passive check errors
      }
    };

    syncInitial();

    const handleAccountsChanged = (accounts: unknown) => {
      const list = Array.isArray(accounts) ? (accounts as string[]) : [];
      if (list.length === 0) {
        setAddress(null);
        setMusdcBalance(null);
        setMusdcBalanceRaw(BigInt(0));
      } else {
        window.sessionStorage.removeItem(DISCONNECTED_KEY);
        setAddress(list[0]);
      }
    };

    const handleChainChanged = (rawChain: unknown) => {
      setChainId(parseChainId(rawChain));
    };

    ethereum.on?.("accountsChanged", handleAccountsChanged);
    ethereum.on?.("chainChanged", handleChainChanged);

    return () => {
      ethereum.removeListener?.("accountsChanged", handleAccountsChanged);
      ethereum.removeListener?.("chainChanged", handleChainChanged);
    };
  }, []);

  useEffect(() => {
    refreshBalance();
  }, [refreshBalance]);

  const connect = useCallback(async () => {
    const ethereum = getInjectedProvider();
    if (!ethereum) {
      setErrorState({ key: "errNoProvider" });
      return;
    }

    setErrorState(null);
    setIsConnecting(true);
    try {
      window.sessionStorage.removeItem(DISCONNECTED_KEY);
      const accounts = (await ethereum.request({
        method: "eth_requestAccounts",
      })) as string[];
      const rawChain = await ethereum.request({ method: "eth_chainId" });
      setChainId(parseChainId(rawChain));
      if (Array.isArray(accounts) && accounts.length > 0) {
        setAddress(accounts[0]);
      }
    } catch (err) {
      setErrorState(
        err instanceof Error ? { raw: err.message } : { key: "errConnectFailed" }
      );
    } finally {
      setIsConnecting(false);
    }
  }, []);

  const disconnect = useCallback(() => {
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(DISCONNECTED_KEY, "1");
    }
    setAddress(null);
    setMusdcBalance(null);
    setMusdcBalanceRaw(BigInt(0));
    setErrorState(null);
  }, []);

  const switchToMinato = useCallback(async () => {
    const ethereum = getInjectedProvider();
    if (!ethereum) {
      setErrorState({ key: "errNoProvider" });
      return;
    }

    setErrorState(null);
    setIsSwitchingNetwork(true);
    try {
      await ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: SONEIUM_MINATO_CHAIN_ID_HEX }],
      });
      setChainId(SONEIUM_MINATO_CHAIN_ID);
    } catch (switchErr: unknown) {
      const errCode =
        typeof switchErr === "object" &&
        switchErr !== null &&
        "code" in switchErr
          ? (switchErr as { code?: number }).code
          : undefined;

      if (errCode === 4902) {
        try {
          await ethereum.request({
            method: "wallet_addEthereumChain",
            params: [SONEIUM_MINATO_NETWORK_PARAMS],
          });
          setChainId(SONEIUM_MINATO_CHAIN_ID);
        } catch (addErr) {
          setErrorState(
            addErr instanceof Error
              ? { raw: addErr.message }
              : { key: "errAddNetworkFailed" }
          );
        }
      } else {
        setErrorState(
          switchErr instanceof Error
            ? { raw: switchErr.message }
            : { key: "errSwitchNetworkFailed" }
        );
      }
    } finally {
      setIsSwitchingNetwork(false);
    }
  }, []);

  const mintTestMusdc = useCallback(
    async (wholeTokens = 1000): Promise<string | null> => {
      const ethereum = getInjectedProvider();
      if (!ethereum || !address || !musdcAddress) return null;

      setErrorState(null);
      try {
        const provider = new BrowserProvider(ethereum);
        const signer = await provider.getSigner();
        const token = new Contract(musdcAddress, MOCK_USDC_ABI, signer);
        const tx = await token.mintHuman(address, BigInt(wholeTokens));
        await tx.wait();
        await refreshBalance();
        return tx.hash as string;
      } catch (err) {
        setErrorState(
          err instanceof Error ? { raw: err.message } : { key: "errMintFailed" }
        );
        return null;
      }
    },
    [address, musdcAddress, refreshBalance]
  );

  const clearError = useCallback(() => setErrorState(null), []);

  const value: WalletContextValue = {
    address,
    chainId,
    isConnected,
    isCorrectNetwork,
    hasProvider,
    musdcAddress,
    musdcBalance,
    musdcBalanceRaw,
    isConnecting,
    isSwitchingNetwork,
    isRefreshingBalance,
    error,
    connect,
    disconnect,
    switchToMinato,
    refreshBalance,
    mintTestMusdc,
    clearError,
  };

  return (
    <WalletContext.Provider value={value}>{children}</WalletContext.Provider>
  );
}

export function useWallet(): WalletContextValue {
  const ctx = useContext(WalletContext);
  if (!ctx) {
    throw new Error("useWallet debe usarse dentro de WalletProvider.");
  }
  return ctx;
}
