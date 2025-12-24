import { faker } from '@faker-js/faker';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * OpenAPI Fake Data Generator
 * 讀取 OpenAPI/Swagger schema 並為每個 model 產生假資料
 */
class OpenAPIFakeDataGenerator {
  constructor(schemaPath) {
    this.schema = JSON.parse(fs.readFileSync(schemaPath, 'utf-8'));
    this.definitions = this.schema.definitions || this.schema.components?.schemas || {};
    this.paths = this.schema.paths || {};
    this.resolvedRefs = new Map(); // 用於處理循環引用
    this.maxDepth = 5; // 最大遞迴深度，防止無限循環
  }

  /**
   * 解析 $ref 引用
   */
  resolveRef(ref) {
    if (!ref) return null;
    
    // 支援 #/definitions/xxx 和 #/components/schemas/xxx 格式
    const refPath = ref.replace('#/definitions/', '').replace('#/components/schemas/', '');
    return this.definitions[refPath];
  }

  /**
   * 取得 $ref 的名稱
   */
  getRefName(ref) {
    if (!ref) return null;
    return ref.replace('#/definitions/', '').replace('#/components/schemas/', '');
  }

  /**
   * 產生標準的 api_meta
   */
  generateApiMeta(success = true) {
    return {
      success,
      code: success ? 0 : faker.number.int({ min: 400, max: 500 }),
      msg: success ? "OK" : faker.lorem.words(3),
      trace: {
        countrycode: "TW",
        elapsed_time: String(faker.number.int({ min: 1000, max: 10000000 })),
        locale: "zh_tw",
        logid: faker.string.hexadecimal({ length: 16, prefix: '' }).toLowerCase(),
        spanid: faker.string.hexadecimal({ length: 16, prefix: '' }).toLowerCase(),
        src_method: "func1",
        timezone: "Asia/Taipei",
        traceid: faker.string.hexadecimal({ length: 32, prefix: '' }).toLowerCase(),
        website: "T"
      }
    };
  }

  /**
   * 根據 schema 類型產生假資料
   */
  generateFakeData(schema, depth = 0, propertyName = '') {
    if (!schema || depth > this.maxDepth) {
      return null;
    }

    // 處理 $ref 引用
    if (schema.$ref) {
      const refKey = schema.$ref;
      
      // 檢查循環引用
      if (this.resolvedRefs.has(refKey) && depth > 2) {
        return null;
      }
      this.resolvedRefs.set(refKey, true);
      
      const resolved = this.resolveRef(refKey);
      const result = this.generateFakeData(resolved, depth + 1, propertyName);
      
      this.resolvedRefs.delete(refKey);
      return result;
    }

    // 處理 allOf
    if (schema.allOf) {
      let merged = {};
      for (const subSchema of schema.allOf) {
        if (subSchema) {
          const data = this.generateFakeData(subSchema, depth + 1, propertyName);
          if (data && typeof data === 'object' && !Array.isArray(data)) {
            merged = { ...merged, ...data };
          } else if (data !== null) {
            return data;
          }
        }
      }
      return Object.keys(merged).length > 0 ? merged : null;
    }

    // 處理 oneOf / anyOf
    if (schema.oneOf || schema.anyOf) {
      const choices = schema.oneOf || schema.anyOf;
      const choice = choices[0]; // 選擇第一個選項
      return this.generateFakeData(choice, depth + 1, propertyName);
    }

    // 根據類型產生資料
    const type = schema.type;
    const format = schema.format;

    // 處理 enum
    if (schema.enum && schema.enum.length > 0) {
      return faker.helpers.arrayElement(schema.enum);
    }

    switch (type) {
      case 'string':
        return this.generateString(format, propertyName, schema);
      case 'integer':
        return this.generateInteger(format, propertyName, schema);
      case 'number':
        return this.generateNumber(format, propertyName, schema);
      case 'boolean':
        return faker.datatype.boolean();
      case 'array':
        return this.generateArray(schema, depth, propertyName);
      case 'object':
        return this.generateObject(schema, depth);
      default:
        // 如果沒有 type 但有 properties，視為 object
        if (schema.properties) {
          return this.generateObject(schema, depth);
        }
        return null;
    }
  }

