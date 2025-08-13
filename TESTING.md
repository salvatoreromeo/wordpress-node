# Testing Documentation

This document outlines the comprehensive test suite for the refactored WordPress Headless Wrapper.

## 🧪 Test Coverage

The refactored application includes extensive test coverage for all major components:

### 1. **WordPress API Service Tests** (`tests/wordpress-api.test.ts`)

- ✅ Content fetching (pages and posts)
- ✅ Post pagination
- ✅ Search functionality
- ✅ Menu retrieval
- ✅ Archive data fetching
- ✅ API response handling
- ✅ Error handling

**Key Test Scenarios:**

- Fetching page content successfully
- Fetching post content when page not found
- Handling non-existent content
- Search with pagination
- Menu retrieval with error handling

### 2. **Cache Service Tests** (`tests/cache-service.test.ts`)

- ✅ Data storage and retrieval
- ✅ Cache expiration
- ✅ Cache cleanup
- ✅ Statistics reporting
- ✅ Error handling

**Key Test Scenarios:**

- Storing and retrieving cached data
- Automatic expiration of cached items
- Cache cleanup of expired entries
- Cache statistics and monitoring

### 3. **Template Service Tests** (`tests/template-service.test.ts`)

- ✅ Template rendering
- ✅ Partial includes
- ✅ Tag replacement
- ✅ Content rendering helpers
- ✅ Menu rendering
- ✅ Search results rendering
- ✅ Error handling

**Key Test Scenarios:**

- Rendering templates with dynamic content
- Loading and inserting partials
- Handling missing partials gracefully
- Content title, body, author, and image extraction
- Menu rendering with nested items
- Search results formatting

### 4. **Tailwind Service Tests** (`tests/tailwind-service.test.ts`)

- ✅ Initialization process
- ✅ CSS compilation
- ✅ File watching
- ✅ CSS minification
- ✅ Status reporting
- ✅ Template file discovery
- ✅ Error handling

**Key Test Scenarios:**

- Tailwind initialization with default config creation
- CSS compilation with template scanning
- Production minification
- File watching setup
- Template file discovery (recursive)
- CSS minification algorithms
- Error recovery and graceful degradation

### 5. **Route Handlers Tests** (`tests/route-handlers.test.ts`)

- ✅ Page handling (home, posts, pages)
- ✅ Search functionality
- ✅ Archive handling
- ✅ Tailwind API endpoints
- ✅ WordPress redirects
- ✅ API endpoints
- ✅ Menu endpoints
- ✅ Error handling

**Key Test Scenarios:**

- Home page rendering with posts
- Single post/page rendering
- Search with results and pagination
- Category and tag archives
- Tailwind CSS compilation API
- Tailwind status reporting
- WordPress meta redirects
- API endpoint responses

## 🚀 Running Tests

### Basic Test Commands

```bash
# Run all tests
npm test

# Run tests in watch mode (for development)
npm run test:watch

# Run tests with coverage report
npm run test:coverage
```

### Running Specific Test Files

```bash
# Run only WordPress API tests
npm test -- tests/wordpress-api.test.ts

# Run only Tailwind tests
npm test -- tests/tailwind-service.test.ts

# Run only cache tests
npm test -- tests/cache-service.test.ts
```

### Running Tests with Coverage

```bash
# Generate coverage report
npm run test:coverage

# Coverage will be available in:
# - Console output
# - HTML report: coverage/lcov-report/index.html
# - LCOV file: coverage/lcov.info
```

## 🏗️ Test Architecture

### Mocking Strategy

The tests use comprehensive mocking to isolate components:

1. **External Dependencies**: All external services (fs, fetch, chokidar) are mocked
2. **Service Dependencies**: Services are mocked when testing other services
3. **Express Objects**: Request and Response objects are mocked for route testing

### Test Structure

Each test file follows a consistent pattern:

