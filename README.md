# Bucket Listers

Bucket Listers is a full-stack social web application that helps people find others who share the same bucket-list goals.

Users create a profile, select experiences they want to complete, explore other profiles, and see which goals they have in common. When two users heart each other, they match and can communicate through real-time chat.

## Live Demo

[Visit Bucket Listers](https://bucket-listers-liart.vercel.app/)

## Features


- Email and password authentication
- Secure account sessions
- Custom user profiles
- Profile-picture uploads
- Editable username, city, and bio
- Categorized bucket-list selection
- Profile discovery system
- Shared-goal comparisons
- Heart and pass functionality
- Automatic mutual matching
- Matches dashboard
- Real-time private messaging
- Profile and bucket-list editing
- Responsive dark-themed interface
- Secure database access using Row Level Security

## Screenshots

### Landing Page

![Bucket Listers landing page](screenshots/landing-page.png)

### User Profile

![Bucket Listers profile page](screenshots/profile-page.png)

### Mutual Match

![Bucket Listers match popup](screenshots/match-popup.png)

### Real-Time Chat

![Bucket Listers chat page](screenshots/chat-page.png)

## How It Works

1. A user creates an account and confirms their email.
2. The user creates a profile and selects at least three bucket-list goals.
3. The Explore page displays other users and highlights shared goals.
4. The user can heart or pass on each profile.
5. Two mutual hearts automatically create a match.
6. Matched users can communicate through real-time chat.
7. Users can update their profile, picture, and bucket list at any time.

## Tech Stack

### Frontend

- Next.js
- React
- TypeScript
- Tailwind CSS

### Backend

- Supabase Authentication
- Supabase PostgreSQL
- Supabase Storage
- Supabase Realtime
- PostgreSQL functions and triggers
- Row Level Security policies

### Development and Deployment

- Git
- GitHub
- Visual Studio Code
- Vercel

## Database Structure

The application uses the following main database tables:

- `profiles` — stores usernames, cities, bios, and profile pictures
- `bucket_items` — stores available bucket-list experiences
- `user_bucket_items` — connects users to their selected goals
- `swipes` — stores hearts and passes
- `matches` — stores mutual matches
- `messages` — stores messages between matched users

A PostgreSQL trigger automatically creates a match when two users heart each other.

## Security

Bucket Listers uses Supabase Row Level Security policies to protect user data.

Users can:

- Edit only their own profile
- Manage only their own bucket-list selections
- Create and view only their own swipes
- View only matches they participate in
- Read and send messages only within their own matches
- Upload and manage only their own profile pictures

## Running the Project Locally

### 1. Clone the repository

```bash
git clone https://github.com/ka55andr4/bucket-listers.git
cd bucket-listers
```

### 2. Install dependencies

```bash
npm install
```

### 3. Create the environment file

Create a file named `.env.local` in the main project folder:

```env
NEXT_PUBLIC_SUPABASE_URL=your-supabase-project-url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
```

### 4. Configure Supabase

Run the SQL files located in the `supabase` folder through the Supabase SQL Editor.

### 5. Start the development server

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

## Project Motivation

Bucket Listers was created to explore how shared goals can help people form meaningful connections. Instead of matching users only through photos or short biographies, the application highlights activities and experiences they genuinely want to complete.

This project demonstrates full-stack development, authentication, relational database design, access-control policies, file storage, real-time communication, responsive design, version control, and cloud deployment.

## Future Improvements

- Distance-based profile discovery
- Search and category filters
- Unread-message indicators
- Completed-goal tracking
- Custom bucket-list submissions
- Match removal and user blocking
- Push notifications
- Additional profile photos

## Author

**Kassandra Acosta**

[GitHub Profile](https://github.com/ka55andr4)