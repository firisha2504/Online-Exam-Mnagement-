# INSTALLATION GUIDE
## Online Examination System

This guide will help you set up the development environment and run the application locally.

---

## 📋 PREREQUISITES

Before you begin, ensure you have the following installed:

### Required Software

- **Node.js**: Version 18.x or later
  - Download: https://nodejs.org/
  - Verify: `node --version`

- **npm**: Version 9.x or later (comes with Node.js)
  - Verify: `npm --version`

- **Git**: Any recent version
  - Download: https://git-scm.com/
  - Verify: `git --version`

### For AWS Deployment (Optional for local development)

- **AWS CLI**: Version 2.x or later
  - Installation: https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html
  - Verify: `aws --version`

- **AWS SAM CLI**: Version 1.x or later
  - Installation: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html
  - Verify: `sam --version`

- **AWS Account**: Active AWS account with appropriate permissions

---

## 🚀 QUICK START (Local Development)

### Step 1: Clone or Navigate to Project

```bash
cd /home/firo2504/Desktop/Cloud-Computing
```

### Step 2: Install Dependencies

#### Install All Dependencies (Recommended)

```bash
npm run install:all
```

This will install dependencies for:
- Root workspace
- Frontend project
- Backend project

#### Or Install Individually

```bash
# Root dependencies
npm install

# Frontend dependencies
cd frontend
npm install
cd ..

# Backend dependencies
cd backend
npm install
cd ..
```

### Step 3: Configure Environment Variables

```bash
# Copy the example environment file
cp .env.example .env

# Edit .env with your settings (for local development, defaults are fine)
nano .env
```

For local development without AWS, you can use the default values in `.env.example`.

### Step 4: Run Frontend (Development Mode)

```bash
npm run dev:frontend
```

Or:

```bash
cd frontend
npm run dev
```

The frontend will be available at: **http://localhost:5173**

### Step 5: Build Backend (TypeScript Compilation)

```bash
npm run build:backend
```

Or:

```bash
cd backend
npm run build
```

---

## 🔧 DEVELOPMENT WORKFLOW

### Frontend Development

```bash
# Start development server
cd frontend
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Run linter
npm run lint
```

### Backend Development

```bash
# Build TypeScript
cd backend
npm run build

# Watch mode (auto-rebuild)
npm run watch

# Run linter
npm run lint
```

### Both Projects

```bash
# From root directory

# Build everything
npm run build:all

# Run linters
npm run lint

# Run tests (Phase 12)
npm run test
```

---

## ☁️ AWS DEPLOYMENT (Phase 13)

**⚠️ Note**: Do not deploy to AWS without explicit approval and understanding of potential costs.

### Prerequisites for AWS Deployment

1. **AWS Account Setup**
   - Active AWS account
   - AWS CLI configured with credentials
   - Appropriate IAM permissions

2. **Configure AWS CLI**

```bash
aws configure
# Enter:
# - AWS Access Key ID
# - AWS Secret Access Key
# - Default region (e.g., us-east-1)
# - Default output format (json)
```

3. **Verify AWS Configuration**

```bash
aws sts get-caller-identity
```

### Deploy Infrastructure

```bash
# Build SAM application
sam build

# Deploy (first time - guided)
sam deploy --guided

# Follow prompts:
# - Stack name: online-exam-system-dev
# - AWS Region: us-east-1
# - Parameter Environment: dev
# - Confirm changes: Y
# - Allow SAM CLI IAM role creation: Y
# - Save arguments to samconfig.toml: Y

# Subsequent deployments
sam deploy
```

### Post-Deployment

After successful deployment, SAM will output:

- API Gateway URL
- DynamoDB Table Name
- S3 Bucket Name
- Cognito User Pool ID
- Cognito Client ID

**Update your `.env` file with these values:**

