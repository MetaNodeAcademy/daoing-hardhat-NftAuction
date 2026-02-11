// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import '@chainlink/contracts/src/v0.8/shared/interfaces/AggregatorV3Interface.sol';

// 用于测试 模拟喂价格合约
contract MockV3Aggregator is AggregatorV3Interface {
  uint256 public constant override version = 0;

  // 精度
  uint8 public decimals;
  // 存储最新的价格（喂价）
  int256 public latestAnswer;
  // 存储最新价格的时间戳
  uint256 public latestTimestamp;
  // 存储最新的轮次 ID（Round ID）
  uint256 public latestRound;

  mapping(uint256 => int256) public getAnswer;
  mapping(uint256 => uint256) public getTimestamp;
  mapping(uint256 => uint256) private getStartedAt;

  // _decimals (小数位数) 和 _initialAnswer (初始价格)
  constructor(uint8 _decimals, int256 _initialAnswer) {
    decimals = _decimals;
    updateAnswer(_initialAnswer);
  }

  // 添加 description 方法以满足接口要求
  function description() external pure override returns (string memory) {
    return 'Mock Chainlink Aggregator';
  }

  // updateAnswer 是一个公共函数，允许任何人（在测试环境中）更新模拟的价格
  function updateAnswer(int256 _answer) public {
    latestAnswer = _answer;
    latestTimestamp = block.timestamp;
    latestRound++;
    getAnswer[latestRound] = _answer;
    getTimestamp[latestRound] = block.timestamp;
    getStartedAt[latestRound] = block.timestamp;
  }

  // updateRoundData 是另一个公共函数，允许更精细地控制模拟的轮次数据。
  function updateRoundData(uint80 _roundId, int256 _answer, uint256 _timestamp, uint256 _startedAt) public {
    latestAnswer = _answer;
    latestTimestamp = _timestamp;
    latestRound = _roundId;
    getAnswer[latestRound] = _answer;
    getTimestamp[latestRound] = _timestamp;
    getStartedAt[latestRound] = _startedAt;
  }

  // getRoundData 函数签名完全符合 AggregatorV3Interface 接口的要求。
  function getRoundData(uint80 _roundId) external view override returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound) {
    return (_roundId, getAnswer[_roundId], getStartedAt[_roundId], getTimestamp[_roundId], _roundId);
  }

  // latestRoundData 函数签名完全符合 AggregatorV3Interface 接口的要求。
  function latestRoundData() external view override returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound) {
    return (uint80(latestRound), getAnswer[latestRound], getStartedAt[latestRound], getTimestamp[latestRound], uint80(latestRound));
  }
}
