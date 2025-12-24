import { faker } from '@faker-js/faker';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * OpenAPI Mock Data Generator for Model Testing
 * 產生每個 API route 的 mock response，用於前端 model 解析測試
 */
class OpenAPIMockGenerator {
  constructor(schemaPath) {
    this.schema = JSON.parse(fs.readFileSync(schemaPath, 'utf-8'));
    this.definitions = this.schema.definitions || this.schema.components?.schemas || {};
    this.paths = this.schema.paths || {};
    this.resolvedRefs = new Map();
    this.maxDepth = 8; // 增加深度以處理巢狀物件
  }

  resolveRef(ref) {
    if (!ref) return null;
    const refPath = ref.replace('#/definitions/', '').replace('#/components/schemas/', '');
    return this.definitions[refPath];
  }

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

  generateFakeData(schema, depth = 0, propertyName = '') {
    if (!schema || depth > this.maxDepth) {
      return null;
    }

    if (schema.$ref) {
      const refKey = schema.$ref;
      // 只在深度超過 4 時才檢查循環引用
      if (this.resolvedRefs.has(refKey) && depth > 4) {
        return null;
      }
      this.resolvedRefs.set(refKey, true);
      const resolved = this.resolveRef(refKey);
      const result = this.generateFakeData(resolved, depth + 1, propertyName);
      this.resolvedRefs.delete(refKey);
      return result;
    }

    if (schema.allOf) {
      // 如果 allOf 只有一個元素，直接處理它
      if (schema.allOf.length === 1) {
        return this.generateFakeData(schema.allOf[0], depth + 1, propertyName);
      }
      
      let merged = {};
      let primitiveValue = null;
      
      for (const subSchema of schema.allOf) {
        if (subSchema) {
          const data = this.generateFakeData(subSchema, depth + 1, propertyName);
          if (data && typeof data === 'object' && !Array.isArray(data)) {
            merged = { ...merged, ...data };
          } else if (data !== null && data !== undefined) {
            // 如果是 primitive value，保存它
            primitiveValue = data;
          }
        }
      }
      
      // 優先返回合併的物件，否則返回 primitive value
      if (Object.keys(merged).length > 0) {
        return merged;
      }
      return primitiveValue;
    }

    if (schema.oneOf || schema.anyOf) {
      const choices = schema.oneOf || schema.anyOf;
      const choice = choices[0];
      return this.generateFakeData(choice, depth + 1, propertyName);
    }

    const type = schema.type;
    const format = schema.format;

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
        if (schema.properties) {
          return this.generateObject(schema, depth);
        }
        return null;
    }
  }

  generateString(format, propertyName, schema) {
    const nameLower = propertyName.toLowerCase();

    switch (format) {
      case 'date-time': return faker.date.recent().toISOString();
      case 'date': return faker.date.recent().toISOString().split('T')[0];
      case 'time': return faker.date.recent().toISOString().split('T')[1].split('.')[0];
      case 'email': return faker.internet.email();
      case 'uri': case 'url': return faker.internet.url();
      case 'uuid': return faker.string.uuid();
      case 'hostname': return faker.internet.domainName();
      case 'ipv4': return faker.internet.ipv4();
      case 'ipv6': return faker.internet.ipv6();
      case 'byte': return Buffer.from(faker.string.alphanumeric(20)).toString('base64');
      case 'binary': return faker.string.alphanumeric(20);
    }

    if (nameLower.includes('email')) return faker.internet.email();
    if (nameLower.includes('phone') || nameLower.includes('mobile') || nameLower.includes('tel')) return faker.phone.number();
    if (nameLower.includes('url') || nameLower.includes('link') || nameLower.includes('image') || nameLower.includes('avatar') || nameLower.includes('cover') || nameLower.includes('photo')) return faker.image.url();
    if (nameLower.includes('name') && nameLower.includes('user')) return faker.internet.username();
    if (nameLower.includes('first_name') || nameLower.includes('firstname')) return faker.person.firstName();
    if (nameLower.includes('last_name') || nameLower.includes('lastname')) return faker.person.lastName();
    if (nameLower.includes('name')) return faker.person.fullName();
    if (nameLower.includes('address') || nameLower.includes('street')) return faker.location.streetAddress();
    if (nameLower.includes('city')) return faker.location.city();
    if (nameLower.includes('country') && nameLower.includes('code')) return faker.location.countryCode();
    if (nameLower.includes('country')) return faker.location.country();
    if (nameLower.includes('zip') || nameLower.includes('postal')) return faker.location.zipCode();
    if (nameLower.includes('description') || nameLower.includes('content') || nameLower.includes('bio') || nameLower.includes('introduction')) return faker.lorem.paragraph();
    if (nameLower.includes('title') || nameLower.includes('subject')) return faker.lorem.sentence();
    if (nameLower.includes('token') || nameLower.includes('secret') || nameLower.includes('key')) return faker.string.alphanumeric(32);
    if (nameLower.includes('password')) return faker.internet.password();
    if (nameLower === 'id' || nameLower.endsWith('_id')) return faker.string.uuid();
    if (nameLower.includes('ref_code') || nameLower.includes('refcode')) return faker.string.alphanumeric(7);
    if (nameLower.includes('code')) return faker.string.alphanumeric(6).toUpperCase();
    if (nameLower.includes('date') || nameLower.includes('time') || nameLower.includes('_at')) return faker.date.recent().toISOString();
    if (nameLower.includes('currency')) return faker.finance.currencyCode();
    if (nameLower.includes('color')) return faker.color.rgb();
    if (nameLower.includes('company')) return faker.company.name();
    if (nameLower.includes('job')) return faker.person.jobTitle();
    if (nameLower.includes('locale')) return 'zh_tw';
    if (nameLower.includes('timezone')) return 'Asia/Taipei';
    if (nameLower.includes('birthday')) return faker.date.birthdate().toISOString().split('T')[0];
    if (nameLower.includes('order_no') || nameLower.includes('orderno')) return `ORD${faker.string.numeric(10)}`;
    if (nameLower.includes('return_no') || nameLower.includes('returnno')) return `RET${faker.string.numeric(10)}`;

    return faker.lorem.words(3);
  }

  generateInteger(format, propertyName, schema) {
    const nameLower = propertyName.toLowerCase();
    const min = schema.minimum ?? 0;
    const max = schema.maximum ?? 1000;

    if (nameLower.includes('age')) return faker.number.int({ min: 18, max: 80 });
    if (nameLower.includes('count') || nameLower.includes('quantity') || nameLower.includes('num')) return faker.number.int({ min: 0, max: 100 });
    if (nameLower.includes('price') || nameLower.includes('amount') || nameLower.includes('cost') || nameLower.includes('cent')) return faker.number.int({ min: 100, max: 100000 });
    if (nameLower.includes('year')) return faker.number.int({ min: 2000, max: 2025 });
    if (nameLower.includes('month')) return faker.number.int({ min: 1, max: 12 });
    if (nameLower.includes('day')) return faker.number.int({ min: 1, max: 31 });
    if (nameLower.includes('hour')) return faker.number.int({ min: 0, max: 23 });
    if (nameLower.includes('minute') || nameLower.includes('second')) return faker.number.int({ min: 0, max: 59 });
    if (nameLower.includes('gender')) return faker.number.int({ min: 0, max: 2 });
    if (nameLower.includes('status') || nameLower.includes('state') || nameLower.includes('type') || nameLower.includes('level')) return faker.number.int({ min: 0, max: 10 });
    if (nameLower.includes('sort') || nameLower.includes('order') || nameLower.includes('index')) return faker.number.int({ min: 0, max: 100 });
    if (nameLower.includes('page')) return faker.number.int({ min: 1, max: 10 });
    if (nameLower.includes('limit') || nameLower.includes('size')) return faker.number.int({ min: 10, max: 100 });
    if (nameLower === 'id' || nameLower.endsWith('_id')) return faker.number.int({ min: 1, max: 10000 });

    return faker.number.int({ min, max });
  }

  generateNumber(format, propertyName, schema) {
    const nameLower = propertyName.toLowerCase();
    const min = schema.minimum ?? 0;
    const max = schema.maximum ?? 1000;

    if (nameLower.includes('price') || nameLower.includes('amount') || nameLower.includes('cost')) return parseFloat(faker.commerce.price({ min: 1, max: 1000 }));
    if (nameLower.includes('lat') || nameLower.includes('latitude')) return parseFloat(faker.location.latitude());
    if (nameLower.includes('lng') || nameLower.includes('lon') || nameLower.includes('longitude')) return parseFloat(faker.location.longitude());
    if (nameLower.includes('percent') || nameLower.includes('rate') || nameLower.includes('ratio')) return faker.number.float({ min: 0, max: 100, fractionDigits: 2 });

    return faker.number.float({ min, max, fractionDigits: 2 });
  }

  generateArray(schema, depth, propertyName) {
    if (!schema.items || depth > this.maxDepth) return [];
    const minItems = schema.minItems ?? 1;
    const maxItems = schema.maxItems ?? 3;
    const count = faker.number.int({ min: minItems, max: Math.min(maxItems, 3) });

    const result = [];
    for (let i = 0; i < count; i++) {
      const item = this.generateFakeData(schema.items, depth + 1, propertyName);
      if (item !== null) result.push(item);
    }
    return result;
  }

  generateObject(schema, depth) {
    if (!schema.properties || depth > this.maxDepth) return {};
    const result = {};
    for (const [propName, propSchema] of Object.entries(schema.properties)) {
      const value = this.generateFakeData(propSchema, depth + 1, propName);
      if (value !== null) result[propName] = value;
    }
    return result;
  }

  /**
   * 取得所有 Response Model（過濾出 Response 相關的 definition）
   */
  getResponseModels() {
    const responseModels = [];
    
    for (const [name, schema] of Object.entries(this.definitions)) {
      // 過濾出 Response 相關的 model
      if (name.toLowerCase().includes('response') || 
          name.toLowerCase().includes('resp') ||
          name.toLowerCase().endsWith('data')) {
        responseModels.push({ name, schema });
      }
    }
    
    return responseModels;
  }

  /**
   * 從 route 取得 response model 資訊
   */
  getRouteResponseInfo() {
    const routeResponses = [];

    for (const [routePath, methods] of Object.entries(this.paths)) {
      for (const [method, operation] of Object.entries(methods)) {
        if (!['get', 'post', 'put', 'patch', 'delete'].includes(method)) continue;

        const responses = operation.responses;
        if (!responses) continue;

        const successResponse = responses['200'] || responses['201'];
        if (!successResponse?.schema) continue;

        let modelName = null;
        let schema = successResponse.schema;

        // 取得 model 名稱
        if (schema.$ref) {
          modelName = this.getRefName(schema.$ref);
        } else if (schema.allOf) {
          // 找 allOf 中的 $ref
          for (const sub of schema.allOf) {
            if (sub.$ref) {
              modelName = this.getRefName(sub.$ref);
              break;
            }
          }
        }

        routeResponses.push({
          route: routePath,
          method: method.toUpperCase(),
          summary: operation.summary || '',
          tags: operation.tags || [],
          modelName,
          schema
        });
      }
    }

    return routeResponses;
  }

  /**
   * 產生一個 model 的 mock data，包裝成 api_meta + data 格式
   */
  generateMockForModel(modelName) {
    const schema = this.definitions[modelName];
    if (!schema) return null;

    this.resolvedRefs.clear();
    const modelData = this.generateFakeData(schema, 0, modelName);

    // 如果 model 本身已經有 api_meta 和 data，直接返回（替換 api_meta）
    if (modelData && typeof modelData === 'object' && 'api_meta' in modelData && 'data' in modelData) {
      return {
        api_meta: this.generateApiMeta(true),
        data: modelData.data
      };
    }

    // 如果 model 本身有 api_meta 但結構不同，提取 data 部分
    if (modelData && typeof modelData === 'object' && 'api_meta' in modelData) {
      const { api_meta, ...data } = modelData;
      return {
        api_meta: this.generateApiMeta(true),
        data: Object.keys(data).length > 0 ? data : null
      };
    }

    // 否則包裝成標準格式
    return {
      api_meta: this.generateApiMeta(true),
      data: modelData
    };
  }

  /**
   * 產生所有 route 的 mock response
   */
  generateAllRouteMocks() {
    const routeResponses = this.getRouteResponseInfo();
    const result = {};

    for (const route of routeResponses) {
      const key = `${route.method} ${route.route}`;
      
      this.resolvedRefs.clear();
      
      // 解析 response schema 並產生 data
      let data = null;
      if (route.schema) {
        const fullData = this.generateFakeData(route.schema, 0, '');
        
        // 如果已經是 api_meta + data 格式，提取 data
        if (fullData && typeof fullData === 'object' && 'data' in fullData) {
          data = fullData.data;
        } else {
          data = fullData;
        }
      }

      result[key] = {
        _meta: {
          route: route.route,
          method: route.method,
          summary: route.summary,
          tags: route.tags,
          responseModel: route.modelName
        },
        response: {
          api_meta: this.generateApiMeta(true),
          data
        }
      };
    }

    return result;
  }

  /**
   * 產生所有 Response Model 的 mock data（用於 model 測試）
   */
  generateAllResponseModelMocks() {
    const result = {};
    
    for (const [name, schema] of Object.entries(this.definitions)) {
      // 只處理 Response 相關的 model
      const nameLower = name.toLowerCase();
      if (!nameLower.includes('response') && !nameLower.includes('resp')) {
        continue;
      }

      this.resolvedRefs.clear();
      const modelData = this.generateFakeData(schema, 0, name);

      // 檢查是否已經有 api_meta + data 結構
      if (modelData && typeof modelData === 'object' && 'api_meta' in modelData && 'data' in modelData) {
        result[name] = {
          api_meta: this.generateApiMeta(true),
          data: modelData.data
        };
      } else if (modelData && typeof modelData === 'object' && 'api_meta' in modelData) {
        // 有 api_meta 但沒有 data 欄位
        const { api_meta, ...rest } = modelData;
        result[name] = {
          api_meta: this.generateApiMeta(true),
          data: Object.keys(rest).length > 0 ? rest : null
        };
      } else {
        // 沒有 api_meta，包裝起來
        result[name] = {
          api_meta: this.generateApiMeta(true),
          data: modelData
        };
      }
    }

    return result;
  }
}

