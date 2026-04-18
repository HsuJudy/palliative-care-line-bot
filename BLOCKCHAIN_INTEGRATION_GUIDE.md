# 區塊鏈整合指南

本文檔說明如何將系統從測試網路（testnet）整合到真實區塊鏈網路（Ethereum、Polygon等）。

## 當前狀態

目前系統使用測試網路（testnet）的 mock 實作，所有的區塊鏈操作都是模擬的。要整合真實區塊鏈，需要實作以下功能：

## 環境變數設定

在 `.env` 檔案中加入以下環境變數：

```env
# 區塊鏈網路設定
BLOCKCHAIN_NETWORK=ethereum  # 或 'polygon', 'custom'
BLOCKCHAIN_RPC_URL=https://mainnet.infura.io/v3/YOUR_PROJECT_ID
BLOCKCHAIN_CONTRACT_ADDRESS=0x...
BLOCKCHAIN_PRIVATE_KEY=your_private_key_here

# 測試網路（開發階段）
# BLOCKCHAIN_NETWORK=testnet
# BLOCKCHAIN_RPC_URL=  # 留空使用 mock
```

## 實作步驟

### 1. 安裝必要的套件

```bash
npm install ethers  # 或 web3, 取決於你選擇的庫
```

### 2. 建立智能合約

建立一個簡單的 Proof-of-Existence 智能合約，用於儲存 Hash 值：

```solidity
// contracts/ProofOfExistence.sol
pragma solidity ^0.8.0;

contract ProofOfExistence {
    struct Proof {
        bytes32 hash;
        uint256 timestamp;
        address submitter;
    }
    
    mapping(bytes32 => Proof) public proofs;
    mapping(uint256 => bytes32) public proofsByIndex;
    uint256 public proofCount;
    
    event ProofStored(bytes32 indexed hash, uint256 timestamp, address submitter);
    
    function storeProof(bytes32 hash) public returns (uint256) {
        require(proofs[hash].timestamp == 0, "Proof already exists");
        
        proofs[hash] = Proof({
            hash: hash,
            timestamp: block.timestamp,
            submitter: msg.sender
        });
        
        proofsByIndex[proofCount] = hash;
        proofCount++;
        
        emit ProofStored(hash, block.timestamp, msg.sender);
        return proofCount - 1;
    }
    
    function verifyProof(bytes32 hash) public view returns (bool, uint256) {
        Proof memory proof = proofs[hash];
        return (proof.timestamp > 0, proof.timestamp);
    }
}
```

### 3. 更新 `blockchainService.js`

修改 `src/services/blockchainService.js` 中的 `storeHashOnBlockchain` 和 `verifyHashOnBlockchain` 函數：

