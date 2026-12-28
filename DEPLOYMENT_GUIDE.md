# DEPLOYMENT GUIDE
## Online Examination System

**Document Version:** 1.0  
**Date:** December 28, 2026  
**Target Environment:** AWS Cloud (Serverless)

---

## TABLE OF CONTENTS

1. [Prerequisites](#prerequisites)
2. [Pre-Deployment Checklist](#pre-deployment-checklist)
3. [AWS Account Setup](#aws-account-setup)
4. [Deployment Steps](#deployment-steps)
5. [Post-Deployment Verification](#post-deployment-verification)
6. [Configuration](#configuration)
7. [Troubleshooting](#troubleshooting)
8. [Rollback Procedures](#rollback-procedures)

---

## PREREQUISITES

### Required Tools

```bash
# 1. AWS CLI (v2 or later)
aws --version
# If not installed: https://aws.amazon.com/cli/

# 2. AWS SAM CLI
sam --version
# If not installed: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html

# 3. Node.js (v18 or later)
node --version
npm --version

# 4. Git
git --version
```

### AWS Account Requirements

- Active AWS account with billing enabled
- IAM user with deployment permissions
- AWS credentials configured (`aws configure`)
- Sufficient service quotas for:
  - Lambda functions (50+ functions)
  - DynamoDB tables (1 table)
  - S3 buckets (1 bucket)
  - API Gateway (1 REST API)
  - Cognito User Pool (1 pool)

### Estimated AWS Costs

**Free Tier (First 12 months):**
- Lambda: 1M requests/month free
- DynamoDB: 25GB storage, 25 read/write capacity units free
- S3: 5GB storage, 20,000 GET requests free
- API Gateway: 1M API calls/month free
- Cognito: 50,000 MAU free

**Estimated Monthly Cost (After Free Tier):**
- Minimal usage: ~$5-10/month
- Moderate usage (100 students): ~$20-30/month
- Heavy usage (500 students): ~$50-100/month

**Note:** Actual costs depend on usage patterns. Enable AWS Cost Explorer and set up billing alarms.

---

## PRE-DEPLOYMENT CHECKLIST

### Code Readiness

- [ ] **Phase 11 Backend Completed**
  - [ ] All TypeScript errors resolved
  - [ ] Backend compiles successfully
  - [ ] Model field mismatches fixed

- [ ] **Build Verification**
  ```bash
  # Frontend build
  cd frontend && npm run build
  
  # Backend compilation
  cd backend && npx tsc --noEmit
  ```

- [ ] **SAM Template Validation**
  ```bash
  sam validate --template template.yaml
  ```

### Git Status

- [ ] All changes committed
- [ ] Repository pushed to GitHub
- [ ] Working directory clean
- [ ] On correct branch (main/master)

### Environment Configuration

- [ ] `.env.example` reviewed
- [ ] Environment variables documented
- [ ] Sensitive data not in repository
- [ ] AWS region decided (e.g., us-east-1)

### Documentation Review

- [ ] README.md updated
- [ ] API documentation complete
- [ ] Architecture diagrams available
- [ ] User guides prepared

---

## AWS ACCOUNT SETUP

### Step 1: Create IAM Deployment User

```bash
# Create IAM user via AWS Console or CLI
aws iam create-user --user-name exam-system-deployer

# Attach required policies
aws iam attach-user-policy \
  --user-name exam-system-deployer \
  --policy-arn arn:aws:iam::aws:policy/AWSCloudFormationFullAccess

aws iam attach-user-policy \
  --user-name exam-system-deployer \
  --policy-arn arn:aws:iam::aws:policy/AWSLambda_FullAccess

aws iam attach-user-policy \
  --user-name exam-system-deployer \
  --policy-arn arn:aws:iam::aws:policy/AmazonDynamoDBFullAccess

aws iam attach-user-policy \
  --user-name exam-system-deployer \
  --policy-arn arn:aws:iam::aws:policy/AmazonS3FullAccess

aws iam attach-user-policy \
  --user-name exam-system-deployer \
  --policy-arn arn:aws:iam::aws:policy/AmazonCognitoPowerUser

# Create access keys
aws iam create-access-key --user-name exam-system-deployer
```

**Important:** Save the Access Key ID and Secret Access Key securely.

### Step 2: Configure AWS CLI

```bash
# Configure with deployment credentials
aws configure --profile exam-system

# Inputs:
# AWS Access Key ID: [from previous step]
# AWS Secret Access Key: [from previous step]
# Default region name: us-east-1 (or your preferred region)
# Default output format: json

# Verify configuration
aws sts get-caller-identity --profile exam-system
```

### Step 3: Create S3 Bucket for SAM Artifacts

```bash
# Create deployment bucket (replace with unique name)
aws s3 mb s3://exam-system-deployment-artifacts-YOUR-ACCOUNT-ID \
  --region us-east-1 \
  --profile exam-system

# Enable versioning (recommended)
aws s3api put-bucket-versioning \
  --bucket exam-system-deployment-artifacts-YOUR-ACCOUNT-ID \
  --versioning-configuration Status=Enabled \
  --profile exam-system
```

---

## DEPLOYMENT STEPS

### Step 1: Prepare Backend

```bash
cd /home/firo2504/Desktop/Cloud-Computing/backend

# Install dependencies
npm install

# Compile TypeScript
npx tsc

# Verify compilation
ls -la dist/
```

**Expected Output:** Compiled JavaScript files in `dist/` directory

### Step 2: Prepare Frontend

```bash
cd /home/firo2504/Desktop/Cloud-Computing/frontend

# Install dependencies
npm install

# Build for production
npm run build

# Verify build
ls -la dist/
```

**Expected Output:** Optimized build in `dist/` directory

### Step 3: Deploy Backend with SAM

```bash
cd /home/firo2504/Desktop/Cloud-Computing

# Build SAM application
sam build --template template.yaml

# Deploy (first time - guided)
sam deploy --guided \
  --profile exam-system \
  --stack-name OnlineExamSystem-dev

# Follow prompts:
# - Stack Name: OnlineExamSystem-dev
# - AWS Region: us-east-1
# - Parameter Environment: dev
# - Confirm changes before deploy: Y
# - Allow SAM CLI IAM role creation: Y
# - Allow SAM CLI to create S3 bucket: Y
# - Save arguments to samconfig.toml: Y
```

**Deployment Time:** 10-15 minutes

**What Gets Created:**
- DynamoDB table
- S3 bucket for file storage
- 50+ Lambda functions
- API Gateway REST API
- IAM roles and policies
- CloudWatch log groups

### Step 4: Note API Gateway Endpoint

```bash
# After deployment completes, SAM will output:
# Outputs:
#   ApiEndpoint: https://xxxxxxxxxx.execute-api.us-east-1.amazonaws.com/Prod/

# Save this URL - you'll need it for frontend configuration
```

### Step 5: Create Cognito User Pool

**Option A: AWS Console (Recommended for first time)**

1. Open AWS Console → Amazon Cognito
2. Click "Create user pool"
3. Configure sign-in options:
   - Email
   - Enable username
4. Configure security requirements:
   - Password: Cognito defaults (min 8 characters, requires uppercase, lowercase, numbers, symbols)
   - MFA: Optional (OFF for development)
5. Configure sign-up experience:
   - Self-registration: Enabled
   - Required attributes: email, given_name, family_name
   - Custom attributes: role (String)
6. Configure message delivery:
   - Email provider: Cognito (for development)
7. Integrate your app:
   - User pool name: OnlineExamSystem-dev
   - App client name: OnlineExamSystemWebApp
   - Don't generate a client secret
8. Review and create

**Option B: AWS CLI**

```bash
# Create user pool
aws cognito-idp create-user-pool \
  --pool-name OnlineExamSystem-dev \
  --policies "PasswordPolicy={MinimumLength=8,RequireUppercase=true,RequireLowercase=true,RequireNumbers=true,RequireSymbols=true}" \
  --auto-verified-attributes email \
  --schema \
    Name=email,Required=true,Mutable=true \
    Name=given_name,Required=true,Mutable=true \
    Name=family_name,Required=true,Mutable=true \
    Name=custom:role,AttributeDataType=String,Mutable=true \
  --profile exam-system \
  --region us-east-1

# Note the UserPoolId from output

# Create app client
aws cognito-idp create-user-pool-client \
  --user-pool-id <USER_POOL_ID> \
  --client-name OnlineExamSystemWebApp \
  --no-generate-secret \
  --explicit-auth-flows ALLOW_USER_PASSWORD_AUTH ALLOW_REFRESH_TOKEN_AUTH \
  --profile exam-system
```

**Save:**
- User Pool ID
- App Client ID

### Step 6: Create Initial Admin User

```bash
# Create admin user via AWS Console or CLI
aws cognito-idp admin-create-user \
  --user-pool-id <USER_POOL_ID> \
  --username admin@example.com \
  --user-attributes \
    Name=email,Value=admin@example.com \
    Name=given_name,Value=System \
    Name=family_name,Value=Admin \
    Name=email_verified,Value=true \
    Name=custom:role,Value=ADMINISTRATOR \
  --temporary-password TempPassword123! \
  --message-action SUPPRESS \
  --profile exam-system

# User will need to change password on first login
```

### Step 7: Configure Frontend Environment

Create `frontend/.env.production`:

```bash
VITE_API_BASE_URL=https://xxxxxxxxxx.execute-api.us-east-1.amazonaws.com/Prod
VITE_COGNITO_USER_POOL_ID=us-east-1_xxxxxxxxx
VITE_COGNITO_CLIENT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxx
VITE_AWS_REGION=us-east-1
```

**Important:** Replace with your actual values from previous steps.

### Step 8: Deploy Frontend

**Option A: S3 + CloudFront (Production)**

```bash
cd /home/firo2504/Desktop/Cloud-Computing/frontend

# Rebuild with production environment
npm run build

# Create S3 bucket for frontend
aws s3 mb s3://exam-system-frontend-YOUR-ACCOUNT-ID \
  --region us-east-1 \
  --profile exam-system

# Configure bucket for static website hosting
aws s3 website s3://exam-system-frontend-YOUR-ACCOUNT-ID \
  --index-document index.html \
  --error-document index.html

# Deploy frontend
aws s3 sync dist/ s3://exam-system-frontend-YOUR-ACCOUNT-ID/ \
  --delete \
  --profile exam-system

# Make public (if not using CloudFront)
aws s3api put-bucket-policy \
  --bucket exam-system-frontend-YOUR-ACCOUNT-ID \
  --policy '{
    "Version": "2012-10-17",
    "Statement": [{
      "Sid": "PublicReadGetObject",
      "Effect": "Allow",
      "Principal": "*",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::exam-system-frontend-YOUR-ACCOUNT-ID/*"
    }]
  }' \
  --profile exam-system

# Access URL
echo "Frontend URL: http://exam-system-frontend-YOUR-ACCOUNT-ID.s3-website-us-east-1.amazonaws.com"
```

**Option B: Local Testing**

```bash
cd /home/firo2504/Desktop/Cloud-Computing/frontend

# Rebuild with production environment
npm run build

# Serve locally
npx serve -s dist -p 3000

# Access at http://localhost:3000
```

---

## POST-DEPLOYMENT VERIFICATION

### Step 1: Smoke Test Backend

```bash
# Test API Gateway health
curl https://YOUR-API-ENDPOINT/Prod/health

# Test authentication endpoint (should return 401)
curl https://YOUR-API-ENDPOINT/Prod/auth/me
```

### Step 2: Verify DynamoDB

```bash
# List tables
aws dynamodb list-tables --profile exam-system

# Describe table
aws dynamodb describe-table \
  --table-name OnlineExamSystem-dev \
  --profile exam-system
```

### Step 3: Verify S3 Bucket

```bash
# List buckets
aws s3 ls --profile exam-system

# Should see:
# - Deployment artifacts bucket
# - File storage bucket
# - Frontend bucket (if using S3 hosting)
```

### Step 4: Test Frontend Access

1. Open frontend URL in browser
2. Verify login page loads
3. Attempt login with admin credentials
4. Should be prompted to change password

### Step 5: End-to-End Test

**Complete User Flow:**

1. **Register New User**
   - Register as student
   - Verify email (check Cognito)
   - Login

2. **Create Course** (as admin)
   - Login as admin
   - Navigate to Courses
   - Create new course

3. **Enroll in Course** (as student)
   - Login as student
   - Browse courses
   - Enroll

4. **Create Exam** (as instructor)
   - Login as instructor
   - Create exam for course
   - Add questions
   - Publish exam

5. **Take Exam** (as student)
   - View available exams
   - Start exam
   - Answer questions
   - Verify timer works
   - Submit exam

6. **View Results** (as student)
   - Navigate to results
   - Verify auto-graded questions

7. **View Analytics**
   - Check dashboards
   - Verify analytics data

### Step 6: Verify Monitoring

```bash
# Check CloudWatch log groups
aws logs describe-log-groups \
  --log-group-name-prefix /aws/lambda/OnlineExamSystem \
  --profile exam-system

# View recent Lambda logs
aws logs tail /aws/lambda/OnlineExamSystem-dev-GetCurrentUser \
  --follow \
  --profile exam-system
```

---

## CONFIGURATION

### Environment Variables

**Backend (Lambda):**
Set via SAM template:
- `DYNAMODB_TABLE_NAME`: OnlineExamSystem-dev
- `S3_BUCKET_NAME`: online-exam-system-ACCOUNT-ID-dev
- `NODE_ENV`: dev
- `LOG_LEVEL`: info

**Frontend:**
Set in `.env.production`:
- `VITE_API_BASE_URL`: API Gateway endpoint
- `VITE_COGNITO_USER_POOL_ID`: Cognito User Pool ID
- `VITE_COGNITO_CLIENT_ID`: Cognito App Client ID
- `VITE_AWS_REGION`: AWS region

### CORS Configuration

API Gateway CORS is configured in SAM template:
- Allowed Origins: `*` (configure specific domains for production)
- Allowed Methods: GET, POST, PUT, DELETE, OPTIONS
- Allowed Headers: Content-Type, Authorization

### CloudWatch Alarms (Recommended)

```bash
# Lambda errors alarm
aws cloudwatch put-metric-alarm \
  --alarm-name OnlineExamSystem-LambdaErrors \
  --alarm-description "Alert on Lambda errors" \
  --metric-name Errors \
  --namespace AWS/Lambda \
  --statistic Sum \
  --period 300 \
  --threshold 10 \
  --comparison-operator GreaterThanThreshold \
  --evaluation-periods 1 \
  --profile exam-system

# DynamoDB throttling alarm
aws cloudwatch put-metric-alarm \
  --alarm-name OnlineExamSystem-DynamoDBThrottling \
  --alarm-description "Alert on DynamoDB throttling" \
  --metric-name UserErrors \
  --namespace AWS/DynamoDB \
  --statistic Sum \
  --period 300 \
  --threshold 5 \
  --comparison-operator GreaterThanThreshold \
  --evaluation-periods 1 \
  --profile exam-system
```

---

## TROUBLESHOOTING

### Issue: SAM Deploy Fails

**Symptoms:** Deployment fails with CloudFormation errors

**Solutions:**
1. Check AWS credentials: `aws sts get-caller-identity`
2. Verify IAM permissions
3. Check CloudFormation console for detailed errors
4. Ensure no resource name conflicts
5. Verify SAM template syntax: `sam validate`

### Issue: Lambda Functions Timeout

**Symptoms:** 502 Bad Gateway or timeout errors

**Solutions:**
1. Check CloudWatch logs for specific function
2. Increase function timeout in `template.yaml`
3. Optimize function code
4. Check DynamoDB throttling

### Issue: CORS Errors

**Symptoms:** Browser console shows CORS errors

**Solutions:**
1. Verify API Gateway CORS configuration
2. Ensure OPTIONS method configured for all routes
3. Check response headers include CORS headers
4. Update frontend API base URL

### Issue: Cognito Authentication Fails

**Symptoms:** Login returns errors

**Solutions:**
1. Verify User Pool ID and App Client ID in frontend config
2. Check user exists in Cognito
3. Verify password meets requirements
4. Check Cognito user status (CONFIRMED vs FORCE_CHANGE_PASSWORD)
5. Review CloudWatch logs for auth Lambda

### Issue: DynamoDB Access Denied

**Symptoms:** 500 errors from API

**Solutions:**
1. Check Lambda execution role has DynamoDB permissions
2. Verify table name in environment variables
3. Check table exists: `aws dynamodb list-tables`
4. Review IAM policies

### Issue: S3 Access Denied

**Symptoms:** File upload/download fails

**Solutions:**
1. Check Lambda execution role has S3 permissions
2. Verify bucket name in environment variables
3. Check bucket policy
4. Verify presigned URL generation

### Issue: High Costs

**Symptoms:** Unexpected AWS bill

**Solutions:**
1. Enable AWS Cost Explorer
2. Check CloudWatch log retention (set to 7 days)
3. Review DynamoDB capacity (use on-demand billing)
4. Enable S3 lifecycle policies
5. Delete unused resources

---

## ROLLBACK PROCEDURES

### Full Stack Rollback

```bash
# Delete CloudFormation stack
aws cloudformation delete-stack \
  --stack-name OnlineExamSystem-dev \
  --profile exam-system

# Monitor deletion
aws cloudformation describe-stacks \
  --stack-name OnlineExamSystem-dev \
  --profile exam-system
```

**Warning:** This deletes ALL data including DynamoDB table contents.

### Rollback to Previous Version

```bash
# If using SAM deploy with --no-confirm-changeset
# CloudFormation maintains stack history

# View stack events
aws cloudformation describe-stack-events \
  --stack-name OnlineExamSystem-dev \
  --profile exam-system

# Rollback is not directly supported
# To rollback: Deploy previous version from git
git checkout <previous-commit>
sam build && sam deploy --profile exam-system
```

### Data Backup Before Rollback

```bash
# Export DynamoDB table
aws dynamodb create-backup \
  --table-name OnlineExamSystem-dev \
  --backup-name OnlineExamSystem-backup-$(date +%Y%m%d) \
  --profile exam-system

# Backup S3 bucket
aws s3 sync \
  s3://online-exam-system-ACCOUNT-ID-dev/ \
  ./s3-backup/ \
  --profile exam-system
```

---

## MAINTENANCE

### Update Deployment

```bash
# Pull latest code
git pull origin main

# Rebuild and redeploy
cd /home/firo2504/Desktop/Cloud-Computing
sam build
sam deploy --profile exam-system
```

### Monitor Application

```bash
# View Lambda logs
sam logs --stack-name OnlineExamSystem-dev --profile exam-system

# View specific function logs
sam logs \
  --name GetCurrentUserFunction \
  --stack-name OnlineExamSystem-dev \
  --profile exam-system
```

### Scale Configuration

**DynamoDB:**
- Already using on-demand billing (auto-scales)
- Monitor costs in CloudWatch

**Lambda:**
- Adjust reserved concurrency if needed
- Monitor invocation count and duration

**S3:**
- Implement lifecycle policies for old data
- Enable versioning for important files

---

## SECURITY BEST PRACTICES

### Production Hardening

1. **API Gateway**
   - Enable API keys for additional protection
   - Implement rate limiting
   - Configure specific CORS origins (not `*`)

2. **Cognito**
   - Enable MFA for admin users
   - Configure password policies
   - Set up account recovery

3. **Lambda**
   - Apply least privilege IAM roles
   - Enable X-Ray tracing
   - Implement input validation

4. **DynamoDB**
   - Enable point-in-time recovery
   - Configure automated backups
   - Enable encryption at rest (default)

5. **S3**
   - Enable versioning
   - Configure bucket policies
   - Enable server-side encryption

6. **Monitoring**
   - Set up CloudWatch alarms
   - Enable AWS CloudTrail
   - Configure SNS notifications

---

## COST OPTIMIZATION

### Free Tier Optimization

- Keep Lambda execution time under 400,000 GB-seconds/month
- Keep DynamoDB usage under 25 RCU/WCU
- Keep S3 storage under 5GB
- Optimize Lambda memory allocation

### Beyond Free Tier

1. **Lambda:**
   - Optimize memory/CPU allocation
   - Reduce cold starts
   - Use Lambda layers for shared dependencies

2. **DynamoDB:**
   - On-demand billing (default) for variable workload
   - Consider provisioned capacity for consistent workload
   - Use DynamoDB Accelerator (DAX) for caching if needed

3. **S3:**
   - Use S3 Intelligent-Tiering
   - Configure lifecycle policies
   - Compress files before upload

4. **API Gateway:**
   - Cache responses where appropriate
   - Use WebSocket API for real-time features (if added)

---

## NEXT STEPS

**After Successful Deployment:**

1. ✅ Conduct user acceptance testing
2. ✅ Train instructors and students
3. ✅ Monitor system performance
4. ✅ Collect user feedback
5. ✅ Plan feature enhancements

**Future Enhancements:**

- Email notifications (SES)
- File upload/download (S3 presigned URLs)
- Real-time notifications (WebSocket)
- Advanced analytics (QuickSight)
- Mobile application (React Native)

---

## SUPPORT

### AWS Documentation

- AWS SAM: https://docs.aws.amazon.com/serverless-application-model/
- Lambda: https://docs.aws.amazon.com/lambda/
- DynamoDB: https://docs.aws.amazon.com/dynamodb/
- API Gateway: https://docs.aws.amazon.com/apigateway/
- Cognito: https://docs.aws.amazon.com/cognito/

### Project Repository

- GitHub: https://github.com/firisha2504/Online-Exam-Mnagement-.git
- Issues: Report issues on GitHub
- Documentation: See `/docs` folder

---

**END OF DEPLOYMENT GUIDE**

**Document Status:** ✅ Ready for Use  
**Last Updated:** December 28, 2026  
**Next Review:** After first deployment
