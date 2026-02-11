import { DeployFunction } from 'hardhat-deploy/types'
import { HardhatRuntimeEnvironment } from 'hardhat/types'

const deployNft: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployments, getNamedAccounts, network } = hre
  const { deploy } = deployments
  const { deployer } = await getNamedAccounts()

  console.log(`Deploying NftAuction on ${network.name} with deployer: ${deployer}`)

  const Nft = await deploy('NftContract', {
    from: deployer,
    args: ['SP', 'SP'], // 构造函数的参数
    log: true, // 打印部署日志（gas 费用等）
    waitConfirmations: network.config.chainId === 11155111 ? 3 : 1, // Sepolia 需要确认
  })

  console.log('✅ NFT deployed at:', Nft.address)
}

export default deployNft

deployNft.tags = ['NFT']
deployNft.id = 'NFT' // 确保唯一 ID，避免重复部署
