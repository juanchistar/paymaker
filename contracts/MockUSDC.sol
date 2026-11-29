// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/**
 * @title MockUSDC
 * @notice Token ERC-20 de prueba (6 decimales) para testear PayMaker en Soneium Minato (Chain ID 1946)
 *         sin depender del bridge desde Sepolia. Uso exclusivo en testnet.
 */
contract MockUSDC is ERC20 {
    uint8 private constant _DECIMALS = 6;

    constructor() ERC20("Mock USDC", "mUSDC") {}

    /**
     * @notice Mantiene 6 decimales igual que USDC real.
     */
    function decimals() public pure override returns (uint8) {
        return _DECIMALS;
    }

    /**
     * @notice Acuña `amount` en unidades mínimas (6 decimales).
     *         Ej: 1_000_000 = 1.000000 mUSDC.
     */
    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }

    /**
     * @notice Acuña `wholeTokens` enteros multiplicando por 10**6.
     *         Ej: mintHuman(addr, 10000) acuña 10,000.000000 mUSDC.
     */
    function mintHuman(address to, uint256 wholeTokens) external {
        _mint(to, wholeTokens * (10 ** _DECIMALS));
    }
}
