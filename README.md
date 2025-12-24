cd fake-data-generator

# 產生 Response Model mocks（用於 model 測試）
npm run mock          # 輸出到 ../mock-responses.json

# 產生按 route 分組的 mocks
npm run mock:routes   # 輸出到 ../mock-routes.json

# 產生所有 model 的 mocks
npm run mock:all      # 輸出到 ../mock-all.json