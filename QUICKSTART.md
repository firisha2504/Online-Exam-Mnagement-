# QUICK START GUIDE
## How to Run the Online Examination System Locally

**Last Updated:** December 28, 2026

---

## OPTION 1: Run Frontend Only (Recommended for Demo)

This option runs just the frontend to demonstrate the UI and user experience.

### Prerequisites

```bash
# Check Node.js version (requires v18+)
node --version

# Check npm
npm --version
```

### Steps

```bash
# 1. Navigate to project directory
cd /home/firo2504/Desktop/Cloud-Computing

# 2. Install frontend dependencies
cd frontend
npm install

# 3. Start development server
npm run dev

# Output will show:
# ➜  Local:   http://localhost:5173/
# ➜  Network: use --host to expose
```

### Access the Application

Open your browser and go to: **http://localhost:5173**

You'll see:
- ✅ Login page
- ✅ Registration page
- ✅ All UI components
- ⚠️ Backend API calls will fail (expected - no backend running)

### What You Can See

- Complete UI for all features
- All pages and navigation
- Responsive design
- Role-based routing
- Dashboard layouts
- Form validations

---

## OPTION 2: Run with Mock Backend (Full Demo)

This would require setting up a mock API server or using AWS deployment.

### Quick Mock Setup (Optional)

You can create a simple mock server for demonstration:

```bash
# 1. Install json-server globally
npm install -g json-server

# 2. Create mock data file
cd /home/firo2504/Desktop/Cloud-Computing
cat > mock-db.json << 'EOF'
{
  "users": [
    {
      "userId": "1",
      "email": "admin@example.com",
      "firstName": "Admin",
      "lastName": "User",
      "role": "ADMINISTRATOR",
      "status": "ACTIVE"
    },
    {
      "userId": "2",
      "email": "student@example.com",
      "firstName": "Test",
      "lastName": "Student",
      "role": "STUDENT",
      "status": "ACTIVE"
    }
  ],
  "courses": [],
  "exams": [],
  "results": []
}
EOF

# 3. Start mock server
json-server --watch mock-db.json --port 3001

# 4. In another terminal, update frontend to use mock
cd frontend
# Edit .env.local to point to http://localhost:3001
echo "VITE_API_BASE_URL=http://localhost:3001" > .env.local

# 5. Start frontend
npm run dev
```

---

## OPTION 3: Full AWS Deployment

For complete functionality with real backend.

### Prerequisites

- AWS account
- AWS CLI installed and configured
- AWS SAM CLI installed

### Quick Deploy

```bash
# 1. Navigate to project
cd /home/firo2504/Desktop/Cloud-Computing

# 2. Install backend dependencies
cd backend
npm install

# 3. Build TypeScript
npx tsc

# 4. Deploy to AWS
cd ..
sam build
sam deploy --guided

# Follow prompts for deployment
```

**See DEPLOYMENT_GUIDE.md for detailed instructions.**

---

## OPTION 4: Code Review / Walkthrough

If you just want to review the code without running it:

### Project Structure Tour

```bash
# 1. View project structure
cd /home/firo2504/Desktop/Cloud-Computing
tree -L 2 -I 'node_modules|dist'

# 2. Explore backend Lambda functions
ls -la backend/src/functions/

# 3. Explore frontend pages
ls -la frontend/src/pages/

# 4. View models
ls -la backend/src/models/

# 5. View services
ls -la frontend/src/services/
```

### Key Files to Review

```bash
# Architecture
cat docs/02-architecture.md

# Database design
cat docs/03-database-design.md

# API design
cat docs/04-api-design.md

# Main SAM template
cat template.yaml

# Frontend routing
cat frontend/src/App.tsx

# Auth context
cat frontend/src/context/AuthContext.tsx
```

---

## TROUBLESHOOTING

### Issue: "npm: command not found"

```bash
# Install Node.js from: https://nodejs.org/
# Or use package manager:
# Ubuntu/Debian:
sudo apt install nodejs npm

# macOS:
brew install node
```

### Issue: "Port 5173 already in use"

```bash
# Kill the process using the port
lsof -ti:5173 | xargs kill -9

# Or use a different port
npm run dev -- --port 3000
```

