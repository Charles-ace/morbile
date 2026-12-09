// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface ITUSD8 {
    function receiveWithAuthorization(
        address from,
        address to,
        uint256 value,
        uint256 validAfter,
        uint256 validBefore,
        bytes32 nonce,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) external;

    function transfer(address to, uint256 value) external returns (bool);
    function balanceOf(address account) external view returns (uint256);
}

/**
 * @title RefuelRouter
 * @notice Permissionless, immutable router that atomically swaps an EIP-3009
 *         tUSD8 authorization from an EOA with 0 gas for native tQDAY.
 *         No owner, no admin, no upgrade path, no pause switch.
 */
contract RefuelRouter {
    address public immutable TUSD8;
    uint256 public constant MAX_IN = 1_000_000; // 1.000000 tUSD8 (6 decimals)

    uint256 private _locked = 1;

    error UnderDelivered();
    error ExceedsMaxIn();
    error ZeroAmount();
    error ZeroAddress();
    error TransferFailed();
    error NativeTransferFailed();
    error Reentrancy();

    event Refueled(
        address indexed user,
        address indexed solver,
        uint256 tusd8In,
        uint256 tqdayDelivered,
        bytes32 nonce
    );

    modifier nonReentrant() {
        if (_locked != 1) revert Reentrancy();
        _locked = 2;
        _;
        _locked = 1;
    }

    constructor(address _tusd8) {
        if (_tusd8 == address(0)) revert ZeroAddress();
        TUSD8 = _tusd8;
    }

    function refuel(
        address user,
        uint256 tusd8In,
        uint256 minTqdayOut,
        uint256 validAfter,
        uint256 validBefore,
        bytes32 salt,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) external payable nonReentrant {
        if (user == address(0)) revert ZeroAddress();
        if (minTqdayOut == 0 || msg.value < minTqdayOut) revert UnderDelivered();
        if (tusd8In == 0) revert ZeroAmount();
        if (tusd8In > MAX_IN) revert ExceedsMaxIn();

        bytes32 nonce = keccak256(
            abi.encode(
                block.chainid,
                address(this),
                user,
                tusd8In,
                minTqdayOut,
                salt
            )
        );

        ITUSD8(TUSD8).receiveWithAuthorization(
            user,
            address(this),
            tusd8In,
            validAfter,
            validBefore,
            nonce,
            v,
            r,
            s
        );

        bool okToken = ITUSD8(TUSD8).transfer(msg.sender, tusd8In);
        if (!okToken) revert TransferFailed();

        (bool okNative, ) = payable(user).call{value: msg.value}("");
        if (!okNative) revert NativeTransferFailed();

        emit Refueled(user, msg.sender, tusd8In, msg.value, nonce);
    }
}
