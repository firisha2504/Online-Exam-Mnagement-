# Frontend - Online Examination System

React + TypeScript + Vite frontend application.

## Tech Stack

- **React 18**: UI framework
- **TypeScript**: Type safety
- **Vite**: Build tool
- **Tailwind CSS**: Styling
- **React Router**: Routing
- **Axios**: HTTP client
- **Lucide React**: Icons
- **Recharts**: Charts and analytics

## Project Structure

```
src/
├── components/     # Reusable UI components
│   ├── common/    # Generic components (Button, Input, Modal, etc.)
│   ├── exam/      # Exam-specific components
│   └── layout/    # Layout components (Header, Sidebar, Footer)
├── pages/         # Route-level page components
│   ├── auth/      # Authentication pages
│   ├── admin/     # Administrator pages
│   ├── instructor/# Instructor pages
│   └── student/   # Student pages
├── services/      # API communication layer
├── context/       # React Context for state management
├── hooks/         # Custom React hooks
├── types/         # TypeScript type definitions
├── utils/         # Utility functions
├── routes/        # Route configuration
└── assets/        # Static assets
```

## Development

### Install Dependencies

```bash
npm install
```

### Run Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:5173`

### Build for Production

```bash
npm run build
```

### Preview Production Build

```bash
npm run preview
```

### Lint Code

```bash
npm run lint
```

## Environment Variables

Create a `.env` file in this directory:

```env
VITE_API_URL=https://your-api-gateway-url.amazonaws.com/dev
VITE_AWS_REGION=us-east-1
VITE_COGNITO_USER_POOL_ID=us-east-1_xxxxxxxxx
VITE_COGNITO_CLIENT_ID=your-client-id
```

## Features

### Implemented
- ✅ Project structure
- ✅ TypeScript configuration
- ✅ Tailwind CSS setup
- ✅ React Router setup
- ✅ Build configuration

### To Be Implemented (Phase 11)
- ⏳ Authentication pages
- ⏳ Admin dashboard
- ⏳ Instructor portal
- ⏳ Student portal
- ⏳ Exam taking interface
- ⏳ Results display
- ⏳ File upload components

## Notes

- Phase 5 (Project Initialization): COMPLETED ✅
- Next: Phase 6 (Authentication Implementation)
