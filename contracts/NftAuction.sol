// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import '@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol';
import '@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol';
import '@openzeppelin/contracts/token/ERC721/IERC721.sol';
import '@openzeppelin/contracts/token/ERC721/utils/ERC721Holder.sol';
import '@openzeppelin/contracts/token/ERC20/IERC20.sol';
import '@openzeppelin/contracts/token/ERC20/ERC20.sol';
import '@chainlink/contracts/src/v0.8/shared/interfaces/AggregatorV3Interface.sol';

contract NftAuction is Initializable, UUPSUpgradeable, ERC721Holder {
  event AuctionLog(string nftDescription, uint256 startTime, uint256 duration, uint256 endTime);

  event AuctionResult(uint256 indexed auctionId, address indexed seller, address indexed winner, uint256 finalAmount, bool isSuccessful);

  // 管理员地址
  address public admin;

  function initialize() external initializer {
    admin = msg.sender;
  }

  // 拍卖信息结构体
  struct AuctionInfo {
    // 卖家
    address seller;
    // 持续时间
    uint256 duration;
    // 起拍价格
    uint256 startPrice;
    // 开始时间
    uint256 startTime;
    // 是否结束
    bool ended;
    // 最高出价者
    address highestBidder;
    // 最高出价
    uint256 highestBid;
    // NFT合约地址
    address nftContract;
    // NFT ID
    uint256 tokenId;
    // 参与竞价的资产类型 0x 地址表示eth，其他地址表示erc20
    // 0x0000000000000000000000000000000000000000 表示eth
    // 所使用的付款代币合约地址
    address tokenAddress;
  }

  // 拍卖信息
  mapping(uint256 => AuctionInfo) public auctionInfo;
  // 下一个拍卖的id
  uint256 private _nextAuctionId;

  // 所使用的付款代币合约地址=>喂价合约
  mapping(address => AggregatorV3Interface) public priceFeeds;

  // 设置 所使用付款代币的合约地址以及该代币的喂价地址
  function setPriceFeed(address tokenAddress, address _priceFeed) public {
    priceFeeds[tokenAddress] = AggregatorV3Interface(_priceFeed);
  }

  // 获取喂价
  // ETH -> USD => 1766 7512 1800 => 1766.75121800
  // USDC -> USD => 9999 4000 => 0.99994000
  function getChainlinkDataFeedLatestAnswer(address tokenAddress) public view returns (int256) {
    AggregatorV3Interface priceFeed = priceFeeds[tokenAddress];
    (, int256 answer, , , ) = priceFeed.latestRoundData();
    return answer;
  }

  // 价格换算 / 计算价格
  // _amount: 代币数量  _tokenAddress: 所使用的付款代币合约地址
  function _calculatePrice(uint256 _amount, address _tokenAddress) private view returns (uint256) {
    // 获取 Chainlink 预言机的最新价格
    int256 price = getChainlinkDataFeedLatestAnswer(_tokenAddress);

    // 确定代币自身的精度 (用于 _amount)
    uint8 tokenDecimals;
    if (_tokenAddress != address(0)) {
      // 处理 ERC20
      // 注意：标准IERC20接口不包含decimals()，需要使用具体的ERC20实现
      // 这里我们假设传入的_tokenAddress是一个具有decimals()函数的ERC20代币
      tokenDecimals = ERC20(_tokenAddress).decimals();
    } else {
      // 处理 ETH, eth的精度是18
      tokenDecimals = 18;
    }

    // 计算美元价值 (以 USD * 10^feedDecimals 为单位)
    uint256 payValueInUSD = (_amount * uint256(price)) / (10 ** tokenDecimals);

    // 先计算，再返回
    return payValueInUSD;
  }

  /**
   * @notice 获取指定拍卖ID的当前最高出价的美元价值
   * @dev 使用当前拍卖记录的 tokenAddress 和 highestBid 来计算其美元价值
   * @param _auctionId 拍卖的ID
   * @return highestBidValueInUSD 当前最高出价的美元价值 (以 USD * 10^8 为单位)
   */
  function getHighestBidValueInUSD(uint256 _auctionId) external view returns (uint256) {
    AuctionInfo storage auction = auctionInfo[_auctionId];
    return _calculatePrice(auction.highestBid, auction.tokenAddress);
  }

  // _startPrice 单位是usd 美元
  // 持续时间 和 起拍价格
  // _paymentTokenAddress 可以指定接收的代币类型
  function createAuction(uint256 _duration, uint256 _startPrice, address _nftAddress, uint256 _tokenId, address _paymentTokenAddress) public {
    // 校验发起拍卖的权限, 必须合约本人
    require(msg.sender == admin, unicode'没有权限');

    // 持续时间不能小于1分钟，单位是ms
    require(_duration > 1000 * 60, unicode'持续时间不能小于0');
    // 起拍价格不能小于0
    require(_startPrice > 0, unicode'起拍价格不能小于0');

    // 检查：确保为支付代币设置了价格源
    require(address(priceFeeds[_paymentTokenAddress]) != address(0), 'Price feed not set for this token');

    // 直接转移NFT到合约中（msg.sender 是 NFT 所有者，可以直接 transfer）
    IERC721(_nftAddress).safeTransferFrom(msg.sender, address(this), _tokenId);

    // 创建一个拍卖信息
    // 递增计数器
    auctionInfo[_nextAuctionId] = AuctionInfo({
      seller: msg.sender,
      duration: _duration / 1000, // 转换为秒
      startPrice: _startPrice,
      ended: false,
      highestBidder: address(0),
      highestBid: 0,
      startTime: block.timestamp,
      nftContract: _nftAddress,
      tokenId: _tokenId,
      tokenAddress: _paymentTokenAddress
    });

    _nextAuctionId++;
  }

  // 买家参与拍卖
  // _auctionId: 拍卖的id amount: 价格 _tokenAddress: 所使用的付款代币合约地址
  function placeBid(uint256 _auctionId, uint256 _amount, address _tokenAddress) public payable {
    // 优化gas的写法，即使你不打算修改状态，只要你要读取一个存储变量（storage）的内容，就必须使用 storage 引用。
    // 读取拍卖信息
    AuctionInfo storage auction = auctionInfo[_auctionId];

    // 判断拍卖是否结束以及判断 起始时间+持续时间 是否大于当前时间
    require(!auction.ended && auction.startTime + auction.duration > block.timestamp, unicode'拍卖已结束');

    // 获取起拍价格
    uint256 startPriceValue = _calculatePrice(auction.startPrice, auction.tokenAddress);
    // 获取当前价格
    uint256 highestBidValue = _calculatePrice(auction.highestBid, auction.tokenAddress);
    // 换算付款价格
    uint256 payValue = _calculatePrice(_amount, _tokenAddress);
    // 判断当前出价是否大于最高出价者的价格
    require(payValue > startPriceValue && payValue > highestBidValue, unicode'当前价格低于最高价格');

    // 如果符合拍卖条件
    // 将钱先转移到合约当中
    if (_tokenAddress != address(0)) {
      // 处理 ERC20
      // 重要：验证 msg.value 为 0，防止用户同时发送 ETH 和 ERC20
      require(msg.value == 0, 'Do not send ETH when bidding with ERC20');
      IERC20(_tokenAddress).transferFrom(msg.sender, address(this), _amount);
    } else {
      // 处理 ETH
      // 重要：验证 msg.value 等于用户声称的 _amount
      require(msg.value == _amount, 'Sent ETH value must match the bid amount');
    }

    // 退还前最高价
    if (auction.highestBid > 0) {
      if (auction.tokenAddress == address(0)) {
        // auction.tokenAddress = _tokenAddress;
        // 如果使用call 要处理返回值
        payable(auction.highestBidder).transfer(auction.highestBid);
      } else {
        // 退回之前的ERC20
        IERC20(auction.tokenAddress).transfer(auction.highestBidder, auction.highestBid);
      }
    }

    auction.tokenAddress = _tokenAddress;
    auction.highestBid = _amount;
    auction.highestBidder = msg.sender;
  }

  // 结束拍卖
  function endAuction(uint256 _auctionID) external {
    AuctionInfo storage auction = auctionInfo[_auctionID];

    emit AuctionLog('endAuction', auction.startTime, auction.duration, block.timestamp);

    // 判断当前拍卖是否结束
    require(!auction.ended && (auction.startTime + auction.duration) <= block.timestamp, 'Auction has not ended');

    // 检查是否有有效出价 (流拍检查)
    if (auction.highestBid > 0) {
      // 有出价，拍卖成功
      // 转移NFT到最高出价者
      IERC721(auction.nftContract).safeTransferFrom(address(this), auction.highestBidder, auction.tokenId);

      // 转移获胜出价的款项到卖家
      if (auction.tokenAddress == address(0)) {
        // ETH 拍卖
        payable(auction.seller).transfer(auction.highestBid);
      } else {
        // ERC20 拍卖
        IERC20(auction.tokenAddress).transfer(auction.seller, auction.highestBid);
      }

      emit AuctionResult(_auctionID, auction.seller, auction.highestBidder, auction.highestBid, true);
    } else {
      // 没有出价，流拍
      // 将 NFT 退还给卖家
      IERC721(auction.nftContract).safeTransferFrom(address(this), auction.seller, auction.tokenId);

      emit AuctionResult(_auctionID, auction.seller, address(0), 0, false);
    }

    auction.ended = true;
  }

  function testHelloV1() public pure returns (string memory) {
    return 'My name NftAuctionV1!';
  }

  function _authorizeUpgrade(address /*newImplementation*/) internal virtual override {
    require(msg.sender == admin, 'Only owner can upgrade');
  }
}
