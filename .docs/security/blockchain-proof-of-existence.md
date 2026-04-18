# 區塊鏈存證 (Blockchain Proof of Existence) 實作指南

## 概述

本文件說明如何在安寧照護 LINE Bot 專案中實作區塊鏈存證功能，用於確保遺言資料的完整性與不可篡改性。

## 技術概念

### 什麼是區塊鏈存證？

區塊鏈存證（Proof of Existence）是一種將資料的雜湊值（Hash）存入區塊鏈的技術，用於證明：
1. **資料存在**: 證明資料在特定時間點存在
2. **資料完整性**: 證明資料未被篡改
3. **不可否認性**: 提供不可否認的證據

### 為什麼使用區塊鏈存證？

- ✅ **不可篡改**: 區塊鏈的不可篡改特性確保存證記錄無法被修改
- ✅ **去中心化**: 不依賴單一機構，降低單點故障風險
- ✅ **時間戳記**: 區塊鏈提供不可否認的時間戳記
- ✅ **公開驗證**: 任何人都可以驗證存證記錄

### 存證流程

```
1. 計算資料 Hash (SHA-256)
   ↓
2. 將 Hash 與元資料打包
   ↓
3. 提交到區塊鏈（智能合約或交易）
   ↓
4. 等待區塊確認
   ↓
5. 儲存交易 ID 與區塊資訊
   ↓
6. 提供驗證 API
```

## 實作方案

### 方案選擇

#### 1. Ethereum / Polygon (推薦用於生產環境)

**優點:**
- 成熟的生態系統
- 廣泛使用的智能合約標準
- 豐富的開發工具

**缺點:**
- 需要 Gas 費用（Polygon 較便宜）
- 交易確認時間較長（數秒到數分鐘）

**適用場景:** 生產環境，需要高可信度

#### 2. 專用存證服務 (推薦用於開發/測試)

**優點:**
- 無需 Gas 費用
- 快速確認
- 簡單的 API 介面

**缺點:**
- 依賴第三方服務
- 可信度較低

**適用場景:** 開發/測試環境，成本考量

#### 3. 本地區塊鏈 (僅用於開發)

**優點:**
- 完全免費
- 快速開發與測試

**缺點:**
- 不適用於生產環境

**適用場景:** 本地開發與測試

### Hash 計算

使用 SHA-256 演算法計算遺言檔案的 Hash 值：

```javascript
import crypto from 'crypto';
import { readFileSync } from 'fs';

/**
 * 計算檔案的 SHA-256 Hash 值
 * @param {string} filePath - 檔案路徑
 * @returns {Promise<string>} Hex 編碼的 Hash 值
 */
export async function calculateFileHash(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = require('fs').createReadStream(filePath);
    
    stream.on('data', (data) => {
      hash.update(data);
    });
    
    stream.on('end', () => {
      const hashValue = hash.digest('hex');
      resolve(hashValue);
    });
    
    stream.on('error', (error) => {
      reject(error);
    });
  });
}

/**
 * 計算字串的 SHA-256 Hash 值
 * @param {string} data - 要計算 Hash 的資料
 * @returns {string} Hex 編碼的 Hash 值
 */
export function calculateStringHash(data) {
  return crypto.createHash('sha256').update(data, 'utf8').digest('hex');
}

/**
 * 計算遺言存證資料的 Hash 值
 * @param {Object} legacyData - 遺言資料
 * @returns {string} Hex 編碼的 Hash 值
 */
export function calculateLegacyHash(legacyData) {
  // 組合存證資料（不包含敏感資訊）
  const proofData = {
    legacyId: legacyData.id,
    fileHash: legacyData.fileHash,
    timestamp: legacyData.createdAt,
    patientIdHash: crypto.createHash('sha256').update(legacyData.patientId).digest('hex'), // 去識別化
  };
  
  // 轉換為 JSON 字串（確保排序一致）
  const jsonString = JSON.stringify(proofData, Object.keys(proofData).sort());
  
  return calculateStringHash(jsonString);
}
```

### Ethereum / Polygon 實作

使用 `ethers.js` 或 `web3.js` 與區塊鏈互動：

