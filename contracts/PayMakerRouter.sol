// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title PayMakerRouter
 * @notice Router de pagos sin custodia para PayMaker (pay.blockmaker.xyz).
 *         Ejecuta reparto atómico en una sola transacción:
 *         99% directo al comercio y 1% (FEE_BPS = 100) a feeRecipient.
 */
contract PayMakerRouter is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant FEE_BPS = 100; // 1.00%
    uint256 public constant BPS_DENOMINATOR = 10_000;

    IERC20 public immutable usdc;
    address public feeRecipient;

    /// @notice Registro de órdenes ya cobradas para prevenir doble pago por orderId.
    mapping(bytes32 => bool) public paidOrders;

    event OrderPaid(
        bytes32 indexed orderId,
        address indexed payer,
        address indexed merchant,
        uint256 totalAmount,
        uint256 merchantAmount,
        uint256 feeAmount
    );

    event FeeRecipientUpdated(
        address indexed previousRecipient,
        address indexed newRecipient
    );

    error InvalidAddress();
    error InvalidToken();
    error InvalidOrderId();
    error InvalidAmount();
    error OrderAlreadyPaid();

    constructor(address _usdc, address _feeRecipient) Ownable(msg.sender) {
        if (_usdc == address(0) || _feeRecipient == address(0)) {
            revert InvalidAddress();
        }
        usdc = IERC20(_usdc);
        feeRecipient = _feeRecipient;
    }

    /**
     * @notice Cobra una orden en USDC/mUSDC sin custodia:
     *         transfiere 99% directo al comercio y 1% a feeRecipient.
     * @param orderId Identificador único (keccak256 del ID de orden).
     * @param token Dirección del token ERC-20 (debe coincidir con `usdc`).
     * @param merchant Wallet receptora del comercio.
     * @param amount Monto total en unidades mínimas del token (6 decimales).
     */
    function payOrder(
        bytes32 orderId,
        address token,
        address merchant,
        uint256 amount
    ) external nonReentrant {
        if (orderId == bytes32(0)) revert InvalidOrderId();
        if (token != address(usdc)) revert InvalidToken();
        if (merchant == address(0)) revert InvalidAddress();
        if (amount == 0) revert InvalidAmount();
        if (paidOrders[orderId]) revert OrderAlreadyPaid();

        paidOrders[orderId] = true;

        (uint256 merchantAmount, uint256 feeAmount) = previewSplit(amount);

        usdc.safeTransferFrom(msg.sender, merchant, merchantAmount);
        if (feeAmount > 0) {
            usdc.safeTransferFrom(msg.sender, feeRecipient, feeAmount);
        }

        emit OrderPaid(
            orderId,
            msg.sender,
            merchant,
            amount,
            merchantAmount,
            feeAmount
        );
    }

    /**
     * @notice Calcula el reparto 99% comercio / 1% comisión para un monto dado.
     */
    function previewSplit(
        uint256 amount
    ) public pure returns (uint256 merchantAmount, uint256 feeAmount) {
        feeAmount = (amount * FEE_BPS) / BPS_DENOMINATOR;
        merchantAmount = amount - feeAmount;
    }

    /**
     * @notice Permite al owner actualizar la wallet receptora de comisiones.
     */
    function setFeeRecipient(address newFeeRecipient) external onlyOwner {
        if (newFeeRecipient == address(0)) revert InvalidAddress();
        address previous = feeRecipient;
        feeRecipient = newFeeRecipient;
        emit FeeRecipientUpdated(previous, newFeeRecipient);
    }
}
