import { expect } from 'chai'
import { ethers, upgrades } from 'hardhat'
import type { NftContract, NftAuction, NftAuctionV2, MockERC20, MockV3Aggregator } from '../typechain-types'
import { NftAuction__factory } from '../typechain-types/factories/contracts/NftAuction__factory'
import { NftContract__factory } from '../typechain-types/factories/contracts/NftContract__factory'
import { MockV3Aggregator__factory } from '../typechain-types/factories/contracts/test/MockV3Aggregator__factory'
import { time } from '@nomicfoundation/hardhat-network-helpers'

describe('test1 UUPS方式合约升级测试', function () {
  it('验证NftAuction的业务逻辑是否正常工作 以及 NftAuctionV2升级是否成功 ', async function () {
    // 获取 Hardhat Network 提供的默认测试账户
    const [addr1] = await ethers.getSigners()
    // 获取合约工厂 (Contract Factory)，用于部署合约
    const NftAuctionFactory = await ethers.getContractFactory('NftAuction')
    const NftAuctionV2Factory = await ethers.getContractFactory('NftAuctionV2')

    console.log('------------部署NftAuction合约------------')

    // 这一行代码同时部署了逻辑合约以及代理合约，指定了代理合约使用 uups
    // 返回的是 ethers.js 合约实例，是代理合约 (Proxy Contract)
    const proxyContract = await upgrades.deployProxy(NftAuctionFactory, [], { kind: 'uups' })
    // 等待部署交易上链
    await proxyContract.waitForDeployment()

    // 记录升级前的代理地址： 代理合约 (Proxy Contract) 本身的地址，用户交互的入口地址，已经部署好了
    const proxyAddress = await proxyContract.getAddress()
    // 记录升级前的实现地址：实际的逻辑合约，实际处理业务逻辑的合约 已经部署好了
    const implementationAddressBeforeUpgrade = await upgrades.erc1967.getImplementationAddress(proxyAddress)
    console.log('升级前的实现地址:', implementationAddressBeforeUpgrade)

    // 使用 TypeChain 工具创建 一个新的合约实例，使其与代理合约的连接地址关联
    // 这个合约就是为了测试使用，在js环境中方便 使用js 的变量与 合约进行交互。
    const nftAuction = NftAuction__factory.connect(proxyAddress, addr1)

    console.log('------------测试NftAuction的功能------------')
    const result = await nftAuction.testHelloV1()
    expect(result).to.equal('My name NftAuctionV1!')

    console.log('------------升级NftAuctionV2合约------------')
    // 升级合约，内部流程是：NftAuctionV2Factory 创建一个NftAuctionV2合约实例，并将合约实例地址然后挂钩到proxy地址上。
    // 返回的是 ethers.js 合约实例，是新的逻辑合约
    await upgrades.upgradeProxy(proxyContract, NftAuctionV2Factory, { kind: 'uups' })

    // 获取升级后的新逻辑合约地址，upgrades.erc1967.getImplementationAddress的作用是通过代理地址获取实际逻辑合约地址
    const implementationAddressAfterUpgrade = await upgrades.erc1967.getImplementationAddress(proxyAddress)
    console.log('升级后的实现地址:', implementationAddressAfterUpgrade)

    console.log('------------比较升级前后getImplementationAddress 通过同一个代理合于地址，获取到的实现合约地址是否不一样------------')
    expect(implementationAddressBeforeUpgrade).to.not.equal(implementationAddressAfterUpgrade, 'Implementation address should change after upgrade!')

    console.log('------------测试升级后的业务逻辑是否正常------------')
    // 使用 TypeChain 工具创建 一个新的合约实例，使其与代理合约的连接地址关联
    const nftAuctionV2 = NftAuctionV2Factory.attach(proxyAddress) as NftAuctionV2

    // 验证 V1 的函数仍然可用 (状态保留)
    const resultV1 = await nftAuctionV2.testHelloV1() // 通过 V2 实例调用 V1 的函数
    expect(resultV1).to.equal('My name NftAuctionV1!')

    // 验证 V2 的新函数可用 (逻辑升级)
    const resultV2 = await nftAuctionV2.testHelloV2() // 通过 V2 实例调用 V2 的函数
    expect(resultV2).to.equal('My name NftAuctionV2!')

    console.log('Successfully called new V2 function: ', resultV2)
  })
})