### Issue: "Dependencies not installed"

```bash
# Delete node_modules and reinstall
cd frontend
rm -rf node_modules package-lock.json
npm install
```

### Issue: Frontend can't connect to backend

**Expected behavior:** 
- Without backend running, API calls will fail
- This is normal for frontend-only demo
- Login will not work without backend/Cognito
- For full functionality, use AWS deployment

---

## DEMO SCENARIOS

### Scenario 1: Show UI/UX (Frontend Only)

```bash
cd frontend
npm install
npm run dev
```

**What to demonstrate:**
1. Navigate to http://localhost:5173
2. Show login page design
3. Click "Register" to show registration form
4. Show form validation (try submitting empty form)
5. Navigate through pages using URL:
   - `/login` - Login page
   - `/register` - Registration page
   - `/dashboard` - Dashboard (will redirect to login)
   - `/courses` - Course list page design

### Scenario 2: Code Walkthrough

```bash
# Open in VS Code
code /home/firo2504/Desktop/Cloud-Computing
```

**What to show:**
1. **Backend structure:**
   - `backend/src/functions/` - 50+ Lambda functions
   - `backend/src/models/` - 7 entity models
   - `backend/src/repositories/` - Data access layer

2. **Frontend structure:**
   - `frontend/src/pages/` - 28 pages
   - `frontend/src/services/` - API services
   - `frontend/src/components/` - Reusable components

3. **Key features:**
   - `backend/src/functions/attempts/startAttempt.ts` - Exam taking logic
   - `frontend/src/pages/exams/TakeExam.tsx` - Exam UI with timer
   - `backend/src/functions/analytics/` - Analytics functions

4. **Infrastructure:**
   - `template.yaml` - AWS SAM template (all infrastructure as code)

### Scenario 3: Documentation Review

```bash
# Open key documents
cat PROJECT_COMPLETION_SUMMARY.md
cat DEPLOYMENT_GUIDE.md
cat TESTING_GUIDE.md
```

**What to highlight:**
- Complete features list
- Architecture decisions
- Security measures
- Deployment procedures
- Testing coverage

---

## NEXT STEPS

### For Development

```bash
# Frontend hot reload is enabled
# Edit files in frontend/src/ and see changes instantly
```

### For Testing

```bash
# Run frontend build
cd frontend
npm run build

# Check for errors
npm run build 2>&1 | grep -i error
```

### For Deployment

**Follow DEPLOYMENT_GUIDE.md for complete AWS deployment.**

---

## RECOMMENDED DEMO FLOW

### 15-Minute Demo

**1. Introduction (2 min)**
- Show project structure
- Explain architecture (serverless, AWS services)

**2. Code Walkthrough (5 min)**
- Backend Lambda functions
- Frontend React components
- Database models
- API integration

**3. Frontend Demo (5 min)**
```bash
cd frontend && npm install && npm run dev
```
- Show UI/UX
- Navigate through pages
- Demonstrate responsive design
- Show form validations

**4. Documentation (3 min)**
- Show comprehensive documentation
- Highlight testing guide
- Show deployment procedures
- Explain AWS integration

---

## QUICK COMMANDS REFERENCE

```bash
# Install and run frontend
cd frontend && npm install && npm run dev

# Build frontend for production
cd frontend && npm run build

# Install backend dependencies
cd backend && npm install

# Compile backend TypeScript
cd backend && npx tsc

# Validate SAM template
sam validate --template template.yaml

# View project stats
cd /home/firo2504/Desktop/Cloud-Computing
find . -name "*.ts" -o -name "*.tsx" | xargs wc -l

# Check documentation
ls -lh *.md docs/*.md
```

---

## SUPPORT

### Documentation

- **Installation:** See `INSTALLATION.md`
- **Deployment:** See `DEPLOYMENT_GUIDE.md`
- **Testing:** See `TESTING_GUIDE.md`
- **Features:** See `PROJECT_COMPLETION_SUMMARY.md`

### Repository

- **GitHub:** https://github.com/firisha2504/Online-Exam-Mnagement-.git

---

**TIP:** For the quickest demo, run **Option 1** (Frontend Only) and walk through the UI!