```javascript
import { ethers } from 'ethers';

/**
 * 提交 Hash 到 Ethereum/Polygon
 * @param {string} hashValue - SHA-256 Hash 值
 * @param {Object} config - 區塊鏈配置
 * @returns {Promise<Object>} 交易資訊
 */
export async function submitToBlockchain(hashValue, config) {
  const {
    rpcUrl,
    privateKey,
    contractAddress,
    contractABI,
  } = config;
  
  // 連接到區塊鏈
  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const wallet = new ethers.Wallet(privateKey, provider);
  
  // 連接到智能合約
  const contract = new ethers.Contract(contractAddress, contractABI, wallet);
  
  // 提交 Hash 到智能合約
  const tx = await contract.storeProof(hashValue, {
    gasLimit: 100000, // 根據實際需求調整
  });
  
  // 等待交易確認
  const receipt = await tx.wait();
  
  return {
    transactionHash: receipt.hash,
    blockNumber: receipt.blockNumber,
    blockHash: receipt.blockHash,
    gasUsed: receipt.gasUsed.toString(),
  };
}

/**
 * 從區塊鏈查詢存證記錄
 * @param {string} hashValue - SHA-256 Hash 值
 * @param {Object} config - 區塊鏈配置
 * @returns {Promise<Object>} 存證記錄
 */
export async function queryBlockchainProof(hashValue, config) {
  const {
    rpcUrl,
    contractAddress,
    contractABI,
  } = config;
  
  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const contract = new ethers.Contract(contractAddress, contractABI, provider);
  
  // 查詢智能合約
  const proof = await contract.getProof(hashValue);
  
  return {
    exists: proof.exists,
    timestamp: proof.timestamp,
    blockNumber: proof.blockNumber,
  };
}
```

### 智能合約範例 (Solidity)

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract ProofOfExistence {
    struct Proof {
        bool exists;
        uint256 timestamp;
        uint256 blockNumber;
    }
    
    mapping(bytes32 => Proof) public proofs;
    
    event ProofStored(bytes32 indexed hash, uint256 timestamp);
    
    /**
     * 儲存 Hash 值
     * @param hashValue - SHA-256 Hash 值（32 bytes）
     */
    function storeProof(bytes32 hashValue) public {
        require(!proofs[hashValue].exists, "Proof already exists");
        
        proofs[hashValue] = Proof({
            exists: true,
            timestamp: block.timestamp,
            blockNumber: block.number
        });
        
        emit ProofStored(hashValue, block.timestamp);
    }
    
    /**
     * 查詢 Hash 值是否存在
     * @param hashValue - SHA-256 Hash 值
     * @return Proof - 存證記錄
     */
    function getProof(bytes32 hashValue) public view returns (Proof memory) {
        return proofs[hashValue];
    }
    
    /**
     * 驗證 Hash 值是否存在
     * @param hashValue - SHA-256 Hash 值
     * @return bool - 是否存在
     */
    function verifyProof(bytes32 hashValue) public view returns (bool) {
        return proofs[hashValue].exists;
    }
}
```

### 專用存證服務實作

使用第三方存證服務 API：

```javascript
/**
 * 提交 Hash 到專用存證服務
 * @param {string} hashValue - SHA-256 Hash 值
 * @param {Object} metadata - 元資料
 * @param {string} apiKey - API 金鑰
 * @returns {Promise<Object>} 存證記錄
 */
export async function submitToProofService(hashValue, metadata, apiKey) {
  const response = await fetch('https://api.proofservice.com/v1/proofs', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      hash: hashValue,
      metadata: metadata,
      timestamp: new Date().toISOString(),
    }),
  });
  
  if (!response.ok) {
    throw new Error(`Proof service error: ${response.statusText}`);
  }
  
  const data = await response.json();
  
  return {
    proofId: data.id,
    transactionId: data.transactionId,
    status: data.status,
    createdAt: data.createdAt,
  };
}

/**
 * 從專用存證服務查詢存證記錄
 * @param {string} hashValue - SHA-256 Hash 值
 * @param {string} apiKey - API 金鑰
 * @returns {Promise<Object>} 存證記錄
 */
export async function queryProofService(hashValue, apiKey) {
  const response = await fetch(`https://api.proofservice.com/v1/proofs/${hashValue}`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
    },
  });
  
  if (!response.ok) {
    if (response.status === 404) {
      return { exists: false };
    }
    throw new Error(`Proof service error: ${response.statusText}`);
  }
  
  const data = await response.json();
  
  return {
    exists: true,
    proofId: data.id,
    transactionId: data.transactionId,
    timestamp: data.timestamp,
    status: data.status,
  };
}
```

## 完整性驗證

### 驗證流程

```javascript
/**
 * 驗證遺言完整性
 * @param {string} legacyId - 遺言 ID
 * @param {string} currentFileHash - 當前檔案 Hash 值
 * @returns {Promise<Object>} 驗證結果
 */
