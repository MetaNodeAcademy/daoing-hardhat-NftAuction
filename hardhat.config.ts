import { HardhatUserConfig, task } from 'hardhat/config'
import 'hardhat-deploy'
import '@nomicfoundation/hardhat-toolbox'
import '@openzeppelin/hardhat-upgrades'
import 'hardhat-coverage'
import 'hardhat-gas-reporter'
import dotenv from 'dotenv'
import path from 'path'

// Helper function to load env file based on network
function loadEnvFile(networkName?: string): void {
  const ENV_FILE = networkName ? `.env.${networkName}` : '.env.local'
  const envPath = path.resolve(__dirname, ENV_FILE)
  const result = dotenv.config({ path: envPath })
  
  if (result.error) {
    console.warn(`未找到环境文件: ${ENV_FILE}，使用系统环境变量`)
  } else {
    console.log(`[dotenv] injecting env from ${ENV_FILE}`)
  }
}

// Load environment variables based on HARDHAT_NETWORK or process.argv
let targetNetwork: string | undefined = process.env.HARDHAT_NETWORK

// Parse network from command line arguments
const networkIndex = process.argv.indexOf('--network')
if (networkIndex !== -1 && networkIndex + 1 < process.argv.length) {
  targetNetwork = process.argv[networkIndex + 1]
}

console.log('Target network:', targetNetwork)
loadEnvFile(targetNetwork)

// __dirname 是 Node.js 中的一个全局变量
console.log('当前配置文件所在目录:', __dirname)

// 构建 networks 配置
const networks: any = {
  // 没有指定 --network 时，Hardhat 默认使用 hardhat 网络！
  // 默认使用 10 个预设账户（每个有 100 ETH）
  // 运行在内存中
  hardhat: {},

  // 提供了模拟网络环境
  // 会保存账户信息，下次运行时使用
  localhost: {
    // npx hardhat node 本地账户的网络地址
    url: 'http://127.0.0.1:8545',
  },
}

// 只有在提供了 SEPOLIA_RPC_URL 环境变量时才添加 sepolia 网络配置
if (process.env.SEPOLIA_RPC_URL && process.env.SEPOLIA_RPC_URL.trim() !== '') {
  networks.sepolia = {
    url: process.env.SEPOLIA_RPC_URL,
    accounts: process.env.SEPOLIA_PRIVATE_KEY ? [process.env.SEPOLIA_PRIVATE_KEY] : [],
  }
}

// 如果目标网络是 sepolia 但没有配置环境变量，给出提示
if (targetNetwork === 'sepolia' && (!process.env.SEPOLIA_RPC_URL || process.env.SEPOLIA_RPC_URL.trim() === '')) {
  console.warn('警告: sepolia 网络需要配置 SEPOLIA_RPC_URL 环境变量')
  console.warn('请创建 .env.sepolia 文件并添加以下内容:')
  console.warn('SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_INFURA_PROJECT_ID')
  console.warn('SEPOLIA_PRIVATE_KEY=your_private_key_here')
}

const config: HardhatUserConfig = {
  solidity: '0.8.28',
  networks,
  // 指定部署脚本目录和默认账户
  namedAccounts: {
    deployer: {
      default: 0, // 默认使用第一个账户（Hardhat 内置或私钥）
      sepolia: 0, // Sepolia 上也用第一个私钥
    },
    // 可以添加更多命名账户，如：tokenOwner、admin 等
  },
}

export default config