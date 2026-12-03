"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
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

export interface EthereumProvider {
  isMetaMask?: boolean;
  providers?: EthereumProvider[];
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, listener: (...args: unknown[]) => void) => void;
  removeListener?: (
    event: string,
    listener: (...args: unknown[]) => void
  ) => void;
}

interface EIP6963ProviderInfo {
  uuid: string;
  name: string;
  icon: string;
  rdns: string;
}

interface EIP6963ProviderDetail {
  info: EIP6963ProviderInfo;
  provider: EthereumProvider;
}

interface EIP6963AnnounceProviderEvent extends Event {
  detail: EIP6963ProviderDetail;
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
  isDetecting: boolean;
  isSwitchingNetwork: boolean;
  isRefreshingBalance: boolean;
  error: string | null;
  isNoProviderError: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
  retryDetection: () => Promise<boolean>;
  switchToMinato: () => Promise<void>;
  refreshBalance: () => Promise<void>;
  mintTestMusdc: (wholeTokens?: number) => Promise<string | null>;
  clearError: () => void;
  getProvider: () => EthereumProvider | null;
}

const DISCONNECTED_KEY = "paymaker_wallet_disconnected";
const PROVIDER_WAIT_TIMEOUT_MS = 1200;
const PROVIDER_POLL_INTERVAL_MS = 100;

const WalletContext = createContext<WalletContextValue | undefined>(undefined);

function isManuallyDisconnected(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(DISCONNECTED_KEY) === "1";
  } catch {
    return false;
  }
}

function setManuallyDisconnected(disconnected: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (disconnected) {
      window.localStorage.setItem(DISCONNECTED_KEY, "1");
    } else {
      window.localStorage.removeItem(DISCONNECTED_KEY);
    }
    // Clean up any legacy sessionStorage flag
    window.sessionStorage.removeItem(DISCONNECTED_KEY);
  } catch {
    // Ignore storage errors in restricted environments
  }
}

function getLegacyWindowProvider(): EthereumProvider | null {
  if (typeof window === "undefined") return null;
  const eth = window.ethereum;
  if (!eth) return null;
  if (Array.isArray(eth.providers) && eth.providers.length > 0) {
    return eth.providers.find((p) => p.isMetaMask) ?? eth.providers[0];
  }
  return eth;
}

function selectBestProvider(
  announced: Map<string, EIP6963ProviderDetail>
): EthereumProvider | null {
  if (announced.size > 0) {
    const details = Array.from(announced.values());
    const metaMask =
      details.find(
        (d) =>
          d.info.rdns === "io.metamask" ||
          d.info.rdns === "io.metamask.flask" ||
          d.info.name.toLowerCase().includes("metamask")
      ) ?? details.find((d) => d.provider.isMetaMask);

    return (metaMask ?? details[0]).provider;
  }
  return getLegacyWindowProvider();
}

function parseChainId(raw: unknown): number | null {
  if (typeof raw === "number") return raw;
  if (typeof raw === "string") {
    return raw.startsWith("0x") ? parseInt(raw, 16) : parseInt(raw, 10);
  }
  return null;
}

