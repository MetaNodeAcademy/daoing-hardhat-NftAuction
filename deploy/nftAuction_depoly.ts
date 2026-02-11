import { DeployFunction } from 'hardhat-deploy/types'
import { HardhatRuntimeEnvironment } from 'hardhat/types'

const deployNftAuction: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployments, getNamedAccounts, network } = hre
  const { deploy } = deployments
  const { deployer } = await getNamedAccounts()

  console.log(`Deploying NftAuction on ${network.name} with deployer: ${deployer}`)

  const nftAuction = await deploy('NftAuction', {
    from: deployer,
    args: [], // 构造函数的参数
    log: true, // 打印部署日志（gas 费用等）
    waitConfirmations: network.config.chainId === 11155111 ? 3 : 1, // Sepolia 需要确认
  })

  console.log('nftAuction deployed at:', nftAuction.address)

  // 修正 4: 部署后立即初始化
  const auctionInstance = await hre.ethers.getContractAt('NftAuction', nftAuction.address)
  try {
    // 注意: initialize() 是一个交易，需要由 deployer 调用
    // 如果 initialize 函数本身不接受参数，则不需要 {from: deployer}
    // 但为了明确指定发送者，带上也无妨
    const tx = await auctionInstance.initialize({ from: deployer })
    await tx.wait() // 等待交易确认
    console.log('NftAuction initialized successfully.')
  } catch (error: any) {
    if (error.message.includes('Initializable: contract is already initialized')) {
      console.log('NftAuction was already initialized.')
    } else {
      console.error('Initialization error:', error)
      throw error
    }
  }
}

export default deployNftAuction

deployNftAuction.tags = ['nftAuction']
deployNftAuction.id = 'nftAuction' // 确保唯一 ID，避免重复部署
