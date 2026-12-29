# TalentBridge - Job Matching MVP

TalentBridge matches job seekers with roles using their skills, education,
experience, and self-reported performance score. Candidate profiles and job
listings are stored in MongoDB; match results include a score breakdown and
qualification gaps.

## Run locally

1. Start MongoDB locally, or set `MONGODB_URI` to your MongoDB connection
   string using the values in `.env.example`. The local MongoDB URI is the
   default, so no environment file is needed for a local run.
2. Install dependencies with `npm install`.
3. Start the app with `npm start` and open <http://localhost:5000>.

The app seeds a small set of example roles when the `jobs` collection is empty.
Set `PORT` to change the server port and `HOST` to change its bind address.
This is a local MVP without authentication; keep it on localhost until access
controls are added before deployment.

## Matching

Each role is scored across required skills (35%), education (20%), experience
(15%), and performance (30%). The results show matched skills and missing
requirements. A role is marked qualified only when the candidate meets its
education, field, experience, and performance minimums. Scores are guidance,
not a hiring decision.

## API

- `GET /api/jobs` - list all roles.
- `POST /api/profiles` - create a candidate profile.
- `GET /api/profiles/:id` - retrieve a profile.
- `PUT /api/profiles/:id` - update a profile.
- `GET /api/matches/:profileId` - rank roles for a profile. Optional filters:
  `q`, `workMode`, and `eligible=true`.
- `GET /api/health` - check server and MongoDB status.
