### 1、项目说明

#### 1.1、 项目目录

```txt
contracts/test
说明：存放辅助测试合约
contracts/test/MockERC20.sol
说明：是一个代币 ERC20 测试合约 用于测试支付代币
contracts/test/MockV3Aggregator.sol
说明：是一个喂价测试合约 用于测试代币价格

contracts/NftContract.sol：NFT 合约
说明：可以创建 NFT，授权NFT，以及NFT，获取NFT余额，获取NFT信息
contracts/NftAuction.sol：NFT 拍卖合约
说明: 可以创建 NFT 拍卖，参与 NFT 拍卖，结束拍卖，设置喂价
contracts/NftAuctionV2.sol：NFT 拍卖合约升级
说明：是NftAuction 的升级版本

deploy/：部署合约的脚本
test/nftAution_local_test.ts：测试脚本
```

```txt
hardhat2-nft-auction-v1/
├── .gitignore
├── README.md
├── contracts/
│   ├── NftAuction.sol
│   ├── NftAuctionV2.sol
│   ├── NftContract.sol
│   └── test/
│       ├── MockERC20.sol
│       └── MockV3Aggregator.sol
├── deploy/
│   ├── nftAuction_depoly.ts
│   └── nft_deploy.ts
├── hardhat.config.ts
├── package-lock.json
├── package.json
├── test/
│   └── nftAution_local_test.ts
├── tsconfig.json
```

#### 1.2、 项目使用

```txt
# 安装依赖
npm install

# 编译合约
npx hardhat compile

# 运行完整测试流程
npx hardhat test

# 生成测试覆盖率报告
npx hardhat coverage

# 启动本地 Hardhat 节点（在新终端中运行）
npx hardhat node

# 在另一个终端中部署到本地网络
在在根目录中新建 .env.sepolia文件，并添加网络信息以及私钥

样式如下：
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/0bd160e3da404bae86ca5a4146b3ba48
SEPOLIA_PRIVATE_KEY=xxxx

执行如下命令即可部署到 sepolia
npx hardhat deploy --network sepolia

#  重新部署（清理旧部署）
# Windows PowerShell
Remove-Item -Recurse -Force deployments\sepolia
npx hardhat deploy --network sepolia

# Linux/macOS
rm -rf deployments/sepolia
npx hardhat deploy --network sepolia
```

### 2、已部署合约地址

```txt
nft合约地址：0x5bE151D6491A38440E45E4D60D5C805c2F0057dA
nft拍卖合约地址：0xdED9fE08a1d0976c0f9A4dCFC895b1Fe0d1aF03C
```

### 3、测试报告