/**
 * 主程式
 */
async function main() {
  const args = process.argv.slice(2);
  
  const schemaPath = args[0] || path.join(__dirname, '..', 'api_docs.json');
  const outputPath = args[1] || path.join(__dirname, 'mock-responses.json');
  const mode = args[2] || 'models'; // 'models' | 'routes' | 'all'
  
  console.log(`📖 Reading OpenAPI schema from: ${schemaPath}`);
  
  if (!fs.existsSync(schemaPath)) {
    console.error(`❌ Schema file not found: ${schemaPath}`);
    process.exit(1);
  }
  
  const generator = new OpenAPIMockGenerator(schemaPath);
  
  let result;
  
  switch (mode) {
    case 'routes':
      console.log(`🔄 Generating mock responses for all routes...`);
      result = generator.generateAllRouteMocks();
      console.log(`✅ Generated ${Object.keys(result).length} route mocks`);
      break;
    
    case 'all':
      console.log(`🔄 Generating mock responses for all models...`);
      const allModels = {};
      for (const [name, schema] of Object.entries(generator.definitions)) {
        generator.resolvedRefs.clear();
        const data = generator.generateFakeData(schema, 0, name);
        allModels[name] = {
          api_meta: generator.generateApiMeta(true),
          data
        };
      }
      result = allModels;
      console.log(`✅ Generated ${Object.keys(result).length} model mocks`);
      break;
    
    case 'models':
    default:
      console.log(`🔄 Generating mock responses for Response models...`);
      result = generator.generateAllResponseModelMocks();
      console.log(`✅ Generated ${Object.keys(result).length} response model mocks`);
      break;
  }
  
  // 寫入檔案
  fs.writeFileSync(outputPath, JSON.stringify(result, null, 2), 'utf-8');
  console.log(`📁 Output file: ${outputPath}`);
  
  // 顯示範例
  const sampleKeys = Object.keys(result).slice(0, 3);
  console.log(`\n📝 Sample output (${sampleKeys.length} of ${Object.keys(result).length}):`);
  for (const key of sampleKeys) {
    console.log(`\n--- ${key} ---`);
    const sample = JSON.stringify(result[key], null, 2);
    console.log(sample.substring(0, 800));
    if (sample.length > 800) console.log('...(truncated)');
  }
}

export { OpenAPIMockGenerator };

main().catch(console.error);