  /**
   * 產生字串假資料
   */
  generateString(format, propertyName, schema) {
    const nameLower = propertyName.toLowerCase();

    // 根據 format 產生
    switch (format) {
      case 'date-time':
        return faker.date.recent().toISOString();
      case 'date':
        return faker.date.recent().toISOString().split('T')[0];
      case 'time':
        return faker.date.recent().toISOString().split('T')[1].split('.')[0];
      case 'email':
        return faker.internet.email();
      case 'uri':
      case 'url':
        return faker.internet.url();
      case 'uuid':
        return faker.string.uuid();
      case 'hostname':
        return faker.internet.domainName();
      case 'ipv4':
        return faker.internet.ipv4();
      case 'ipv6':
        return faker.internet.ipv6();
      case 'byte':
        return Buffer.from(faker.string.alphanumeric(20)).toString('base64');
      case 'binary':
        return faker.string.alphanumeric(20);
    }

    // 根據屬性名稱智能產生
    if (nameLower.includes('email')) return faker.internet.email();
    if (nameLower.includes('phone') || nameLower.includes('mobile') || nameLower.includes('tel')) {
      return faker.phone.number();
    }
    if (nameLower.includes('url') || nameLower.includes('link') || nameLower.includes('image') || nameLower.includes('avatar') || nameLower.includes('cover') || nameLower.includes('photo')) {
      return faker.image.url();
    }
    if (nameLower.includes('name') && nameLower.includes('user')) return faker.internet.username();
    if (nameLower.includes('first_name') || nameLower.includes('firstname')) return faker.person.firstName();
    if (nameLower.includes('last_name') || nameLower.includes('lastname')) return faker.person.lastName();
    if (nameLower.includes('name')) return faker.person.fullName();
    if (nameLower.includes('address') || nameLower.includes('street')) return faker.location.streetAddress();
    if (nameLower.includes('city')) return faker.location.city();
    if (nameLower.includes('country') && nameLower.includes('code')) return faker.location.countryCode();
    if (nameLower.includes('country')) return faker.location.country();
    if (nameLower.includes('zip') || nameLower.includes('postal')) return faker.location.zipCode();
    if (nameLower.includes('description') || nameLower.includes('content') || nameLower.includes('bio') || nameLower.includes('introduction')) {
      return faker.lorem.paragraph();
    }
    if (nameLower.includes('title') || nameLower.includes('subject')) return faker.lorem.sentence();
    if (nameLower.includes('token') || nameLower.includes('secret') || nameLower.includes('key')) {
      return faker.string.alphanumeric(32);
    }
    if (nameLower.includes('password')) return faker.internet.password();
    if (nameLower === 'id' || nameLower.endsWith('_id')) return faker.string.uuid();
    if (nameLower.includes('ref_code') || nameLower.includes('refcode')) return faker.string.alphanumeric(7);
    if (nameLower.includes('code')) return faker.string.alphanumeric(6).toUpperCase();
    if (nameLower.includes('date') || nameLower.includes('time') || nameLower.includes('_at')) {
      return faker.date.recent().toISOString();
    }
    if (nameLower.includes('currency')) return faker.finance.currencyCode();
    if (nameLower.includes('color')) return faker.color.rgb();
    if (nameLower.includes('company')) return faker.company.name();
    if (nameLower.includes('job')) return faker.person.jobTitle();
    if (nameLower.includes('locale')) return 'zh_tw';
    if (nameLower.includes('timezone')) return 'Asia/Taipei';
    if (nameLower.includes('birthday')) return faker.date.birthdate().toISOString().split('T')[0];

    // 預設產生短字串
    return faker.lorem.words(3);
  }