```txt
npx hardhat coverage
Target network: undefined
[dotenv@17.2.4] injecting env (0) from .env.local -- tip: 🛠️  run anywhere with `dotenvx run -- yourcommand`
未找到环境文件: .env.local，使用系统环境变量
当前配置文件所在目录: D:\code\hardhatcode\hardhat2-nft-auction-v1

Version
=======
> solidity-coverage: v0.8.17

Instrumenting for coverage...
=============================

> NftAuction.sol
> NftAuctionV2.sol
> NftContract.sol
> test\MockERC20.sol
> test\MockV3Aggregator.sol

Compilation:
============

Generating typings for: 37 artifacts in dir: typechain-types for target: ethers-v6
Successfully generated 122 typings!
Compiled 37 Solidity files successfully (evm target: paris).

Network Info
============
> HardhatEVM: v2.28.3
> network:    hardhat



  test1 UUPS方式合约升级测试
------------部署NftAuction合约------------
升级前的实现地址: 0x5FbDB2315678afecb367f032d93F642f64180aa3
------------测试NftAuction的功能------------
------------升级NftAuctionV2合约------------
升级后的实现地址: 0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0
------------比较升级前后getImplementationAddress 通过同一个代理合于地址，获取到的实现合约地址是否不一样------------
------------测试升级后的业务逻辑是否正常------------
Successfully called new V2 function:  My name NftAuctionV2!
    ✔ 验证NftAuction的业务逻辑是否正常工作 以及 NftAuctionV2升级是否成功  (3788ms)

  test2 拍卖系统测试
------------ 1、在 addr1 部署NftContract合约
------------ 2、在 addr1 部署nftAuction拍买合约
------------ 3、在 addr1 部署喂价辅助测试合约
------------ 4、在 addr1 部署ERC20辅助测试合约
------------ 4.1、addr2和addr3 铸造ttk代币
addr2 的 TTK 代币余额为: 1000.0
addr3 的 TTK 代币余额为: 1000.0
------------ 5、addr1 创建拍卖
addr1 的 NFT 余额为: 2
------------ 5.1、设置喂价合约
------------ 5.2、授权拍卖合约转移 NFT
------------ 5.3、创建拍卖
------------ 5.3.1、创建拍卖之后的状态
Auction ID: 0, Seller: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266, Duration: 600s, Start Price: $1000000000000000000, Start Time: 2026/2/11 21:44:37, Ended: false, Highest Bidder: 0x0000000000000000000000000000000000000000, Highest Bid: 0, NFT Contract: 0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9, Token ID: 0, Payment Token: 0x2279B7A0a67DB372996a5FaB50D91eAA73d2eBe6
------------ 6、addr2 使用TTK代币参与拍卖
------------ 6.1、授权拍卖合约转移 TTK 代币
------------ 6.2、addr2 使用TTK代币参与拍卖之后的状态
Auction ID: 0, Seller: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266, Duration: 600s, Start Price: $1000000000000000000, Start Time: 2026/2/11 21:44:37, Ended: false, Highest Bidder: 0x70997970C51812dc3A010C7d01b50e0d17dc79C8, Highest Bid (raw): 2.0, Highest Bid Value (USD): $4000.00, NFT Contract: 0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9, Token ID: 0, Payment Token: 0x2279B7A0a67DB372996a5FaB50D91eAA73d2eBe6
addr2 的 TTK 代币余额为: 998.0
------------ 7、addr3 使用ETH代币参与拍卖
------------ 7.1、授权拍卖合约转移 ETH
------------ 7.2、addr3 使用ETH代币参与拍卖之后的状态
Auction ID: 0, Seller: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266, Duration: 600s, Start Price: $1000000000000000000, Start Time: 2026/2/11 21:44:37, Ended: false, Highest Bidder: 0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC, Highest Bid (raw): 2.0, Highest Bid Value (USD): $6000.00, NFT Contract: 0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9, Token ID: 0, Payment Token: 0x0000000000000000000000000000000000000000
addr3 的 TTK 代币余额为: 1000.0
addr3 的 TTK 代币余额为: 9997.999999999999900935
addr2 的 TTK 代币余额为: 1000.0
------------ 8、时间到, addr1 结束拍卖
addr3 的 NFT 余额为: 0
addr3 的 NFT 余额为: 1
------------ 8.1、拍卖之后状态
Auction ID: 0, Seller: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266, Duration: 600s, Start Price: $1000000000000000000, Start Time: 2026/2/11 21:44:37, Ended: true, Highest Bidder: 0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC, Highest Bid (raw): 2.0, Highest Bid Value (USD): $6000.00, NFT Contract: 0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9, Token ID: 0, Payment Token: 0x0000000000000000000000000000000000000000
出价完成后，等待拍卖结束...
    ✔ 正常流程测试 (271ms)
------------ 1、在 addr1 部署NftContract合约
------------ 2、在 addr1 部署nftAuction拍买合约
------------ 3、在 addr1 部署喂价辅助测试合约
------------ 4、在 addr1 部署ERC20辅助测试合约
------------ 4.1、addr2和addr3 铸造ttk代币
addr2 的 TTK 代币余额为: 1000.0
addr3 的 TTK 代币余额为: 1000.0
------------ 5、addr1 创建拍卖
addr1 的 NFT 余额为: 2
------------ tokenId: 0 的地址为: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
------------ addr1 的地址为: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
------------ 5.1、设置喂价合约
------------ 5.2、授权拍卖合约转移 NFT
------------ 5.3、创建拍卖
------------ 5.3.1、创建拍卖之后的状态
Auction ID: 0, Seller: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266, Duration: 600s, Start Price: $1000000000000000000, Start Time: 2026/2/18 20:24:55, Ended: false, Highest Bidder: 0x0000000000000000000000000000000000000000, Highest Bid: 0, NFT Contract: 0x68B1D87F95878fE05B998F19b66F4baba5De1aed, Token ID: 0, Payment Token: 0x4ed7c70F96B99c776995fB64377f0d4aB3B0e1C1
addr1 的 NFT 余额为: 1
------------ tokenId: 0 的地址为: 0x3Aa5ebB10DC797CAC828524e59A333d0A371443c
------------ 拍卖合约 的地址为: 0x3Aa5ebB10DC797CAC828524e59A333d0A371443c
------------ 6、等待拍卖结束
Auction ID: 0, Seller: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266, Duration: 600s, Start Price: $1000000000000000000, Start Time: 2026/2/18 20:24:55, Ended: true, Highest Bidder: 0x0000000000000000000000000000000000000000, Highest Bid: 0, NFT Contract: 0x68B1D87F95878fE05B998F19b66F4baba5De1aed, Token ID: 0, Payment Token: 0x4ed7c70F96B99c776995fB64377f0d4aB3B0e1C1
addr1 的 NFT 余额为: 2
------------ tokenId: 0 的地址为: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
------------ addr1 的地址为: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
------------ 拍卖合约 的地址为: 0x3Aa5ebB10DC797CAC828524e59A333d0A371443c
    ✔ 流拍场景测试 (156ms)


  3 passing (4s)

-----------------------|----------|----------|----------|----------|----------------|
File                   |  % Stmts | % Branch |  % Funcs |  % Lines |Uncovered Lines |
-----------------------|----------|----------|----------|----------|----------------|
 contracts\            |       92 |    61.11 |     87.5 |    93.44 |                |
  NftAuction.sol       |    95.24 |    61.76 |      100 |    96.15 |        181,214 |
  NftAuctionV2.sol     |      100 |      100 |      100 |      100 |                |
  NftContract.sol      |    71.43 |       50 |       60 |       75 |          31,36 |
 contracts\test\       |    66.67 |      100 |    66.67 |       60 |                |
  MockERC20.sol        |      100 |      100 |      100 |      100 |                |
  MockV3Aggregator.sol |       50 |      100 |       50 |    52.94 |... 49,50,51,56 |
-----------------------|----------|----------|----------|----------|----------------|
All files              |    89.29 |    61.11 |       80 |    85.19 |                |
-----------------------|----------|----------|----------|----------|----------------|

> Istanbul reports written to ./coverage/ and ./coverage.json
```