function getErrorCode(err: unknown): number | undefined {
  if (typeof err === "object" && err !== null && "code" in err) {
    const code = (err as { code?: unknown }).code;
    return typeof code === "number" ? code : undefined;
  }
  return undefined;
}

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();
  const [address, setAddress] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [activeProvider, setActiveProvider] = useState<EthereumProvider | null>(
    null
  );
  const [musdcBalance, setMusdcBalance] = useState<string | null>(null);
  const [musdcBalanceRaw, setMusdcBalanceRaw] = useState<bigint>(BigInt(0));
  const [isConnecting, setIsConnecting] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [isSwitchingNetwork, setIsSwitchingNetwork] = useState(false);
  const [isRefreshingBalance, setIsRefreshingBalance] = useState(false);
  const [errorState, setErrorState] = useState<
    | {
        key:
          | "errNoProvider"
          | "errConnectFailed"
          | "errAddNetworkFailed"
          | "errSwitchNetworkFailed"
          | "errMintFailed";
      }
    | { raw: string }
    | null
  >(null);

  const announcedProvidersRef = useRef<Map<string, EIP6963ProviderDetail>>(
    new Map()
  );
  const activeProviderRef = useRef<EthereumProvider | null>(null);

  const hasProvider = Boolean(activeProvider);
  const isNoProviderError =
    errorState !== null &&
    "key" in errorState &&
    errorState.key === "errNoProvider";

  const error = errorState
    ? "key" in errorState
      ? t.wallet[errorState.key]
      : errorState.raw
    : null;

  const musdcAddress = useMemo(() => getActiveUsdcAddress(), []);
  const isConnected = Boolean(address);
  const isCorrectNetwork = chainId === SONEIUM_MINATO_CHAIN_ID;

  const resolveProviderNow = useCallback((): EthereumProvider | null => {
    const found = selectBestProvider(announcedProvidersRef.current);
    if (found) {
      activeProviderRef.current = found;
      setActiveProvider((prev) => (prev === found ? prev : found));
    }
    return found;
  }, []);

  const waitForProvider = useCallback(
    async (
      timeoutMs = PROVIDER_WAIT_TIMEOUT_MS
    ): Promise<EthereumProvider | null> => {
      if (typeof window === "undefined") return null;

      const immediate = resolveProviderNow();
      if (immediate) return immediate;

      return new Promise((resolve) => {
        let settled = false;

        const finish = (provider: EthereumProvider | null) => {
          if (settled) return;
          settled = true;
          clearInterval(pollTimer);
          clearTimeout(timeoutTimer);
          window.removeEventListener(
            "eip6963:announceProvider",
            onAnnounce as EventListener
          );
          window.removeEventListener("ethereum#initialized", onInitialized);
          resolve(provider);
        };

        const check = () => {
          const found = resolveProviderNow();
          if (found) finish(found);
        };

        const onAnnounce = (event: EIP6963AnnounceProviderEvent) => {
          const detail = event.detail;
          if (detail?.provider) {
            const key =
              detail.info?.uuid || detail.info?.rdns || detail.info?.name;
            if (key) {
              announcedProvidersRef.current.set(key, detail);
            }
          }
          check();
        };

        const onInitialized = () => check();

        window.addEventListener(
          "eip6963:announceProvider",
          onAnnounce as EventListener
        );
        window.addEventListener("ethereum#initialized", onInitialized);
        window.dispatchEvent(new Event("eip6963:requestProvider"));

        const pollTimer = setInterval(check, PROVIDER_POLL_INTERVAL_MS);
        const timeoutTimer = setTimeout(() => {
          finish(resolveProviderNow());
        }, timeoutMs);
      });
    },
    [resolveProviderNow]
  );

  const getProvider = useCallback((): EthereumProvider | null => {
    return activeProviderRef.current ?? resolveProviderNow();
  }, [resolveProviderNow]);

  const refreshBalance = useCallback(async () => {
    const ethereum = getProvider();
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
  }, [address, chainId, getProvider, musdcAddress]);

  // Discover EIP-6963 + injected providers on mount and wait briefly if still initializing
  useEffect(() => {
    if (typeof window === "undefined") return;
    let cancelled = false;

    const onAnnounce = (event: EIP6963AnnounceProviderEvent) => {
      const detail = event.detail;
      if (detail?.provider) {
        const key = detail.info?.uuid || detail.info?.rdns || detail.info?.name;
        if (key) {
          announcedProvidersRef.current.set(key, detail);
        }
        if (!cancelled) {
          resolveProviderNow();
        }
      }
    };

    const onInitialized = () => {
      if (!cancelled) {
        resolveProviderNow();
      }
    };

    window.addEventListener(
      "eip6963:announceProvider",
      onAnnounce as EventListener
    );
    window.addEventListener("ethereum#initialized", onInitialized);
    window.dispatchEvent(new Event("eip6963:requestProvider"));

    const init = async () => {
      const immediate = resolveProviderNow();
      if (!immediate) {
        await waitForProvider(PROVIDER_WAIT_TIMEOUT_MS);
      }
    };

    init();

    return () => {
      cancelled = true;
      window.removeEventListener(
        "eip6963:announceProvider",
        onAnnounce as EventListener
      );
      window.removeEventListener("ethereum#initialized", onInitialized);
    };
  }, [resolveProviderNow, waitForProvider]);

  // Sync passive state and attach EIP-1193 listeners whenever activeProvider is available
  useEffect(() => {
    if (!activeProvider) return;
    let cancelled = false;

    const syncPassive = async () => {
      try {
        const rawChain = await activeProvider.request({
          method: "eth_chainId",
        });
        if (!cancelled) {
          setChainId(parseChainId(rawChain));
        }

        if (!isManuallyDisconnected()) {
          const accounts = (await activeProvider.request({
            method: "eth_accounts",
          })) as string[];
          if (!cancelled && Array.isArray(accounts) && accounts.length > 0) {
            setAddress(accounts[0]);
          }
        }
      } catch {
        // Ignore passive check errors
      }
    };

    syncPassive();

    const handleAccountsChanged = (accounts: unknown) => {
      const list = Array.isArray(accounts) ? (accounts as string[]) : [];
      if (list.length === 0) {
        setManuallyDisconnected(true);
        setAddress(null);
        setMusdcBalance(null);
        setMusdcBalanceRaw(BigInt(0));
        return;
      }

      // Never auto-reconnect in the background if the user explicitly disconnected
      if (isManuallyDisconnected()) {
        return;
      }

      setAddress(list[0]);
    };

    const handleChainChanged = (rawChain: unknown) => {
      setChainId(parseChainId(rawChain));
    };

    activeProvider.on?.("accountsChanged", handleAccountsChanged);
    activeProvider.on?.("chainChanged", handleChainChanged);

    return () => {
      cancelled = true;
      activeProvider.removeListener?.("accountsChanged", handleAccountsChanged);
      activeProvider.removeListener?.("chainChanged", handleChainChanged);
    };
  }, [activeProvider]);

  useEffect(() => {
    refreshBalance();
  }, [refreshBalance]);

  const connect = useCallback(async () => {
    setErrorState(null);
    setIsConnecting(true);

    try {
      const ethereum = await waitForProvider(PROVIDER_WAIT_TIMEOUT_MS);
      if (!ethereum) {
        setErrorState({ key: "errNoProvider" });
        return;
      }

      const wasDisconnected = isManuallyDisconnected();

      // When reconnecting after an explicit disconnect, request permissions so the user
      // can confirm or switch accounts instead of silently reusing the old session.
      if (wasDisconnected) {
        try {
          await ethereum.request({
            method: "wallet_requestPermissions",
            params: [{ eth_accounts: {} }],
          });
        } catch (permErr) {
          if (getErrorCode(permErr) === 4001) {
            throw permErr;
          }
          // Fallback to eth_requestAccounts if wallet_requestPermissions is unsupported
        }
      }

      const accounts = (await ethereum.request({
        method: "eth_requestAccounts",
      })) as string[];

      if (!Array.isArray(accounts) || accounts.length === 0) {
        setErrorState({ key: "errConnectFailed" });
        return;
      }

      setManuallyDisconnected(false);
      const rawChain = await ethereum.request({ method: "eth_chainId" });
      setChainId(parseChainId(rawChain));
      setAddress(accounts[0]);
    } catch (err) {
      setErrorState(
        err instanceof Error ? { raw: err.message } : { key: "errConnectFailed" }
      );
    } finally {
      setIsConnecting(false);
    }
  }, [waitForProvider]);

  const retryDetection = useCallback(async (): Promise<boolean> => {
    setErrorState(null);
    setIsDetecting(true);
    try {
      const ethereum = await waitForProvider(PROVIDER_WAIT_TIMEOUT_MS);
      if (!ethereum) {
        setErrorState({ key: "errNoProvider" });
        return false;
      }
      return true;
    } finally {
      setIsDetecting(false);
    }
  }, [waitForProvider]);

  const disconnect = useCallback(() => {
    setManuallyDisconnected(true);
    setAddress(null);
    setMusdcBalance(null);
    setMusdcBalanceRaw(BigInt(0));
    setErrorState(null);
  }, []);

  const switchToMinato = useCallback(async () => {
    const ethereum =
      getProvider() ?? (await waitForProvider(PROVIDER_WAIT_TIMEOUT_MS));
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
      const errCode = getErrorCode(switchErr);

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
  }, [getProvider, waitForProvider]);

  const mintTestMusdc = useCallback(
    async (wholeTokens = 1000): Promise<string | null> => {
      const ethereum = getProvider();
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
    [address, getProvider, musdcAddress, refreshBalance]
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
    isDetecting,
    isSwitchingNetwork,
    isRefreshingBalance,
    error,
    isNoProviderError,
    connect,
    disconnect,
    retryDetection,
    switchToMinato,
    refreshBalance,
    mintTestMusdc,
    clearError,
    getProvider,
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