  /**
   * 產生整數假資料
   */
  generateInteger(format, propertyName, schema) {
    const nameLower = propertyName.toLowerCase();
    const min = schema.minimum ?? 0;
    const max = schema.maximum ?? 1000;

    // 根據屬性名稱智能產生
    if (nameLower.includes('age')) return faker.number.int({ min: 18, max: 80 });
    if (nameLower.includes('count') || nameLower.includes('quantity') || nameLower.includes('num')) {
      return faker.number.int({ min: 0, max: 100 });
    }
    if (nameLower.includes('price') || nameLower.includes('amount') || nameLower.includes('cost') || nameLower.includes('cent')) {
      return faker.number.int({ min: 100, max: 100000 });
    }
    if (nameLower.includes('year')) return faker.number.int({ min: 2000, max: 2025 });
    if (nameLower.includes('month')) return faker.number.int({ min: 1, max: 12 });
    if (nameLower.includes('day')) return faker.number.int({ min: 1, max: 31 });
    if (nameLower.includes('hour')) return faker.number.int({ min: 0, max: 23 });
    if (nameLower.includes('minute') || nameLower.includes('second')) return faker.number.int({ min: 0, max: 59 });
    if (nameLower.includes('gender')) return faker.number.int({ min: 0, max: 2 });
    if (nameLower.includes('status') || nameLower.includes('state') || nameLower.includes('type') || nameLower.includes('level')) {
      return faker.number.int({ min: 0, max: 10 });
    }
    if (nameLower.includes('sort') || nameLower.includes('order') || nameLower.includes('index')) {
      return faker.number.int({ min: 0, max: 100 });
    }
    if (nameLower.includes('page')) return faker.number.int({ min: 1, max: 10 });
    if (nameLower.includes('limit') || nameLower.includes('size')) return faker.number.int({ min: 10, max: 100 });
    if (nameLower === 'id' || nameLower.endsWith('_id')) return faker.number.int({ min: 1, max: 10000 });

    return faker.number.int({ min, max });
  }

  /**
   * 產生數字假資料
   */
  generateNumber(format, propertyName, schema) {
    const nameLower = propertyName.toLowerCase();
    const min = schema.minimum ?? 0;
    const max = schema.maximum ?? 1000;

    if (nameLower.includes('price') || nameLower.includes('amount') || nameLower.includes('cost')) {
      return parseFloat(faker.commerce.price({ min: 1, max: 1000 }));
    }
    if (nameLower.includes('lat') || nameLower.includes('latitude')) {
      return parseFloat(faker.location.latitude());
    }
    if (nameLower.includes('lng') || nameLower.includes('lon') || nameLower.includes('longitude')) {
      return parseFloat(faker.location.longitude());
    }
    if (nameLower.includes('percent') || nameLower.includes('rate') || nameLower.includes('ratio')) {
      return faker.number.float({ min: 0, max: 100, fractionDigits: 2 });
    }

    return faker.number.float({ min, max, fractionDigits: 2 });
  }

  /**
   * 產生陣列假資料
   */
  generateArray(schema, depth, propertyName) {
    if (!schema.items || depth > this.maxDepth) {
      return [];
    }

    const minItems = schema.minItems ?? 1;
    const maxItems = schema.maxItems ?? 3;
    const count = faker.number.int({ min: minItems, max: Math.min(maxItems, 3) });

    const result = [];
    for (let i = 0; i < count; i++) {
      const item = this.generateFakeData(schema.items, depth + 1, propertyName);
      if (item !== null) {
        result.push(item);
      }
    }
    return result;
  }

  /**
   * 產生物件假資料
   */
  generateObject(schema, depth) {
    if (!schema.properties || depth > this.maxDepth) {
      return {};
    }

    const result = {};
    for (const [propName, propSchema] of Object.entries(schema.properties)) {
      const value = this.generateFakeData(propSchema, depth + 1, propName);
      if (value !== null) {
        result[propName] = value;
      }
    }
    return result;
  }

