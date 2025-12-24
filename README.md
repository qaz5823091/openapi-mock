# OpenAPI Mock Generator

從 OpenAPI/Swagger schema 產生 mock 資料，用於前端 model 測試。

## 安裝

```bash
cd fake-data-generator
npm install
```

## 使用方式

### 方法一：npm scripts（本地開發）

```bash
# 產生 Response Model mocks（用於 model 測試）
npm run mock          # 輸出到 ../mock-responses.json

# 產生按 route 分組的 mocks
npm run mock:routes   # 輸出到 ../mock-routes.json

# 產生所有 model 的 mocks
npm run mock:all      # 輸出到 ../mock-all.json
```

### 方法二：CLI 直接執行

```bash
# 基本用法
node bin/cli.js <schema.json> [output.json] -m <mode>

# 範例
node bin/cli.js ../api_docs.json ../mock-responses.json -m models
node bin/cli.js ../api_docs.json ../mock-routes.json -m routes
node bin/cli.js ../api_docs.json ../mock-all.json -m all
```

### 方法三：全域安裝

```bash
# 全域安裝
npm link
# 或
npm install -g .

# 使用
openapi-mock <schema.json> [output.json] -m <mode>
openapi-mock api_docs.json output.json -m models
```

## CLI 參數

| 參數 | 說明 | 預設值 |
|------|------|--------|
| `schema` | OpenAPI/Swagger schema 檔案路徑 (必填) | - |
| `output` | 輸出檔案路徑 | `mock-responses.json` |
| `-m, --mode` | 生成模式: `models`, `routes`, `all` | `models` |
| `-q, --quiet` | 不顯示範例輸出 | `false` |
| `-V, --version` | 顯示版本號 | - |
| `-h, --help` | 顯示說明 | - |

## 生成模式

- **models**: 只產生名稱包含 `response` 或 `resp` 的 model mocks
- **routes**: 按 API route 分組產生 mocks（包含路由資訊）
- **all**: 產生所有 model 的 mocks

## 輸出格式

所有輸出都會包含標準的 `api_meta` + `data` 結構：

```json
{
  "model.Name": {
    "api_meta": {
      "success": true,
      "code": 0,
      "msg": "OK",
      "trace": { ... }
    },
    "data": { ... }
  }
}
```