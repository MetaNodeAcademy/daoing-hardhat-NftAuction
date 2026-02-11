// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import '@openzeppelin/contracts/token/ERC721/ERC721.sol';
import '@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol';

contract NftContract is ERC721, ERC721URIStorage {
  uint256 private _tokenIdCounter;

  // 构造函数
  // nftName ： nft 的名字， nftSymbol ： nft 的符号
  constructor(string memory nftName, string memory nftSymbol) ERC721(nftName, nftSymbol) {}

  // 铸造nft
  function mint(string memory tokenUri) external {
    _mintTo(msg.sender, tokenUri);
  }

  // 内部 mint 逻辑，使用 OpenZeppelin 的 _safeMint 和 _setTokenURI
  function _mintTo(address to, string memory tokenUri) internal {
    require(to != address(0), 'Cannot mint to zero address');
    uint256 tokenId = _tokenIdCounter;
    _tokenIdCounter++; // 递增计数器，为下一次 mint 准备

    _safeMint(to, tokenId); // 使用 OpenZeppelin 的安全铸造函数
    _setTokenURI(tokenId, tokenUri); // 使用 OpenZeppelin 的函数设置 URI
  }

  // 重写 tokenURI 以适应 ERC721 和 ERC721URIStorage
  function tokenURI(uint256 tokenId) public view override(ERC721, ERC721URIStorage) returns (string memory) {
    return super.tokenURI(tokenId);
  }

  // 重写 supportsInterface 以适应多重继承
  function supportsInterface(bytes4 interfaceId) public view override(ERC721, ERC721URIStorage) returns (bool) {
    return super.supportsInterface(interfaceId);
  }
}