```javascript
import { ethers } from 'ethers';
import contractABI from '../contracts/ProofOfExistence.json'; // 編譯後的 ABI

async function storeHashOnBlockchain(hashValue, recordingId) {
  if (BLOCKCHAIN_NETWORK === 'testnet' || !BLOCKCHAIN_RPC_URL) {
    // Mock implementation for development/testing
    return {
      transactionId: `0x${crypto.randomBytes(32).toString('hex')}`,
      blockNumber: Math.floor(Math.random() * 1000000) + 1000000,
      blockHash: `0x${crypto.randomBytes(32).toString('hex')}`,
      timestamp: new Date(),
      status: 'confirmed'
    };
  }

  try {
    // 連接到區塊鏈網路
    const provider = new ethers.providers.JsonRpcProvider(BLOCKCHAIN_RPC_URL);
    const wallet = new ethers.Wallet(BLOCKCHAIN_PRIVATE_KEY, provider);
    
    // 載入智能合約
    const contract = new ethers.Contract(
      BLOCKCHAIN_CONTRACT_ADDRESS,
      contractABI,
      wallet
    );
    
    // 將 Hash 值轉換為 bytes32
    const hashBytes32 = ethers.utils.formatBytes32String(hashValue);
    
    // 發送交易
    const tx = await contract.storeProof(hashBytes32);
    
    // 等待交易確認
    const receipt = await tx.wait();
    
    return {
      transactionId: tx.hash,
      blockNumber: receipt.blockNumber,
      blockHash: receipt.blockHash,
      timestamp: new Date(),
      status: receipt.status === 1 ? 'confirmed' : 'failed'
    };
  } catch (error) {
    console.error('區塊鏈存證失敗:', error);
    throw new Error(`區塊鏈存證失敗：${error.message}`);
  }
}

async function verifyHashOnBlockchain(transactionId) {
  if (BLOCKCHAIN_NETWORK === 'testnet' || !BLOCKCHAIN_RPC_URL) {
    return {
      exists: true,
      hash: null,
      blockNumber: null,
      confirmed: true
    };
  }

  try {
    const provider = new ethers.providers.JsonRpcProvider(BLOCKCHAIN_RPC_URL);
    const contract = new ethers.Contract(
      BLOCKCHAIN_CONTRACT_ADDRESS,
      contractABI,
      provider
    );
    
    // 透過交易 ID 取得交易資訊
    const tx = await provider.getTransaction(transactionId);
    if (!tx) {
      return { exists: false, hash: null, blockNumber: null, confirmed: false };
    }
    
    // 等待交易確認
    const receipt = await provider.waitForTransaction(transactionId);
    
    // 從合約取得 Hash 值（需要解析交易 logs）
    const log = receipt.logs.find(log => 
      log.address.toLowerCase() === BLOCKCHAIN_CONTRACT_ADDRESS.toLowerCase()
    );
    
    // 解析 event data
    const iface = new ethers.utils.Interface(contractABI);
    const parsedLog = iface.parseLog(log);
    const storedHash = parsedLog.args.hash;
    
    return {
      exists: true,
      hash: storedHash,
      blockNumber: receipt.blockNumber,
      confirmed: receipt.status === 1
    };
  } catch (error) {
    console.error('區塊鏈驗證失敗:', error);
    return { exists: false, hash: null, blockNumber: null, confirmed: false };
  }
}
```

### 4. 使用第三方存證服務（替代方案）

如果不想自行部署智能合約，可以使用第三方存證服務，例如：

- **Factom** (https://www.factom.com/)
- **OriginStamp** (https://originstamp.com/)
- **Bitcoin Proof of Existence** (https://www.proofofexistence.com/)

這些服務提供 API，實作會更簡單：

```javascript
async function storeHashOnBlockchain(hashValue, recordingId) {
  const response = await fetch('https://api.originstamp.com/v3/timestamp/create', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.ORIGINSTAMP_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      hash: hashValue,
      comment: `Recording ID: ${recordingId}`
    })
  });
  
  const data = await response.json();
  
  return {
    transactionId: data.transaction_id,
    blockNumber: null,
    blockHash: null,
    timestamp: new Date(data.created_at),
    status: 'pending'
  };
}
```

## 安全考量

1. **私鑰管理**：
   - 永遠不要在程式碼中硬編碼私鑰
   - 使用環境變數或安全的密鑰管理服務（如 AWS Secrets Manager, Azure Key Vault）
   - 考慮使用硬體錢包或多重簽名

2. **Gas 費用**：
   - 區塊鏈交易需要支付 Gas 費用
   - 在主網路上，每次存證可能需要花費數美元
   - 考慮使用 Layer 2 解決方案（如 Polygon）來降低成本

3. **網路選擇**：
   - **開發/測試**：使用測試網路（Sepolia, Mumbai）
   - **生產環境**：使用主網路或 Layer 2（Polygon, Arbitrum, Optimism）

4. **錯誤處理**：
   - 實作重試機制
   - 處理網路超時
   - 處理交易失敗的情況

## 測試

在整合真實區塊鏈之前，建議：

1. 先在測試網路上測試（Sepolia for Ethereum, Mumbai for Polygon）
2. 使用少量測試交易驗證功能
3. 監控 Gas 費用和交易成功率
4. 建立監控和告警機制

## 參考資源

- [Ethers.js 文檔](https://docs.ethers.io/)
- [Web3.js 文檔](https://web3js.readthedocs.io/)
- [Solidity 文檔](https://docs.soliditylang.org/)
- [Polygon 開發者指南](https://docs.polygon.technology/)
- [Ethereum 開發者資源](https://ethereum.org/en/developers/)

