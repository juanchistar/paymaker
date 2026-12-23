"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { ExpirationOption } from "./types";

export type Locale = "es" | "en";

const STORAGE_KEY = "paymaker_locale";

export interface Translations {
  meta: {
    landingTitle: string;
    dashboardTitle: string;
    checkoutTitle: (orderId?: string) => string;
  };
  nav: {
    howItWorks: string;
    useCases: string;
    howItWorksAndCases: string;
    goToDashboard: string;
    dashboardShort: string;
    landing: string;
    panel: string;
    networkBadge: string;
    switchingNetwork: string;
    wrongNetworkBanner: (chainId: number | null) => string;
  };
  wallet: {
    connect: string;
    connectShort: string;
    connecting: string;
    detecting: string;
    retryDetection: string;
    switchToMinato: string;
    switchShort: string;
    switching: string;
    wrongNetworkTitle: string;
    disconnect: string;
    refreshBalance: string;
    errNoProvider: string;
    errConnectFailed: string;
    errAddNetworkFailed: string;
    errSwitchNetworkFailed: string;
    errMintFailed: string;
  };
  status: {
    pending: string;
    paid: string;
    expired: string;
  };
  expiration: Record<ExpirationOption, string>;
  footer: {
    description: string;
    dashboard: string;
    whitepaperEs: string;
    whitepaperEn: string;
    contactLabel: string;
    ecosystem: string;
    builtBy: string;
    networkTag: string;
  };
  landing: {
    heroBadgeNonCustodial: string;
    heroBadgeSplit: string;
    heroTitlePrefix: string;
    heroSubtitleStart: string;
    heroSubtitleHighlight: string;
    heroSubtitleEnd: string;
    mainnetTokenNote: string;
    ctaCreateOrder: string;
    ctaHowItWorks: string;
    statSplitDesc: string;
    statCustodyValue: string;
    statCustodyDesc: string;
    statSpeedValue: string;
    statSpeedDesc: string;
    previewLabel: string;
    previewOrderId: string;
    previewVisualBadge: string;
    previewAmountLabel: string;
    previewConcept: string;
    previewMerchantLabel: string;
    previewFeeLabel: string;
    previewRouterNote: string;
    previewCreateReal: string;
    howEyebrow: string;
    howTitle: string;
    howSubtitle: string;
    steps: {
      number: string;
      title: string;
      description: string;
    }[];
    useCasesEyebrow: string;
    useCasesTitle: string;
    useCasesCta: string;
    useCases: {
      title: string;
      description: string;
      tag: string;
    }[];
    readyBadge: string;
    readyTitle: string;
    readyBodyStart: string;
    readyBodyMid1: string;
    readyBodyMid2: string;
    readyBodyEnd: string;
    readyCta: string;
    whitepaperBadge: string;
    whitepaperEsLabel: string;
    whitepaperEnLabel: string;
    whitepaperDownloadAria: string;
    contactLabel: string;
    jsonHeaderTitle: string;
    jsonHeaderRight: string;
  };
  dashboard: {
    eyebrow: string;
    title: string;
    subtitle: string;
    syncButton: string;
    syncingButton: string;
    newOrderButton: string;
    walletConnected: string;
    walletWrongNetwork: (chainId: number | null) => string;
    walletDisconnected: string;
    balanceLabel: string;
    balanceQuerying: string;
    routerLabel: string;
    envMissingNotice: string;
    connectHint: string;
    connectMetaMask: string;
    connecting: string;
    switchToMinato: string;
    switchingNetwork: string;
    disconnect: string;
    mintButton: string;
    mintingButton: string;
    kpiVolume: string;
    kpiPaid: string;
    kpiPending: string;
    kpiFees: string;
    formTitle: string;
    formNetwork: string;
    fieldAmount: string;
    merchantSplitLabel: string;
    feeSplitLabel: string;
    fieldConcept: string;
    fieldConceptPlaceholder: string;
    fieldWallet: string;
    useMyWallet: string;
    fieldWebhook: string;
    optional: string;
    fieldExpiration: string;
    submitOrder: string;
    errInvalidAmount: string;
    errMissingConcept: string;
    errInvalidWallet: string;
    errInvalidWebhookUrl: string;
    createdTitle: string;
    closeNotice: string;
    copyLink: string;
    copiedLink: string;
    openCheckout: string;
    ordersHeading: string;
    filterAll: string;
    filterPending: string;
    filterPaid: string;
    filterExpired: string;
    loadingOrders: string;
    emptyTitle: string;
    emptySubtitle: string;
    walletPrefix: string;
    expiresPrefix: string;
    createdPrefix: string;
    net99Prefix: string;
    copied: string;
    payOnChain: string;
    viewReceipt: string;
    expiredLink: string;
    modalEyebrow: string;
    modalCloseAria: string;
    modalTotalPaid: string;
    modalMerchant99: string;
    modalFee1: string;
    modalTxHashLabel: string;
    modalPayerLabel: string;
    modalNotRecorded: string;
    modalConfirmed: string;
    modalClose: string;
    modalPublicPage: string;
  };
  checkout: {
    backToDashboard: string;
    loading: string;
    notFoundEyebrow: string;
    notFoundTitlePrefix: string;
    notFoundSubtitle: string;
    goToDashboard: string;
    orderHeaderEyebrow: string;
    amountToPay: string;
    validityPrefix: string;
    merchantPrefix: string;
    copyWallet: string;
    copiedWallet: string;
    splitTitle: string;
    merchantWallet99: string;
    paymakerFee1: string;
    onChainPanelTitle: string;
    balancePrefix: string;
    balanceQuerying: string;
    connectMetaMask: string;
    connectingMetaMask: string;
    connectHintPrefix: string;
    wrongNetworkWarning: (chainId: number | null) => string;
    switchToMinato: string;
    switchingNetwork: string;
    missingEnvPrefix: string;
    missingEnvAnd: string;
    routerPrefix: string;
    allowanceApproved: string;
    allowancePending: string;
    step1Approving: string;
    step1Approved: string;
    step1Approve: string;
    step2Executing: string;
    step2Pay: (formattedAmount: string) => string;
    insufficientBalance: (formattedAmount: string) => string;
    expiredTitle: string;
    expiredSubtitle: string;
    settledTitle: string;
    settledSubtitle: string;
    txHashLabel: string;
    copyHashAria: string;
    copyPayerAria: string;
    notRecorded: string;
    confirmationLabel: string;
    networkLabel: string;
    networkValue: string;
    payerWalletLabel: string;
    webhookTargetLabel: string;
    webhookDelivered: (status?: number) => string;
    webhookFailed: string;
    webhookSending: string;
    copyReceipt: string;
    receiptCopied: string;
    viewOnBlockscout: string;
    errApprove: string;
    errReverted: string;
    errPayOrder: string;
    errAlreadyPaid: string;
    errOrderExpired: string;
    errTxVerification: string;
    errDuplicateTx: string;
    errInvalidProof: string;
    receiptTitle: string;
    testnetNotice: string;
    receiptOrder: string;
    receiptConcept: string;
    receiptTotal: string;
    receiptMerchant: string;
    receiptFee: string;
    receiptNetwork: string;
    receiptTxHash: string;
    receiptExplorer: string;
    receiptConfirmed: string;
  };
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  es: {
    meta: {
      landingTitle: "PayMaker — Órdenes de cobro automáticas (Minato Testnet · mUSDC)",
      dashboardTitle:
        "Dashboard | PayMaker — Órdenes de cobro (Minato Testnet · mUSDC)",
      checkoutTitle: (orderId?: string) =>
        orderId
          ? `Orden ${orderId} | PayMaker (Minato Testnet · mUSDC)`
          : "Checkout | PayMaker (Minato Testnet · mUSDC)",
    },
    nav: {
      howItWorks: "Cómo funciona",
      useCases: "Casos de uso",
      howItWorksAndCases: "Cómo funciona · Casos",
      goToDashboard: "Ir al Dashboard",
      dashboardShort: "Dashboard",
      landing: "Landing",
      panel: "Panel",
      networkBadge: "Soneium Minato Testnet · Chain ID 1946",
      switchingNetwork: "Cambiando a Soneium Minato...",
      wrongNetworkBanner: (chainId) =>
        `Red incorrecta (Chain ID ${chainId ?? "?"}) · Cambiar a Minato (1946)`,
    },
    wallet: {
      connect: "Conectar wallet",
      connectShort: "Conectar",
      connecting: "Conectando...",
      detecting: "Detectando wallet...",
      retryDetection: "Reintentar detección",
      switchToMinato: "Cambiar a Minato",
      switchShort: "Minato",
      switching: "Cambiando...",
      wrongNetworkTitle:
        "Tu wallet está en otra red. Hacé clic para cambiar a Soneium Minato (1946).",
      disconnect: "Desconectar wallet",
      refreshBalance: "Actualizar saldo de mUSDC",
      errNoProvider:
        "No se detectó MetaMask ni una wallet EVM en el navegador.",
      errConnectFailed: "No se pudo conectar la wallet.",
      errAddNetworkFailed: "No se pudo agregar la red Soneium Minato.",
      errSwitchNetworkFailed: "No se pudo cambiar a Soneium Minato.",
      errMintFailed: "Error al acuñar mUSDC de prueba.",
    },
    status: {
      pending: "Pendiente",
      paid: "Liquidada",
      expired: "Expirada",
    },
    expiration: {
      "15m": "15 minutos",
      "1h": "1 hora",
      "24h": "24 horas",
      "7d": "7 días",
    },
    footer: {
      description:
        "Órdenes de cobro automáticas en USDC sin custodia. Liquidación directa 99% comercio / 1% protocolo sobre Soneium, recibos verificables y webhooks en tiempo real.",
      dashboard: "Dashboard",
      whitepaperEs: "Whitepaper ES",
      whitepaperEn: "Whitepaper EN",
      contactLabel: "Contacto:",
      ecosystem: "Ecosistema BlockMaker",
      builtBy: "Construido por",
      networkTag: "Soneium Minato Testnet (Chain ID 1946)",
    },
    landing: {
      heroBadgeNonCustodial: "Sin custodia",
      heroBadgeSplit: "99% comercio / 1% comisión",
      heroTitlePrefix: "Órdenes de cobro automáticas en",
      heroSubtitleStart:
        "Creá links de pago verificables en segundos. Tus clientes pagan on-chain sin custodia, el contrato reparte",
      heroSubtitleHighlight: "99% directo a tu wallet",
      heroSubtitleEnd:
        "y tu sistema recibe recibo digital y webhook al instante.",
      mainnetTokenNote:
        "Actualmente en Soneium Minato Testnet (1946) con mUSDC · Soporte futuro para USDC / USDSC en Soneium Mainnet (1868).",
      ctaCreateOrder: "Crear orden en Dashboard",
      ctaHowItWorks: "Cómo funciona",
      statSplitDesc: "Split atómico on-chain",
      statCustodyValue: "0% custodia",
      statCustodyDesc: "Fondos directo al comercio",
      statSpeedValue: "< 2 seg",
      statSpeedDesc: "Recibo + webhook real-time",
      previewLabel: "Ejemplo ilustrativo · Esquema de orden",
      previewOrderId: "ord_ejemplo",
      previewVisualBadge: "Ejemplo visual",
      previewAmountLabel: "Monto ilustrativo",
      previewConcept: "Ejemplo de concepto · No corresponde a una orden activa",
      previewMerchantLabel: "Comercio",
      previewFeeLabel: "Comisión PayMaker (1%)",
      previewRouterNote: "Split atómico vía PayMakerRouter",
      previewCreateReal: "Crear orden real",
      howEyebrow: "Cómo funciona",
      howTitle: "Del link de cobro al recibo confirmado en cuatro pasos.",
      howSubtitle:
        "Diseñado para operar sin custodia: el contrato enruta los fondos en una sola transacción y notifica automáticamente a tu infraestructura.",
      steps: [
        {
          number: "01",
          title: "Creás la orden",
          description:
            "Definís el monto en USDC, el concepto, tu wallet receptora, expiración y un webhook opcional desde el dashboard o API.",
        },
        {
          number: "02",
          title: "Compartís el link",
          description:
            "PayMaker genera un enlace limpio tipo pay.blockmaker.xyz/ord_1001 listo para enviar por chat, mail o embeber en tu app.",
        },
        {
          number: "03",
          title: "Pago en Soneium",
          description:
            "Tu cliente paga en USDC directo contra PayMakerRouter: 99% llega al instante a tu wallet y 1% liquida la comisión sin custodia.",
        },
        {
          number: "04",
          title: "Recibo y webhook",
          description:
            "Se emite un comprobante digital verificable con hash on-chain y podés integrar notificaciones hacia tu backend en tiempo real.",
        },
      ],
      useCasesEyebrow: "Casos de uso",
      useCasesTitle: "Infraestructura de cobros USDC para equipos digitales.",
      useCasesCta: "Generar una orden ahora",
      useCases: [
        {
          title: "SaaS & Suscripciones",
          description:
            "Cobrá planes mensuales o créditos de API en USDC y activá cuentas automáticamente al confirmar el pago on-chain.",
          tag: "Webhooks en tiempo real",
        },
        {
          title: "Agencias & Freelancers",
          description:
            "Emití órdenes de cobro profesionales con concepto y vencimiento, sin intermediarios ni retenciones bancarias.",
          tag: "99% directo a tu wallet",
        },
        {
          title: "E-commerce & Bots",
          description:
            "Integrá links de checkout en bots de Telegram, Discord o tiendas digitales con validación determinística por ID de orden.",
          tag: "Checkout embebible",
        },
        {
          title: "Eventos & Comunidades",
          description:
            "Vendé entradas, membresías o workshops en Soneium con comprobante instantáneo para cada asistente.",
          tag: "Recibo verificable",
        },
      ],
      readyBadge: "Stack PayMaker · BlockMaker Ecosystem",
      readyTitle: "Probá el flujo on-chain en Soneium Minato Testnet.",
      readyBodyStart: "Generá órdenes desde el dashboard, aprobá",
      readyBodyMid1: "y ejecutá",
      readyBodyMid2: "en",
      readyBodyEnd: "con reparto atómico 99% / 1% verificable en Blockscout.",
      readyCta: "Abrir Dashboard",
      whitepaperBadge: "Whitepaper v2.0 (PDF)",
      whitepaperEsLabel: "Whitepaper ES",
      whitepaperEnLabel: "Whitepaper EN",
      whitepaperDownloadAria: "Descargar PDF",
      contactLabel: "Contacto / Soporte:",
      jsonHeaderTitle: "Ejemplo de evento · OrderPaid",
      jsonHeaderRight: "Estructura JSON",
    },
    dashboard: {
      eyebrow: "Panel de comercio · Soneium Minato Testnet",
      title: "Órdenes de cobro en mUSDC",
      subtitle:
        "Generá links de pago verificables y cobrá on-chain vía PayMakerRouter (99% comercio / 1% comisión).",
      syncButton: "Sincronizar on-chain",
      syncingButton: "Verificando RPC...",
      newOrderButton: "Nueva orden",
      walletConnected: "Conectada",
      walletWrongNetwork: (chainId) =>
        `Red incorrecta (Chain ID ${chainId ?? "?"})`,
      walletDisconnected: "Wallet desconectada",
      balanceLabel: "Saldo mUSDC:",
      balanceQuerying: "Consultando...",
      routerLabel: "Router:",
      envMissingNotice:
        "Configurá NEXT_PUBLIC_MOCK_USDC_ADDRESS en .env.local para leer tu saldo mUSDC.",
      connectHint:
        "Conectá MetaMask para ver tu saldo de mUSDC (6 decimales) en Minato.",
      connectMetaMask: "Conectar MetaMask",
      connecting: "Conectando...",
      switchToMinato: "Cambiar a Soneium Minato",
      switchingNetwork: "Cambiando red...",
      disconnect: "Desconectar",
      mintButton: "Acuñar 1,000 mUSDC",
      mintingButton: "Acuñando...",
      kpiVolume: "Volumen cobrado",
      kpiPaid: "Órdenes liquidadas",
      kpiPending: "Pendientes",
      kpiFees: "Comisión protocolo (1%)",
      formTitle: "Nueva orden de cobro",
      formNetwork: "Red: Soneium Minato Testnet · Chain ID 1946",
      fieldAmount: "Monto en mUSDC *",
      merchantSplitLabel: "Comercio (99%):",
      feeSplitLabel: "Fee (1%):",
      fieldConcept: "Concepto / referencia *",
      fieldConceptPlaceholder: "Ej. Servicio de diseño Web3 · Factura #104",
      fieldWallet: "Wallet receptora",
      useMyWallet: "Usar mi wallet",
      fieldWebhook: "webhook_url",
      optional: "(opcional)",
      fieldExpiration: "Expiración de la orden",
      submitOrder: "Generar orden de cobro",
      errInvalidAmount: "Ingresá un monto válido mayor a 0 mUSDC.",
      errMissingConcept: "Ingresá un concepto o referencia para la orden.",
      errInvalidWallet:
        "Ingresá una wallet receptora EVM válida (0x...) para cobrar on-chain.",
      errInvalidWebhookUrl:
        "La webhook_url debe comenzar con https:// y ser una URL válida.",
      createdTitle: "Orden creada:",
      closeNotice: "Cerrar aviso",
      copyLink: "Copiar link",
      copiedLink: "Link copiado",
      openCheckout: "Abrir checkout",
      ordersHeading: "Órdenes en sesión",
      filterAll: "Todas",
      filterPending: "Pendientes",
      filterPaid: "Liquidadas",
      filterExpired: "Expiradas",
      loadingOrders: "Cargando órdenes...",
      emptyTitle: "No hay órdenes con este filtro.",
      emptySubtitle:
        "Creá una nueva orden desde el formulario para generar tu link de pago en Soneium Minato.",
      walletPrefix: "Wallet:",
      expiresPrefix: "Expira:",
      createdPrefix: "Creada:",
      net99Prefix: "Neto 99%:",
      copied: "Copiado",
      payOnChain: "Pagar on-chain",
      viewReceipt: "Ver recibo",
      expiredLink: "Link vencido",
      modalEyebrow: "Recibo on-chain · Soneium Minato",
      modalCloseAria: "Cerrar recibo",
      modalTotalPaid: "Total pagado",
      modalMerchant99: "Comercio (99%)",
      modalFee1: "Comisión PayMaker (1%)",
      modalTxHashLabel: "Tx Hash (Soneium Minato)",
      modalPayerLabel: "Wallet pagadora",
      modalNotRecorded: "No registrado",
      modalConfirmed: "Confirmada",
      modalClose: "Cerrar",
      modalPublicPage: "Ver página pública",
    },
    checkout: {
      backToDashboard: "Volver al Dashboard",
      loading: "Cargando orden de pago...",
      notFoundEyebrow: "Orden no encontrada",
      notFoundTitlePrefix: "No existe ninguna orden activa con el ID",
      notFoundSubtitle:
        "Creá una orden real desde el Dashboard para generar su link de cobro on-chain en Soneium Minato.",
      goToDashboard: "Ir al Dashboard",
      orderHeaderEyebrow: "Orden de cobro PayMaker",
      amountToPay: "Importe a pagar",
      validityPrefix: "Vigencia:",
      merchantPrefix: "Comercio:",
      copyWallet: "Copiar wallet",
      copiedWallet: "Copiada",
      splitTitle: "Reparto atómico sin custodia (PayMakerRouter)",
      merchantWallet99: "Wallet comercio (99%)",
      paymakerFee1: "Comisión PayMaker (1%)",
      onChainPanelTitle: "Pago on-chain en mUSDC · Soneium Minato (1946)",
      balancePrefix: "Saldo:",
      balanceQuerying: "Consultando...",
      connectMetaMask: "Conectar wallet (MetaMask)",
      connectingMetaMask: "Conectando MetaMask...",
      connectHintPrefix:
        "Conectá MetaMask en Soneium Minato (Chain ID 1946) para aprobar mUSDC y ejecutar",
      wrongNetworkWarning: (chainId) =>
        `Red actual (Chain ID ${chainId ?? "?"}) no es Soneium Minato (1946).`,
      switchToMinato: "Cambiar a Soneium Minato (1946)",
      switchingNetwork: "Cambiando red...",
      missingEnvPrefix: "Faltan variables en",
      missingEnvAnd: "y",
      routerPrefix: "Router",
      allowanceApproved: "Allowance aprobado ✓",
      allowancePending: "Paso 1 pendiente (approve)",
      step1Approving: "Aprobando mUSDC...",
      step1Approved: "1. mUSDC aprobado",
      step1Approve: "1. Aprobar mUSDC",
      step2Executing: "Ejecutando payOrder...",
      step2Pay: (amount) => `2. Pagar ${amount} mUSDC`,
      insufficientBalance: (amount) =>
        `Saldo mUSDC insuficiente para cubrir ${amount} mUSDC. Podés acuñar mUSDC en Minato desde el Dashboard.`,
      expiredTitle: "Esta orden de cobro expiró y ya no acepta pagos.",
      expiredSubtitle:
        "Generá una nueva orden desde el Dashboard para cobrar en Soneium Minato.",
      settledTitle: "Orden liquidada on-chain · Recibo verificable",
      settledSubtitle:
        "Transacción confirmada en PayMakerRouter con reparto atómico 99% comercio / 1% comisión en Soneium Minato.",
      txHashLabel: "Tx Hash",
      copyHashAria: "Copiar hash",
      copyPayerAria: "Copiar wallet pagadora",
      notRecorded: "No registrado",
      confirmationLabel: "Confirmación",
      networkLabel: "Red",
      networkValue: "Soneium Minato Testnet (1946)",
      payerWalletLabel: "Wallet pagadora",
      webhookTargetLabel: "Webhook",
      webhookDelivered: (status) =>
        status ? `Entregado (HTTP ${status})` : "Entregado",
      webhookFailed: "No respondió (orden liquidada)",
      webhookSending: "Notificando...",
      copyReceipt: "Copiar recibo",
      receiptCopied: "Recibo copiado",
      viewOnBlockscout: "Ver en Blockscout",
      errApprove: "No se pudo aprobar el gasto de mUSDC.",
      errReverted: "La transacción fue revertida on-chain en Soneium Minato.",
      errPayOrder: "Error al ejecutar payOrder en PayMakerRouter.",
      errAlreadyPaid:
        "Esta orden ya fue liquidada previamente. Pago bloqueado para evitar duplicados.",
      errOrderExpired:
        "Esta orden venció y ya no acepta pagos on-chain.",
      errTxVerification:
        "No se pudo verificar el éxito de la transacción en Soneium Minato.",
      errDuplicateTx:
        "Este hash de transacción ya fue utilizado en otra orden registrada.",
      errInvalidProof:
        "Falta un txHash válido o una wallet pagadora válida para liquidar la orden.",
      receiptTitle: "PayMaker — Recibo On-Chain (Soneium Minato Testnet)",
      testnetNotice: "Solo Testnet · mUSDC no tiene valor monetario real",
      receiptOrder: "Orden",
      receiptConcept: "Concepto",
      receiptTotal: "Total",
      receiptMerchant: "Comercio (99%)",
      receiptFee: "Comisión PayMaker (1%)",
      receiptNetwork: "Red",
      receiptTxHash: "Tx Hash",
      receiptExplorer: "Explorer",
      receiptConfirmed: "Confirmado",
    },
  },
  en: {
    meta: {
      landingTitle: "PayMaker — Automated Payment Orders (Minato Testnet · mUSDC)",
      dashboardTitle:
        "Dashboard | PayMaker — Automated Payment Orders (Minato Testnet · mUSDC)",
      checkoutTitle: (orderId?: string) =>
        orderId
          ? `Order ${orderId} | PayMaker (Minato Testnet · mUSDC)`
          : "Checkout | PayMaker (Minato Testnet · mUSDC)",
    },
    nav: {
      howItWorks: "How it works",
      useCases: "Use cases",
      howItWorksAndCases: "How it works · Use cases",
      goToDashboard: "Go to Dashboard",
      dashboardShort: "Dashboard",
      landing: "Landing",
      panel: "Panel",
      networkBadge: "Soneium Minato Testnet · Chain ID 1946",
      switchingNetwork: "Switching to Soneium Minato...",
      wrongNetworkBanner: (chainId) =>
        `Wrong network (Chain ID ${chainId ?? "?"}) · Switch to Minato (1946)`,
    },
    wallet: {
      connect: "Connect wallet",
      connectShort: "Connect",
      connecting: "Connecting...",
      detecting: "Detecting wallet...",
      retryDetection: "Retry detection",
      switchToMinato: "Switch to Minato",
      switchShort: "Minato",
      switching: "Switching...",
      wrongNetworkTitle:
        "Your wallet is on another network. Click to switch to Soneium Minato (1946).",
      disconnect: "Disconnect wallet",
      refreshBalance: "Refresh mUSDC balance",
      errNoProvider:
        "MetaMask or an EVM browser wallet was not detected.",
      errConnectFailed: "Could not connect wallet.",
      errAddNetworkFailed: "Could not add Soneium Minato network.",
      errSwitchNetworkFailed: "Could not switch to Soneium Minato.",
      errMintFailed: "Error minting test mUSDC.",
    },
    status: {
      pending: "Pending",
      paid: "Settled",
      expired: "Expired",
    },
    expiration: {
      "15m": "15 minutes",
      "1h": "1 hour",
      "24h": "24 hours",
      "7d": "7 days",
    },
    footer: {
      description:
        "Non-custodial automated USDC payment orders. Direct 99% merchant / 1% protocol settlement on Soneium, verifiable receipts, and real-time webhooks.",
      dashboard: "Dashboard",
      whitepaperEs: "Whitepaper ES",
      whitepaperEn: "Whitepaper EN",
      contactLabel: "Support:",
      ecosystem: "BlockMaker Ecosystem",
      builtBy: "Built by",
      networkTag: "Soneium Minato Testnet (Chain ID 1946)",
    },
    landing: {
      heroBadgeNonCustodial: "Non-custodial",
      heroBadgeSplit: "99% merchant / 1% fee",
      heroTitlePrefix: "Automated payment orders in",
      heroSubtitleStart:
        "Create verifiable payment links in seconds. Your customers pay on-chain without custody, the contract routes",
      heroSubtitleHighlight: "99% straight to your wallet",
      heroSubtitleEnd:
        "and your system receives a digital receipt and real-time webhook.",
      mainnetTokenNote:
        "Currently on Soneium Minato Testnet (1946) with mUSDC · Future support for USDC / USDSC on Soneium Mainnet (1868).",
      ctaCreateOrder: "Create order in Dashboard",
      ctaHowItWorks: "How it works",
      statSplitDesc: "Atomic on-chain split",
      statCustodyValue: "0% custody",
      statCustodyDesc: "Funds go straight to merchant",
      statSpeedValue: "< 2 sec",
      statSpeedDesc: "Receipt + real-time webhook",
      previewLabel: "Illustrative example · Order layout",
      previewOrderId: "ord_example",
      previewVisualBadge: "Visual example",
      previewAmountLabel: "Illustrative amount",
      previewConcept: "Sample description · Not an active order",
      previewMerchantLabel: "Merchant",
      previewFeeLabel: "PayMaker fee (1%)",
      previewRouterNote: "Atomic split via PayMakerRouter",
      previewCreateReal: "Create real order",
      howEyebrow: "How it works",
      howTitle: "From payment link to confirmed receipt in four steps.",
      howSubtitle:
        "Built to operate non-custodially: the contract routes funds in a single transaction and automatically notifies your stack.",
      steps: [
        {
          number: "01",
          title: "Create the order",
          description:
            "Set the USDC amount, description, receiving wallet, expiration, and optional webhook from the dashboard or API.",
        },
        {
          number: "02",
          title: "Share the link",
          description:
            "PayMaker generates a clean link like pay.blockmaker.xyz/ord_1001 ready to send via chat, email, or embed in your app.",
        },
        {
          number: "03",
          title: "Pay on Soneium",
          description:
            "Your customer pays USDC directly through PayMakerRouter: 99% arrives instantly at your wallet and 1% settles the fee non-custodially.",
        },
        {
          number: "04",
          title: "Receipt & webhook",
          description:
            "A verifiable digital receipt with on-chain tx hash is generated and ready to trigger real-time backend notifications.",
        },
      ],
      useCasesEyebrow: "Use cases",
      useCasesTitle: "USDC payment infrastructure for digital teams.",
      useCasesCta: "Create an order now",
      useCases: [
        {
          title: "SaaS & Subscriptions",
          description:
            "Charge monthly plans or API credits in USDC and activate accounts automatically once payment settles on-chain.",
          tag: "Real-time webhooks",
        },
        {
          title: "Agencies & Freelancers",
          description:
            "Issue professional payment orders with description and expiration, with no intermediaries or bank holds.",
          tag: "99% direct to wallet",
        },
        {
          title: "E-commerce & Bots",
          description:
            "Embed checkout links in Telegram bots, Discord servers, or digital storefronts with deterministic order ID verification.",
          tag: "Embeddable checkout",
        },
        {
          title: "Events & Communities",
          description:
            "Sell tickets, memberships, or workshops on Soneium with an instant verifiable receipt for every attendee.",
          tag: "Verifiable receipt",
        },
      ],
      readyBadge: "PayMaker Stack · BlockMaker Ecosystem",
      readyTitle: "Test the live on-chain flow on Soneium Minato Testnet.",
      readyBodyStart: "Create orders from the dashboard, approve",
      readyBodyMid1: "and execute",
      readyBodyMid2: "on",
      readyBodyEnd: "with an atomic 99% / 1% split verifiable on Blockscout.",
      readyCta: "Open Dashboard",
      whitepaperBadge: "Whitepaper v2.0 (PDF)",
      whitepaperEsLabel: "Whitepaper ES",
      whitepaperEnLabel: "Whitepaper EN",
      whitepaperDownloadAria: "Download PDF",
      contactLabel: "Support & Contact:",
      jsonHeaderTitle: "Event example · OrderPaid",
      jsonHeaderRight: "JSON Schema",
    },
    dashboard: {
      eyebrow: "Merchant panel · Soneium Minato Testnet",
      title: "mUSDC Payment Orders",
      subtitle:
        "Generate verifiable payment links and settle on-chain via PayMakerRouter (99% merchant / 1% fee).",
      syncButton: "Sync on-chain",
      syncingButton: "Checking RPC...",
      newOrderButton: "New order",
      walletConnected: "Connected",
      walletWrongNetwork: (chainId) =>
        `Wrong network (Chain ID ${chainId ?? "?"})`,
      walletDisconnected: "Wallet disconnected",
      balanceLabel: "mUSDC balance:",
      balanceQuerying: "Loading...",
      routerLabel: "Router:",
      envMissingNotice:
        "Set NEXT_PUBLIC_MOCK_USDC_ADDRESS in .env.local to read your mUSDC balance.",
      connectHint:
        "Connect MetaMask to view your mUSDC balance (6 decimals) on Minato.",
      connectMetaMask: "Connect MetaMask",
      connecting: "Connecting...",
      switchToMinato: "Switch to Soneium Minato",
      switchingNetwork: "Switching network...",
      disconnect: "Disconnect",
      mintButton: "Mint 1,000 mUSDC",
      mintingButton: "Minting...",
      kpiVolume: "Settled volume",
      kpiPaid: "Settled orders",
      kpiPending: "Pending",
      kpiFees: "Protocol fee (1%)",
      formTitle: "New payment order",
      formNetwork: "Network: Soneium Minato Testnet · Chain ID 1946",
      fieldAmount: "Amount in mUSDC *",
      merchantSplitLabel: "Merchant (99%):",
      feeSplitLabel: "Fee (1%):",
      fieldConcept: "Description / reference *",
      fieldConceptPlaceholder: "e.g. Web3 Design Retainer · Invoice #104",
      fieldWallet: "Receiving wallet",
      useMyWallet: "Use my wallet",
      fieldWebhook: "webhook_url",
      optional: "(optional)",
      fieldExpiration: "Order expiration",
      submitOrder: "Create payment order",
      errInvalidAmount: "Enter a valid amount greater than 0 mUSDC.",
      errMissingConcept: "Enter a description or reference for the order.",
      errInvalidWallet:
        "Enter a valid EVM receiving wallet (0x...) to settle on-chain.",
      errInvalidWebhookUrl:
        "webhook_url must start with https:// and be a valid URL.",
      createdTitle: "Order created:",
      closeNotice: "Dismiss notice",
      copyLink: "Copy link",
      copiedLink: "Link copied",
      openCheckout: "Open checkout",
      ordersHeading: "Session orders",
      filterAll: "All",
      filterPending: "Pending",
      filterPaid: "Settled",
      filterExpired: "Expired",
      loadingOrders: "Loading orders...",
      emptyTitle: "No orders match this filter.",
      emptySubtitle:
        "Create a new order from the form to generate your payment link on Soneium Minato.",
      walletPrefix: "Wallet:",
      expiresPrefix: "Expires:",
      createdPrefix: "Created:",
      net99Prefix: "Net 99%:",
      copied: "Copied",
      payOnChain: "Pay on-chain",
      viewReceipt: "View receipt",
      expiredLink: "Link expired",
      modalEyebrow: "On-chain receipt · Soneium Minato",
      modalCloseAria: "Close receipt",
      modalTotalPaid: "Total paid",
      modalMerchant99: "Merchant (99%)",
      modalFee1: "PayMaker fee (1%)",
      modalTxHashLabel: "Tx Hash (Soneium Minato)",
      modalPayerLabel: "Payer wallet",
      modalNotRecorded: "Not recorded",
      modalConfirmed: "Confirmed",
      modalClose: "Close",
      modalPublicPage: "Open public page",
    },
    checkout: {
      backToDashboard: "Back to Dashboard",
      loading: "Loading payment order...",
      notFoundEyebrow: "Order not found",
      notFoundTitlePrefix: "No active order exists with ID",
      notFoundSubtitle:
        "Create a real order from the Dashboard to generate its on-chain payment link on Soneium Minato.",
      goToDashboard: "Go to Dashboard",
      orderHeaderEyebrow: "PayMaker Payment Order",
      amountToPay: "Amount due",
      validityPrefix: "Validity:",
      merchantPrefix: "Merchant:",
      copyWallet: "Copy wallet",
      copiedWallet: "Copied",
      splitTitle: "Non-custodial atomic split (PayMakerRouter)",
      merchantWallet99: "Merchant wallet (99%)",
      paymakerFee1: "PayMaker fee (1%)",
      onChainPanelTitle: "On-chain mUSDC payment · Soneium Minato (1946)",
      balancePrefix: "Balance:",
      balanceQuerying: "Loading...",
      connectMetaMask: "Connect wallet (MetaMask)",
      connectingMetaMask: "Connecting MetaMask...",
      connectHintPrefix:
        "Connect MetaMask on Soneium Minato (Chain ID 1946) to approve mUSDC and execute",
      wrongNetworkWarning: (chainId) =>
        `Current network (Chain ID ${chainId ?? "?"}) is not Soneium Minato (1946).`,
      switchToMinato: "Switch to Soneium Minato (1946)",
      switchingNetwork: "Switching network...",
      missingEnvPrefix: "Missing env variables in",
      missingEnvAnd: "and",
      routerPrefix: "Router",
      allowanceApproved: "Allowance approved ✓",
      allowancePending: "Step 1 pending (approve)",
      step1Approving: "Approving mUSDC...",
      step1Approved: "1. mUSDC approved",
      step1Approve: "1. Approve mUSDC",
      step2Executing: "Executing payOrder...",
      step2Pay: (amount) => `2. Pay ${amount} mUSDC`,
      insufficientBalance: (amount) =>
        `Insufficient mUSDC balance to cover ${amount} mUSDC. You can mint test mUSDC on Minato from the Dashboard.`,
      expiredTitle: "This payment order has expired and no longer accepts payments.",
      expiredSubtitle:
        "Create a new order from the Dashboard to accept payments on Soneium Minato.",
      settledTitle: "Order settled on-chain · Verifiable receipt",
      settledSubtitle:
        "Transaction confirmed on PayMakerRouter with atomic 99% merchant / 1% fee split on Soneium Minato.",
      txHashLabel: "Tx Hash",
      copyHashAria: "Copy hash",
      copyPayerAria: "Copy payer wallet",
      notRecorded: "Not recorded",
      confirmationLabel: "Confirmed",
      networkLabel: "Network",
      networkValue: "Soneium Minato Testnet (1946)",
      payerWalletLabel: "Payer wallet",
      webhookTargetLabel: "Webhook",
      webhookDelivered: (status) =>
        status ? `Delivered (HTTP ${status})` : "Delivered",
      webhookFailed: "Delivery failed (order settled)",
      webhookSending: "Dispatching...",
      copyReceipt: "Copy receipt",
      receiptCopied: "Receipt copied",
      viewOnBlockscout: "View on Blockscout",
      errApprove: "Could not approve mUSDC spending.",
      errReverted: "Transaction reverted on-chain on Soneium Minato.",
      errPayOrder: "Error executing payOrder on PayMakerRouter.",
      errAlreadyPaid:
        "This order has already been settled. Payment blocked to prevent duplicates.",
      errOrderExpired:
        "This order has expired and no longer accepts on-chain payments.",
      errTxVerification:
        "Could not verify transaction success on Soneium Minato.",
      errDuplicateTx:
        "This transaction hash is already linked to another order.",
      errInvalidProof:
        "A valid txHash and payer wallet are required to settle the order.",
      receiptTitle: "PayMaker — On-Chain Receipt (Soneium Minato Testnet)",
      testnetNotice: "Testnet only · mUSDC has no real monetary value",
      receiptOrder: "Order",
      receiptConcept: "Description",
      receiptTotal: "Total",
      receiptMerchant: "Merchant (99%)",
      receiptFee: "PayMaker Fee (1%)",
      receiptNetwork: "Network",
      receiptTxHash: "Tx Hash",
      receiptExplorer: "Explorer",
      receiptConfirmed: "Confirmed",
    },
  },
};

interface LanguageContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  t: Translations;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(
  undefined
);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("es");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "es" || saved === "en") {
        setLocaleState(saved);
        document.documentElement.lang = saved;
        return;
      }
      const browserLang = window.navigator.language?.toLowerCase() ?? "";
      const detected: Locale = browserLang.startsWith("en") ? "en" : "es";
      setLocaleState(detected);
      document.documentElement.lang = detected;
    } catch {
      // Fallback to "es"
    }
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
      document.documentElement.lang = next;
    }
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === "es" ? "en" : "es");
  }, [locale, setLocale]);

  return (
    <LanguageContext.Provider
      value={{
        locale,
        setLocale,
        toggleLocale,
        t: TRANSLATIONS[locale],
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within a LanguageProvider.");
  }
  return ctx;
}

export const useI18n = useLanguage;

export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title;
  }, [title]);
}