### 4、部署日志

```txt
npx hardhat deploy --network sepolia
Target network: sepolia
[dotenv@17.2.4] injecting env (2) from .env.sepolia -- tip: 🔄 add secrets lifecycle management: https://dotenvx.com/ops
[dotenv] injecting env from .env.sepolia
当前配置文件所在目录: D:\code\hardhatcode\hardhat2-nft-auction-v1
Nothing to compile
No need to generate any newer typings.
Deploying NftAuction on sepolia with deployer: 0xA3b01b1076A534B94e59C8961c6B6C1624788231
deploying "NftAuction" (tx: 0x17ee5d964727674ee7d60182399064b5f958dda61016afd82cff7e559055a629)...: deployed at 0xdED9fE08a1d0976c0f9A4dCFC895b1Fe0d1aF03C with 2840491 gas
nftAuction deployed at: 0xdED9fE08a1d0976c0f9A4dCFC895b1Fe0d1aF03C
NftAuction initialized successfully.
Deploying NftAuction on sepolia with deployer: 0xA3b01b1076A534B94e59C8961c6B6C1624788231
deploying "NftContract" (tx: 0xa8e6f3398a465ff9c4779057bb9423244d6a5d70104c256995fe9ff2574fa3e3)...: deployed at 0x5bE151D6491A38440E45E4D60D5C805c2F0057dA with 2153103 gas
✅ NFT deployed at: 0x5bE151D6491A38440E45E4D60D5C805c2F0057dA

```
