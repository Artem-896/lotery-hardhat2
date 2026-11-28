// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract Lottery {
    struct Player {
        address payable addr;
        string nickname;
    }

    address public manager;
    Player[] public players;
    address public lastWinner;
    string public lastWinnerNickname;

    constructor() {
        manager = msg.sender;
    }

    function enter(string memory _nickname) public payable {
        require(bytes(_nickname).length > 0, "Nickname is required");
        require(msg.value >= 0.01 ether, "Minimum 0.01 ETH required");
        players.push(Player({ addr: payable(msg.sender), nickname: _nickname }));
    }

    function getBalance() public view returns (uint256) {
        return address(this).balance;
    }

    function getPlayersCount() public view returns (uint256) {
        return players.length;
    }

    function getPlayersNicknames() public view returns (string[] memory) {
        string[] memory nicknames = new string[](players.length);
        for (uint256 i = 0; i < players.length; i++) {
            nicknames[i] = players[i].nickname;
        }
        return nicknames;
    }

    function pickWinner() public {
        require(msg.sender == manager, "Only manager can pick winner");
        require(players.length > 0, "No players in lottery");

        uint256 index = uint256(
            keccak256(abi.encodePacked(block.prevrandao, block.timestamp, players.length))
        ) % players.length;

        address payable winnerAddr = players[index].addr;
        lastWinner = winnerAddr;
        lastWinnerNickname = players[index].nickname;

        winnerAddr.transfer(address(this).balance);
        delete players;
    }
}