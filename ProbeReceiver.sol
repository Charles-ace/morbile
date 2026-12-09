// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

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

    function receiveWithAuthorization(
        address from,
        address to,
        uint256 value,
        uint256 validAfter,
        uint256 validBefore,
        bytes32 nonce,
        bytes calldata signature
    ) external;

    function transferWithAuthorization(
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

    function transferWithAuthorization(
        address from,
        address to,
        uint256 value,
        uint256 validAfter,
        uint256 validBefore,
        bytes32 nonce,
        bytes calldata signature
    ) external;

    function transfer(address to, uint256 value) external returns (bool);
}

contract ProbeReceiver {
    event ReceivedAuth(address indexed from, uint256 value, bytes32 nonce, string mode);
    event ForwardedNative(address indexed recipient, uint256 amount);

    function testReceiveVRS(
        address token,
        address from,
        uint256 value,
        uint256 validAfter,
        uint256 validBefore,
        bytes32 nonce,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) external {
        ITUSD8(token).receiveWithAuthorization(
            from,
            address(this),
            value,
            validAfter,
            validBefore,
            nonce,
            v,
            r,
            s
        );
        ITUSD8(token).transfer(msg.sender, value);
        emit ReceivedAuth(from, value, nonce, "receive_vrs");
    }

    function testReceiveBytes(
        address token,
        address from,
        uint256 value,
        uint256 validAfter,
        uint256 validBefore,
        bytes32 nonce,
        bytes calldata signature
    ) external {
        ITUSD8(token).receiveWithAuthorization(
            from,
            address(this),
            value,
            validAfter,
            validBefore,
            nonce,
            signature
        );
        ITUSD8(token).transfer(msg.sender, value);
        emit ReceivedAuth(from, value, nonce, "receive_bytes");
    }

    function testTransferVRS(
        address token,
        address from,
        uint256 value,
        uint256 validAfter,
        uint256 validBefore,
        bytes32 nonce,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) external {
        ITUSD8(token).transferWithAuthorization(
            from,
            address(this),
            value,
            validAfter,
            validBefore,
            nonce,
            v,
            r,
            s
        );
        ITUSD8(token).transfer(msg.sender, value);
        emit ReceivedAuth(from, value, nonce, "transfer_vrs");
    }

    function testTransferBytes(
        address token,
        address from,
        uint256 value,
        uint256 validAfter,
        uint256 validBefore,
        bytes32 nonce,
        bytes calldata signature
    ) external {
        ITUSD8(token).transferWithAuthorization(
            from,
            address(this),
            value,
            validAfter,
            validBefore,
            nonce,
            signature
        );
        ITUSD8(token).transfer(msg.sender, value);
        emit ReceivedAuth(from, value, nonce, "transfer_bytes");
    }

    function forwardNative(address payable recipient) external payable {
        (bool ok, ) = recipient.call{value: msg.value}("");
        require(ok, "native forward failed");
        emit ForwardedNative(recipient, msg.value);
    }
}