```env
API_GATEWAY_URL=<ApiGatewayUrl from SAM output>
DYNAMODB_TABLE_NAME=<DynamoDBTableName from SAM output>
S3_BUCKET_NAME=<S3BucketName from SAM output>
COGNITO_USER_POOL_ID=<CognitoUserPoolId from SAM output>
COGNITO_CLIENT_ID=<CognitoClientId from SAM output>
```

**Update frontend `.env`:**

```bash
cd frontend
cp ../.env.example .env
# Edit with your AWS values
```

---

## 🧪 TESTING

### Frontend Tests

```bash
cd frontend
npm test
```

### Backend Tests

```bash
cd backend
npm test
```

### Integration Tests

```bash
npm run test
```

---

## 🔍 VERIFY INSTALLATION

### Check Frontend

1. Navigate to http://localhost:5173
2. You should see "Online Examination System" page
3. No console errors in browser DevTools

### Check Backend Build

```bash
cd backend
npm run build
# Should compile without errors
ls dist/
# Should show compiled JavaScript files
```

### Check SAM Template (Optional)

```bash
sam validate
# Should show "Valid" if template is correct
```

---

## 🐛 TROUBLESHOOTING

### Issue: `npm install` fails

**Solution**:
- Ensure Node.js 18+ is installed
- Clear npm cache: `npm cache clean --force`
- Delete `node_modules` and try again

### Issue: `vite` command not found

**Solution**:
```bash
cd frontend
npm install vite --save-dev
```

### Issue: TypeScript compilation errors

**Solution**:
- Ensure TypeScript is installed: `npm install -g typescript`
- Check tsconfig.json is present
- Run `npm run build` in respective directory

### Issue: Port 5173 already in use

**Solution**:
- Change port in `frontend/vite.config.ts`
- Or kill the process using port 5173

### Issue: AWS CLI not found

**Solution**:
- Install AWS CLI: https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html
- Or skip AWS deployment for local development

### Issue: SAM build fails

**Solution**:
- Ensure AWS SAM CLI is installed
- Check that `template.yaml` is valid: `sam validate`
- Ensure all dependencies are installed

---

## 📂 PROJECT STRUCTURE

After installation, your project should look like this:

```
Cloud-Computing/
├── frontend/
│   ├── node_modules/
│   ├── src/
│   ├── package.json
│   └── ...
├── backend/
│   ├── node_modules/
│   ├── src/
│   ├── dist/           (after build)
│   ├── package.json
│   └── ...
├── docs/
├── infrastructure/
├── node_modules/
├── package.json
├── template.yaml
├── .env
└── README.md
```

---

## ⏭️ NEXT STEPS

After successful installation:

1. ✅ **Explore the code structure**
   - Review `frontend/src/` for React components
   - Review `backend/src/` for Lambda functions

2. ✅ **Read the documentation**
   - `README.md` - Project overview
   - `docs/` - Detailed documentation

3. ✅ **Start development**
   - Phase 6: Authentication implementation
   - Follow implementation roadmap

4. ✅ **Configure AWS (when ready)**
   - Set up AWS account
   - Configure credentials
   - Deploy infrastructure

---

## 📞 GETTING HELP

- **Documentation**: Check `docs/` folder
- **README**: Project-specific README files
- **Troubleshooting**: See above section
- **AWS Documentation**: https://docs.aws.amazon.com/

---

## ✅ INSTALLATION CHECKLIST

Before proceeding with development, ensure:

- [ ] Node.js 18+ installed
- [ ] npm installed
- [ ] All dependencies installed (`npm run install:all`)
- [ ] Frontend runs successfully (`npm run dev:frontend`)
- [ ] Backend builds successfully (`npm run build:backend`)
- [ ] Environment variables configured (`.env` file)
- [ ] No build errors
- [ ] Ready for Phase 6 (Authentication)

---

**Installation Status**: Phase 5 Complete ✅

**Ready for**: Phase 6 - Authentication Implementation

---

**Last Updated**: December 21, 2026  
**Version**: 0.1.0