  /**
   * 取得所有路由
   */
  getRoutes() {
    const routes = [];
    for (const [path, methods] of Object.entries(this.paths)) {
      for (const [method, operation] of Object.entries(methods)) {
        if (['get', 'post', 'put', 'patch', 'delete'].includes(method)) {
          routes.push({
            path,
            method: method.toUpperCase(),
            summary: operation.summary || '',
            tags: operation.tags || [],
            operationId: operation.operationId || ''
          });
        }
      }
    }
    return routes;
  }

  /**
   * 根據路由取得 response schema
   */
  getResponseSchemaForRoute(routePath, method = 'get') {
    const pathDef = this.paths[routePath];
    if (!pathDef) return null;

    const methodDef = pathDef[method.toLowerCase()];
    if (!methodDef) return null;

    const responses = methodDef.responses;
    if (!responses) return null;

    // 優先取 200 的 response
    const successResponse = responses['200'] || responses['201'] || Object.values(responses)[0];
    if (!successResponse) return null;

    return successResponse.schema || successResponse.content?.['application/json']?.schema;
  }

  /**
   * 從 response schema 中提取 data 的 schema
   */
  extractDataSchema(responseSchema) {
    if (!responseSchema) return null;

    // 如果有 $ref，解析它
    if (responseSchema.$ref) {
      const resolved = this.resolveRef(responseSchema.$ref);
      return this.extractDataSchema(resolved);
    }

    // 如果是 allOf，合併所有 schema
    if (responseSchema.allOf) {
      let merged = { properties: {} };
      for (const subSchema of responseSchema.allOf) {
        if (subSchema.$ref) {
          const resolved = this.resolveRef(subSchema.$ref);
          if (resolved?.properties) {
            merged.properties = { ...merged.properties, ...resolved.properties };
          }
        } else if (subSchema.properties) {
          merged.properties = { ...merged.properties, ...subSchema.properties };
        }
      }
      return merged;
    }

    return responseSchema;
  }

  /**
   * 根據路由產生完整的 API Response（包含 api_meta 和 data）
   */
  generateResponseForRoute(routePath, method = 'get') {
    const responseSchema = this.getResponseSchemaForRoute(routePath, method);
    
    if (!responseSchema) {
      // 找不到 schema，返回基本的成功回應
      return {
        api_meta: this.generateApiMeta(true),
        data: null
      };
    }

    // 提取完整的 response schema
    const fullSchema = this.extractDataSchema(responseSchema);
    
    // 檢查是否有 data 欄位
    if (fullSchema?.properties?.data) {
      const dataSchema = fullSchema.properties.data;
      this.resolvedRefs.clear();
      
      return {
        api_meta: this.generateApiMeta(true),
        data: this.generateFakeData(dataSchema, 0, 'data')
      };
    }

    // 如果沒有標準的 api_meta + data 結構，直接產生整個 response
    this.resolvedRefs.clear();
    const fullResponse = this.generateFakeData(responseSchema, 0, '');
    
    // 如果產生的資料有 api_meta，替換成標準格式
    if (fullResponse && typeof fullResponse === 'object') {
      if ('api_meta' in fullResponse) {
        fullResponse.api_meta = this.generateApiMeta(true);
      }
    }
    
    return fullResponse;
  }

  /**
   * 根據 URL 解析路由（支援 URL 格式）
   */
  parseRouteFromUrl(url) {
    try {
      const urlObj = new URL(url);
      return urlObj.pathname;
    } catch {
      // 如果不是完整 URL，當作路徑處理
      return url;
    }
  }

  /**
   * 匹配路由（支援路徑參數如 {id}）
   */
  matchRoute(inputPath) {
    // 直接匹配
    if (this.paths[inputPath]) {
      return inputPath;
    }

    // 嘗試匹配帶參數的路由
    const inputParts = inputPath.split('/').filter(Boolean);
    
    for (const routePath of Object.keys(this.paths)) {
      const routeParts = routePath.split('/').filter(Boolean);
      
      if (inputParts.length !== routeParts.length) continue;
      
      let match = true;
      for (let i = 0; i < routeParts.length; i++) {
        const routePart = routeParts[i];
        const inputPart = inputParts[i];
        
        // 如果是參數（{xxx} 或 :xxx），視為匹配
        if (routePart.startsWith('{') || routePart.startsWith(':')) {
          continue;
        }
        
        if (routePart !== inputPart) {
          match = false;
          break;
        }
      }
      
      if (match) {
        return routePath;
      }
    }
    
    return null;
  }

