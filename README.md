# Online Examination System

Cloud-based examination system built with AWS serverless architecture.

## Tech Stack

**Frontend:**
- React + TypeScript + Vite
- Tailwind CSS
- React Router
- AWS Amplify SDK

**Backend:**
- AWS Lambda (Node.js + TypeScript)
- API Gateway
- DynamoDB
- S3
- Cognito

## Quick Start

### Frontend
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173

### Backend
Backend requires AWS deployment (Lambda functions).

```bash
cd backend
npm install
npx tsc
```

## Project Structure

```
├── frontend/          # React frontend application
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── contexts/
│   └── package.json
│
└── backend/           # AWS Lambda functions
    ├── src/
    │   ├── functions/
    │   ├── models/
    │   ├── repositories/
    │   └── middleware/
    └── package.json
```

## Features

- User authentication (AWS Cognito)
- Role-based access (Student, Instructor, Admin)
- Course management
- Exam creation and administration
- Online exam taking
- Automated and manual grading
- Results and analytics
- Real-time dashboards

## AWS Services Used

1. **Cognito** - User authentication
2. **Lambda** - Serverless functions
3. **API Gateway** - REST API
4. **DynamoDB** - NoSQL database
5. **S3** - File storage
6. **CloudWatch** - Logging and monitoring

## Development

**TypeScript Compilation:**
```bash
cd backend
npx tsc --noEmit
```

**Build:**
```bash
cd backend
npm run build
```

## License

MIT