export async function verifyLegacyIntegrity(legacyId, currentFileHash) {
  // 1. 從資料庫取得存證記錄
  const proof = await getBlockchainProof(legacyId);
  
  if (!proof) {
    return {
      isValid: false,
      reason: 'No proof found',
    };
  }
  
  // 2. 從區塊鏈查詢存證記錄
  const blockchainProof = await queryBlockchainProof(proof.hashValue, config);
  
  if (!blockchainProof.exists) {
    return {
      isValid: false,
      reason: 'Proof not found on blockchain',
    };
  }
  
  // 3. 比較當前 Hash 與區塊鏈 Hash
  const hashMatch = currentFileHash === proof.hashValue;
  
  return {
    isValid: hashMatch,
    currentHash: currentFileHash,
    blockchainHash: proof.hashValue,
    match: hashMatch,
    timestamp: blockchainProof.timestamp,
    blockNumber: blockchainProof.blockNumber,
    transactionId: proof.transactionId,
  };
}
```

## 安全最佳實踐

### 1. Hash 計算

- ✅ **使用 SHA-256**: 使用業界標準的 SHA-256 演算法
- ✅ **一致性**: 確保 Hash 計算方式一致（檔案編碼、排序等）
- ✅ **去識別化**: 存證資料不包含個人識別資訊

### 2. 區塊鏈互動

- ✅ **私鑰保護**: 私鑰必須加密儲存，絕不寫入程式碼
- ✅ **Gas 費用管理**: 監控 Gas 費用，設定合理的 Gas Limit
- ✅ **交易確認**: 等待足夠的區塊確認（建議 3-6 個區塊）
- ✅ **錯誤處理**: 實作完善的錯誤處理與重試機制

### 3. 資料儲存

- ✅ **交易 ID**: 儲存交易 ID 與區塊資訊
- ✅ **狀態追蹤**: 追蹤存證狀態（pending, confirmed, failed）
- ✅ **備份機制**: 建立存證記錄的備份機制

### 4. 驗證流程

- ✅ **自動驗證**: 定期自動驗證存證記錄
- ✅ **手動驗證**: 提供手動驗證 API
- ✅ **驗證報告**: 提供清楚的驗證報告

## 成本考量

### Ethereum 主網

- **Gas 費用**: 約 $5-50 USD（視網路擁塞程度）
- **確認時間**: 約 15 秒 - 5 分鐘

### Polygon

- **Gas 費用**: 約 $0.001-0.01 USD
- **確認時間**: 約 2-5 秒

### 專用存證服務

- **費用**: 通常為訂閱制或按次計費
- **確認時間**: 即時到數秒

## 測試

### 單元測試範例

```javascript
import { describe, it, expect } from 'vitest';
import { calculateFileHash, calculateStringHash, verifyLegacyIntegrity } from './blockchainService';

describe('Blockchain Service', () => {
  it('should calculate correct SHA-256 hash', () => {
    const data = 'test data';
    const hash = calculateStringHash(data);
    expect(hash).toBe('916f0027a575074ce72a331777c3478d6513f786a591bd892da1a577bf2335f9');
  });

  it('should verify legacy integrity correctly', async () => {
    const legacyId = 'test-legacy-id';
    const currentHash = '916f0027a575074ce72a331777c3478d6513f786a591bd892da1a577bf2335f9';
    
    // Mock blockchain proof
    const result = await verifyLegacyIntegrity(legacyId, currentHash);
    
    expect(result.isValid).toBe(true);
    expect(result.match).toBe(true);
  });
});
```

## 參考資源

- [Ethereum Documentation](https://ethereum.org/en/developers/docs/)
- [Polygon Documentation](https://docs.polygon.technology/)
- [ethers.js Documentation](https://docs.ethers.io/)
- [SHA-256 Algorithm](https://en.wikipedia.org/wiki/SHA-2)
- [Blockchain Proof of Existence Patterns](https://ethereum.org/en/developers/docs/smart-contracts/)

## 注意事項

1. **Gas 費用**: 監控 Gas 費用，選擇合適的區塊鏈網路
2. **交易確認**: 等待足夠的區塊確認以確保交易不可逆
3. **私鑰安全**: 嚴格保護私鑰，使用硬體錢包或安全的密鑰管理服務
4. **測試環境**: 在測試網路（如 Goerli, Mumbai）上充分測試
5. **法律效力**: 確認區塊鏈存證在台灣的法律效力