  /**
   * 為所有 definitions 產生假資料
   */
  generateAllFakeData() {
    const result = {};
    
    for (const [name, schema] of Object.entries(this.definitions)) {
      this.resolvedRefs.clear();
      try {
        result[name] = this.generateFakeData(schema, 0, name);
      } catch (error) {
        console.warn(`Warning: Failed to generate fake data for ${name}:`, error.message);
        result[name] = null;
      }
    }
    
    return result;
  }

  /**
   * 為指定的 definition 產生假資料
   */
  generateFakeDataForModel(modelName) {
    const schema = this.definitions[modelName];
    if (!schema) {
      throw new Error(`Model "${modelName}" not found in definitions`);
    }
    
    this.resolvedRefs.clear();
    return this.generateFakeData(schema, 0, modelName);
  }

  /**
   * 取得所有 model 名稱
   */
  getModelNames() {
    return Object.keys(this.definitions);
  }
}

/**
 * 主程式
 */
async function main() {
  const args = process.argv.slice(2);
  
  const schemaPath = args[0] || path.join(__dirname, '..', 'api_docs.json');
  const outputPath = args[1] || path.join(__dirname, 'fake-data.json');
  const target = args[2]; // model 名稱或 route 路徑
  const method = args[3] || 'get'; // HTTP method
  
  console.log(`📖 Reading OpenAPI schema from: ${schemaPath}`);
  
  if (!fs.existsSync(schemaPath)) {
    console.error(`❌ Schema file not found: ${schemaPath}`);
    process.exit(1);
  }
  
  const generator = new OpenAPIFakeDataGenerator(schemaPath);
  
  let fakeData;
  
  if (target) {
    // 檢查是否是路由格式（包含 / 或是 URL）
    if (target.includes('/')) {
      const routePath = generator.parseRouteFromUrl(target);
      const matchedRoute = generator.matchRoute(routePath);
      
      if (matchedRoute) {
        console.log(`🎯 Generating response for route: ${matchedRoute} [${method.toUpperCase()}]`);
        fakeData = generator.generateResponseForRoute(matchedRoute, method);
      } else {
        console.error(`❌ Route not found: ${routePath}`);
        console.log(`\n📋 Available routes:`);
        const routes = generator.getRoutes().slice(0, 20);
        routes.forEach(r => {
          console.log(`   ${r.method.padEnd(6)} ${r.path}`);
        });
        if (generator.getRoutes().length > 20) {
          console.log(`   ... and ${generator.getRoutes().length - 20} more`);
        }
        process.exit(1);
      }
    } else {
      // 當作 model 名稱
      console.log(`🎯 Generating fake data for model: ${target}`);
      fakeData = generator.generateFakeDataForModel(target);
    }
  } else {
    // 產生所有 model 的假資料
    const modelNames = generator.getModelNames();
    console.log(`📋 Found ${modelNames.length} model definitions`);
    console.log(`🔄 Generating fake data for all models...`);
    fakeData = generator.generateAllFakeData();
  }
  
  // 寫入檔案
  fs.writeFileSync(outputPath, JSON.stringify(fakeData, null, 2), 'utf-8');
  console.log(`✅ Fake data generated successfully!`);
  console.log(`📁 Output file: ${outputPath}`);
  
  // 顯示結果
  console.log(`\n📝 Output:`);
  console.log(JSON.stringify(fakeData, null, 2));
}

// 導出類別供其他模組使用
export { OpenAPIFakeDataGenerator };

// 執行主程式
main().catch(console.error);