describe('test2 拍卖系统测试', function () {
  // 正常流程测试
  // 测试目标如下：
  // addr1 部署nft合约，铸造NFT，用自己的 NFT 发起拍卖。 部署TTK代币合约。部署拍卖合约，部署喂价合约。
  // addr2 使用 addr1 铸造的 ERC20 代币TTK来参与竞拍。
  // addr3 使用ETH 进行竞拍

  it('正常流程测试', async function () {
    const [addr1, addr2, addr3] = await ethers.getSigners()

    // 测试步骤如下：
    // 1、部署nft合约
    // 2、部署拍买合约
    // 3、测试 铸造nft
    // 4、测试 卖家创建拍卖
    // 5、测试 买家出价
    // 6、测试 结束拍卖
    console.log('------------ 1、在 addr1 部署NftContract合约')
    const nftContractFactory = (await ethers.getContractFactory('NftContract', addr1)) as NftContract__factory
    // deploy 的入参是 NftContract 的构造函数入参
    // 部署nft合约 deploy 是部署合约 返回的是一个可以使用的合约
    const nftContract = await nftContractFactory.deploy('TestNFT', 'TNFT')
    // nftContract 这个变量已经可以使用了，但是为了确保部署成功，我们要明确的等待真正部署完成
    await nftContract.waitForDeployment()

    console.log('------------ 2、在 addr1 部署nftAuction拍买合约')
    // 这里的addr1 是为了指定部署合约的账户
    const NftAuctionFactory = await ethers.getContractFactory('NftAuction', addr1)
    const proxyContract = await upgrades.deployProxy(NftAuctionFactory, [], { kind: 'uups' })
    await proxyContract.waitForDeployment()
    const proxyAddress = await proxyContract.getAddress()
    // 这里的addr1 是为了指定哪个账户操作这个拍卖系统 connect 是为了链接合约 proxyContract 不能直接使用，而需要使用 connect 进行连接
    const nftAuctionaddr1 = NftAuction__factory.connect(proxyAddress, addr1)

    console.log('------------ 3、在 addr1 部署喂价辅助测试合约')
    const INITIAL_PRICE_USD_TTK = 2000 // 假设 1 TTK = 2000 USD (喂价为 2000 * 10^8)
    const INITIAL_PRICE_USD_ETH = 3000 // 假设 1 ETH = 3000 USD (喂价为 3000 * 10^8)
    const FEED_DECIMALS = 8
    // 预言机 返回的价格
    const INITIAL_FEED_PRICE_TTK = INITIAL_PRICE_USD_TTK * Math.pow(10, FEED_DECIMALS)
    const INITIAL_FEED_PRICE_ETH = INITIAL_PRICE_USD_ETH * Math.pow(10, FEED_DECIMALS)

    // 部署 Mock Price Feed FOR TTK 以及 设置部署的代币TTK的地址和价格源
    const MockV3Aggregator = (await ethers.getContractFactory('MockV3Aggregator', addr1)) as MockV3Aggregator__factory
    const mockPriceFeed = await MockV3Aggregator.deploy(FEED_DECIMALS, INITIAL_FEED_PRICE_TTK)
    await mockPriceFeed.waitForDeployment()
    // 获取ttk的喂价地址
    const mockTtkPriceFeedaddress = await mockPriceFeed.getAddress()

    // 部署 Mock Price Feed FOR ETH 以及 设置ETH的价格源
    const MockV3AggregatorETH = await ethers.getContractFactory('MockV3Aggregator')
    const mockPriceFeedETH = await MockV3AggregatorETH.deploy(FEED_DECIMALS, INITIAL_FEED_PRICE_ETH)
    await mockPriceFeedETH.waitForDeployment()
    // 获取eth的喂价地址
    const mockEthPriceFeedaddress = await mockPriceFeedETH.getAddress()

    console.log('------------ 4、在 addr1 部署ERC20辅助测试合约')
    const TOKEN_NAME = 'TestToken'
    const TOKEN_SYMBOL = 'TTK'
    const TOKEN_DECIMALS = 18 // 假设代币精度为18
    const MockERC20 = await ethers.getContractFactory('MockERC20', addr1)
    const mockERC20 = await MockERC20.deploy(TOKEN_NAME, TOKEN_SYMBOL, TOKEN_DECIMALS)
    await mockERC20.waitForDeployment()
    const erc20Ttkaddress = await mockERC20.getAddress()

    console.log('------------ 4.1、addr2和addr3 铸造ttk代币')
    let balanceAddr2: bigint
    let balanceAddr3: bigint
    // 给 addr2 和 addr3 一些 TTK 代币用于测试
    await mockERC20.connect(addr1).mint(addr2.address, ethers.parseUnits('1000', TOKEN_DECIMALS))
    await mockERC20.connect(addr1).mint(addr3.address, ethers.parseUnits('1000', TOKEN_DECIMALS))

    balanceAddr2 = await mockERC20.balanceOf(addr2.address)
    console.log(`addr2 的 TTK 代币余额为: ${ethers.formatUnits(balanceAddr2, TOKEN_DECIMALS)}`)

    balanceAddr3 = await mockERC20.balanceOf(addr3.address)
    console.log(`addr3 的 TTK 代币余额为: ${ethers.formatUnits(balanceAddr3, TOKEN_DECIMALS)}`)

    console.log('------------ 5、addr1 创建拍卖')
    let auctionDetails: any
    const auctionId = 0
    const tokenId = 0
    const duration = 10 * 1000 * 60

    // 计算起拍价 1 TTK = 2000 USD
    const startPrice = ethers.parseUnits('1', TOKEN_DECIMALS)
    const nftAddress = nftContract.getAddress()

    const nftjson = 'https://bafybeickg6xxceg3xxu7v53jznelfir37qvtg73tagdmfmivlykfxsux7u.ipfs.dweb.link?filename=NTFTEST.json'
    await nftContract.mint(nftjson)
    await nftContract.mint(nftjson)
    const nftBalanceAddr1 = await nftContract.balanceOf(addr1.address)
    console.log(`addr1 的 NFT 余额为: ${nftBalanceAddr1}`)

    console.log('------------ 5.1、设置喂价合约')
    // 设置ttk的喂价
    await nftAuctionaddr1.setPriceFeed(erc20Ttkaddress, mockTtkPriceFeedaddress)
    // 设置ETH的喂价
    await nftAuctionaddr1.setPriceFeed(ethers.ZeroAddress, mockEthPriceFeedaddress)

    console.log('------------ 5.2、授权拍卖合约转移 NFT')
    await nftContract.connect(addr1).approve(proxyAddress, tokenId)

    console.log('------------ 5.3、创建拍卖')
    await nftAuctionaddr1.createAuction(duration, startPrice, nftAddress, tokenId, erc20Ttkaddress)

    auctionDetails = await nftAuctionaddr1.auctionInfo(auctionId)
    console.log('------------ 5.3.1、创建拍卖之后的状态')
    console.log(`Auction ID: ${auctionId}, Seller: ${auctionDetails.seller}, Duration: ${auctionDetails.duration}s, Start Price: $${ethers.formatUnits(auctionDetails.startPrice, 0)}, Start Time: ${new Date(Number(auctionDetails.startTime) * 1000).toLocaleString()}, Ended: ${auctionDetails.ended}, Highest Bidder: ${auctionDetails.highestBidder || 'None'}, Highest Bid: ${ethers.formatUnits(auctionDetails.highestBid, 0)}, NFT Contract: ${auctionDetails.nftContract}, Token ID: ${auctionDetails.tokenId}, Payment Token: ${auctionDetails.tokenAddress}`)

    console.log('------------ 6、addr2 使用TTK代币参与拍卖')
    // 计算需要多少 TTK 来达到 2000 USD (高于起拍价 2000 USD)
    // 1 TTK = 2000 USD, 所以 4000 USD = 2 TTK = 2 * 10^18
    const bidAmountTTK = ethers.parseUnits('2', TOKEN_DECIMALS)

    console.log('------------ 6.1、授权拍卖合约转移 TTK 代币')
    await mockERC20.connect(addr2).approve(proxyAddress, bidAmountTTK)

    // 创建了一个新合约操作对象，使用 addr2 账户进行操作
    const nftAuctionaddr2 = nftAuctionaddr1.connect(addr2)
    await nftAuctionaddr2.placeBid(auctionId, bidAmountTTK, erc20Ttkaddress)

    auctionDetails = await nftAuctionaddr2.auctionInfo(auctionId)
    console.log('------------ 6.2、addr2 使用TTK代币参与拍卖之后的状态')
    let highestBidValueInUSD_Formatted: string
    // 获取最高出价的美元价值 (单位: USD * 10^8) 格式化为可读的 USD 字符串 (假设喂价合约的精度是 8)
    highestBidValueInUSD_Formatted = (Number(await nftAuctionaddr2.getHighestBidValueInUSD(auctionId)) / 10 ** 8).toFixed(2)
    console.log(`Auction ID: ${auctionId}, Seller: ${auctionDetails.seller}, Duration: ${auctionDetails.duration}s, Start Price: $${ethers.formatUnits(auctionDetails.startPrice, 0)}, Start Time: ${new Date(Number(auctionDetails.startTime) * 1000).toLocaleString()}, Ended: ${auctionDetails.ended}, Highest Bidder: ${auctionDetails.highestBidder || 'None'}, Highest Bid (raw): ${ethers.formatUnits(auctionDetails.highestBid, 18)}, Highest Bid Value (USD): $${highestBidValueInUSD_Formatted}, NFT Contract: ${auctionDetails.nftContract}, Token ID: ${auctionDetails.tokenId}, Payment Token: ${auctionDetails.tokenAddress}`)
    balanceAddr2 = await mockERC20.balanceOf(addr2.address)
    console.log(`addr2 的 TTK 代币余额为: ${ethers.formatUnits(balanceAddr2, TOKEN_DECIMALS)}`)

    console.log('------------ 7、addr3 使用ETH代币参与拍卖')
    // 计算需要多少 ETH 来达到 6000 USD (高于起拍价 4000 USD)
    // 1 ETH = 3000 USD, 所以 6000 USD = 2 ETH = 2 * 10^18
    const bidAmountETH = ethers.parseUnits('2', 18)
    console.log('------------ 7.1、授权拍卖合约转移 ETH')
    // ETH 不需要授权 所以不需要下面这一行
    // await mockERC20.connect(addr3).approve(proxyAddress, bidAmountETH)
    // 创建了一个新合约操作对象，使用 addr2 账户进行操作
    const nftAuctionaddr3 = nftAuctionaddr1.connect(addr3)
    // 只有ETH 可以这样传且必须这样传
    await nftAuctionaddr3.placeBid(auctionId, bidAmountETH, ethers.ZeroAddress, { value: bidAmountETH })
    auctionDetails = await nftAuctionaddr3.auctionInfo(auctionId)

    console.log('------------ 7.2、addr3 使用ETH代币参与拍卖之后的状态')
    // 获取最高出价的美元价值 (单位: USD * 10^8) 格式化为可读的 USD 字符串 (假设喂价合约的精度是 8)
    highestBidValueInUSD_Formatted = (Number(await nftAuctionaddr2.getHighestBidValueInUSD(auctionId)) / 10 ** 8).toFixed(2)
    console.log(`Auction ID: ${auctionId}, Seller: ${auctionDetails.seller}, Duration: ${auctionDetails.duration}s, Start Price: $${ethers.formatUnits(auctionDetails.startPrice, 0)}, Start Time: ${new Date(Number(auctionDetails.startTime) * 1000).toLocaleString()}, Ended: ${auctionDetails.ended}, Highest Bidder: ${auctionDetails.highestBidder || 'None'}, Highest Bid (raw): ${ethers.formatUnits(auctionDetails.highestBid, 18)}, Highest Bid Value (USD): $${highestBidValueInUSD_Formatted}, NFT Contract: ${auctionDetails.nftContract}, Token ID: ${auctionDetails.tokenId}, Payment Token: ${auctionDetails.tokenAddress}`)
    balanceAddr3 = await mockERC20.balanceOf(addr3.address)
    console.log(`addr3 的 TTK 代币余额为: ${ethers.formatUnits(balanceAddr3, TOKEN_DECIMALS)}`)
    balanceAddr3 = await ethers.provider.getBalance(addr3.address)
    console.log(`addr3 的 TTK 代币余额为: ${ethers.formatUnits(balanceAddr3, TOKEN_DECIMALS)}`)
    balanceAddr2 = await mockERC20.balanceOf(addr2.address)
    console.log(`addr2 的 TTK 代币余额为: ${ethers.formatUnits(balanceAddr2, TOKEN_DECIMALS)}`)

    console.log('------------ 8、时间到, addr1 结束拍卖')
    let nftBalanceAddr3: any
    nftBalanceAddr3 = await nftContract.balanceOf(addr3.address)
    console.log(`addr3 的 NFT 余额为: ${nftBalanceAddr3}`)
    // ethers 提供的时间加速 同样好用
    // await ethers.provider.send('evm_increaseTime', [duration + 1])
    await time.increase(duration + 1)
    await nftAuctionaddr1.endAuction(auctionId)
    nftBalanceAddr3 = await nftContract.balanceOf(addr3.address)
    console.log(`addr3 的 NFT 余额为: ${nftBalanceAddr3}`)
    auctionDetails = await nftAuctionaddr1.auctionInfo(auctionId)
    console.log('------------ 8.1、拍卖之后状态')
    highestBidValueInUSD_Formatted = (Number(await nftAuctionaddr2.getHighestBidValueInUSD(auctionId)) / 10 ** 8).toFixed(2)
    console.log(`Auction ID: ${auctionId}, Seller: ${auctionDetails.seller}, Duration: ${auctionDetails.duration}s, Start Price: $${ethers.formatUnits(auctionDetails.startPrice, 0)}, Start Time: ${new Date(Number(auctionDetails.startTime) * 1000).toLocaleString()}, Ended: ${auctionDetails.ended}, Highest Bidder: ${auctionDetails.highestBidder || 'None'}, Highest Bid (raw): ${ethers.formatUnits(auctionDetails.highestBid, 18)}, Highest Bid Value (USD): $${highestBidValueInUSD_Formatted}, NFT Contract: ${auctionDetails.nftContract}, Token ID: ${auctionDetails.tokenId}, Payment Token: ${auctionDetails.tokenAddress}`)
    console.log('出价完成后，等待拍卖结束...')
  })

  it('流拍场景测试', async function () {
    const [addr1, addr2, addr3] = await ethers.getSigners()

    // 测试步骤如下：
    // 1、部署nft合约
    // 2、部署拍买合约
    // 3、测试 铸造nft
    // 4、测试 卖家创建拍卖
    // 5、测试 流拍
    console.log('------------ 1、在 addr1 部署NftContract合约')
    const nftContractFactory = (await ethers.getContractFactory('NftContract', addr1)) as NftContract__factory
    // deploy 的入参是 NftContract 的构造函数入参
    // 部署nft合约 deploy 是部署合约 返回的是一个可以使用的合约
    const nftContract = await nftContractFactory.deploy('TestNFT', 'TNFT')
    // nftContract 这个变量已经可以使用了，但是为了确保部署成功，我们要明确的等待真正部署完成
    await nftContract.waitForDeployment()

    console.log('------------ 2、在 addr1 部署nftAuction拍买合约')
    // 这里的addr1 是为了指定部署合约的账户
    const NftAuctionFactory = await ethers.getContractFactory('NftAuction', addr1)
    const proxyContract = await upgrades.deployProxy(NftAuctionFactory, [], { kind: 'uups' })
    await proxyContract.waitForDeployment()
    const proxyAddress = await proxyContract.getAddress()
    // 这里的addr1 是为了指定哪个账户操作这个拍卖系统 connect 是为了链接合约 proxyContract 不能直接使用，而需要使用 connect 进行连接
    const nftAuctionaddr1 = NftAuction__factory.connect(proxyAddress, addr1)

    console.log('------------ 3、在 addr1 部署喂价辅助测试合约')
    const INITIAL_PRICE_USD_TTK = 2000 // 假设 1 TTK = 2000 USD (喂价为 2000 * 10^8)
    const INITIAL_PRICE_USD_ETH = 3000 // 假设 1 ETH = 3000 USD (喂价为 3000 * 10^8)
    const FEED_DECIMALS = 8
    // 预言机 返回的价格
    const INITIAL_FEED_PRICE_TTK = INITIAL_PRICE_USD_TTK * Math.pow(10, FEED_DECIMALS)
    const INITIAL_FEED_PRICE_ETH = INITIAL_PRICE_USD_ETH * Math.pow(10, FEED_DECIMALS)

    // 部署 Mock Price Feed FOR TTK 以及 设置部署的代币TTK的地址和价格源
    const MockV3Aggregator = (await ethers.getContractFactory('MockV3Aggregator', addr1)) as MockV3Aggregator__factory
    const mockPriceFeed = await MockV3Aggregator.deploy(FEED_DECIMALS, INITIAL_FEED_PRICE_TTK)
    await mockPriceFeed.waitForDeployment()
    // 获取ttk的喂价地址
    const mockTtkPriceFeedaddress = await mockPriceFeed.getAddress()

    // 部署 Mock Price Feed FOR ETH 以及 设置ETH的价格源
    const MockV3AggregatorETH = await ethers.getContractFactory('MockV3Aggregator')
    const mockPriceFeedETH = await MockV3AggregatorETH.deploy(FEED_DECIMALS, INITIAL_FEED_PRICE_ETH)
    await mockPriceFeedETH.waitForDeployment()
    // 获取eth的喂价地址
    const mockEthPriceFeedaddress = await mockPriceFeedETH.getAddress()

    console.log('------------ 4、在 addr1 部署ERC20辅助测试合约')
    const TOKEN_NAME = 'TestToken'
    const TOKEN_SYMBOL = 'TTK'
    const TOKEN_DECIMALS = 18 // 假设代币精度为18
    const MockERC20 = await ethers.getContractFactory('MockERC20', addr1)
    const mockERC20 = await MockERC20.deploy(TOKEN_NAME, TOKEN_SYMBOL, TOKEN_DECIMALS)
    await mockERC20.waitForDeployment()
    const erc20Ttkaddress = await mockERC20.getAddress()

    console.log('------------ 4.1、addr2和addr3 铸造ttk代币')
    let balanceAddr2: bigint
    let balanceAddr3: bigint
    // 给 addr2 和 addr3 一些 TTK 代币用于测试
    await mockERC20.connect(addr1).mint(addr2.address, ethers.parseUnits('1000', TOKEN_DECIMALS))
    await mockERC20.connect(addr1).mint(addr3.address, ethers.parseUnits('1000', TOKEN_DECIMALS))

    balanceAddr2 = await mockERC20.balanceOf(addr2.address)
    console.log(`addr2 的 TTK 代币余额为: ${ethers.formatUnits(balanceAddr2, TOKEN_DECIMALS)}`)

    balanceAddr3 = await mockERC20.balanceOf(addr3.address)
    console.log(`addr3 的 TTK 代币余额为: ${ethers.formatUnits(balanceAddr3, TOKEN_DECIMALS)}`)

    console.log('------------ 5、addr1 创建拍卖')
    let auctionDetails: any
    const auctionId = 0
    const tokenId = 0
    const duration = 10 * 1000 * 60

    // 计算起拍价 1 TTK = 2000 USD
    const startPrice = ethers.parseUnits('1', TOKEN_DECIMALS)
    const nftAddress = nftContract.getAddress()

    const nftjson = 'https://bafybeickg6xxceg3xxu7v53jznelfir37qvtg73tagdmfmivlykfxsux7u.ipfs.dweb.link?filename=NTFTEST.json'
    await nftContract.mint(nftjson)
    await nftContract.mint(nftjson)
    let nftBalanceAddr1: bigint
    nftBalanceAddr1 = await nftContract.balanceOf(addr1.address)
    console.log(`addr1 的 NFT 余额为: ${nftBalanceAddr1}`)
    console.log(`------------ tokenId: ${tokenId} 的地址为: ${await nftContract.ownerOf(tokenId)}`)
    console.log(`------------ addr1 的地址为: ${addr1.address}`)

    console.log('------------ 5.1、设置喂价合约')
    // 设置ttk的喂价
    await nftAuctionaddr1.setPriceFeed(erc20Ttkaddress, mockTtkPriceFeedaddress)
    // 设置ETH的喂价
    await nftAuctionaddr1.setPriceFeed(ethers.ZeroAddress, mockEthPriceFeedaddress)

    console.log('------------ 5.2、授权拍卖合约转移 NFT')
    await nftContract.connect(addr1).approve(proxyAddress, tokenId)

    console.log('------------ 5.3、创建拍卖')
    await nftAuctionaddr1.createAuction(duration, startPrice, nftAddress, tokenId, erc20Ttkaddress)

    auctionDetails = await nftAuctionaddr1.auctionInfo(auctionId)
    console.log('------------ 5.3.1、创建拍卖之后的状态')
    console.log(`Auction ID: ${auctionId}, Seller: ${auctionDetails.seller}, Duration: ${auctionDetails.duration}s, Start Price: $${ethers.formatUnits(auctionDetails.startPrice, 0)}, Start Time: ${new Date(Number(auctionDetails.startTime) * 1000).toLocaleString()}, Ended: ${auctionDetails.ended}, Highest Bidder: ${auctionDetails.highestBidder || 'None'}, Highest Bid: ${ethers.formatUnits(auctionDetails.highestBid, 0)}, NFT Contract: ${auctionDetails.nftContract}, Token ID: ${auctionDetails.tokenId}, Payment Token: ${auctionDetails.tokenAddress}`)
    nftBalanceAddr1 = await nftContract.balanceOf(addr1.address)
    console.log(`addr1 的 NFT 余额为: ${nftBalanceAddr1}`)
    console.log(`------------ tokenId: ${tokenId} 的地址为: ${await nftContract.ownerOf(tokenId)}`)
    console.log(`------------ 拍卖合约 的地址为: ${proxyAddress}`)

    console.log('------------ 6、等待拍卖结束')
    await time.increase(duration + 1)
    await nftAuctionaddr1.endAuction(auctionId)
    auctionDetails = await nftAuctionaddr1.auctionInfo(auctionId)
    console.log(`Auction ID: ${auctionId}, Seller: ${auctionDetails.seller}, Duration: ${auctionDetails.duration}s, Start Price: $${ethers.formatUnits(auctionDetails.startPrice, 0)}, Start Time: ${new Date(Number(auctionDetails.startTime) * 1000).toLocaleString()}, Ended: ${auctionDetails.ended}, Highest Bidder: ${auctionDetails.highestBidder || 'None'}, Highest Bid: ${ethers.formatUnits(auctionDetails.highestBid, 0)}, NFT Contract: ${auctionDetails.nftContract}, Token ID: ${auctionDetails.tokenId}, Payment Token: ${auctionDetails.tokenAddress}`)
    nftBalanceAddr1 = await nftContract.balanceOf(addr1.address)
    console.log(`addr1 的 NFT 余额为: ${nftBalanceAddr1}`)
    console.log(`------------ tokenId: ${tokenId} 的地址为: ${await nftContract.ownerOf(tokenId)}`)
    console.log(`------------ addr1 的地址为: ${addr1.address}`)
    console.log(`------------ 拍卖合约 的地址为: ${proxyAddress}`)
  })
})