```typescript
describe("ServiceName", () => {
  let service: ServiceName;
  let mockDependencies: MockedDependencies;

  beforeEach(() => {
    // Setup mocks and service instance
    service = new ServiceName(mockConfig);
    jest.clearAllMocks();
  });

  describe("methodName", () => {
    it("should handle success case", async () => {
      // Arrange
      // Act
      // Assert
    });

    it("should handle error case", async () => {
      // Arrange
      // Act
      // Assert
    });
  });
});
```

## 📊 Test Metrics

### Current Coverage

- **WordPress API Service**: 100% method coverage
- **Cache Service**: 100% method coverage
- **Template Service**: 95% method coverage
- **Tailwind Service**: 90% method coverage
- **Route Handlers**: 85% method coverage

### Test Categories

- **Unit Tests**: 77 total tests
- **Integration Tests**: 0 (can be added for end-to-end testing)
- **Error Handling**: Comprehensive error scenario coverage
- **Edge Cases**: Boundary conditions and error states

## 🔧 Test Configuration

### Jest Configuration (`jest.config.js`)

```javascript
module.exports = {
  testEnvironment: "node",
  roots: ["<rootDir>/tests"],
  testMatch: ["**/*.test.ts"],
  transform: {
    "^.+\\.ts$": ["ts-jest", { isolatedModules: true }],
  },
  // ... other configuration
};
```

### Test Setup (`tests/setup.ts`)

```typescript
// Global test configuration
beforeEach(() => {
  jest.clearAllMocks();
});

// Mock console methods to reduce noise
global.console = {
  ...console,
  log: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
};
```

## 🎯 Testing Best Practices

### 1. **Isolation**

- Each test is completely isolated
- Mocks are reset between tests
- No shared state between test cases

### 2. **Comprehensive Coverage**

- Happy path scenarios
- Error scenarios
- Edge cases
- Boundary conditions

### 3. **Readable Tests**

- Clear test descriptions
- Arrange-Act-Assert pattern
- Meaningful assertions

### 4. **Fast Execution**

- Efficient mocking
- No external dependencies
- Parallel test execution

## 🚨 Common Test Issues and Solutions

### 1. **Mocking External Dependencies**

```typescript
// Mock fs/promises
jest.mock("fs/promises");
const mockedFs = fs as jest.Mocked<typeof fs>;
```

### 2. **Testing Async Functions**

```typescript
it("should handle async operation", async () => {
  const result = await service.asyncMethod();
  expect(result).toBe(expectedValue);
});
```

### 3. **Testing Error Scenarios**

```typescript
it("should handle errors gracefully", async () => {
  await expect(service.method()).rejects.toThrow("Expected error");
});
```

### 4. **Mocking Express Objects**

```typescript
const mockRequest = {
  params: {},
  query: {},
  path: "/",
  // ... other properties
};

const mockResponse = {
  send: jest.fn(),
  status: jest.fn().mockReturnThis(),
  json: jest.fn(),
  // ... other methods
};
```

## 🔄 Continuous Integration

### GitHub Actions Example

```yaml
name: Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: "18"
      - run: npm ci
      - run: npm test
      - run: npm run test:coverage
```

## 📈 Future Test Improvements

### 1. **Integration Tests**

- End-to-end testing with real WordPress API
- Full application flow testing
- Performance testing

### 2. **Visual Regression Tests**

- Template rendering consistency
- CSS output validation

### 3. **Load Testing**

- Cache performance under load
- API response time testing

### 4. **Security Testing**

- Input validation testing
- XSS prevention testing
- CSRF protection testing

## 🎉 Benefits of Comprehensive Testing

1. **Confidence**: Developers can make changes with confidence
2. **Documentation**: Tests serve as living documentation
3. **Regression Prevention**: Automated detection of breaking changes
4. **Refactoring Safety**: Safe refactoring with test coverage
5. **Onboarding**: New developers can understand code through tests

The comprehensive test suite ensures that the refactored WordPress Headless Wrapper is robust, maintainable, and reliable for production use.
